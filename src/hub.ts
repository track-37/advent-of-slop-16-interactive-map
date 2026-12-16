// The hub: a plains Minecraft village with the stone manor of Stoke Moran on
// its hill, drawn as isometric voxel dioramas with the EXACT block textures
// pulled from the client jar (public/textures/). Clickable hotspots carry the
// story; ambient villagers, an iron golem and a cat keep the village alive.

import { box, boxFaces, GRASS, type Scene } from './scene';
import type { Cube } from './iso';
import { makeEnt, type Ent } from './chars';

const N = 20; // village grid is N x N tiles

function pathTile(out: Cube[], x: number, y: number): void {
  box(out, x, y, -1, 1, 1, 1, 'dirt_path_top', 'dirt_path_side');
}

function cottage(out: Cube[], x0: number, y0: number, doorSide: 'left' | 'right'): void {
  const W = 5;
  const D = 4;
  // cobble foundation + oak plank walls with log corners
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < D; y++) {
      const corner = (x === 0 || x === W - 1) && (y === 0 || y === D - 1);
      const edgeX = x === 0 || x === W - 1;
      const edgeY = y === 0 || y === D - 1;
      box(out, x0 + x, y0 + y, 0, 1, 1, 1, 'cobblestone', 'cobblestone');
      if (corner) {
        box(out, x0 + x, y0 + y, 1, 1, 1, 3, 'oak_log_top', 'oak_log');
      } else if (edgeX || edgeY) {
        // walls; door + windows on the facing side
        const isDoor =
          ((doorSide === 'left' && y === D - 1 && x === 2) ||
            (doorSide === 'right' && x === W - 1 && y === 1));
        const isWindow =
          ((doorSide === 'left' && y === D - 1 && (x === 1 || x === 3)) ||
            (doorSide === 'right' && x === W - 1 && (y === 2 || y === 3)));
        if (isDoor) {
          boxFaces(out, x0 + x, y0 + y, 1, 1, 1, 1, {
            top: 'oak_planks',
            left: doorSide === 'left' ? 'oak_door_bottom' : 'oak_planks',
            right: doorSide === 'right' ? 'oak_door_bottom' : 'oak_planks',
          });
          boxFaces(out, x0 + x, y0 + y, 2, 1, 1, 1, {
            top: 'oak_planks',
            left: doorSide === 'left' ? 'oak_door_top' : 'oak_planks',
            right: doorSide === 'right' ? 'oak_door_top' : 'oak_planks',
          });
        } else if (isWindow) {
          boxFaces(out, x0 + x, y0 + y, 1, 1, 1, 2, {
            top: 'oak_planks',
            left: doorSide === 'left' ? 'glass' : 'oak_planks',
            right: doorSide === 'right' ? 'glass' : 'oak_planks',
          });
        } else {
          box(out, x0 + x, y0 + y, 1, 1, 1, 3, 'oak_planks', 'oak_planks');
        }
      }
    }
  }
  // stepped plank roof
  box(out, x0, y0, 4, W, D, 1, 'oak_planks', 'oak_log');
  box(out, x0 + 1, y0 + 1, 5, W - 2, D - 2, 1, 'oak_planks', 'oak_log');
}

function lamp(out: Cube[], x: number, y: number): void {
  box(out, x, y, 0, 1, 1, 2, 'oak_log_top', 'oak_log');
  box(out, x, y, 2, 1, 1, 1, 'lantern', 'lantern');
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

function well(out: Cube[], x0: number, y0: number): void {
  for (let x = 0; x < 3; x++) {
    for (let y = 0; y < 3; y++) {
      if (x === 1 && y === 1) {
        box(out, x0 + x, y0 + y, 0, 1, 1, 1, 'water_still', 'water_still');
      } else {
        box(out, x0 + x, y0 + y, 0, 1, 1, 1, 'cobblestone', 'cobblestone');
      }
    }
  }
  box(out, x0, y0, 1, 1, 1, 2, 'oak_log_top', 'oak_log');
  box(out, x0 + 2, y0, 1, 1, 1, 2, 'oak_log_top', 'oak_log');
  box(out, x0, y0, 3, 3, 1, 1, 'oak_planks', 'oak_log');
}

export function manor(out: Cube[], x0in?: number, y0in?: number): void {
  const x0 = x0in ?? 13;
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
  // paths: a cross through the village and a lane up the hill
  for (let i = 0; i < N; i++) {
    pathTile(cubes, i, 9);
    pathTile(cubes, 9, i);
  }
  for (let i = 9; i < 15; i++) pathTile(cubes, i, 9 - Math.floor((i - 9) / 2));
  for (let i = 0; i < 5; i++) pathTile(cubes, 9 + i, 12);

  cottage(cubes, 2, 2, 'left'); // 221B — the detective's house
  cottage(cubes, 13, 12, 'left');
  cottage(cubes, 2, 14, 'right');
  cottage(cubes, 14, 5, 'left');
  well(cubes, 8, 8);
  farm(cubes, 3, 7);
  lamp(cubes, 8, 11);
  lamp(cubes, 11, 8);
  tree(cubes, 1, 10);
  tree(cubes, 17, 16);
  tree(cubes, 8, 17);
  manor(cubes);
  // hay bales by the farm, poppies at the manor gate
  box(cubes, 7, 12, 0, 1, 1, 1, 'hay_top', 'hay_side');
  box(cubes, 7, 13, 0, 1, 1, 1, 'hay_top', 'hay_side');
  box(cubes, 12, 8, 0, 1, 1, 1, 'poppy', 'poppy');
  box(cubes, 12, 10, 0, 1, 1, 1, 'dandelion', 'dandelion');

  const ents: Ent[] = [];
  const farmer = makeEnt('farmer', 9, 12, 'face_base', '#7a5c3e', '#5d452e', []);
  farmer.path = [
    [9, 12],
    [9, 9],
    [12, 9],
    [9, 9],
  ];
  farmer.wp = 0;
  farmer.speed = 1.6;
  const librarian = makeEnt('librarian', 5, 9, 'face_base', '#6b4a7c', '#4e3560', ['spectacles']);
  librarian.path = [
    [5, 9],
    [9, 9],
    [9, 6],
  ];
  librarian.wp = 0;
  librarian.speed = 1.4;
  const nitwit = makeEnt('nitwit', 15, 9, 'face_nitwit', '#4e6e34', '#3a5426', []);
  nitwit.path = [
    [15, 9],
    [11, 9],
    [11, 12],
  ];
  nitwit.wp = 0;
  nitwit.speed = 1.2;
  const golem = makeEnt('golem', 10, 10, 'face_base', '#d8d8d8', '#b4b4b4', [], 'golem');
  golem.scale = 1.15;
  const cat = makeEnt('cat', 10, 8, 'face_base', '#2b2b2b', '#2b2b2b', [], 'cat');
  cat.scale = 0.9;
  ents.push(farmer, librarian, nitwit, golem, cat);

  return {
    id: 'hub',
    cubes,
    ents,
    sky: ['#8cb9ff', '#cfe4ff'],
    center: [10, 10, 0],
    zoom: 0.8,
    bounds: [0, 0, N, N],
    hotspots: [
      {
        id: '221b',
        x: 4.5,
        y: 5.5,
        z: 4,
        label: 'No. 221B, Baker Lane',
        blurb:
          'The detective\'s house. A brass plate by the door, a violin case inside, and a deerstalker hat that has seen the Surrey moors.',
        scene: 'baker',
      },
      {
        id: 'stoke-moran',
        x: 16,
        y: 3.5,
        z: 8,
        label: 'Stoke Moran',
        blurb:
          'The Roylott house on its hill: stone, scaffolding nobody finishes, and a corner webbed over like a secret.',
        scene: 'stoke',
      },
      {
        id: 'well',
        x: 9.5,
        y: 9.5,
        z: 3,
        label: 'The village well',
        blurb:
          'Cold water, a cat on the rim, and the iron golem\'s favourite walking beat. Nothing happened here. Nothing ever does.',
      },
    ],
  };
}
