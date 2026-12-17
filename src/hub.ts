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

const N = 36; // village grid is N x N tiles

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
  // Canon shape from plains_lamp_1.nbt: a 2-tall oak fence post, a
  // stripped-oak-wood cap block on top, and wall torches on the four sides
  // of the cap (not a flame perched on it). The fence is thin, the cap a
  // full cube, and the torches sprite blocks in the cells beside the cap.
  box(out, x + 0.35, y + 0.35, 0, 0.3, 0.3, 2, 'oak_planks', 'oak_planks');
  box(out, x, y, 2, 1, 1, 1, 'stripped_oak_log_top', 'stripped_oak_log');
  for (const [tx, ty] of [
    [x, y + 1],
    [x + 1, y],
  ] as Array<[number, number]>) {
    out.push({
      x: tx,
      y: ty,
      z: 2,
      w: 1,
      d: 1,
      h: 1,
      tex: { top: 'torch', left: 'torch', right: 'torch' },
      shape: 'sprite',
    });
  }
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
      // crops are cross-plane sprites in Minecraft, not cubes
      if ((x + y) % 2 === 0) {
        out.push({
          x: x0 + x,
          y: y0 + y,
          z: 0,
          w: 1,
          d: 1,
          h: 1,
          tex: { top: 'wheat', left: 'wheat', right: 'wheat' },
          shape: 'sprite',
        });
      }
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
  // the village bell: a sprite (the bell_side texture is a gold bell on
  // transparent ground — as a cube it read as a gold box), hung from the
  // awning by an iron chain, exactly the way the bell block hangs from its
  // support in the game. It hangs in the FRONT-CENTRE cell, not the centre:
  // at the centre its billboard shares a screen column with the south-east
  // post, which is nearer, and the post hides the bell completely.
  out.push({
    x: x0 + 1.44,
    y: y0 + 2.44,
    z: 2,
    w: 0.12,
    d: 0.12,
    h: 1,
    tex: { top: 'iron_chain', left: 'iron_chain', right: 'iron_chain' },
  });
  out.push({
    x: x0 + 1,
    y: y0 + 2,
    z: 1,
    w: 1,
    d: 1,
    h: 1,
    tex: { top: 'bell_side', left: 'bell_side', right: 'bell_side' },
    shape: 'sprite',
  });
  // striped awning: three wool columns, white-yellow-white
  box(out, x0, y0, 3, 1, 3, 1, 'white_wool', 'white_wool');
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
  // walls: stone bricks, dark oak corners, mossy patches, iron door and
  // glass on the camera-facing edges. Every z-level of every wall cell is
  // filled — the old loop skipped whole levels around doors and windows and
  // left holes you could see the moors through.
  const W = 6;
  const D = 5;
  for (let z = 2; z <= 5; z++) {
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < D; y++) {
        const corner = (x === 0 || x === W - 1) && (y === 0 || y === D - 1);
        const edge = x === 0 || x === W - 1 || y === 0 || y === D - 1;
        if (!edge) continue;
        const frontX = x === W - 1;
        const frontY = y === D - 1;
        if (frontX && y === 2 && (z === 2 || z === 3)) {
          // the iron door of Stoke Moran
          boxFaces(out, x0 + x, y0 + y, z, 1, 1, 1, {
            top: 'stone_bricks',
            left: 'stone_bricks',
            right: z === 2 ? 'iron_door_bottom' : 'iron_door_top',
          });
          continue;
        }
        if (frontY && (x === 1 || x === 4) && (z === 3 || z === 4)) {
          boxFaces(out, x0 + x, y0 + y, z, 1, 1, 1, {
            top: 'stone_bricks',
            left: 'glass',
            right: 'stone_bricks',
          });
          continue;
        }
        const mossy = (x === 4 && y === 0) || (x === 0 && y === 3);
        const wall = mossy ? 'mossy_stone_bricks' : 'stone_bricks';
        if (corner) box(out, x0 + x, y0 + y, z, 1, 1, 1, 'dark_oak_log_top', 'dark_oak_log');
        else box(out, x0 + x, y0 + y, z, 1, 1, 1, wall, wall);
      }
    }
  }
  // dark oak stepped roof + the bell hanging in the gable
  box(out, x0 - 1, y0, 6, W + 2, D, 1, 'dark_oak_planks', 'dark_oak_log');
  box(out, x0, y0 + 1, 7, W, D - 2, 1, 'dark_oak_planks', 'dark_oak_log');
  // ...the bell in the gable, hung from the eave on a chain: a sprite, not
  // a gold cube. One cell east of centre so its billboard column clears the
  // two front windows.
  out.push({
    x: x0 + 3.44,
    y: y0 + D + 0.44,
    z: 6,
    w: 0.12,
    d: 0.12,
    h: 1,
    tex: { top: 'iron_chain', left: 'iron_chain', right: 'iron_chain' },
  });
  out.push({
    x: x0 + 3,
    y: y0 + D,
    z: 5,
    w: 1,
    d: 1,
    h: 1,
    tex: { top: 'bell_side', left: 'bell_side', right: 'bell_side' },
    shape: 'sprite',
  });
  // Roylot's "repairs": scaffolding against the EAST wall — the camera sees
  // the +x and +y faces, so repairs on the west wall were invisible.
  box(out, x0 + W, y0 + 1, 1, 1, 1, 4, 'scaffolding_side', 'scaffolding_side');
  box(out, x0 + W, y0 + 2, 1, 1, 1, 4, 'scaffolding_side', 'scaffolding_side');
  box(out, x0 + W, y0 + 1, 5, 1, 2, 1, 'scaffolding_top', 'scaffolding_top');
  // ...and a cobwebbed corner: the ventilator nobody mentions. Cobweb is a
  // sprite block, not a cube.
  out.push({
    x: x0 + W - 1,
    y: y0 + D - 1,
    z: 2,
    w: 1,
    d: 1,
    h: 1,
    tex: { top: 'cobweb', left: 'cobweb', right: 'cobweb' },
    shape: 'sprite',
  });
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
  // 3-wide dirt streets (canon straight_01): a spine north-south through the
  // meeting point, a cross east-west, and a doorstep path at the manor
  street(cubes, 18, 2, 32, 'y');
  street(cubes, 2, 18, 32, 'x');
  pathTile(cubes, 20, 4);
  pathTile(cubes, 20, 3);
  // houses in canon shapes, spaced so no roof sits behind another: small 7x7
  // single storey, medium 13x8 and big 7x11 two storeys, cobble walls and
  // log corners; doors on the faces the isometric camera can see
  house(cubes, 10, 10, { w: 7, d: 7, storeys: 1, corner: 'stripped_oak_log', door: 'right' }); // 221B
  house(cubes, 10, 21, { w: 7, d: 7, storeys: 1, corner: 'stripped_oak_log', door: 'right' });
  house(cubes, 21, 6, { w: 7, d: 7, storeys: 1, corner: 'stripped_oak_log', door: 'right' });
  house(cubes, 2, 26, { w: 13, d: 8, storeys: 2, corner: 'stripped_oak_log', door: 'bottom', gable: 'z' });
  house(cubes, 28, 20, { w: 7, d: 11, storeys: 2, corner: 'oak_log', door: 'right', gable: 'x' });
  meetingPoint(cubes, 16, 16);
  farm(cubes, 31, 8);
  // the pond at the south-west, hay by the farm, flowers at the manor gate
  for (let x = 4; x <= 6; x++) {
    for (let y = 31; y <= 33; y++) box(cubes, x, y, -1, 1, 1, 1, 'water_still', 'water_still');
  }
  box(cubes, 30, 11, 0, 1, 1, 1, 'hay_top', 'hay_side');
  box(cubes, 30, 12, 0, 1, 1, 1, 'hay_top', 'hay_side');
  // flowers are sprite blocks
  for (const [fx, fy, ftex] of [
    [13, 9, 'poppy'],
    [13, 7, 'dandelion'],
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
  lamp(cubes, 16, 9);
  lamp(cubes, 20, 9);
  lamp(cubes, 16, 20);
  lamp(cubes, 20, 20);
  tree(cubes, 2, 2);
  tree(cubes, 2, 20);
  tree(cubes, 34, 2);
  tree(cubes, 34, 33);
  tree(cubes, 22, 33);

  const ents: Ent[] = [];
  const farmer = makeEnt('farmer', 18, 24, 'face_base', '#7a5c3e', '#5d452e', []);
  farmer.path = [
    [18, 24],
    [18, 18],
    [18, 12],
    [18, 18],
  ];
  farmer.wp = 0;
  farmer.speed = 1.6;
  const librarian = makeEnt('librarian', 6, 18, 'face_base', '#6b4a7c', '#4e3560', ['spectacles']);
  librarian.path = [
    [6, 18],
    [12, 18],
    [16, 18],
    [12, 18],
  ];
  librarian.wp = 0;
  librarian.speed = 1.4;
  const nitwit = makeEnt('nitwit', 20, 20, 'face_base', '#4e6e34', '#3a5426', []);
  nitwit.path = [
    [20, 20],
    [24, 20],
    [24, 26],
    [20, 26],
  ];
  nitwit.wp = 0;
  nitwit.speed = 1.2;
  const golem = makeEnt('golem', 15, 18, 'face_base', '#d8d8d8', '#b4b4b4', [], 'golem');
  golem.scale = 1.15;
  const cat = makeEnt('cat', 19, 16, 'face_base', '#2b2b2b', '#2b2b2b', [], 'cat');
  cat.scale = 0.9;
  ents.push(farmer, librarian, nitwit, golem, cat);

  return {
    id: 'hub',
    cubes,
    ents,
    sky: ['#8cb9ff', '#cfe4ff'],
    center: [18, 17, 0],
    zoom: 0.8,
    bounds: [0, 0, N, N],
    hotspots: [
      {
        id: '221b',
        x: 13,
        y: 13,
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
        x: 17.5,
        y: 17.5,
        z: 3,
        label: 'The village bell',
        blurb:
          'The meeting point: a market stall, the village bell, and the iron golem’s favourite walking beat. Nothing happened here. Nothing ever does.',
      },
    ],
  };
}
