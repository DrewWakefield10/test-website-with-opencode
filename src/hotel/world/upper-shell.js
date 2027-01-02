import * as THREE from 'three';
import { mat } from '../materials.js';
import { box } from '../primitives.js';
import { wallX, wallZ, gableRoof, slatScreen, railing, floorSlab, frameX, frameZ, glassX } from '../architecture.js';
import { wallWindowX, wallWindowZ } from './shell.js';
import { FLOOR_H, PLAN } from '../layout.js';
import { ROOMS } from '../data.js';

const BASE = FLOOR_H;
const H = 3.15;
const TOP = BASE + H;

function windowForRoom(g, room) {
  const { x1, x2, z1, z2 } = room.rect;
  const y0 = BASE + 0.14;
  const y1 = BASE + 2.68;
  const yBase = BASE;
  if (room.door.x === -22.0) {
    // West rooms: glazing on the west wall.
    wallWindowZ(g, { x: x1, z1, z2, yBase, wallH: H, openZ1: z1 + 0.45, openZ2: z2 - 0.45, openY0: y0, openY1: y1, mullions: 3 });
    if (room.id === 'suite-aurelia') {
      wallWindowX(g, { z: z2, x1, x2, yBase, wallH: H, openX1: x1 + 2.4, openX2: x2 - 3.2, openY0: BASE + 0.55, openY1: y1, mullions: 2 });
    }
  } else if (room.door.axis === 'x') {
    // North rooms: sliding glass onto the gallery over the pool. Room 203's
    // glazed bay faces the courtyard only up to the shared wall with 301.
    const xEnd = room.id === 'standard-203' ? 17.2 : x2;
    wallWindowX(g, { z: z2, x1, x2: xEnd, yBase, wallH: H, openX1: x1 + 0.45, openX2: xEnd - 0.45, openY0: y0, openY1: y1, mullions: room.id === 'standard-203' ? 2 : 3 });
  } else {
    // East rooms: glazing on the west wall, plus the suite's southern corner.
    wallWindowZ(g, { x: x1, z1, z2, yBase, wallH: H, openZ1: z1 + 0.45, openZ2: z2 - 0.45, openY0: y0, openY1: y1, mullions: 3 });
    if (room.id === 'suite-azure') {
      wallWindowX(g, { z: z2, x1, x2, yBase, wallH: H, openX1: x1 + 0.9, openX2: x2 - 1.1, openY0: BASE + 0.25, openY1: y1, mullions: 3 });
    }
  }
}

function louverBandZ(g, x, z1, z2, y0) {
  const len = z2 - z1;
  box(0.1, 1.35, len, mat('dark'), x, y0 + 1.0, (z1 + z2) / 2, { parent: g, cast: false });
  frameZ(g, x + 0.02, z1, z2, y0 + 0.3, y0 + 1.7, { mullions: Math.round(len / 1.2), depth: 0.12, material: 'teakDark' });
}

function louverBandX(g, z, x1, x2, y0) {
  const len = x2 - x1;
  box(len, 1.35, 0.1, mat('dark'), (x1 + x2) / 2, y0 + 1.0, z, { parent: g, cast: false });
  frameX(g, x1, x2, y0 + 0.3, y0 + 1.7, z - 0.02, { mullions: Math.round(len / 1.2), depth: 0.12, material: 'teakDark' });
}

export function buildUpperShell(ctx) {
  const g = ctx.zone('exterior').group;

  /* Room window walls */
  for (const room of ROOMS) windowForRoom(g, room);

  /* Shared and outer solid walls of the upper room wings. They live in the
     always-visible exterior zone so wall visibility never toggles with the
     nearby-room culling in setView(). */
  for (const x of [-12.4, -3.4, 5.6, 14.6, 23.6]) {
    wallZ(g, x, -28, -22, BASE, H, { material: 'plasterWarm' });
  }
  wallX(g, -28, -30, -22.0, BASE, H, { material: 'plasterWarm' }); // west wing north end
  wallX(g, -22.4, -30, -22.0, BASE, H, { material: 'plasterWarm' }); // 304 | 402
  wallX(g, -22, 17.2, 27.5, BASE, H, { material: 'plasterWarm' }); // 203 | 301 shared wall + 301 north wall
  wallX(g, -13, 17.2, 27.5, BASE, H, { material: 'plasterWarm' }); // 301 | 204
  wallX(g, -5, 17.2, 27.5, BASE, H, { material: 'plasterWarm' }); // 204 | 401
  // East gallery southern end face (building edge)
  wallX(g, 9.5, 27.5, 30.3, BASE, H, { material: 'plasterWarm' });
  // West end of the north gallery
  wallZ(g, -22.0, -31.8, -28.0, BASE, H, { material: 'plasterWarm' });

  /* Corridor outer walls */
  wallX(g, -30.6, -22.0, 30.3, BASE, H, { material: 'plasterWarm', rx: 14 });
  wallZ(g, 30.3, -30.6, 9.5, BASE, H, { material: 'plasterWarm' });
  // Courtyard-facing corridor crease: strip above the room doors (z=-28) is hidden by roof.
  // Outer gallery louvres for silhouette detail.
  for (const [x1, x2] of [[-19.8, -16.4], [-14.6, -11.2], [-9.4, -6.0], [-4.2, -0.8], [1.0, 4.4], [6.2, 9.6], [11.4, 14.8], [16.6, 20.0], [21.8, 25.2], [25.6, 28.6]]) {
    louverBandX(g, -30.66, x1, x2, BASE + 0.45);
  }
  for (const [z1, z2] of [[-26.8, -23.6], [-22.0, -18.8], [-17.2, -14.0], [-12.4, -9.2], [-7.6, -4.4], [-2.8, 0.4], [1.8, 5.0], [5.8, 8.2]]) {
    louverBandZ(g, 30.36, z1, z2, BASE + 0.45);
  }

  /* Pitched roofs for the three upper wings */
  gableRoof(g, {
    x1: -30, x2: -22.0, z1: -28, z2: -17.2, eaveY: 6.9, ridgeY: 9.35,
    axis: 'z', overhang: 0.35, material: 'roof', rafterGap: 1.1, fill: true,
  });
  gableRoof(g, {
    x1: -22.0, x2: 30.3, z1: -31.8, z2: -22, eaveY: 6.9, ridgeY: 9.25,
    axis: 'x', overhang: 0.35, material: 'roof', rafterGap: 1.15, fill: true,
  });
  gableRoof(g, {
    x1: 17.2, x2: 30.3, z1: -22, z2: 9.5, eaveY: 6.9, ridgeY: 9.35,
    axis: 'z', overhang: 0.8, material: 'roof', rafterGap: 1.1, fill: true,
  });

  /* Balconies: north gallery facing the pool, east gallery facing the pool,
     and a private sunset balcony for Suite Aurelia. */
  // North run (stops clear of the west corridor and before room 301)
  floorSlab(g, -19.2, 16.35, -22.0, -21.15, BASE - 0.02, 'floorWood', { unit: 1.8 });
  box(35.55, 0.16, 0.9, mat('teakDark', 8, 0.6), -1.425, BASE - 0.13, -21.575, { parent: g, cast: true });
  railing(g, -19.2, -21.2, 16.35, -21.2, BASE, { h: 1.02, posts: 10, balusters: 92, material: 'teakDark' });
  // East run
  floorSlab(g, 16.35, 17.2, -22.0, 9.5, BASE - 0.02, 'floorWood', { unit: 1.8 });
  box(0.9, 0.16, 31.5, mat('teakDark', 0.6, 6), 16.775, BASE - 0.13, -6.25, { parent: g, cast: true });
  railing(g, 16.5, -22.0, 16.5, 9.5, BASE, { h: 1.02, posts: 9, balusters: 84, material: 'teakDark' });
  // West (Suite Aurelia) sunset balcony
  floorSlab(g, -30.85, -30.0, -22.4, -17.2, BASE - 0.02, 'floorWood', { unit: 1.6 });
  box(0.9, 0.16, 5.25, mat('teakDark', 0.6, 2), -30.425, BASE - 0.13, -19.8, { parent: g, cast: true });
  railing(g, -30.7, -22.4, -30.7, -17.2, BASE, { h: 1.0, posts: 3, balusters: 16, material: 'teakDark' });

  // Small timber awning strips over the balcony doors (visual shadow line)
  box(35.75, 0.09, 0.5, mat('teakDark', 9, 0.5), -1.425, BASE + 2.85, -21.85, { parent: g, cast: false });
  box(0.5, 0.09, 31.8, mat('teakDark', 0.5, 7), 16.95, BASE + 2.85, -6.25, { parent: g, cast: false });
}
