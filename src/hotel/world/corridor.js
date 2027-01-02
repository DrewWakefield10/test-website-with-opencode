import * as THREE from 'three';
import { mat, createSignMaterial } from '../materials.js';
import { box, planeXZ, planeY, cyl } from '../primitives.js';
import { floorSlab, ceiling, wallX, wallZ, slatScreen, frameX, frameZ } from '../architecture.js';
import { tableLamp, potPlant, pendantDome, wallSconce, rug } from '../props.js';
import { FLOOR_H, PLAN } from '../layout.js';
import { ROOMS } from '../data.js';

const BASE = FLOOR_H;
const H = 3.15;
const DOOR_H = 2.25;
const DOOR_W = 1.1;

function doorWallX(g, a, b, doorX, z) {
  if (doorX - DOOR_W / 2 > a + 0.01) wallX(g, z, a, doorX - DOOR_W / 2, BASE, H, { thick: 0.2 });
  if (b > doorX + DOOR_W / 2 + 0.01) wallX(g, z, doorX + DOOR_W / 2, b, BASE, H, { thick: 0.2 });
  wallX(g, z, doorX - DOOR_W / 2, doorX + DOOR_W / 2, BASE + DOOR_H, H - DOOR_H, { thick: 0.2 });
}

function doorWallZ(g, x, a, b, doorZ) {
  if (doorZ - DOOR_W / 2 > a + 0.01) wallZ(g, x, a, doorZ - DOOR_W / 2, BASE, H, { thick: 0.2 });
  if (b > doorZ + DOOR_W / 2 + 0.01) wallZ(g, x, doorZ + DOOR_W / 2, b, BASE, H, { thick: 0.2 });
  wallZ(g, x, doorZ - DOOR_W / 2, doorZ + DOOR_W / 2, BASE + DOOR_H, H - DOOR_H, { thick: 0.2 });
}

function doorFrameX(g, cx, z) {
  const m = mat('teakDark', 1, 1);
  box(0.12, DOOR_H, 0.28, m, cx - DOOR_W / 2 - 0.03, BASE + DOOR_H / 2, z, { parent: g });
  box(0.12, DOOR_H, 0.28, m, cx + DOOR_W / 2 + 0.03, BASE + DOOR_H / 2, z, { parent: g });
  box(DOOR_W + 0.24, 0.13, 0.3, m, cx, BASE + DOOR_H + 0.05, z, { parent: g });
  box(DOOR_W + 0.1, 0.025, 0.36, mat('stoneBase', 1, 0.3), cx, BASE + 0.012, z, { parent: g, cast: false });
}

function doorFrameZ(g, x, cz) {
  const m = mat('teakDark', 1, 1);
  box(0.28, DOOR_H, 0.12, m, x, BASE + DOOR_H / 2, cz - DOOR_W / 2 - 0.03, { parent: g });
  box(0.28, DOOR_H, 0.12, m, x, BASE + DOOR_H / 2, cz + DOOR_W / 2 + 0.03, { parent: g });
  box(0.3, 0.13, DOOR_W + 0.24, m, x, BASE + DOOR_H + 0.05, cz, { parent: g });
  box(0.36, 0.025, DOOR_W + 0.1, mat('stoneBase', 0.3, 1), x, BASE + 0.012, cz, { parent: g, cast: false });
}

function plaque(g, text, x, y, z, ry) {
  const m = createSignMaterial([{ text, size: 86, spacing: 6, color: '#f0d7a8' }], { width: 256, height: 128, bg: 'rgba(20,26,21,0.94)' });
  const mesh = planeY(0.4, 0.2, m, x, y, z, { parent: g, ry });
  mesh.renderOrder = 2;
  return mesh;
}

export function buildCorridor(ctx) {
  const g = ctx.zone('corridor').group;
  const wc = PLAN.westCorridor, nc = PLAN.northCorridor, ec = PLAN.eastCorridor;

  /* Floors (with slab thickness so they read as ceilings from below) */
  for (const [x1, x2, z1, z2] of [[wc.x1, wc.x2, wc.z1, wc.z2], [nc.x1, nc.x2, nc.z1, nc.z2], [ec.x1, ec.x2, ec.z1, ec.z2]]) {
    floorSlab(g, x1, x2, z1, z2, BASE + 0.004, 'floorWood', { unit: 1.9, thickness: 0.16 });
  }
  // Corridor ceilings
  ceiling(g, wc.x1, wc.x2, wc.z1, wc.z2, BASE + 2.95, 'plasterWarm', { unit: 2.4 });
  ceiling(g, nc.x1, nc.x2, nc.z1, nc.z2, BASE + 2.95, 'plasterWarm', { unit: 3 });
  ceiling(g, ec.x1, ec.x2, ec.z1, ec.z2, BASE + 2.95, 'plasterWarm', { unit: 2.4 });

  /* Woven runners along the three galleries, kept clear of the wall furniture */
  rug(g, -20.72, BASE + 0.012, -22.5, 1.1, 10.0);
  rug(g, 4.0, BASE + 0.012, -28.98, 45.0, 1.15);
  rug(g, 28.55, BASE + 0.012, -9.25, 1.15, 36.5);

  /* Room-side walls with door openings */
  // West corridor east wall (rooms 304 and Suite Aurelia)
  let westRooms = ROOMS.filter((r) => r.door.axis === 'z' && r.door.x === -22.0);
  westRooms.sort((a, b) => a.rect.z1 - b.rect.z1);
  for (const r of westRooms) doorWallZ(g, -22.0, r.rect.z1, r.rect.z2, r.door.z);
  // Lift-side wall of the west corridor, either side of the lift shaft
  wallZ(g, -19.2, -28, -21.0, BASE, H, { thick: 0.2 });
  wallZ(g, -19.2, -18.8, -17.2, BASE, H, { thick: 0.2 });
  // Wall closing the small pocket between the lift shaft and the stair landing.
  wallX(g, -17.2, -19.2, -17.0, BASE, H, { thick: 0.2 });
  slatScreen(g, { axis: 'x', x: -18.1, z: -17.08, width: 1.9, height: 2.35, y0: BASE + 0.06, count: 13, depth: 0.06, material: 'teak', cast: false });

  // North corridor south wall (north-row rooms + closed infill east of 203)
  const northRooms = ROOMS.filter((r) => r.door.axis === 'x');
  northRooms.sort((a, b) => a.rect.x1 - b.rect.x1);
  for (const r of northRooms) doorWallX(g, r.rect.x1, r.rect.x2, r.door.x, -28);
  wallX(g, -28, 23.6, 27.5, BASE, H, { thick: 0.2 });

  // East corridor west wall (east-row rooms + closed infill north of 301)
  wallZ(g, 27.5, -28, -22, BASE, H, { thick: 0.2 });
  const eastRooms = ROOMS.filter((r) => r.door.axis === 'z' && r.door.x === 27.5);
  eastRooms.sort((a, b) => a.rect.z1 - b.rect.z1);
  for (const r of eastRooms) doorWallZ(g, 27.5, r.rect.z1, r.rect.z2, r.door.z);

  /* Frames and number plaques for every room door */
  for (const room of ROOMS) {
    if (room.door.axis === 'x') {
      doorFrameX(g, room.door.x, -28);
      plaque(g, room.number, room.door.x + 0.82, BASE + 1.62, -28.12, Math.PI);
    } else {
      const atWest = room.door.x === -22.0;
      doorFrameZ(g, atWest ? -22.0 : 27.5, room.door.z);
      plaque(g, room.number, atWest ? -21.88 : 27.63, BASE + 1.62, room.door.z + 0.82, Math.PI / 2);
    }
    // The hinged door itself is registered by the room builder.
  }

  /* Skirting boards along the outer corridor walls */
  box(52.3, 0.16, 0.05, mat('teakDark', 8, 0.4), 4.15, BASE + 0.08, -30.465, { parent: g, cast: false });
  box(0.05, 0.16, 39.8, mat('teakDark', 0.4, 8), 30.165, BASE + 0.08, -10.5, { parent: g, cast: false });

  /* Pendant lanterns along the galleries */
  for (const x of [-14.5, -6.0, 2.5, 11.0, 19.5, 25.2]) pendantDome(g, x, BASE + 2.94, -29.2, { r: 0.24, drop: 0.38, h: 0.26 });
  for (const z of [-23.5, -15.0, -6.5, 2.0]) pendantDome(g, 28.85, BASE + 2.94, z, { r: 0.24, drop: 0.38, h: 0.26 });
  pendantDome(g, -20.6, BASE + 2.94, -23.2, { r: 0.22, drop: 0.36, h: 0.24 });

  /* Consoles, art and planting along the outer walls */
  const northFace = -30.49; // inner face of the north gallery outer wall
  const eastFace = 30.19;   // inner face of the east gallery outer wall
  const liftWallFace = -19.3; // corridor face of the wall beside the lift
  // North corridor outer wall
  galleryConsole(ctx, g, -15.0, northFace);
  galleryConsole(ctx, g, 6.0, northFace);
  galleryConsole(ctx, g, 23.2, northFace);
  for (const [x, kind, pot] of [[-9.6, 'tallPalm', 'stone'], [14.6, 'monstera', 'terracotta'], [-19.8, 'fern', 'ceramicDark']]) {
    potPlant(g, x, BASE, northFace + 0.32, { kind, scale: kind === 'tallPalm' ? 0.88 : 0.95, pot, potR: 0.32, potH: 0.52 });
    ctx.addCollider(1, { x1: x - 0.34, x2: x + 0.34, z1: -30.5, z2: northFace + 0.66, tag: 'planter' });
  }
  // East corridor outer wall
  galleryConsoleZ(ctx, g, eastFace, -20.5);
  galleryConsoleZ(ctx, g, eastFace, 4.5);
  for (const [z, kind, pot] of [[-25.0, 'fern', 'ceramicDark'], [-11.0, 'tallPalm', 'stone'], [-1.5, 'monstera', 'stone'], [7.4, 'flower', 'terracotta']]) {
    potPlant(g, eastFace - 0.32, BASE, z, { kind, scale: kind === 'tallPalm' ? 0.86 : 0.95, pot, potR: 0.31, potH: 0.5 });
    ctx.addCollider(1, { x1: eastFace - 0.66, x2: 30.2, z1: z - 0.34, z2: z + 0.34, tag: 'planter' });
  }
  // West corridor: slim console beside the lift landing
  galleryConsoleZ(ctx, g, liftWallFace, -23.4);

  /* Wall art on the outer walls */
  const artDefs = [
    { x: -12.3, z: -30.46, ry: 0, lines: ['AURELIA', 'Palawan, 10°N'] },
    { x: 9.3, z: -30.46, ry: 0, lines: ['THE COVE', 'seven mornings'] },
    { x: 1.2, z: -30.46, ry: 0, lines: ['SALT & PALM', 'kitchen garden'] },
    { x: 30.16, z: -14.0, ry: -Math.PI / 2, lines: ['HALIA', 'stone & ylang-ylang'] },
    { x: 30.16, z: 0.6, ry: -Math.PI / 2, lines: ['SUNSET', 'the west balcony'] },
  ];
  for (const a of artDefs) {
    box(Math.abs(Math.sin(a.ry)) > 0.5 ? 0.06 : 1.6, 0.92, Math.abs(Math.sin(a.ry)) > 0.5 ? 1.6 : 0.06, mat('teakDark', 1, 1),
      a.x, BASE + 1.72, a.z, { parent: g, cast: false });
    const m = createSignMaterial(a.lines.map((t, i) => ({ text: t, size: i === 0 ? 78 : 30, spacing: i === 0 ? 10 : 4, serif: i === 0, color: i === 0 ? '#efdcb8' : '#d6b074' })), { width: 760, height: 380, bg: 'rgba(32,40,32,0.92)' });
    const artOff = 0.04;
    planeY(1.46, 0.78, m, a.x + Math.sin(a.ry) * artOff, BASE + 1.72, a.z + Math.cos(a.ry) * artOff, { parent: g, ry: a.ry });
  }

  /* Lift landing on the upper floor: cab interior, call plate, header */
  const cabX1 = -19.2, cabX2 = -17.2, cabZ1 = -21.0, cabZ2 = -18.8;
  box(2.0, 0.05, 2.2, mat('stoneBase', 1, 1.1), -18.2, BASE + 0.02, -19.9, { parent: g, cast: false });
  box(0.08, 2.5, 2.2, mat('plasterWarm', 1, 1.6), cabX2 - 0.04, BASE + 1.27, -19.9, { parent: g, cast: false });
  box(2.0, 2.5, 0.08, mat('plasterWarm', 1.2, 1.6), -18.2, BASE + 1.27, cabZ1 + 0.04, { parent: g, cast: false });
  box(2.0, 2.5, 0.08, mat('plasterWarm', 1.2, 1.6), -18.2, BASE + 1.27, cabZ2 - 0.04, { parent: g, cast: false });
  box(2.0, 0.06, 2.2, mat('teakDark', 1, 1), -18.2, BASE + 2.46, -19.9, { parent: g, cast: false });
  box(1.3, 0.035, 1.2, mat('lampCream'), -18.2, BASE + 2.415, -19.9, { parent: g, cast: false });
  box(1.6, 0.05, 1.2, mat('floorRug', 1, 1), -18.2, BASE + 0.052, -19.9, { parent: g, cast: false });
  planeY(0.9, 1.5, mat('mirror'), cabX2 - 0.09, BASE + 1.4, -19.9, { parent: g, ry: -Math.PI / 2 });
  cyl(0.022, 0.022, 1.5, mat('brass', 0.3, 1), cabX2 - 0.16, BASE + 0.98, -19.9, { parent: g, rx: Math.PI / 2, seg: 8, cast: false });
  ctx.light('corridor', { x: -18.2, y: BASE + 2.0, z: -19.8, color: 0xffd6a6, intensity: 4.5, distance: 4.5 });

  ctx.door({
    id: 'lift-u', floor: 1, kind: 'lift', x: -19.12, z: -19.9, width: 1.3, height: 2.35, axis: 'z', yBase: BASE,
    panels: [
      { x: -19.12, z: -20.225, w: 0.65, h: 2.33, closedZ: -20.225, openZ: -20.93 },
      { x: -19.12, z: -19.575, w: 0.65, h: 2.33, closedZ: -19.575, openZ: -18.87 },
    ],
    collider: { x1: -19.24, x2: -19.0, z1: -20.58, z2: -19.22 },
    slide: 0.68,
  });
  // Lift door frame + header on the corridor side
  const frameMat = mat('teakDark', 1, 1.4);
  for (const z of [-20.61, -19.19]) box(0.2, 2.46, 0.12, frameMat, -19.28, BASE + 1.23, z, { parent: g });
  box(0.22, 0.14, 1.58, frameMat, -19.28, BASE + 2.4, -19.9, { parent: g });
  const liftSign = createSignMaterial([{ text: 'LIFT  ·  LOBBY', size: 64, spacing: 10, color: '#e8cf9f' }], { width: 900, height: 150 });
  planeY(1.4, 0.24, liftSign, -19.18, BASE + 2.66, -19.9, { parent: g, ry: -Math.PI / 2 });
  box(0.05, 0.34, 0.14, mat('brass', 1, 1), -19.08, BASE + 1.26, -19.06, { parent: g, cast: false });
  cyl(0.042, 0.042, 0.03, mat('lampCream'), -19.05, BASE + 1.32, -19.06, { parent: g, rx: 0, rz: Math.PI / 2, seg: 14, cast: false });

  /* Corridor lighting */
  for (const [x, z, i] of [[-12.5, -29.0, 13], [-1.0, -29.0, 13], [10.5, -29.0, 13], [22.0, -29.0, 13]]) {
    ctx.light('corridor', { x, y: BASE + 2.55, z, color: 0xffd4a4, intensity: i, distance: 10 });
  }
  for (const [z, i] of [[-15.0, 13], [1.5, 13]]) ctx.light('corridor', { x: 28.85, y: BASE + 2.55, z, color: 0xffd4a4, intensity: i, distance: 10 });
  ctx.light('corridor', { x: -20.6, y: BASE + 2.55, z: -23.0, color: 0xffd4a4, intensity: 11, distance: 9 });
}

function galleryConsole(ctx, g, x, wallFaceZ) {
  const baseZ = wallFaceZ + 0.21;
  const topZ = wallFaceZ + 0.24;
  box(1.9, 0.84, 0.42, mat('teak', 1.4, 0.6), x, BASE + 0.42, baseZ, { parent: g });
  box(2.0, 0.055, 0.48, mat('teakDark', 1.4, 0.4), x, BASE + 0.87, topZ, { parent: g });
  tableLamp(g, x - 0.55, BASE + 0.9, topZ, { scale: 0.85, base: 'ceramicSage' });
  cyl(0.13, 0.1, 0.26, mat('ceramicDark'), x + 0.4, BASE + 1.03, topZ, { parent: g, seg: 16 });
  ctx.addCollider(1, { x1: x - 1.05, x2: x + 1.05, z1: wallFaceZ, z2: wallFaceZ + 0.5, tag: 'console' });
}
function galleryConsoleZ(ctx, g, wallFaceX, z) {
  const baseX = wallFaceX - 0.21;
  const topX = wallFaceX - 0.24;
  box(0.42, 0.84, 1.9, mat('teak', 0.6, 1.4), baseX, BASE + 0.42, z, { parent: g });
  box(0.48, 0.055, 2.0, mat('teakDark', 0.4, 1.4), topX, BASE + 0.87, z, { parent: g });
  tableLamp(g, topX, BASE + 0.9, z - 0.55, { scale: 0.85, base: 'ceramicDark' });
  cyl(0.13, 0.1, 0.26, mat('ceramic'), topX, BASE + 1.03, z + 0.4, { parent: g, seg: 16 });
  ctx.addCollider(1, { x1: wallFaceX - 0.5, x2: wallFaceX, z1: z - 1.05, z2: z + 1.05, tag: 'console' });
}
