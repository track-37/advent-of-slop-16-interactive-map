// Interior dioramas: 221B Baker Lane and the rooms of Stoke Moran.
// Rooms are cutaway isometric boxes: only the two back walls are drawn so
// the camera can always see in (the classic iso-room trick).

import { box, boxFaces, type Scene } from './scene';
import type { Cube } from './iso';
import { manor } from './hub';

/** Cutaway room: floor + two back walls, optional per-tile wall swaps. */
function room(
  out: Cube[],
  x0: number,
  y0: number,
  w: number,
  d: number,
  floor: string,
  wall: string,
  swap?: (x: number, y: number, z: number) => Cube | null,
): void {
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < d; y++) {
      box(out, x0 + x, y0 + y, -1, 1, 1, 1, floor, floor);
    }
  }
  for (let x = 0; x < w; x++) {
    for (let z = 0; z < 3; z++) {
      const c = swap?.(x0 + x, y0, z);
      if (c !== null && c !== undefined) out.push(c);
      else box(out, x0 + x, y0, z, 1, 1, 1, wall, wall);
    }
  }
  for (let y = 1; y < d; y++) {
    for (let z = 0; z < 3; z++) {
      const c = swap?.(x0, y0 + y, z);
      if (c !== null && c !== undefined) out.push(c);
      else box(out, x0, y0 + y, z, 1, 1, 1, wall, wall);
    }
  }
}

export function buildBaker(): Scene {
  const cubes: Cube[] = [];
  room(cubes, 0, 0, 7, 6, 'oak_planks', 'oak_planks', (x, y, z) => {
    // back wall (y = 0): bookshelves, a window, the fireplace
    if (y === 0 && z >= 1 && z <= 2) {
      if (x >= 2 && x <= 4) {
        return { x, y, z, w: 1, d: 1, h: 1, tex: { top: 'oak_planks', left: 'bookshelf', right: 'bookshelf' } };
      }
      if (x === 5 && z === 1) {
        return { x, y, z, w: 1, d: 1, h: 1, tex: { top: 'oak_planks', left: 'glass', right: 'glass' } };
      }
      if (x === 0 && z === 1) {
        return { x, y, z, w: 1, d: 1, h: 1, tex: { top: 'glowstone', left: 'glowstone', right: 'glowstone' } };
      }
    }
    if (y === 0 && z === 0 && x === 0) {
      return { x, y, z, w: 1, d: 1, h: 1, tex: { top: 'cobblestone', left: 'cobblestone', right: 'cobblestone' } };
    }
    return null;
  });
  // Holmes's desk: a lectern with the case papers on it
  box(cubes, 5, 2, 0, 1, 1, 1, 'lectern_top', 'lectern_sides');
  // a second chair-ish block and the violin corner
  box(cubes, 2, 4, 0, 1, 1, 1, 'oak_log_top', 'oak_log');
  box(cubes, 5, 4, 0, 1, 1, 1, 'oak_log_top', 'oak_log');
  return {
    id: 'baker',
    cubes,
    ents: [],
    sky: ['#2a2118', '#4a3a28'],
    center: [3, 3, 0],
    zoom: 1.5,
    hotspots: [],
    bounds: [0, 0, 7, 6],
  };
}

export function buildStokeOut(): Scene {
  const cubes: Cube[] = [];
  for (let x = 10; x < 20; x++) {
    for (let y = 0; y < 9; y++) {
      box(cubes, x, y, -1, 1, 1, 1, 'grass_top', 'grass_side');
    }
  }
  for (let i = 10; i < 16; i++) box(cubes, i, 7, -1, 1, 1, 1, 'dirt_path_top', 'dirt_path_side');
  manor(cubes, 13, 1);
  // flowers are sprite blocks, not cubes
  for (const [fx, fy, ftex] of [
    [12, 6, 'poppy'],
    [11, 5, 'dandelion'],
  ] as Array<[number, number, string]>) {
    cubes.push({
      x: fx,
      y: fy,
      z: 0,
      w: 1,
      d: 1,
      h: 1,
      tex: { top: ftex, left: ftex, right: ftex },
      shape: 'sprite',
    });
  }
  return {
    id: 'stoke-out',
    cubes,
    ents: [],
    sky: ['#8cb9ff', '#cfe4ff'],
    center: [15, 4, 1],
    zoom: 1.2,
    hotspots: [],
    bounds: [10, 0, 20, 9],
  };
}

export function buildVigil(): Scene {
  const cubes: Cube[] = [];
  // Julia's room, the danger room, at night: same bones as the day scene but
  // lit by one candle, because "we must sit without light" — the candle is
  // Holmes's, turned down, not Watson's.
  room(cubes, 0, 0, 6, 5, 'dark_oak_planks', 'stone_bricks', (x, y, z) => {
    if (y === 0 && x === 3 && z >= 1 && z <= 2) {
      return {
        x,
        y,
        z,
        w: 1,
        d: 1,
        h: 1,
        tex: { top: 'cobweb', left: 'cobweb', right: 'cobweb' },
        shape: 'sprite',
      };
    }
    return null;
  });
  box(cubes, 1, 3, 0, 2, 1, 1, 'red_wool', 'red_wool');
  box(cubes, 1, 2, 0, 1, 1, 1, 'white_wool', 'white_wool');
  for (const z of [1, 2]) {
    cubes.push({
      x: 2.39,
      y: 2.39,
      z,
      w: 0.22,
      d: 0.22,
      h: 1,
      tex: { top: 'iron_chain', left: 'iron_chain', right: 'iron_chain' },
    });
  }
  box(cubes, 2, 2, 3, 1, 1, 1, 'dark_oak_log', 'dark_oak_log');
  // the candle table Holmes and Watson keep beside them; the candle is a
  // torch sprite on top of a log
  box(cubes, 4, 4, 0, 1, 1, 1, 'oak_log_top', 'oak_log');
  cubes.push({
    x: 4,
    y: 4,
    z: 1,
    w: 1,
    d: 1,
    h: 1,
    tex: { top: 'torch', left: 'torch', right: 'torch' },
    shape: 'sprite',
  });
  // Watson's chair
  box(cubes, 4, 2, 0, 1, 1, 1, 'oak_log_top', 'oak_log');
  return {
    id: 'vigil',
    cubes,
    ents: [],
    sky: ['#05070f', '#101527'],
    center: [3, 2, 0],
    zoom: 1.6,
    hotspots: [],
    night: true,
    lights: [
      { x: 4.5, y: 4.5, z: 1.6, r: 3.4, color: '#ffb45e' },
      { x: 2.0, y: 3.0, z: 1.0, r: 1.8, color: '#5a6a9a' },
    ],
    bounds: [0, -1, 6, 5],
  };
}

export function buildReveal(): Scene {
  const cubes: Cube[] = [];
  // Dr. Roylot's room: the dark lantern, the iron safe ajar, the milk saucer,
  // and the man in his dressing gown who is not looking at any of it.
  room(cubes, 0, 0, 6, 5, 'dark_oak_planks', 'stone_bricks', (x, y, z) => {
    if (y === 0 && x === 3 && z >= 1 && z <= 2) {
      return {
        x,
        y,
        z,
        w: 1,
        d: 1,
        h: 1,
        tex: { top: 'cobweb', left: 'cobweb', right: 'cobweb' },
        shape: 'sprite',
      };
    }
    return null;
  });
  box(cubes, 2, 2, 0, 1, 1, 1, 'oak_log_top', 'oak_log');
  // the dark lantern on the table: a sprite, not a cube. The uv rect is the
  // one template_lantern.json maps its body to, so the glyph draws at the
  // block's real 6/16 width instead of stretched across the whole billboard.
  cubes.push({
    x: 2,
    y: 2,
    z: 1,
    w: 1,
    d: 1,
    h: 1,
    tex: { top: 'lantern', left: 'lantern', right: 'lantern' },
    shape: 'sprite',
    src: [0, 2, 6, 13],
  });
  // the safe with its door ajar
  box(cubes, 5, 0, 0, 1, 1, 1, 'iron_block', 'iron_block');
  box(cubes, 5, 0, 1, 1, 1, 1, 'iron_trapdoor', 'iron_trapdoor');
  // the chair he sits in, and the saucer of milk behind him by the safe
  box(cubes, 4, 3, 0, 1, 1, 1, 'oak_log_top', 'oak_log');
  cubes.push({
    x: 5.1,
    y: 1.1,
    z: 0,
    w: 0.8,
    d: 0.8,
    h: 0.18,
    tex: { top: 'white_wool', left: 'white_wool', right: 'white_wool' },
  });
  return {
    id: 'reveal',
    cubes,
    ents: [],
    sky: ['#05070f', '#101527'],
    center: [3, 2, 0],
    zoom: 1.6,
    hotspots: [],
    night: true,
    lights: [{ x: 2.5, y: 2.5, z: 1.6, r: 3.6, color: '#ffd27a' }],
    bounds: [0, -1, 6, 5],
  };
}

export function buildStokeIn(): Scene {
  const cubes: Cube[] = [];
  // Helen's room: dark oak floor, stone brick walls; the ventilator is a
  // cobwebbed hole in the back wall, the bell cord hangs from a beam.
  room(cubes, 0, 0, 6, 5, 'dark_oak_planks', 'stone_bricks', (x, y, z) => {
    if (y === 0 && x === 3 && z >= 1 && z <= 2) {
      return {
        x,
        y,
        z,
        w: 1,
        d: 1,
        h: 1,
        tex: { top: 'cobweb', left: 'cobweb', right: 'cobweb' },
        shape: 'sprite',
      };
    }
    return null;
  });
  // the bolted bed: red wool blanket, white wool pillow — clear of the wall
  box(cubes, 1, 3, 0, 2, 1, 1, 'red_wool', 'red_wool');
  box(cubes, 1, 2, 0, 1, 1, 1, 'white_wool', 'white_wool');
  // bell cord: a thin hanging chain from the beam, connecting to nothing
  for (const z of [1, 2]) {
    cubes.push({
      x: 2.39,
      y: 2.39,
      z,
      w: 0.22,
      d: 0.22,
      h: 1,
      tex: { top: 'iron_chain', left: 'iron_chain', right: 'iron_chain' },
    });
  }
  // through the hole: Roylot's room with the safe and the milk saucer
  box(cubes, 3, -1, 0, 1, 1, 1, 'dark_oak_planks', 'dark_oak_planks');
  box(cubes, 3, -1, 1, 1, 1, 1, 'iron_block', 'iron_trapdoor');
  box(cubes, 4, -1, 0, 1, 1, 1, 'dark_oak_planks', 'dark_oak_planks');
  // wall beam the cord hangs from
  box(cubes, 2, 2, 3, 1, 1, 1, 'dark_oak_log', 'dark_oak_log');
  return {
    id: 'stoke-in',
    cubes,
    ents: [],
    sky: ['#2a2118', '#4a3a28'],
    center: [3, 2, 0],
    zoom: 1.6,
    hotspots: [],
    bounds: [0, -1, 6, 5],
  };
}