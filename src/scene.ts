// Scene model + small builders shared by every diorama.

import type { Cube } from './iso';
import type { Ent } from './chars';

export interface Hotspot {
  id: string;
  x: number;
  y: number;
  z: number;
  label: string;
  blurb: string;
  /** Story scene this hotspot leads to; undefined = flavour only. */
  scene?: string;
}

export interface Light {
  x: number;
  y: number;
  z: number;
  r: number;
  color: string;
}

export interface Scene {
  id: string;
  cubes: Cube[];
  ents: Ent[];
  sky: [string, string];
  /** World point the camera centres on when the scene opens. */
  center: [number, number, number];
  zoom: number;
  hotspots: Hotspot[];
  night?: boolean;
  lights?: Light[];
  bounds: [number, number, number, number]; // x0 y0 x1 y1 of walkable world
}

/** Push a box: one texture on top, one on both visible sides.
 *
 *  Integer boxes are expanded into unit cubes at build time. The painter's
 *  sort key is x+y+z of a cube's min corner; for a multi-cell box that is the
 *  wrong corner — a roof slab's min corner sorts *behind* the wall cell under
 *  its middle, so wall tops used to paint over the roof (mossy patches on the
 *  manor ridge). Unit cubes sort exactly, and since faces tile their texture
 *  per world unit anyway, the picture is identical. Fractional boxes (chain,
 *  fence post, saucer) stay whole. */
export function box(
  out: Cube[],
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  top: string,
  side: string,
): void {
  if (
    Number.isInteger(w) &&
    Number.isInteger(d) &&
    Number.isInteger(h) &&
    w * d * h <= 96
  ) {
    for (let iz = 0; iz < h; iz++) {
      for (let iy = 0; iy < d; iy++) {
        for (let ix = 0; ix < w; ix++) {
          out.push({
            x: x + ix,
            y: y + iy,
            z: z + iz,
            w: 1,
            d: 1,
            h: 1,
            tex: { top, left: side, right: side },
          });
        }
      }
    }
    return;
  }
  out.push({ x, y, z, w, d, h, tex: { top, left: side, right: side } });
}

/** Push a box with a distinct texture per visible face. */
export function boxFaces(
  out: Cube[],
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  tex: { top?: string; left?: string; right?: string },
): void {
  out.push({ x, y, z, w, d, h, tex });
}

export const GRASS: { top: string; left: string; right: string } = {
  top: 'grass_top',
  left: 'grass_side',
  right: 'grass_side',
};