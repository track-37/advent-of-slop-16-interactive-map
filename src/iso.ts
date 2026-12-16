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
}

/**
 * Draw one box's three visible faces. `shaded` maps a texture name to its
 * pre-shaded canvases; `u` is pixels per world unit (already includes zoom).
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
    faceKey: 'top' | 'left' | 'right',
  ) => {
    if (hide || texName === undefined) return;
    const img = shaded(texName, faceKey);
    if (img === null) return;
    ctx.save();
    // transform (compose), NOT setTransform (replace): the caller's transform
    // carries the device-pixel-ratio scale, and wiping it would draw every
    // face at 1/dpr size around the origin — invisible on dsf=1, catastrophic
    // on phones.
    ctx.transform(e1x, e1y, e2x, e2y, ox, oy);
    ctx.drawImage(img, 0, 0, 1, 1);
    ctx.restore();
  };

  // top: origin A, u along A->B, v along A->D
  face(
    c.tex.top,
    c.hide?.top,
    A.sx,
    A.sy,
    B.sx - A.sx,
    B.sy - A.sy,
    D.sx - A.sx,
    D.sy - A.sy,
    'top',
  );
  // left (+y face): origin D, u along D->C, v down
  face(
    c.tex.left,
    c.hide?.left,
    D.sx,
    D.sy,
    C.sx - D.sx,
    C.sy - D.sy,
    0,
    uu,
    'left',
  );
  // right (+x face): origin C, u along C->B, v down
  face(
    c.tex.right,
    c.hide?.right,
    C.sx,
    C.sy,
    B.sx - C.sx,
    B.sy - C.sy,
    0,
    uu,
    'right',
  );
}