// Characters: Minecraft-villager-shaped billboards drawn over the isometric
// world. Heads use the EXACT face crop from the real villager skins (see
// tools/extract_mc_textures.py); robes, accessories and the iron golem are
// drawn procedurally in the same blocky palette.

import { proj, type Cam } from './iso';
import { flat } from './textures';

export type Accessory =
  | 'deerstalker'
  | 'pipe'
  | 'mustache'
  | 'dress'
  | 'apron'
  | 'spectacles'
  | 'none';

export interface Ent {
  id: string;
  kind: 'villager' | 'golem' | 'cat' | 'item' | 'snake';
  x: number;
  y: number;
  z: number; // ground height under the feet
  face: string; // registered texture name of the face crop
  robe: string;
  robeDark: string;
  acc: Accessory[];
  dir: 1 | -1;
  speed: number; // world units / s, 0 = idle
  anim: number; // seconds of walk cycle
  path?: Array<[number, number]>;
  wp?: number;
  scale?: number;
}

export function makeEnt(
  id: string,
  x: number,
  y: number,
  face: string,
  robe: string,
  robeDark: string,
  acc: Accessory[],
  kind: Ent['kind'] = 'villager',
): Ent {
  return { id, kind, x, y, z: 0, face, robe, robeDark, acc, dir: 1, speed: 0, anim: 0 };
}

export function drawEnt(
  ctx: CanvasRenderingContext2D,
  cam: Cam,
  u: number,
  e: Ent,
): void {
  const uu = u * cam.zoom;
  const p = proj(e.x, e.y, e.z, u, cam);
  const s = (e.scale ?? 1) * uu;
  const bob = e.speed > 0 ? Math.sin(e.anim * 12) * 0.04 * s : 0;
  ctx.save();
  ctx.translate(p.sx, p.sy + bob);
  if (e.dir === -1) ctx.scale(-1, 1);

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.5 * s, 0.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (e.kind === 'cat') {
    drawCat(ctx, s);
    ctx.restore();
    return;
  }
  if (e.kind === 'golem') {
    drawGolem(ctx, s);
    ctx.restore();
    return;
  }
  if (e.kind === 'item') {
    const img = flat(e.face);
    const b = Math.sin(e.anim * 3) * 0.06 * s;
    if (img !== null) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, -0.35 * s, -0.9 * s + b, 0.7 * s, 0.7 * s);
    }
    ctx.restore();
    return;
  }
  if (e.kind === 'snake') {
    drawSnake(ctx, s, e.anim);
    ctx.restore();
    return;
  }

  const dress = e.acc.includes('dress');
  const robeH = dress ? 1.15 : 1.05;

  // robe body
  ctx.fillStyle = dress ? '#e8e4d8' : e.robe;
  ctx.beginPath();
  ctx.moveTo(-0.42 * s, 0);
  ctx.lineTo(0.42 * s, 0);
  ctx.lineTo(0.3 * s, -robeH * s);
  ctx.lineTo(-0.3 * s, -robeH * s);
  ctx.closePath();
  ctx.fill();
  // hem + belt shading
  ctx.fillStyle = dress ? '#c9c2b0' : e.robeDark;
  ctx.fillRect(-0.42 * s, -0.16 * s, 0.84 * s, 0.16 * s);
  if (!dress) {
    // crossed arms: darker band with hands
    ctx.fillRect(-0.36 * s, -0.78 * s, 0.72 * s, 0.2 * s);
    ctx.fillStyle = '#b98862';
    ctx.fillRect(-0.1 * s, -0.74 * s, 0.12 * s, 0.12 * s);
    ctx.fillRect(0.02 * s, -0.74 * s, 0.12 * s, 0.12 * s);
  } else {
    // apron strings + a flower in hand
    ctx.strokeStyle = '#a89f8a';
    ctx.lineWidth = 0.04 * s;
    ctx.beginPath();
    ctx.moveTo(-0.3 * s, -0.7 * s);
    ctx.lineTo(0.3 * s, -0.7 * s);
    ctx.stroke();
    ctx.fillStyle = '#d43d3d';
    ctx.fillRect(0.34 * s, -0.62 * s, 0.1 * s, 0.1 * s);
    ctx.fillStyle = '#3f7d3f';
    ctx.fillRect(0.37 * s, -0.52 * s, 0.04 * s, 0.14 * s);
  }

  // head: exact villager face crop, square billboard
  const hs = 0.95 * s;
  const hx = -hs / 2;
  const hy = -robeH * s - hs;
  const faceImg = flat(e.face);
  if (faceImg === null) {
    ctx.fillStyle = '#b98862';
    ctx.fillRect(hx, hy, hs, hs);
  } else {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(faceImg, hx, hy, hs, hs);
  }

  for (const a of e.acc) {
    if (a === 'deerstalker') {
      ctx.fillStyle = '#7a5c3e';
      ctx.fillRect(hx - 0.06 * s, hy - 0.18 * s, hs + 0.12 * s, 0.3 * s);
      ctx.fillRect(hx - 0.14 * s, hy + 0.02 * s, 0.12 * s, 0.22 * s);
      ctx.fillRect(hx + hs + 0.02 * s, hy + 0.02 * s, 0.12 * s, 0.22 * s);
      ctx.fillStyle = '#5d452e';
      ctx.fillRect(hx - 0.06 * s, hy - 0.02 * s, hs + 0.12 * s, 0.06 * s);
    } else if (a === 'pipe') {
      ctx.strokeStyle = '#8a8a8a';
      ctx.lineWidth = 0.06 * s;
      ctx.beginPath();
      ctx.moveTo(0.18 * s, hy + 0.72 * s);
      ctx.lineTo(0.42 * s, hy + 0.66 * s);
      ctx.stroke();
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(0.4 * s, hy + 0.6 * s, 0.12 * s, 0.12 * s);
      // smoke
      ctx.fillStyle = 'rgba(230,230,230,0.5)';
      const t = e.anim * 2;
      for (let i = 0; i < 3; i++) {
        const ph = (t + i * 0.7) % 2.1;
        ctx.beginPath();
        ctx.arc(0.46 * s + Math.sin(ph * 3) * 0.06 * s, hy + 0.5 * s - ph * 0.3 * s, (0.05 + ph * 0.03) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (a === 'mustache') {
      ctx.fillStyle = '#4a3524';
      ctx.fillRect(-0.25 * s, hy + 0.74 * s, 0.5 * s, 0.12 * s);
    } else if (a === 'spectacles') {
      // canon: the librarian's spectacles ride on the eye row of the face
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(hx + 0.1 * hs, hy + 0.44 * hs, 0.24 * hs, 0.18 * hs);
      ctx.fillRect(hx + 0.62 * hs, hy + 0.44 * hs, 0.24 * hs, 0.18 * hs);
      ctx.fillRect(hx + 0.34 * hs, hy + 0.5 * hs, 0.28 * hs, 0.06 * hs);
    }
  }
  ctx.restore();
}

// The speckled band itself: a squat diamond-headed, puffed-necked adder in
// yellow with brownish speckles — Doyle's description, drawn blocky-cartoon.
function drawSnake(ctx: CanvasRenderingContext2D, s: number, t: number): void {
  const segs = 9;
  for (let i = segs - 1; i >= 0; i--) {
    const ph = t * 3 + i * 0.8;
    const x = (i - segs / 2) * 0.24 * s;
    const y = -0.12 * s + Math.sin(ph) * 0.06 * s;
    const r = (0.1 + (segs - i) * 0.012) * s;
    ctx.fillStyle = i === 0 ? '#c9b23c' : '#d8c24a';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (i % 2 === 0) {
      ctx.fillStyle = '#7a5a20';
      ctx.beginPath();
      ctx.arc(x + 0.03 * s, y - 0.02 * s, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // puffed neck + diamond head at the front (right end)
  const hx = (segs / 2 - 1) * 0.24 * s;
  const hy = -0.12 * s + Math.sin(t * 3) * 0.06 * s;
  ctx.fillStyle = '#bfa838';
  ctx.beginPath();
  ctx.ellipse(hx - 0.1 * s, hy, 0.16 * s, 0.14 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9b23c';
  ctx.beginPath();
  ctx.moveTo(hx + 0.22 * s, hy);
  ctx.lineTo(hx + 0.02 * s, hy - 0.12 * s);
  ctx.lineTo(hx - 0.14 * s, hy);
  ctx.lineTo(hx + 0.02 * s, hy + 0.12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(hx + 0.02 * s, hy - 0.06 * s, 0.05 * s, 0.04 * s);
  ctx.fillRect(hx + 0.02 * s, hy + 0.02 * s, 0.05 * s, 0.04 * s);
  // tongue flick
  ctx.strokeStyle = '#d43d3d';
  ctx.lineWidth = 0.03 * s;
  ctx.beginPath();
  ctx.moveTo(hx + 0.2 * s, hy);
  ctx.lineTo(hx + (0.3 + (Math.sin(t * 7) > 0 ? 0.06 : 0)) * s, hy);
  ctx.stroke();
}

function drawCat(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.ellipse(0, -0.16 * s, 0.34 * s, 0.16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0.3 * s, -0.3 * s, 0.14 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0.22 * s, -0.4 * s);
  ctx.lineTo(0.26 * s, -0.52 * s);
  ctx.lineTo(0.3 * s, -0.42 * s);
  ctx.moveTo(0.34 * s, -0.42 * s);
  ctx.lineTo(0.38 * s, -0.52 * s);
  ctx.lineTo(0.42 * s, -0.4 * s);
  ctx.fill();
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 0.06 * s;
  ctx.beginPath();
  ctx.moveTo(-0.32 * s, -0.18 * s);
  ctx.quadraticCurveTo(-0.5 * s, -0.3 * s, -0.44 * s, -0.46 * s);
  ctx.stroke();
}

function drawGolem(ctx: CanvasRenderingContext2D, s: number): void {
  // long-armed iron guardian: body, head, red vine nose
  ctx.fillStyle = '#d8d8d8';
  ctx.fillRect(-0.5 * s, -1.5 * s, 1.0 * s, 1.1 * s);
  ctx.fillStyle = '#b4b4b4';
  ctx.fillRect(-0.5 * s, -1.5 * s, 0.18 * s, 1.1 * s);
  ctx.fillRect(0.32 * s, -1.5 * s, 0.18 * s, 1.1 * s);
  ctx.fillStyle = '#d8d8d8';
  ctx.fillRect(-0.62 * s, -1.4 * s, 0.2 * s, 1.2 * s);
  ctx.fillRect(0.42 * s, -1.4 * s, 0.2 * s, 1.2 * s);
  ctx.fillStyle = '#c4c4c4';
  ctx.fillRect(-0.3 * s, -1.95 * s, 0.6 * s, 0.5 * s);
  // green vine beard, canon: the golem wears vines like a mossy chin
  ctx.fillStyle = '#4c7a2e';
  ctx.fillRect(-0.3 * s, -1.62 * s, 0.1 * s, 0.34 * s);
  ctx.fillRect(0.02 * s, -1.62 * s, 0.1 * s, 0.42 * s);
  ctx.fillRect(0.2 * s, -1.6 * s, 0.08 * s, 0.26 * s);
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(-0.22 * s, -1.86 * s, 0.12 * s, 0.08 * s);
  ctx.fillRect(0.1 * s, -1.86 * s, 0.12 * s, 0.08 * s);
}