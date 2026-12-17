// The page: one fullscreen canvas, an isometric village diorama, and the
// story engine that hangs off it. Round 2 ships the hub map: ambient village
// life plus clickable hotspots. Dialog, choices and scenes come next.

import { loadTextures, registerCrop, shaded, flat, hasTexture } from './textures';
import { drawCube, proj, type Cam, type Cube } from './iso';
import { buildHub } from './hub';
import { buildBaker, buildStokeOut, buildStokeIn, buildVigil, buildReveal } from './scenes';
import { drawEnt, makeEnt, type Ent } from './chars';
import type { Scene, Hotspot } from './scene';
import { Engine } from './engine';
import { Ui } from './ui';
import { ensureAudio, play } from './audio';
import { STORY, type Beat, type ActorSpec } from './story';

const U = 34; // base pixels per world unit at zoom 1
const ZOOM_MIN = 0.14;
const ZOOM_MAX = 2.4;

const css = `
  html, body { margin: 0; height: 100%; overflow: hidden; background: #0b1026; }
  #view { position: fixed; inset: 0; width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
  #view.dragging { cursor: grabbing; }
  #toast {
    position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%);
    max-width: min(560px, 92vw); padding: 10px 14px;
    background: rgba(16, 0, 16, 0.92); border: 2px solid #5000a0;
    color: #fff; font: 400 14px/1.45 ui-monospace, monospace;
    opacity: 0; transition: opacity 0.25s; pointer-events: none; z-index: 20;
  }
  #toast.show { opacity: 1; }
  #toast b { color: #e2ab2f; display: block; margin-bottom: 2px; }
  #boot {
    position: fixed; inset: 0; display: grid; place-items: center;
    color: #cfe4ff; font: 700 16px ui-monospace, monospace; background: #0b1026; z-index: 30;
  }
`;

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

const canvas = document.createElement('canvas');
canvas.id = 'view';
document.body.append(canvas);
const toast = document.createElement('div');
toast.id = 'toast';
document.body.append(toast);
const bootEl = document.createElement('div');
bootEl.id = 'boot';
bootEl.textContent = 'Generating village…';
document.body.append(bootEl);

const ctxMaybe = canvas.getContext('2d');
if (ctxMaybe === null) throw new Error('no 2d context');
// TS7 does not carry narrowing into closures; alias with an explicit type.
const ctx: CanvasRenderingContext2D = ctxMaybe;

const scenes = new Map<string, Scene>();
let current: Scene = buildHub();
scenes.set(current.id, current);

const cam: Cam = { x: 0, y: 0, zoom: current.zoom };
let fly: { x: number; y: number; zoom: number } | null = null;
let hover: Hotspot | null = null;
let W = 0;
let H = 0;
let dpr = 1;

function resize(): void {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  canvas.width = Math.max(1, Math.round(W * dpr));
  canvas.height = Math.max(1, Math.round(H * dpr));
}
new ResizeObserver(resize).observe(canvas);
resize();

function centerCam(sc: Scene, zoom: number): void {
  const [cx, cy, cz] = sc.center;
  // fit the scene's footprint to the viewport so narrow phones see the whole
  // village, centred, instead of an off-left slice of it
  const [x0, y0, x1, y1] = sc.bounds;
  const spanX = (x1 - x0) + (y1 - y0);
  const spanY = spanX / 2 + 9; // diamond height plus structure headroom
  const fit = Math.min(W / (spanX * U), H / (spanY * U)) * 0.95;
  cam.zoom = Math.min(Math.max(Math.min(zoom, fit), ZOOM_MIN), ZOOM_MAX);
  cam.x = W / 2 - (cx - cy) * U * cam.zoom;
  cam.y = H / 2 - ((cx + cy) * 0.5 - cz) * U * cam.zoom;
}
centerCam(current, current.zoom);

let camClamp = true;
function clampCam(): void {
  if (!camClamp) return;
  // keep the projected world centre inside the middle half of the viewport:
  // panning stays possible, the map can never be thrown off screen.
  const [x0, y0, x1, y1] = current.bounds;
  const midX = ((x0 + x1) / 2 - (y0 + y1) / 2) * U * cam.zoom;
  const midY = ((x0 + x1) / 2 + (y0 + y1) / 2) * 0.5 * U * cam.zoom;
  cam.x = Math.min(Math.max(cam.x, W * 0.25 - midX), W * 0.75 - midX);
  cam.y = Math.min(Math.max(cam.y, H * 0.25 - midY), H * 0.75 - midY);
}

// ---- story layer ----------------------------------------------------------
const SAVE_KEY = 'asb16';
interface Save {
  beat: string;
  journal: string[];
  picks: string[];
}
function loadSave(): Save | null {
  try {
    const s = localStorage.getItem(SAVE_KEY);
    return s === null ? null : (JSON.parse(s) as Save);
  } catch {
    return null;
  }
}
function writeSave(beat: string): void {
  try {
    const save: Save = { beat, journal: engine.journal, picks: engine.picks };
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* private mode: the case simply is not saved */
  }
}

const builders: Record<string, () => Scene> = {
  hub: buildHub,
  baker: buildBaker,
  'stoke-out': buildStokeOut,
  'stoke-in': buildStokeIn,
  vigil: buildVigil,
  reveal: buildReveal,
};

function actorsToEnts(actors: readonly ActorSpec[]): Ent[] {
  return actors.map((a) => {
    const e = makeEnt(a.id, a.x, a.y, a.face, a.robe, a.dark, a.acc ?? [], a.kind ?? 'villager');
    e.scale = a.scale ?? 1;
    e.z = a.z ?? 0;
    return e;
  });
}

const ui = new Ui({
  onAdvance: () => {
    ensureAudio();
    engine.advance();
  },
  onPick: (i) => {
    ensureAudio();
    engine.pick(i);
  },
  onCardButton: (resume) => {
    ensureAudio();
    if (resume) {
      const s = loadSave();
      if (s !== null) {
        engine.resume(s.beat, s.journal, s.picks);
        return;
      }
    }
    engine.cardAction(false);
  },
});

const engine = new Engine({
  onBeat: (b: Beat) => {
    if (b.scene !== 'none') {
      const mk = builders[b.scene];
      if (mk !== undefined) {
        current = mk();
        scenes.set(current.id, current);
        centerCam(current, current.zoom);
      }
      current.ents = actorsToEnts(b.actors ?? []);
    }
    writeSave(b.id);
  },
  onLine: (l) => {
    ui.showLine(l.who, l.text);
    if (l.sfx !== undefined) play(l.sfx);
  },
  onChoices: (c) => {
    if (c === null) ui.hideAll();
    else ui.showChoices(c);
  },
  onJournal: (j) => {
    ui.setJournal(j.length);
    writeSave(engine.beatId);
  },
  onCard: (c) => {
    if (c === null) {
      ui.hideAll();
      current = buildHub();
      scenes.set(current.id, current);
      centerCam(current, current.zoom);
      return;
    }
    ui.showCard({
      ...c,
      resume: loadSave() !== null && c.title.startsWith('The Adventure'),
    });
  },
});

// ---- ambient simulation -------------------------------------------------
function stepEnt(e: Ent, dt: number): void {
  if (e.kind === 'snake' || e.kind === 'item') {
    e.anim += dt;
    return;
  }
  if (e.kind !== 'villager' || e.path === undefined || e.speed === 0) return;
  const path = e.path;
  const wp = path[e.wp === undefined ? 0 : e.wp % path.length];
  if (wp === undefined) return;
  const dx = wp[0] - e.x;
  const dy = wp[1] - e.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.05) {
    e.wp = (e.wp === undefined ? 0 : e.wp) + 1;
    return;
  }
  const step = Math.min(e.speed * dt, dist);
  e.x += (dx / dist) * step;
  e.y += (dy / dist) * step;
  e.anim += dt;
  if (dx - dy !== 0) e.dir = dx - dy > 0 ? 1 : -1;
}

// ---- rendering ------------------------------------------------------------
function collectNames(sc: Scene): string[] {
  const names = new Set<string>(['emerald']);
  for (const c of sc.cubes) {
    for (const t of [c.tex.top, c.tex.left, c.tex.right]) {
      if (t !== undefined) names.add(t);
    }
  }
  // ent faces: 'face_*' are registered crops cut from the skins in boot();
  // anything else (item sprites like the milk bucket) is a plain file.
  for (const e of sc.ents) {
    if (!e.face.startsWith('face_')) names.add(e.face);
  }
  return [...names];
}

let last = performance.now();
function frame(now: number): void {
  requestAnimationFrame(frame);
  try {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (fly !== null) {
      cam.x += (fly.x - cam.x) * Math.min(1, dt * 6);
      cam.y += (fly.y - cam.y) * Math.min(1, dt * 6);
      cam.zoom += (fly.zoom - cam.zoom) * Math.min(1, dt * 6);
      if (
        Math.abs(fly.x - cam.x) < 1 &&
        Math.abs(fly.y - cam.y) < 1 &&
        Math.abs(fly.zoom - cam.zoom) < 0.01
      ) {
        fly = null;
      }
    }
    for (const e of current.ents) stepEnt(e, dt);
    clampCam();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, current.sky[0]);
    sky.addColorStop(1, current.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    type Job = { k: number; cube: boolean; c?: Cube; fn: () => void };
    const jobs: Job[] = [];
    const shadedFn = (name: string, face: 'top' | 'left' | 'right') =>
      shaded(name, face);
    const q = new URLSearchParams(location.search);
    for (const c of current.cubes) {
      // sprites get a billboard job below, never a cube job: drawing both
      // painted the torch glyph once per face as well as once as the glyph.
      if (c.shape === 'sprite') continue;
      const cube = c;
      jobs.push({
        k: cube.x + cube.y + cube.z,
        cube: true,
        c: cube,
        fn: () => drawCube(ctx, cam, U, cube, shadedFn),
      });
    }
    for (const c of current.cubes) {
      if (c.shape !== 'sprite') continue;
      const cube = c;
      jobs.push({
        k: cube.x + cube.y + cube.z + 0.45,
        cube: false,
        fn: () => {
          const img = flat(cube.tex.top ?? cube.tex.left ?? cube.tex.right ?? '');
          if (img === null) return;
          const p = proj(cube.x + 0.5, cube.y + 0.5, cube.z + 0.5, U, cam);
          const s = 0.95 * U * cam.zoom;
          const src = cube.src;
          const sw = src === undefined ? 16 : src[2];
          const sh = src === undefined ? 16 : src[3];
          const dw = (s * sw) / 16;
          const dh = (s * sh) / 16;
          ctx.imageSmoothingEnabled = false;
          // A cropped sprite (lantern: the model's uv rect, not the whole
          // sheet) is bottom-anchored like the block it stands on; a full
          // 16x16 sprite draws as-is, its glyph already placed by the
          // texture's own transparent ground.
          const dy = src === undefined ? p.sy - dh / 2 : p.sy + s / 2 - dh;
          ctx.drawImage(img, src === undefined ? 0 : src[0], src === undefined ? 0 : src[1], sw, sh, p.sx - dw / 2, dy, dw, dh);
        },
      });
    }
    for (const e of current.ents) {
      const ent = e;
      jobs.push({
        k: ent.x + ent.y + ent.z + 0.5,
        cube: false,
        fn: () => drawEnt(ctx, cam, U, ent),
      });
    }
    jobs.sort((a, b) => a.k - b.k);
    // frustum cull: on a big village most cubes are off-screen on a phone;
    // projecting each cube centre is far cheaper than drawing it.
    const m = 96;
    for (const j of jobs) {
      if (q.has('nocubes') && j.cube) continue;
      if (q.has('noents') && !j.cube) continue;
      if (j.cube && j.c !== undefined) {
        const p = proj(j.c.x + j.c.w / 2, j.c.y + j.c.d / 2, j.c.z + j.c.h / 2, U, cam);
        if (p.sx < -m || p.sx > W + m || p.sy < -m || p.sy > H + m) continue;
      }
      j.fn();
    }

    (window as unknown as Record<string, unknown>).__probe = {
      cam: { ...cam },
      U,
      W,
      H,
      dpr,
      cw: canvas.width,
      ch: canvas.height,
      clientW: canvas.clientWidth,
      clientH: canvas.clientHeight,
      golem: proj(10, 10, 0, U, cam),
      corner: proj(0, 0, 0, U, cam),
      cubeCount: current.cubes.length,
    };

    if (location.search.includes('debug')) {
      // grid at known CSS coords: every 100px, labelled at 0/200/400/600
      ctx.strokeStyle = 'rgba(255,0,255,0.55)';
      ctx.lineWidth = 1;
      ctx.fillStyle = '#ff00ff';
      ctx.font = '16px monospace';
      for (let gx = 0; gx <= W; gx += 100) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
        if (gx % 200 === 0) ctx.fillText(String(gx), gx + 2, 100);
      }
      for (let gy = 0; gy <= H; gy += 100) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
        if (gy % 200 === 0) ctx.fillText(String(gy), 4, gy + 16);
      }
      ctx.strokeStyle = '#ff00ff';
      ctx.lineWidth = 2;
      for (const [wx, wy, wz] of [
        [0, 0, 0],
        [20, 20, 0],
        [0, 20, 0],
        [20, 0, 0],
        [10, 10, 0],
      ] as Array<[number, number, number]>) {
        const q = proj(wx, wy, wz, U, cam);
        ctx.beginPath();
        ctx.moveTo(q.sx - 12, q.sy);
        ctx.lineTo(q.sx + 12, q.sy);
        ctx.moveTo(q.sx, q.sy - 12);
        ctx.lineTo(q.sx, q.sy + 12);
        ctx.stroke();
      }
    }

    if (current.night === true) drawNight();

    // hotspot markers: a bobbing emerald, MC-style
    const t = now / 1000;
    current.hotspots.forEach((h, i) => {
      const p = proj(h.x, h.y, h.z + 0.6 + Math.sin(t * 2 + i) * 0.15, U, cam);
      const s = 16 * cam.zoom + 6;
      ctx.imageSmoothingEnabled = false;
      const em = flat('emerald');
      if (em !== null) ctx.drawImage(em, p.sx - s / 2, p.sy - s / 2, s, s);
      if (hover === h) {
        ctx.font = '700 14px ui-monospace, monospace';
        const wTxt = ctx.measureText(h.label).width;
        ctx.fillStyle = 'rgba(16, 0, 16, 0.92)';
        ctx.fillRect(p.sx - wTxt / 2 - 8, p.sy - s - 26, wTxt + 16, 22);
        ctx.strokeStyle = '#5000a0';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.sx - wTxt / 2 - 8, p.sy - s - 26, wTxt + 16, 22);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(h.label, p.sx, p.sy - s - 10);
      }
    });
  } catch (err) {
    (window as unknown as Record<string, unknown>).lastFrameError =
      err instanceof Error ? err.stack : String(err);
  }
}

// Night: a darkness sheet with radial holes punched where the lights are,
// plus a warm glow laid back over each hole. Composited offscreen so the
// punch never erases the scene beneath.
let nightCv: HTMLCanvasElement | null = null;
function drawNight(): void {
  if (nightCv === null) nightCv = document.createElement('canvas');
  const ow = Math.max(1, Math.round(W * dpr));
  const oh = Math.max(1, Math.round(H * dpr));
  if (nightCv.width !== ow || nightCv.height !== oh) {
    nightCv.width = ow;
    nightCv.height = oh;
  }
  const n = nightCv.getContext('2d');
  if (n === null) return;
  const lights = current.lights ?? [];
  n.setTransform(dpr, 0, 0, dpr, 0, 0);
  n.clearRect(0, 0, W, H);
  n.fillStyle = 'rgba(6, 9, 24, 0.82)';
  n.fillRect(0, 0, W, H);
  n.globalCompositeOperation = 'destination-out';
  for (const li of lights) {
    const p = proj(li.x, li.y, li.z, U, cam);
    const rad = li.r * U * cam.zoom;
    const gr = n.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, rad);
    gr.addColorStop(0, 'rgba(0,0,0,0.95)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    n.fillStyle = gr;
    n.beginPath();
    n.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
    n.fill();
  }
  n.globalCompositeOperation = 'lighter';
  for (const li of lights) {
    const p = proj(li.x, li.y, li.z, U, cam);
    const rad = li.r * U * cam.zoom;
    const gr = n.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, rad);
    gr.addColorStop(0, `${li.color}2e`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    n.fillStyle = gr;
    n.beginPath();
    n.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
    n.fill();
  }
  n.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(nightCv, 0, 0);
  ctx.restore();
}

// ---- input ----------------------------------------------------------------
const pointers = new Map<number, { x: number; y: number }>();
let dragged = false;
let downAt = { x: 0, y: 0 };
let pinchDist = 0;

function localXY(ev: { clientX: number; clientY: number }): { x: number; y: number } {
  const r = canvas.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top };
}

function hotspotAt(x: number, y: number): Hotspot | null {
  let best: Hotspot | null = null;
  let bestD = 44 * cam.zoom + 18;
  for (const h of current.hotspots) {
    const p = proj(h.x, h.y, h.z, U, cam);
    const d = Math.hypot(p.sx - x, p.sy - y);
    if (d < bestD) {
      bestD = d;
      best = h;
    }
  }
  return best;
}

canvas.addEventListener('pointerdown', (ev) => {
  ensureAudio();
  canvas.setPointerCapture?.(ev.pointerId);
  const p = localXY(ev);
  pointers.set(ev.pointerId, p);
  dragged = false;
  downAt = p;
  if (pointers.size === 2) {
    const vals = [...pointers.values()];
    const a = vals[0];
    const b = vals[1];
    if (a !== undefined && b !== undefined) pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
  }
});

canvas.addEventListener('pointermove', (ev) => {
  const p = localXY(ev);
  const prev = pointers.get(ev.pointerId);
  if (prev === undefined) {
    hover = hotspotAt(p.x, p.y);
    canvas.style.cursor = hover === null ? 'grab' : 'pointer';
    return;
  }
  const dx = p.x - prev.x;
  const dy = p.y - prev.y;
  pointers.set(ev.pointerId, p);
  if (pointers.size === 2) {
    const vals = [...pointers.values()];
    const a = vals[0];
    const b = vals[1];
    if (a === undefined || b === undefined) return;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDist > 0) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, cam.zoom * (d / pinchDist));
    pinchDist = d;
    return;
  }
  if (Math.hypot(p.x - downAt.x, p.y - downAt.y) > 6) dragged = true;
  if (dragged) {
    fly = null;
    cam.x += dx;
    cam.y += dy;
    canvas.classList.add('dragging');
  }
});

function endPointer(ev: PointerEvent): void {
  const wasDragged = dragged;
  pointers.delete(ev.pointerId);
  if (pointers.size < 2) pinchDist = 0;
  canvas.classList.remove('dragging');
  if (pointers.size > 0 || wasDragged) return;
  const p = localXY(ev);
  if (ui.dlg.classList.contains('show')) {
    ensureAudio();
    engine.advance();
    return;
  }
  const h = hotspotAt(p.x, p.y);
  if (h !== null) visit(h);
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

canvas.addEventListener(
  'wheel',
  (ev) => {
    ev.preventDefault();
    const p = localXY(ev);
    zoomAt(p.x, p.y, cam.zoom * (ev.deltaY > 0 ? 0.88 : 1.14));
  },
  { passive: false },
);

function zoomAt(x: number, y: number, z: number): void {
  const nz = Math.min(Math.max(z, ZOOM_MIN), ZOOM_MAX);
  cam.x = x - (x - cam.x) * (nz / cam.zoom);
  cam.y = y - (y - cam.y) * (nz / cam.zoom);
  cam.zoom = nz;
  fly = null;
}

let toastTimer = 0;
function visit(h: Hotspot): void {
  const p = proj(h.x, h.y, h.z, U, cam);
  fly = {
    x: cam.x + (W / 2 - p.sx),
    y: cam.y + (H / 2 - p.sy),
    zoom: Math.min(1.5, cam.zoom * 1.35),
  };
  toast.innerHTML = `<b>${h.label}</b>${h.blurb}`;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 5200);
}

// ---- boot ------------------------------------------------------------------
async function boot(): Promise<void> {
  // every scene's textures, not just the hub's: a face whose texture never
  // loaded draws nothing, which reads as a hole in the wall.
  const all = new Set<string>(collectNames(current));
  for (const mk of Object.values(builders)) {
    for (const n of collectNames(mk())) all.add(n);
  }
  // story actors' sprites (the milk bucket) live on the beats, not the scenes
  for (const b of Object.values(STORY)) {
    for (const a of b.actors ?? []) {
      if (!a.face.startsWith('face_')) all.add(a.face);
    }
  }
  // the face crops are cut from the full skins, so those must load too
  all.add('villager_base');
  all.add('villager_librarian');
  all.add('villager_nitwit');
  all.add('villager_cleric');
  await loadTextures([...all]);
  // exact villager faces, cropped from the real skins (see tools/ script)
  registerCrop('face_base', 'villager_base', 8, 10, 8, 8);
  registerCrop('face_librarian', 'villager_librarian', 8, 10, 8, 8);
  registerCrop('face_nitwit', 'villager_nitwit', 8, 10, 8, 8);
  registerCrop('face_cleric', 'villager_cleric', 8, 10, 8, 8);
  bootEl.remove();
  requestAnimationFrame(frame);
}

// debug handle for headless tests
(window as unknown as Record<string, unknown>).village = {
  get scene() {
    return current.id;
  },
  get cam() {
    return { ...cam };
  },
  hotspotScreen(id: string): { x: number; y: number } | null {
    const h = current.hotspots.find((q) => q.id === id);
    if (h === undefined) return null;
    const p = proj(h.x, h.y, h.z, U, cam);
    return { x: p.sx, y: p.sy };
  },
  visit(id: string): void {
    const h = current.hotspots.find((q) => q.id === id);
    if (h !== undefined) visit(h);
  },
  advance(): void {
    engine.advance();
  },
  setZoom(z: number): void {
    cam.zoom = Math.min(Math.max(z, ZOOM_MIN), ZOOM_MAX);
  },
  setScene(id: string): void {
    const mk = builders[id];
    if (mk !== undefined) {
      current = mk();
      centerCam(current, current.zoom);
    }
  },
  noClamp(on: boolean): void {
    camClamp = on;
  },
  setCam(wx: number, wy: number, wz: number, z: number): void {
    fly = null;
    cam.zoom = Math.min(Math.max(z, ZOOM_MIN), ZOOM_MAX);
    cam.x = W / 2 - (wx - wy) * U * cam.zoom;
    cam.y = H / 2 - ((wx + wy) * 0.5 - wz) * U * cam.zoom;
  },
  cubesIn(x0: number, y0: number, x1: number, y1: number): Array<Record<string, unknown>> {
    return current.cubes
      .filter((c) => c.x >= x0 && c.x <= x1 && c.y >= y0 && c.y <= y1)
      .map((c) => ({
        x: c.x,
        y: c.y,
        z: c.z,
        w: c.w,
        d: c.d,
        h: c.h,
        t: c.tex.top ?? c.tex.left ?? c.tex.right ?? '',
        s: c.shape ?? '',
      }));
  },
  hasTex(n: string): boolean {
    return hasTexture(n);
  },
  exitStory(): void {
    engine.exit();
  },
  ents(): Array<{ id: string; sx: number; sy: number }> {
    return current.ents.map((e) => {
      const p = proj(e.x, e.y, e.z, U, cam);
      return { id: e.id, sx: p.sx, sy: p.sy };
    });
  },
  pick(i: number): void {
    engine.pick(i);
  },
  beat(): string {
    return engine.beatId;
  },
  journal(): string[] {
    return [...engine.journal];
  },
};

engine.start('title');

boot().catch((e: unknown) => {
  bootEl.textContent = `boot failed: ${e instanceof Error ? e.message : String(e)}`;
});