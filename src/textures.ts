// Texture loading + pre-shaded face caches + villager face crops.
//
// Raw PNGs are fetched once (relative ./textures/<name>.png) and held as
// bitmaps. Every draw goes through shaded(name, face), which returns a
// cached canvas darkened for the voxel-art light convention (top 100%,
// left 82%, right 64%) so per-frame drawing is a plain drawImage.

const SHADE: Record<'top' | 'left' | 'right', number> = {
  top: 1,
  left: 0.82,
  right: 0.64,
};

const raw = new Map<string, CanvasImageSource>();
const shades = new Map<string, HTMLCanvasElement>();

// Minecraft ships these as grey luminance maps and tints them in the game;
// on the web we multiply the tint in ourselves (plains grass green sampled
// from grass_side.png, water and foliage from the game's palette).
const TINTS: Record<string, string> = {
  grass_top: 'rgb(113,162,69)',
  leaves: 'rgb(119,171,47)',
  water_still: 'rgb(63,118,228)',
  bucket: 'rgb(216,216,216)',
  grindstone_side: 'rgb(156,156,156)',
};

function tinted(
  src: CanvasImageSource,
  sw: number,
  sh: number,
  color: string,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const g = c.getContext('2d');
  if (g === null) throw new Error('no 2d context');
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, sw, sh);
  // restore transparency holes from the original alpha
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return c;
}

export async function loadTextures(names: readonly string[]): Promise<void> {
  await Promise.all(
    names.map(async (n) => {
      const res = await fetch(`./textures/${n}.png`);
      if (!res.ok) throw new Error(`texture missing: ${n}.png`);
      // vite preview answers unknown paths with index.html at 200; that is
      // never a texture, so fail loudly instead of at decode time.
      const ct = res.headers.get('content-type') ?? '';
      if (ct.includes('text/html')) throw new Error(`texture missing (SPA fallback): ${n}.png`);
      const bmp = await createImageBitmap(await res.blob());
      // animated sheets (water_still 16x512, lantern 16x48, …) stack frames
      // vertically; a static face wants the first 16x16 frame only.
      let src: CanvasImageSource = bmp;
      let w = bmp.width;
      let h = bmp.height;
      if (w === 16 && h > 16 && h % 16 === 0) {
        const c = document.createElement('canvas');
        c.width = 16;
        c.height = 16;
        const g = c.getContext('2d');
        if (g !== null) {
          g.imageSmoothingEnabled = false;
          g.drawImage(bmp, 0, 0, 16, 16, 0, 0, 16, 16);
          src = c;
          w = 16;
          h = 16;
        }
      }
      const tint = TINTS[n];
      raw.set(n, tint === undefined ? src : tinted(src, w, h, tint));
    }),
  );
}

/** Crop a rectangle out of an already-loaded skin and register it as a texture. */
export function registerCrop(name: string, src: string, x: number, y: number, w: number, h: number): void {
  const im = raw.get(src);
  if (im === undefined) throw new Error(`registerCrop: unknown source ${src}`);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g === null) throw new Error('no 2d context');
  g.imageSmoothingEnabled = false;
  g.drawImage(im, x, y, w, h, 0, 0, w, h);
  raw.set(name, c);
}

export function hasTexture(name: string): boolean {
  return raw.has(name);
}

export function shaded(
  name: string,
  face: 'top' | 'left' | 'right',
): HTMLCanvasElement | null {
  const key = `${name}|${face}`;
  const hit = shades.get(key);
  if (hit !== undefined) return hit;
  const src = raw.get(name);
  if (src === undefined) return null;
  const w = src instanceof HTMLCanvasElement ? src.width : 16;
  const h = src instanceof HTMLCanvasElement ? src.height : 16;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0);
  const dark = 1 - SHADE[face];
  if (dark > 0) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(0,0,0,${dark})`;
    g.fillRect(0, 0, w, h);
  }
  shades.set(key, c);
  return c;
}

/** The shaded canvas for a face crop, unshaded (billboards want flat light). */
export function flat(name: string): HTMLCanvasElement | null {
  const key = `${name}|top`;
  const hit = shades.get(key);
  if (hit !== undefined) return hit;
  return shaded(name, 'top');
}