// Isometric (2:1 dimetric) projection and textured-cube drawing.
//
// World axes: +x runs right-down on screen, +y runs left-down, +z is up.
// A unit cube at (x,y,z) projects its top face to a 2U x U diamond and its
// vertical edge to U, the classic Minecraft-lookalike isometric ratio.
//
// Every visible face is a parallelogram, so each one is drawn with a single
// affine setTransform + drawImage of the 16x16 texture — crisp pixels, no
// perspective maths. Faces are shaded by pre-darkening cached copies of the
// texture (top 100%, left 82%, right 64%), the usual voxel-art convention.

export interface Cam {
  x: number;
  y: number;
  zoom: number;
}

export const proj = (
  x: number,
  y: number,
  z: number,
  u: number,
  cam: Cam,
): { sx: number; sy: number } => ({
  sx: (x - y) * u * cam.zoom + cam.x,
  sy: ((x + y) * 0.5 - z) * u * cam.zoom + cam.y,
});

/** Depth key for painter's algorithm: lattice cubes and entities share it. */
export const depth = (x: number, y: number, z: number): number => x + y + z;

export interface FaceTex {
  top?: string;
  left?: string;
  right?: string;
}

/** One cube: position, size and which texture each visible face wears. */
export interface Cube {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  tex: FaceTex;
  /** Skip entirely (e.g. hidden faces of an interior). */
  hide?: { top?: boolean; left?: boolean; right?: boolean };
  /** Extra darkening (night tint) applied per cube. */
  light?: number;
  /**
   * 'sprite' = a non-full block in Minecraft (torch, crop, flower, cobweb,
   * bell): the texture is a sprite on transparent ground, so drawing it on a
   * cube would float a translucent box. Rendered instead as a camera-facing
   * billboard at the block's centre. Thin/hanging blocks (chain, lantern) are
   * not a shape but geometry: emit them with small w/d and a z offset at
   * build time.
   */
  shape?: 'sprite';
  /**
   * For sprites: the sub-rect of the 16x16 texture the block's model maps
   * (from the client jar's block model JSON, e.g. template_lantern uses
   * uv [0,2]-[6,15]). Without it the whole 16x16 is drawn and the glyph ends
   * up off-centre or at the wrong scale.
   */
  src?: [number, number, number, number];
}

// Patterns are bound to the context that created them; the game canvas lives
// for the whole session, so one cache per context is enough.
const patternCache = new WeakMap<
  CanvasRenderingContext2D,
  Map<string, CanvasPattern | null>
>();

/**
 * A repeat pattern of a 16x16 texture tile, pre-scaled so one tile covers one
 * world unit: Minecraft draws every block face with the full texture per
 * block, so a 4-tall wall shows the texture four times, never stretched.
 */
function tilePattern(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  key: string,
): CanvasPattern | null {
  let m = patternCache.get(ctx);
  if (m === undefined) {
    m = new Map();
    patternCache.set(ctx, m);
  }
  if (!m.has(key)) {
    const p = ctx.createPattern(img, 'repeat');
    if (p !== null) {
      // scaleSelf, NOT scale: scale() returns a new matrix and leaves this
      // one at identity, which silently makes every face a stretched texel.
      const mat = new DOMMatrix().scaleSelf(1 / 16, 1 / 16);
      p.setTransform(mat);
    }
    m.set(key, p);
  }
  return m.get(key) ?? null;
}

/**
 * Draw one box's three visible faces. `shaded` maps a texture name to its
 * pre-shaded canvases; `u` is pixels per world unit (already includes zoom).
 * Faces are tiled per world unit (see tilePattern) and a side face spans the
 * box's full height — an earlier version hung only one unit of side below the
 * top face, which left tall posts, trunks and awning supports floating with
 * a see-through gap under them.
 */
export function drawCube(
  ctx: CanvasRenderingContext2D,
  cam: Cam,
  u: number,
  c: Cube,
  shaded: (name: string, face: 'top' | 'left' | 'right') => CanvasImageSource | null,
): void {
  const { x, y, z, w, d, h } = c;
  const uu = u * cam.zoom; // screen pixels per world unit
  const p = (px: number, py: number, pz: number) => proj(px, py, pz, u, cam);
  const A = p(x, y, z + h); // top, back
  const B = p(x + w, y, z + h); // top, right
  const C = p(x + w, y + d, z + h); // top, front
  const D = p(x, y + d, z + h); // top, left

  const face = (
    texName: string | undefined,
    hide: boolean | undefined,
    ox: number,
    oy: number,
    e1x: number,
    e1y: number,
    e2x: number,
    e2y: number,
    su: number,
    sv: number,
    faceKey: 'top' | 'left' | 'right',
  ) => {
    if (hide || texName === undefined || su <= 0 || sv <= 0) return;
    const img = shaded(texName, faceKey);
    if (img === null) return;
    ctx.save();
    // transform (compose), NOT setTransform (replace): the caller's transform
    // carries the device-pixel-ratio scale, and wiping it would draw every
    // face at 1/dpr size around the origin — invisible on dsf=1, catastrophic
    // on phones.
    ctx.transform(e1x, e1y, e2x, e2y, ox, oy);
    ctx.imageSmoothingEnabled = false;
    const pat = tilePattern(ctx, img, `${texName}|${faceKey}`);
    if (pat !== null) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, su, sv);
    } else {
      ctx.drawImage(img, 0, 0, 1, 1);
    }
    ctx.restore();
  };

  // top: origin A, u one unit along A->B, v one unit along A->D
  face(
    c.tex.top,
    c.hide?.top,
    A.sx,
    A.sy,
    (B.sx - A.sx) / w,
    (B.sy - A.sy) / w,
    (D.sx - A.sx) / d,
    (D.sy - A.sy) / d,
    w,
    d,
    'top',
  );
  // left (+y face): origin D, u one unit along D->C, v one unit down; spans h
  face(
    c.tex.left,
    c.hide?.left,
    D.sx,
    D.sy,
    (C.sx - D.sx) / w,
    (C.sy - D.sy) / w,
    0,
    uu,
    w,
    h,
    'left',
  );
  // right (+x face): origin C, u one unit along C->B, v one unit down; spans h
  face(
    c.tex.right,
    c.hide?.right,
    C.sx,
    C.sy,
    (B.sx - C.sx) / d,
    (B.sy - C.sy) / d,
    0,
    uu,
    d,
    h,
    'right',
  );
}