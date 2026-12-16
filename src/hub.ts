// The hub: a plains Minecraft village with the stone manor of Stoke Moran on
// its hill, drawn as isometric voxel dioramas with the EXACT block textures
// pulled from the client jar (public/textures/).
//
// House shapes follow the real generation templates decoded from the client
// jar (data/minecraft/structure/village/plains/houses/*.nbt, via
// /tmp/opencode/nbt16.py): 7x7 small house = cobblestone walls, stripped oak
// log corners, oak plank floor, stepped hip roof (y4 full, y5 inset, y6 3x3);
// medium/big houses are two storeys with gabled roofs. Streets are 3-wide
// dirt_path (streets/straight_01.nbt), and the plains meeting point is a
// fenced market stall with the village bell and a white/yellow wool awning
// (town_centers/plains_meeting_point_2.nbt).

import { box, boxFaces, GRASS, type Scene } from './scene';
import type { Cube } from './iso';
import { makeEnt, type Ent } from './chars';

const N = 26; // village grid is N x N tiles

type Side = 'left' | 'right' | 'top' | 'bottom';

interface HouseSpec {
  w: number;
  d: number;
  storeys: 1 | 2;
  corner: string; // stripped_oak_log for small houses, oak_log for big
  door: Side;
  gable?: 'x' | 'z'; // ridge direction for 2-storey roofs
}

/** One village house in the canon shape: cobble walls, log corners, plank
 *  floor, stepped roof. `x0,y0` is the min corner; walls sit at y=1..3. */
function house(out: Cube[], x0: number, y0: number, s: HouseSpec): void {
  const { w, d } = s;
  const wallTop = 3; // cobble storey height in the templates
  // foundation + plank floor
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < d; y++) {
      const edge = x === 0 || x === w - 1 || y === 0 || y === d - 1;
      box(out, x0 + x, y0 + y, -1, 1, 1, 1, edge ? 'cobblestone' : 'oak_planks', 'cobblestone');
    }
  }
  // walls. In isometric only the +x (right) and +y (left) edges face the
  // camera, so doors and windows live on those two edges only.
  const doorOnLeft = s.door === 'bottom'; // y === d-1 edge shows its +y face
  const doorOnRight = s.door === 'right'; // x === w-1 edge shows its +x face
  for (let z = 1; z <= wallTop; z++) {
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < d; y++) {
        const corner = (x === 0 || x === w - 1) && (y === 0 || y === d - 1);
        const edgeY = y === 0 || y === d - 1;
        const edgeX = x === 0 || x === w - 1;
        if (!corner && !edgeY && !edgeX) continue;
        const frontY = y === d - 1;
        const frontX = x === w - 1;
        const isDoorCell =
          z <= 2 &&
          ((doorOnLeft && frontY && x === Math.floor(w / 2)) ||
            (doorOnRight && frontX && y === Math.floor(d / 2)));
        const isWin =
          !isDoorCell &&
          z === 2 &&
          ((frontY && (x === 1 || x === w - 2)) || (frontX && (y === 1 || y === d - 2)));
        if (isDoorCell) {
          const dtex = z === 1 ? 'oak_door_bottom' : 'oak_door_top';
          boxFaces(out, x0 + x, y0 + y, z, 1, 1, 1, {
            top: 'cobblestone',
            left: doorOnLeft && frontY ? dtex : 'cobblestone',
            right: doorOnRight && frontX ? dtex : 'cobblestone',
          });
        } else if (isWin) {
          boxFaces(out, x0 + x, y0 + y, z, 1, 1, 1, {
            top: 'cobblestone',
            left: frontY ? 'glass' : 'cobblestone',
            right: frontX ? 'glass' : 'cobblestone',
          });
        } else {
          box(
            out,
            x0 + x,
            y0 + y,
            z,
            1,
            1,
            1,
            corner ? s.corner + '_top' : 'cobblestone',
            corner ? s.corner : 'cobblestone',
          );
        }
      }
    }
  }
  // second storey: plank walls with log corners, windows above
  if (s.storeys === 2) {
    for (let z = 4; z <= 6; z++) {
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < d; y++) {
          const corner = (x === 0 || x === w - 1) && (y === 0 || y === d - 1);
          const edgeX = x === 0 || x === w - 1;
          const edgeY = y === 0 || y === d - 1;
          if (!corner && !edgeX && !edgeY) continue;
          const frontY = y === d - 1;
          const frontX = x === w - 1;
          const isWin =
            !corner && z === 5 && ((frontY && (x === 1 || x === w - 2)) || (frontX && (y === 1 || y === d - 2)));
          boxFaces(out, x0 + x, y0 + y, z, 1, 1, 1, {
            top: corner ? 'oak_log_top' : 'oak_planks',
            left: corner ? 'oak_log' : frontY && isWin ? 'glass' : 'oak_planks',
            right: corner ? 'oak_log' : frontX && isWin ? 'glass' : 'oak_planks',
          });
        }
      }
    }
  }
  // roof: stepped. hip for 1 storey, gable for 2.
  const z0 = s.storeys === 1 ? 4 : 7;
  if (s.gable === undefined || s.storeys === 1) {
    let inset = 0;
    for (let z = z0; inset * 2 + 1 < Math.min(w, d); z++, inset++) {
      const ww = w - inset * 2;
      const dd = d - inset * 2;
      box(out, x0 + inset, y0 + inset, z, ww, dd, 1, 'oak_planks', 'oak_planks');
    }
  } else {
    // ridge along the gable axis: steps in the other one
    const stepAxis = s.gable === 'x' ? d : w;
    for (let k = 0; k * 2 < stepAxis; k++) {
      if (s.gable === 'x') {
        box(out, x0, y0 + k, z0 + k, w, Math.max(1, d - k * 2), 1, 'oak_planks', 'oak_planks');
      } else {
        box(out, x0 + k, y0, z0 + k, Math.max(1, w - k * 2), d, 1, 'oak_planks', 'oak_planks');
      }
      if (stepAxis - k * 2 <= 1) break;
    }
  }
}

function pathTile(out: Cube[], x: number, y: number): void {
  box(out, x, y, -1, 1, 1, 1, 'dirt_path_top', 'dirt_path_side');
}

/** 3-wide street, canon dirt_path (streets/straight_01.nbt). */
function street(out: Cube[], x0: number, y0: number, len: number, axis: 'x' | 'y'): void {
  for (let i = 0; i < len; i++) {
    for (let k = -1; k <= 1; k++) {
      if (axis === 'x') pathTile(out, x0 + i, y0 + k);
      else pathTile(out, x0 + k, y0 + i);
    }
  }
}

function lamp(out: Cube[], x: number, y: number): void {
  // canon lamp: a post with a torch flame on top (plains_lamp_1.nbt)
  box(out, x, y, 0, 1, 1, 2, 'oak_log_top', 'oak_log');
  box(out, x, y, 2, 1, 1, 1, 'torch', 'torch');
}

function tree(out: Cube[], x: number, y: number): void {
  box(out, x, y, 0, 1, 1, 3, 'oak_log_top', 'oak_log');
  box(out, x - 1, y - 1, 3, 3, 3, 2, 'leaves', 'leaves');
  box(out, x, y, 5, 1, 1, 1, 'leaves', 'leaves');
}

function farm(out: Cube[], x0: number, y0: number): void {
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 3; y++) {
      box(out, x0 + x, y0 + y, -1, 1, 1, 1, 'farmland', 'dirt');
      if ((x + y) % 2 === 0) box(out, x0 + x, y0 + y, 0, 1, 1, 1, 'wheat', 'wheat');
    }
  }
}

/** The plains meeting point: market stall, fence ring, village bell, wool
 *  awning (town_centers/plains_meeting_point_2.nbt). */
function meetingPoint(out: Cube[], x0: number, y0: number): void {
  for (let x = 0; x < 3; x++) {
    for (let y = 0; y < 3; y++) pathTile(out, x0 + x, y0 + y);
  }
  // four posts, tall enough to carry the awning
  box(out, x0, y0, 0, 1, 1, 3, 'oak_log_top', 'oak_log');
  box(out, x0 + 2, y0, 0, 1, 1, 3, 'oak_log_top', 'oak_log');
  box(out, x0, y0 + 2, 0, 1, 1, 3, 'oak_log_top', 'oak_log');
  box(out, x0 + 2, y0 + 2, 0, 1, 1, 3, 'oak_log_top', 'oak_log');
  // the bell, hanging centre
  box(out, x0 + 1, y0 + 1, 1, 1, 1, 1, 'bell_top', 'bell_side');
  // striped awning: white and yellow wool over oak slabs
  box(out, x0, y0, 3, 3, 3, 1, 'white_wool', 'white_wool');
  box(out, x0 + 1, y0, 3, 1, 3, 1, 'white_wool', 'yellow_wool');
  box(out, x0 + 2, y0, 3, 1, 3, 1, 'white_wool', 'white_wool');
}

export function manor(out: Cube[], x0in?: number, y0in?: number): void {
  const x0 = x0in ?? 15;
  const y0 = y0in ?? 1;
  // hill: stone plateau stepping up from the grass
  box(out, x0 - 2, y0 - 1, -1, 10, 9, 1, 'grass_top', 'grass_side');
  box(out, x0 - 1, y0, 0, 8, 7, 1, 'stone_bricks', 'stone_bricks');
  box(out, x0, y0 + 1, 1, 6, 5, 1, 'stone_bricks', 'stone_bricks');
  // walls: stone bricks, dark oak corners, mossy patches
  const W = 6;
  const D = 5;
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < D; y++) {
      const corner = (x === 0 || x === W - 1) && (y === 0 || y === D - 1);
      const edge = x === 0 || x === W - 1 || y === 0 || y === D - 1;
      if (!edge) continue;
      const mossy = (x === 4 && y === 0) || (x === 0 && y === 3);
      const wall = mossy ? 'mossy_stone_bricks' : 'stone_bricks';
      if (corner) {
        box(out, x0 + x, y0 + y, 2, 1, 1, 4, 'dark_oak_log_top', 'dark_oak_log');
      } else if (x === W - 1 && y === 2) {
        // the iron door of Stoke Moran
        boxFaces(out, x0 + x, y0 + y, 2, 1, 1, 2, {
          top: 'stone_bricks',
          left: 'iron_door_bottom',
          right: 'stone_bricks',
        });
        boxFaces(out, x0 + x, y0 + y, 4, 1, 1, 1, {
          top: 'stone_bricks',
          left: 'iron_door_top',
          right: 'stone_bricks',
        });
      } else if (y === D - 1 && (x === 1 || x === 4)) {
        box(out, x0 + x, y0 + y, 3, 1, 1, 2, 'glass', 'glass');
      } else {
        box(out, x0 + x, y0 + y, 2, 1, 1, 4, wall, wall);
      }
    }
  }
  // dark oak stepped roof + a bell in the gable
  box(out, x0 - 1, y0, 6, W + 2, D, 1, 'dark_oak_planks', 'dark_oak_log');
  box(out, x0, y0 + 1, 7, W, D - 2, 1, 'dark_oak_planks', 'dark_oak_log');
  box(out, x0 + 2, y0 + 2, 8, 2, 1, 1, 'bell_side', 'bell_side');
  // Roylot's "repairs": scaffolding against the west wall...
  box(out, x0 - 1, y0 + 1, 2, 1, 1, 4, 'scaffolding_side', 'scaffolding_side');
  box(out, x0 - 1, y0 + 2, 2, 1, 1, 4, 'scaffolding_side', 'scaffolding_side');
  box(out, x0 - 1, y0 + 1, 6, 1, 2, 1, 'scaffolding_top', 'scaffolding_top');
  // ...and a cobwebbed corner: the ventilator nobody mentions
  box(out, x0 + W - 1, y0 + D - 1, 2, 1, 1, 1, 'cobweb', 'cobweb');
}

export function buildHub(): Scene {
  const cubes: Cube[] = [];
  // grass ground
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      box(cubes, x, y, -1, 1, 1, 1, GRASS.top, GRASS.left);
    }
  }
  // the manor first, so the lane can be laid over its hill afterwards
  manor(cubes);
  // 3-wide dirt streets (canon straight_01): a spine through the meeting
  // point, a west arm, and the lane up to Stoke Moran's iron door
  street(cubes, 11, 0, 14, 'y');
  street(cubes, 0, 12, 10, 'x');
  street(cubes, 18, 4, 7, 'y');
  pathTile(cubes, 19, 3);
  pathTile(cubes, 20, 3);
  // houses in canon shapes: small 7x7 single storey, medium 13x8 and big
  // 7x11 two storeys, all cobble-walled with log corners
  house(cubes, 2, 2, { w: 7, d: 7, storeys: 1, corner: 'stripped_oak_log', door: 'bottom' }); // 221B
  house(cubes, 0, 15, { w: 13, d: 8, storeys: 2, corner: 'stripped_oak_log', door: 'bottom', gable: 'z' });
  house(cubes, 14, 11, { w: 7, d: 11, storeys: 2, corner: 'oak_log', door: 'right', gable: 'x' });
  meetingPoint(cubes, 10, 4);
  farm(cubes, 14, 22);
  lamp(cubes, 9, 9);
  lamp(cubes, 13, 9);
  lamp(cubes, 9, 14);
  tree(cubes, 1, 10);
  tree(cubes, 22, 10);
  tree(cubes, 22, 20);
  // hay bales by the farm, flowers at the manor gate
  box(cubes, 8, 14, 0, 1, 1, 1, 'hay_top', 'hay_side');
  box(cubes, 9, 14, 0, 1, 1, 1, 'hay_top', 'hay_side');
  box(cubes, 13, 9, 0, 1, 1, 1, 'poppy', 'poppy');
  box(cubes, 13, 7, 0, 1, 1, 1, 'dandelion', 'dandelion');

  const ents: Ent[] = [];
  const farmer = makeEnt('farmer', 11, 12, 'face_base', '#7a5c3e', '#5d452e', []);
  farmer.path = [
    [11, 12],
    [11, 10],
    [12, 10],
    [11, 10],
  ];
  farmer.wp = 0;
  farmer.speed = 1.6;
  const librarian = makeEnt('librarian', 6, 12, 'face_base', '#6b4a7c', '#4e3560', ['spectacles']);
  librarian.path = [
    [6, 12],
    [2, 12],
    [2, 11],
  ];
  librarian.wp = 0;
  librarian.speed = 1.4;
  const nitwit = makeEnt('nitwit', 12, 12, 'face_base', '#4e6e34', '#3a5426', []);
  nitwit.path = [
    [12, 12],
    [13, 12],
    [13, 14],
    [12, 14],
  ];
  nitwit.wp = 0;
  nitwit.speed = 1.2;
  const golem = makeEnt('golem', 13, 13, 'face_base', '#d8d8d8', '#b4b4b4', [], 'golem');
  golem.scale = 1.15;
  const cat = makeEnt('cat', 13, 11, 'face_base', '#2b2b2b', '#2b2b2b', [], 'cat');
  cat.scale = 0.9;
  ents.push(farmer, librarian, nitwit, golem, cat);

  return {
    id: 'hub',
    cubes,
    ents,
    sky: ['#8cb9ff', '#cfe4ff'],
    center: [12, 11, 0],
    zoom: 0.8,
    bounds: [0, 0, N, N],
    hotspots: [
      {
        id: '221b',
        x: 5,
        y: 8.5,
        z: 4,
        label: 'No. 221B, Baker Lane',
        blurb:
          "The detective's house. A brass plate by the door, a violin case inside, and a deerstalker hat that has seen the Surrey moors.",
        scene: 'baker',
      },
      {
        id: 'stoke-moran',
        x: 18,
        y: 3.5,
        z: 8,
        label: 'Stoke Moran',
        blurb:
          'The Roylott house on its hill: stone, scaffolding nobody finishes, and a corner webbed over like a secret.',
        scene: 'stoke',
      },
      {
        id: 'well',
        x: 11.5,
        y: 5.5,
        z: 3,
        label: 'The village bell',
        blurb:
          'The meeting point: a market stall, the village bell, and the iron golem’s favourite walking beat. Nothing happened here. Nothing ever does.',
      },
    ],
  };
}
