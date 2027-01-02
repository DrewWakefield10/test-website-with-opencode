import * as THREE from 'three';
import { mat } from '../materials.js';
import { box, planeXZ, planeY, cyl, contactShadow, group } from '../primitives.js';
import { wallX, wallZ, floorSlab, ceiling } from '../architecture.js';
import { bed, bench, nightstand, tableLamp, desk, armchair, sofa, coffeeTable, drumStool, rug, potPlant, pendantDome, wallSconce } from '../props.js';
import { daybed, diningSet, umbrella } from '../outdoor.js';
import { FLOOR_H } from '../layout.js';
import { ROOMS, ROOM_TYPES } from '../data.js';

const BASE = FLOOR_H;
const RH = 3.15;       // structural wall height above the floor slab
const CH = 2.96;       // ceiling height above the floor slab

function addC(ctx, x1, x2, z1, z2, tag) {
  ctx.addCollider(1, { x1, x2, z1, z2, tag });
}

function curtainsOnXWall(g, x, zA, zB, inward) {
  const px = x + inward * 0.15;
  const cm = mat('linen', 0.5, 2.2);
  for (const z of [zA, zB]) {
    box(0.09, 2.55, 0.42, cm, px, BASE + 1.34, z, { parent: g, cast: false });
    box(0.11, 0.1, 0.44, mat('linenSand', 0.5, 0.3), px, BASE + 2.1, z, { parent: g, cast: false });
  }
  cyl(0.018, 0.018, Math.abs(zB - zA) + 0.7, mat('brassDark', 0.2, 1), px, BASE + 2.64, (zA + zB) / 2, { parent: g, rx: Math.PI / 2, seg: 8, cast: false });
}

function curtainsOnZWall(g, z, xA, xB, inward) {
  const pz = z + inward * 0.15;
  const cm = mat('linen', 2.2, 0.5);
  for (const x of [xA, xB]) {
    box(0.42, 2.55, 0.09, cm, x, BASE + 1.34, pz, { parent: g, cast: false });
    box(0.44, 0.1, 0.11, mat('linenSand', 0.3, 0.5), x, BASE + 2.1, pz, { parent: g, cast: false });
  }
  cyl(0.018, 0.018, Math.abs(xB - xA) + 0.7, mat('brassDark', 0.2, 1), (xA + xB) / 2, BASE + 2.64, pz, { parent: g, rz: Math.PI / 2, seg: 8, cast: false });
}

function bathtub(parent, x, z, ry = 0) {
  const g = group(parent, x, BASE, z, ry);
  g.scale.set(1.28, 1, 0.82);
  cyl(0.86, 0.68, 0.62, mat('white'), 0, 0.31, 0, { parent: g, seg: 28 });
  cyl(0.8, 0.8, 0.05, mat('ceramicDark'), 0, 0.6, 0, { parent: g, seg: 28, cast: false });
  cyl(0.72, 0.72, 0.03, mat('water', 1, 1), 0, 0.62, 0, { parent: g, seg: 26, cast: false });
  // Chrome floor-mounted filler + hand shower
  const h = group(parent, x - 1.28, BASE, z + 0.55, ry);
  cyl(0.022, 0.028, 0.92, mat('chrome', 1, 1), 0, 0.46, 0, { parent: h, seg: 10 });
  cyl(0.02, 0.02, 0.34, mat('chrome', 1, 1), 0.02, 0.93, 0.16, { parent: h, rx: Math.PI / 2, seg: 8 });
  cyl(0.03, 0.03, 0.14, mat('chrome', 1, 1), 0.02, 0.86, 0.34, { parent: h, rx: 0.5, seg: 8 });
  return g;
}

function addTubCollider(ctx, x, z, ry = 0) {
  const turned = Math.abs(Math.sin(ry)) > 0.7;
  const hx = turned ? 0.70 : 1.08;
  const hz = turned ? 1.08 : 0.70;
  addC(ctx, x - hx, x + hx, z - hz, z + hz, 'tub');
}

/* Interior bathroom partitions: tile-coloured plaster walls with a simple
   cased opening. Only the solid wall segments block movement; the doorway
   header is visual. */
const BATH_T = 0.1;
const BATH_DOOR_H = 2.1;

function bathSolidX(ctx, g, z, x1, x2) {
  if (x2 - x1 < 0.03) return;
  wallX(g, z, x1, x2, BASE, CH, { thick: BATH_T, material: 'plasterWarm' });
  addC(ctx, x1, x2, z - BATH_T / 2, z + BATH_T / 2, 'wall');
}
function bathSolidZ(ctx, g, x, z1, z2) {
  if (z2 - z1 < 0.03) return;
  wallZ(g, x, z1, z2, BASE, CH, { thick: BATH_T, material: 'plasterWarm' });
  addC(ctx, x - BATH_T / 2, x + BATH_T / 2, z1, z2, 'wall');
}
function bathWallX(ctx, g, z, x1, x2, door) {
  if (!door) { bathSolidX(ctx, g, z, x1, x2); return; }
  bathSolidX(ctx, g, z, x1, door.x1);
  bathSolidX(ctx, g, z, door.x2, x2);
  wallX(g, z, door.x1, door.x2, BASE + BATH_DOOR_H, CH - BATH_DOOR_H, { thick: BATH_T, material: 'plasterWarm' });
}
function bathWallZ(ctx, g, x, z1, z2, door) {
  if (!door) { bathSolidZ(ctx, g, x, z1, z2); return; }
  bathSolidZ(ctx, g, x, z1, door.z1);
  bathSolidZ(ctx, g, x, door.z2, z2);
  wallZ(g, x, door.z1, door.z2, BASE + BATH_DOOR_H, CH - BATH_DOOR_H, { thick: BATH_T, material: 'plasterWarm' });
}


function bathDoorX(ctx, g, room, z, door, hinge = -1) {
  const { x1, x2 } = door;
  const w = x2 - x1;
  const trim = mat('teakDark', 1, 1);
  box(0.07, BATH_DOOR_H, 0.18, trim, x1 - 0.035, BASE + BATH_DOOR_H / 2, z, { parent: g, cast: false });
  box(0.07, BATH_DOOR_H, 0.18, trim, x2 + 0.035, BASE + BATH_DOOR_H / 2, z, { parent: g, cast: false });
  box(w + 0.14, 0.08, 0.2, trim, (x1 + x2) / 2, BASE + BATH_DOOR_H + 0.04, z, { parent: g, cast: false });
  ctx.door({
    id: `bath-${room.id}`, floor: 1, kind: 'bath', x: (x1 + x2) / 2, z,
    width: w, height: BATH_DOOR_H, axis: 'x', hinge, swing: 1,
    yBase: BASE, zoneName: room.id,
  });
}

function roomShell(ctx, room, g, primaryWindow, extraWindow) {
  const { x1, x2, z1, z2 } = room.rect;
  floorSlab(g, x1, x2, z1, z2, BASE + 0.004, 'floorWood', { unit: 2.1, thickness: 0.16 });
  ceiling(g, x1, x2, z1, z2, BASE + CH, 'plasterWarm', { unit: 2.8 });
  // Perimeter shadow gap / cornice in teak
  box(x2 - x1 - 0.3, 0.08, 0.06, mat('teakDark', 4, 0.3), (x1 + x2) / 2, BASE + CH - 0.13, z2 - 0.14, { parent: g, cast: false });

  const { door } = room;
  // Perimeter walls are owned by the always-visible exterior zone (window
  // walls and shared partitions) and the corridor zone (door walls), so they
  // do not flicker when this room's zone is culled.

  // The room door (hinged panel, auto-opens)
  ctx.door({
    id: 'room-' + room.id, floor: 1, kind: 'room', x: door.x, z: door.z, width: 1.1, height: 2.25,
    axis: door.axis, hinge: door.hinge, swing: door.swing, yBase: BASE, roomId: room.id,
  });
}

/* ------------------------------- North row ------------------------------- */
function furnishNorth(ctx, room, g) {
  const { x1, x2, z1, z2 } = room.rect;
  const type = room.type;
  const isDeluxe = type === 'deluxe';
  const bedW = 1.85;
  const bedX = x1 + 0.24 + 1.08;
  const bedZ = z1 + 2.85;
  rug(g, (x1 + x2) / 2 + 0.4, BASE + 0.012, bedZ + 0.1, isDeluxe ? 4.4 : 4.0, 3.6);
  bed(g, bedX, BASE, bedZ, Math.PI / 2, { w: bedW, detail: isDeluxe ? 'weave' : 'slat', throwMat: isDeluxe ? 'linenSand' : 'linenWhite' });
  addC(ctx, x1 + 0.1, bedX + 1.12, bedZ - 1.06, bedZ + 1.06, 'bed');
  // Nightstands + lamps on the window side of the bed head? They sit either side (north/south)
  for (const s of [-1, 1]) {
    nightstand(g, x1 + 0.4, BASE, bedZ + s * 1.36, Math.PI / 2);
    tableLamp(g, x1 + 0.4, BASE + 0.52, bedZ + s * 1.36, { scale: 0.92, base: s < 0 ? 'ceramicDark' : 'ceramicSage' });
    addC(ctx, x1 + 0.1, x1 + 0.72, bedZ + s * 1.36 - 0.26, bedZ + s * 1.36 + 0.26, 'nightstand');
  }
  bench(g, bedX + 1.08 + 0.36, BASE, bedZ, Math.PI / 2, { w: 1.5 });
  addC(ctx, bedX + 1.14, bedX + 1.66, bedZ - 0.8, bedZ + 0.8, 'bench');

  // Curtains along the south glazing
  curtainsOnZWall(g, z2, x1 + 0.62, x2 - 0.62, -1);
  // Corner planting
  potPlant(g, x1 + 0.62, BASE, z2 - 0.62, { kind: 'monstera', scale: 1.0, pot: 'stone', potR: 0.3, potH: 0.5 });
  addC(ctx, x1 + 0.24, x1 + 1.0, z2 - 1.0, z2 - 0.24, 'planter');

  if (isDeluxe) {
    daybed(g, x1 + 2.55, z2 - 0.72, 0, { w: 1.9, d: 0.95, y: BASE, fabric: 'linenSand' });
    addC(ctx, x1 + 1.5, x1 + 3.6, z2 - 1.24, z2 - 0.2, 'daybed');
    desk(g, x2 - 0.5, BASE, z1 + 1.6, -Math.PI / 2, { w: 1.25, d: 0.5 });
    tableLamp(g, x2 - 0.32, BASE + 0.8, z1 + 1.25, { scale: 0.78, base: 'brass' });
    addC(ctx, x2 - 0.95, x2 - 0.12, z1 + 0.82, z1 + 2.02, 'desk');
    bathtub(g, x2 - 1.45, z2 - 1.0, 0);
    addTubCollider(ctx, x2 - 1.45, z2 - 1.0);
    const bx = x2 - 2.85, bz = z2 - 2.85;
    const bdoor = { x1: bx + 0.45, x2: bx + 1.35 };
    bathWallZ(ctx, g, bx, bz, z2);
    bathWallX(ctx, g, bz, bx, x2, bdoor);
    bathDoorX(ctx, g, room, bz, bdoor);
  } else {
    armchair(g, x1 + 2.55, BASE, z2 - 0.86, Math.PI, { fabric: 'jute', accent: 'linenSand' });
    addC(ctx, x1 + 2.05, x1 + 3.05, z2 - 1.34, z2 - 0.36, 'chair');
    drumStool(g, x1 + 3.5, BASE, z2 - 0.82, { r: 0.21, h: 0.42 });
    tableLamp(g, x1 + 3.5, BASE + 0.42, z2 - 0.82, { scale: 0.75, base: 'ceramicSage' });
    addC(ctx, x1 + 3.24, x1 + 3.76, z2 - 1.08, z2 - 0.56, 'table');
    desk(g, x2 - 0.5, BASE, z2 - 2.15, -Math.PI / 2, { w: 1.3, d: 0.5 });
    tableLamp(g, x2 - 0.32, BASE + 0.8, z2 - 2.5, { scale: 0.78, base: 'ceramicDark' });
    addC(ctx, x2 - 0.95, x2 - 0.12, z2 - 2.82, z2 - 1.48, 'desk');
  }
  // Wall sconces flanking where the headboard meets the west wall? Subtle pair on the door wall.
  wallSconce(g, (room.door.x + 1.45), BASE + 1.92, z1 + 0.13, 0, { scale: 0.85 });
  wallSconce(g, (room.door.x - 1.45), BASE + 1.92, z1 + 0.13, 0, { scale: 0.85 });
}

/* ------------------------------- West rooms ------------------------------- */
function furnishWest(ctx, room, g) {
  const { x1, x2, z1, z2 } = room.rect;
  const isSuite = room.type === 'suite';
  if (!isSuite) {
    // Deluxe 304: bed against the north wall, daybed by the west window and
    // an enclosed soaking tub in the south-east corner.
    const bedX = x1 + 3.7, bedZ = z1 + 0.24 + 1.08;
    rug(g, bedX + 0.1, BASE + 0.012, bedZ + 0.9, 4.4, 3.6);
    bed(g, bedX, BASE, bedZ, 0, { w: 1.85, detail: 'weave', throwMat: 'linenSand' });
    addC(ctx, bedX - 1.04, bedX + 1.04, z1 + 0.1, bedZ + 1.14, 'bed');
    for (const s of [-1, 1]) {
      nightstand(g, bedX + s * 1.33, BASE, z1 + 0.42, 0);
      tableLamp(g, bedX + s * 1.33, BASE + 0.52, z1 + 0.42, { scale: 0.92, base: s < 0 ? 'ceramicSage' : 'ceramicDark' });
      addC(ctx, bedX + s * 1.33 - 0.27, bedX + s * 1.33 + 0.27, z1 + 0.12, z1 + 0.7, 'nightstand');
    }
    bench(g, bedX, BASE, bedZ + 1.08 + 0.34, 0, { w: 1.5 });
    addC(ctx, bedX - 0.78, bedX + 0.78, bedZ + 1.12, bedZ + 1.62, 'bench');
    // Daybed along the west window
    daybed(g, x1 + 1.0, z2 - 2.25, Math.PI / 2, { w: 1.85, d: 0.92, y: BASE, fabric: 'linenSand' });
    addC(ctx, x1 + 0.52, x1 + 1.48, z2 - 3.28, z2 - 1.22, 'daybed');
    // Bathroom enclosure in the south-east corner
    const bx = x2 - 2.7, bz = z2 - 2.65;
    const bdoor = { x1: bx + 0.45, x2: bx + 1.35 };
    bathWallZ(ctx, g, bx, bz, z2);
    bathWallX(ctx, g, bz, bx, x2, bdoor);
    bathDoorX(ctx, g, room, bz, bdoor);
    bathtub(g, x2 - 1.4, z2 - 1.05, 0);
    addTubCollider(ctx, x2 - 1.4, z2 - 1.05);
    // Writing desk against the south wall, west of the bathroom
    const deskX = x2 - 4.1;
    desk(g, deskX, BASE, z2 - 0.5, Math.PI, { w: 1.35, d: 0.5 });
    tableLamp(g, deskX - 0.55, BASE + 0.8, z2 - 0.34, { scale: 0.78, base: 'brass' });
    addC(ctx, deskX - 0.75, deskX + 0.75, z2 - 0.82, z2 - 0.12, 'desk');
    potPlant(g, x1 + 0.75, BASE, z1 + 0.75, { kind: 'monstera', scale: 1.0, pot: 'stone', potR: 0.3, potH: 0.5 });
    addC(ctx, x1 + 0.4, x1 + 1.1, z1 + 0.4, z1 + 1.1, 'planter');
    curtainsOnXWall(g, x1, z1 + 0.62, z2 - 0.62, 1);
    wallSconce(g, x2 - 0.13, BASE + 1.92, z1 + 1.5, -Math.PI / 2, { scale: 0.85 });
    wallSconce(g, x2 - 0.13, BASE + 1.92, z1 + 3.9, -Math.PI / 2, { scale: 0.85 });
    return;
  }

  // Suite Aurelia: sleeping area north-west, living room south-west,
  // enclosed bathroom in the south-east corner and an open walkway between.
  const bedX = x1 + 2.5, bedZ = z1 + 0.24 + 1.08;
  rug(g, x1 + 2.45, BASE + 0.012, z2 - 1.8, 4.3, 3.1);
  bed(g, bedX, BASE, bedZ, 0, { w: 1.9, detail: 'weave', throwMat: 'linenSand', head: 1.5 });
  addC(ctx, bedX - 1.07, bedX + 1.07, z1 + 0.1, bedZ + 1.14, 'bed');
  for (const s of [-1, 1]) {
    nightstand(g, bedX + s * 1.36, BASE, z1 + 0.42, 0);
    tableLamp(g, bedX + s * 1.36, BASE + 0.52, z1 + 0.42, { scale: 0.92, base: s < 0 ? 'ceramicSage' : 'ceramicDark' });
    addC(ctx, bedX + s * 1.36 - 0.27, bedX + s * 1.36 + 0.27, z1 + 0.12, z1 + 0.7, 'nightstand');
  }
  // Living room: sofa under the south window, coffee table and an armchair
  // beside the west glazing.
  const sofaX = x1 + 2.4, sofaZ = z2 - 0.75;
  sofa(g, sofaX, BASE, sofaZ, Math.PI, { w: 2.3, fabric: 'linen', accent: 'linenSand' });
  addC(ctx, sofaX - 1.15, sofaX + 1.15, sofaZ - 0.48, sofaZ + 0.48, 'sofa');
  const tableX = x1 + 2.45, tableZ = z2 - 1.85;
  coffeeTable(g, tableX, BASE, tableZ, { r: 0.42 });
  addC(ctx, tableX - 0.42, tableX + 0.42, tableZ - 0.42, tableZ + 0.42, 'table');
  const chairX = x1 + 0.9, chairZ = z2 - 1.95;
  armchair(g, chairX, BASE, chairZ, Math.PI / 2, { fabric: 'jute', accent: 'linenSand' });
  addC(ctx, chairX - 0.45, chairX + 0.45, chairZ - 0.45, chairZ + 0.45, 'chair');
  // Bathroom enclosure in the south-east corner, with a door opening outward
  // into the room so the compact interior stays clear.
  const bx = x2 - 3.1, bz = z2 - 2.55;
  const bdoor = { x1: bx + 0.75, x2: bx + 1.65 };
  bathWallZ(ctx, g, bx, bz, z2);
  bathWallX(ctx, g, bz, bx, x2, bdoor);
  bathDoorX(ctx, g, room, bz, bdoor);
  bathtub(g, bx + 1.7, z2 - 1.05, 0);
  addTubCollider(ctx, bx + 1.7, z2 - 1.05);
  // Slim console on the east wall north of the entry door
  const wallFaceX = x2 - 0.1, conZ = z1 + 0.9;
  const conBaseX = wallFaceX - 0.19, conTopX = wallFaceX - 0.22;
  box(0.38, 0.82, 1.3, mat('teak', 0.5, 1.3), conBaseX, BASE + 0.41, conZ, { parent: g });
  box(0.44, 0.05, 1.4, mat('teakDark', 0.5, 1.3), conTopX, BASE + 0.845, conZ, { parent: g });
  tableLamp(g, conTopX, BASE + 0.87, z1 + 0.55, { scale: 0.78, base: 'ceramicSage' });
  cyl(0.1, 0.085, 0.22, mat('ceramic'), conTopX, BASE + 0.98, z1 + 1.2, { parent: g, seg: 16 });
  addC(ctx, wallFaceX - 0.46, wallFaceX, conZ - 0.74, conZ + 0.74, 'console');
  potPlant(g, x1 + 0.52, BASE, z2 - 0.52, { kind: 'tallPalm', scale: 0.82, pot: 'stone', potR: 0.29, potH: 0.5 });
  addC(ctx, x1 + 0.15, x1 + 0.9, z2 - 0.9, z2 - 0.15, 'planter');
  curtainsOnXWall(g, x1, z1 + 0.62, z2 - 0.62, 1);
  curtainsOnZWall(g, z2, x1 + 2.62, x2 - 3.48, -1);
  wallSconce(g, x2 - 0.13, BASE + 1.94, z2 - 1.5, -Math.PI / 2, { scale: 0.9 });
  // Sunset balcony daybed (outside the west glazing, within the room zone)
  daybed(g, x1 - 0.44, z2 - 2.7, Math.PI / 2, { w: 1.85, d: 0.8, y: BASE - 0.02, fabric: 'linenWhite' });
  potPlant(g, x1 - 0.38, BASE - 0.02, z2 - 0.6, { kind: 'flower', scale: 0.75, pot: 'terracotta', potR: 0.24, potH: 0.38 });
  // Pendant over the living area
  pendantDome(g, x1 + 2.5, BASE + CH, z2 - 1.8, { r: 0.26, drop: 0.62, h: 0.3 });
}

/* ------------------------------- East rooms ------------------------------- */
function furnishEast(ctx, room, g) {
  const { x1, x2, z1, z2 } = room.rect;
  const type = room.type;
  const isSuite = type === 'suite';
  if (!isSuite) {
    const isDeluxe = type === 'deluxe';
    const bedX = x1 + 2.75, bedZ = z1 + 0.24 + 1.08;
    rug(g, bedX + 0.9, BASE + 0.012, (z1 + z2) / 2 + 1.2, isDeluxe ? 4.4 : 4.0, 3.8);
    bed(g, bedX, BASE, bedZ, 0, { w: 1.85, detail: isDeluxe ? 'weave' : 'slat', throwMat: isDeluxe ? 'linenSand' : 'linenWhite' });
    addC(ctx, bedX - 1.04, bedX + 1.04, z1 + 0.1, bedZ + 1.14, 'bed');
    for (const s of [-1, 1]) {
      nightstand(g, bedX + s * 1.33, BASE, z1 + 0.42, 0);
      tableLamp(g, bedX + s * 1.33, BASE + 0.52, z1 + 0.42, { scale: 0.92, base: s < 0 ? 'ceramicSage' : 'ceramicDark' });
      addC(ctx, bedX + s * 1.33 - 0.27, bedX + s * 1.33 + 0.27, z1 + 0.12, z1 + 0.7, 'nightstand');
    }
    bench(g, bedX, BASE, bedZ + 1.08 + 0.34, 0, { w: 1.5 });
    addC(ctx, bedX - 0.78, bedX + 0.78, bedZ + 1.12, bedZ + 1.62, 'bench');
    curtainsOnXWall(g, x1, z1 + 0.62, z2 - 0.62, 1);
    if (isDeluxe) {
      // Daybed by the pool-facing window
      daybed(g, x1 + 1.02, z2 - 2.45, Math.PI / 2, { w: 1.85, d: 0.92, y: BASE, fabric: 'linenSand' });
      addC(ctx, x1 + 0.54, x1 + 1.5, z2 - 3.48, z2 - 1.42, 'daybed');
      // Enclosed soaking tub in the south-east corner
      const bx = x2 - 3.25, bz = z2 - 2.85;
      const bdoor = { x1: bx + 0.5, x2: bx + 1.4 };
      bathWallZ(ctx, g, bx, bz, z2);
      bathWallX(ctx, g, bz, bx, x2, bdoor);
      bathDoorX(ctx, g, room, bz, bdoor);
      bathtub(g, x2 - 1.75, z2 - 1.0, 0);
      addTubCollider(ctx, x2 - 1.75, z2 - 1.0);
      desk(g, x2 - 4.35, BASE, z2 - 0.5, Math.PI, { w: 1.3, d: 0.5 });
      tableLamp(g, x2 - 4.9, BASE + 0.8, z2 - 0.34, { scale: 0.78, base: 'brass' });
      addC(ctx, x2 - 5.1, x2 - 3.6, z2 - 0.82, z2 - 0.12, 'desk');
      potPlant(g, x1 + 2.9, BASE, z2 - 0.7, { kind: 'monstera', scale: 1.0, pot: 'stone', potR: 0.3, potH: 0.5 });
      addC(ctx, x1 + 2.55, x1 + 3.25, z2 - 1.05, z2 - 0.35, 'planter');
    } else {
      armchair(g, x1 + 2.15, BASE, z2 - 0.9, Math.PI * 0.92, { fabric: 'jute', accent: 'linenSand' });
      addC(ctx, x1 + 1.65, x1 + 2.65, z2 - 1.4, z2 - 0.4, 'chair');
      drumStool(g, x1 + 3.15, BASE, z2 - 0.88, { r: 0.21, h: 0.42 });
      tableLamp(g, x1 + 3.15, BASE + 0.42, z2 - 0.88, { scale: 0.75, base: 'ceramicSage' });
      addC(ctx, x1 + 2.89, x1 + 3.41, z2 - 1.14, z2 - 0.62, 'table');
      desk(g, x2 - 4.25, BASE, z2 - 0.5, Math.PI, { w: 1.3, d: 0.5 });
      tableLamp(g, x2 - 4.8, BASE + 0.8, z2 - 0.34, { scale: 0.78, base: 'ceramicDark' });
      addC(ctx, x2 - 5.0, x2 - 3.5, z2 - 0.82, z2 - 0.12, 'desk');
      potPlant(g, x2 - 0.75, BASE, z1 + 0.75, { kind: 'flower', scale: 1.0, pot: 'terracotta', potR: 0.28, potH: 0.46 });
      addC(ctx, x2 - 1.08, x2 - 0.42, z1 + 0.42, z1 + 1.08, 'planter');
    }
    wallSconce(g, x2 - 0.13, BASE + 1.94, z1 + 2.4, -Math.PI / 2, { scale: 0.85 });
    wallSconce(g, x2 - 0.13, BASE + 1.94, z2 - 2.4, -Math.PI / 2, { scale: 0.85 });
    return;
  }

  /* Suite Azure — the signature corner suite */
  const bedX = x1 + 4.0, bedZ = z1 + 0.24 + 1.1;
  rug(g, bedX + 0.5, BASE + 0.012, 1.4, 5.4, 4.2);
  bed(g, bedX, BASE, bedZ, 0, { w: 1.95, detail: 'weave', throwMat: 'linenSand', head: 1.55 });
  addC(ctx, bedX - 1.1, bedX + 1.1, z1 + 0.1, bedZ + 1.16, 'bed');
  for (const s of [-1, 1]) {
    nightstand(g, bedX + s * 1.39, BASE, z1 + 0.42, 0);
    tableLamp(g, bedX + s * 1.39, BASE + 0.52, z1 + 0.42, { scale: 0.94, base: s < 0 ? 'ceramicSage' : 'ceramicDark' });
    addC(ctx, bedX + s * 1.39 - 0.27, bedX + s * 1.39 + 0.27, z1 + 0.12, z1 + 0.7, 'nightstand');
  }
  bench(g, bedX, BASE, bedZ + 1.16 + 0.36, 0, { w: 1.7 });
  addC(ctx, bedX - 0.86, bedX + 0.86, bedZ + 1.2, bedZ + 1.72, 'bench');

  // Living room: sofa facing the pool view, two armchairs, coffee table
  sofa(g, x1 + 6.9, BASE, 6.05, Math.PI, { w: 2.55, fabric: 'linen', accent: 'linenSand' });
  addC(ctx, x1 + 5.6, x1 + 8.2, 5.48, 6.62, 'sofa');
  coffeeTable(g, x1 + 6.9, BASE, 4.65, { r: 0.66 });
  addC(ctx, x1 + 6.24, x1 + 7.56, 3.99, 5.31, 'table');
  armchair(g, x1 + 5.0, BASE, 4.35, 0.75, { fabric: 'jute', accent: 'linenSand' });
  armchair(g, x1 + 8.8, BASE, 4.35, -0.75, { fabric: 'jute', accent: 'linenSand' });
  addC(ctx, x1 + 4.5, x1 + 5.5, 3.85, 4.85, 'chair');
  addC(ctx, x1 + 8.3, x1 + 9.3, 3.85, 4.85, 'chair');

  // Dining table by the south window
  diningSet(g, x1 + 3.0, 7.1, Math.PI / 2, { w: 1.5, d: 0.86, y: BASE, chairs: 4 });
  addC(ctx, x1 + 2.2, x1 + 3.8, 5.95, 8.25, 'dining');

  // Writing desk facing the west window
  desk(g, x1 + 0.52, BASE, 0.1, Math.PI / 2, { w: 1.35, d: 0.52 });
  tableLamp(g, x1 + 0.34, BASE + 0.8, -0.25, { scale: 0.78, base: 'brass' });
  addC(ctx, x1 + 0.05, x1 + 0.92, -0.62, 0.84, 'desk');

  // Enclosed bathroom in the south-east corner, under the corner glazing
  const bx = x2 - 3.4, bz = z2 - 2.7;
  const bdoor = { x1: bx + 1.45, x2: bx + 2.35 };
  bathWallZ(ctx, g, bx, bz, z2);
  bathWallX(ctx, g, bz, bx, x2, bdoor);
  bathDoorX(ctx, g, room, bz, bdoor);
  bathtub(g, x2 - 2.05, z2 - 1.05, 0);
  addTubCollider(ctx, x2 - 2.05, z2 - 1.05);

  // Sideboard along the east wall, north of the entry
  box(0.46, 0.84, 2.1, mat('teak', 0.6, 1.4), x2 - 0.4, BASE + 0.42, -0.6, { parent: g });
  box(0.52, 0.055, 2.2, mat('teakDark', 0.6, 1.4), x2 - 0.4, BASE + 0.86, -0.6, { parent: g });
  tableLamp(g, x2 - 0.4, BASE + 0.89, -1.2, { scale: 0.9, base: 'ceramicDark' });
  cyl(0.16, 0.12, 0.3, mat('ceramicSage'), x2 - 0.4, BASE + 1.04, 0.05, { parent: g, seg: 16 });
  addC(ctx, x2 - 0.68, x2 - 0.14, -1.72, 0.52, 'sideboard');
  potPlant(g, x2 - 0.7, BASE, z1 + 0.72, { kind: 'tallPalm', scale: 1.0, pot: 'stone', potR: 0.34, potH: 0.56 });
  addC(ctx, x2 - 1.08, x2 - 0.32, z1 + 0.34, z1 + 1.1, 'planter');
  potPlant(g, x1 + 1.05, BASE, z2 - 0.72, { kind: 'flower', scale: 1.05, pot: 'terracotta', potR: 0.3, potH: 0.48 });
  addC(ctx, x1 + 0.7, x1 + 1.4, z2 - 1.07, z2 - 0.37, 'planter');

  curtainsOnXWall(g, x1, z1 + 0.62, z2 - 0.62, 1);
  curtainsOnZWall(g, z2, x1 + 0.9, x2 - 1.1, -1);
  pendantDome(g, x1 + 6.9, BASE + CH, 4.3, { r: 0.32, drop: 0.7, h: 0.34 });
  pendantDome(g, x1 + 3.0, BASE + CH, 7.1, { r: 0.28, drop: 0.66, h: 0.3 });
}

export function buildRooms(ctx) {
  for (const room of ROOMS) {
    const g = ctx.zone(room.id).group;
    const primary = room.door.axis === 'x' ? 'z2' : 'x1';
    const extraWindow = (room.id === 'suite-aurelia' || room.id === 'suite-azure');
    roomShell(ctx, room, g, primary, extraWindow);
    if (primary === 'z2') furnishNorth(ctx, room, g);
    else if (room.rect.x2 < 0) furnishWest(ctx, room, g);
    else furnishEast(ctx, room, g);

    const { x1, x2, z1, z2 } = room.rect;
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    ctx.light(room.id, { x: cx, y: BASE + 2.35, z: cz, color: 0xffd2a2, intensity: 17, distance: 12 });
    if (extraWindow) {
      const lx = room.id === 'suite-azure' ? cx - 0.8 : x1 + 2.5;
      const lz = room.id === 'suite-azure' ? z2 - 2.6 : z2 - 1.4;
      ctx.light(room.id, { x: lx, y: BASE + 2.2, z: lz, color: 0xffd2a2, intensity: 12, distance: 11 });
    }
  }
  // Room-door colliders are registered on the doors themselves by the door system.
}

export { addTubCollider };
