import * as THREE from 'three';
import { mat, createSignMaterial } from '../materials.js';
import { box, planeXZ, planeY, cyl, contactShadow } from '../primitives.js';
import { floorSlab, ceiling, wallX, wallZ, slatScreen, frameZ } from '../architecture.js';
import { tableLamp, potPlant, pendantDome, wallSconce, rug } from '../props.js';
import { FLOOR_H } from '../layout.js';

/* Lift passage on the ground floor. The stairwell itself is built alongside in
   buildStairs(); both share the slab and the core walls of the west wing. */
export function buildPassage(ctx) {
  const g = ctx.zone('passage').group;
  const x1 = -19.2, x2 = -17.0, z1 = -18.8, z2 = -10;
  const H = 3.06;

  floorSlab(g, x1, x2, z1, z2, 0.005, 'floorWood', { unit: 2.0 });
  ceiling(g, x1, x2, z1, z2, H, 'plasterWarm', { unit: 2.4 });
  rug(g, -18.3, 0.008, -14.9, 0.78, 7.2);

  // Walls: east corridor wall (full length) and the short wall beside the stair
  wallZ(g, x2 - 0.02, z1, z2, 0, H, { thick: 0.16, material: 'plasterWarm', rx: 1, ry: 3 });
  wallZ(g, x1 + 0.02, z1, -17.2, 0, H, { thick: 0.16, material: 'plasterWarm' });
  // Heavy teak skirting on the east wall
  box(0.05, 0.18, 8.6, mat('teakDark', 0.3, 4), x2 - 0.12, 0.09, -14.4, { parent: g, cast: false });

  /* Lift cab glimpsed behind the sliding doors */
  box(x2 - x1, 0.04, 2.0, mat('stoneBase', 1, 1.2), -18.1, 0.03, -19.8, { parent: g, cast: false });
  box(2.0, 2.5, 0.08, mat('plasterWarm', 1, 1.6), -18.1, 1.25, -20.62, { parent: g, cast: false });
  box(0.08, 2.5, 1.9, mat('plasterWarm', 1, 1.6), -19.08, 1.25, -19.78, { parent: g, cast: false });
  box(0.08, 2.5, 1.9, mat('plasterWarm', 1, 1.6), -17.12, 1.25, -19.78, { parent: g, cast: false });
  box(1.9, 0.06, 1.9, mat('teakDark', 1, 1), -18.1, 2.46, -19.78, { parent: g, cast: false });
  box(1.2, 0.035, 1.1, mat('lampCream'), -18.1, 2.415, -19.5, { parent: g, cast: false });
  box(1.5, 0.05, 1.1, mat('floorRug', 1, 1), -18.1, 0.055, -19.72, { parent: g, cast: false });
  // Brass handrail and mirror panel on the cab's back wall
  cyl(0.022, 0.022, 1.5, mat('brass', 0.3, 1), -18.1, 1.0, -20.52, { parent: g, rz: Math.PI / 2, seg: 8, cast: false });
  planeY(0.9, 1.5, mat('mirror'), -18.1, 1.45, -20.56, { parent: g });
  box(0.34, 1.5, 0.03, mat('teakDark', 1, 1), -16.13 + 0.0, 1.45, -20.3, { parent: g, cast: false });
  ctx.light('passage', { x: -18.1, y: 2.0, z: -19.6, color: 0xffd6a6, intensity: 4.5, distance: 4.5 });

  /* Lift door frame and signage */
  ctx.door({
    id: 'lift-g', floor: 0, kind: 'lift', x: -18.1, z: -18.72, width: 1.4, height: 2.35, axis: 'x',
    panels: [
      { x: -18.45, z: -18.72, w: 0.7, h: 2.33, closedX: -18.45, openX: -19.12 },
      { x: -17.75, z: -18.72, w: 0.7, h: 2.33, closedX: -17.75, openX: -17.08 },
    ],
    collider: { x1: -18.82, x2: -17.38, z1: -18.82, z2: -18.62 },
    slide: 0.68,
  });
  for (const x of [-18.88, -17.32]) box(0.12, 2.5, 0.2, mat('teakDark', 1, 2), x, 1.25, -18.68, { parent: g });
  box(1.68, 0.14, 0.22, mat('teakDark', 2, 0.5), -18.1, 2.52, -18.68, { parent: g });
  const liftSign = createSignMaterial([{ text: 'LIFT  ·  LEVEL 2', size: 64, spacing: 10, color: '#e8cf9f' }], { width: 900, height: 150 });
  planeY(1.5, 0.25, liftSign, -18.1, 2.72, -18.58, { parent: g });
  // Brass call plate beside the door
  box(0.14, 0.4, 0.04, mat('brass', 1, 1), -17.22, 1.28, -18.66, { parent: g, cast: false });
  cyl(0.045, 0.045, 0.03, mat('lampCream'), -17.22, 1.36, -18.62, { parent: g, rx: Math.PI / 2, seg: 14, cast: false });
  cyl(0.045, 0.045, 0.03, mat('brassDark'), -17.22, 1.2, -18.62, { parent: g, rx: Math.PI / 2, seg: 14, cast: false });

  /* East wall dressing: slatted screen, slim console, lamps */
  slatScreen(g, { axis: 'z', x: -17.13, z: -13.6, width: 6.4, height: 1.9, y0: 0.98, count: 30, depth: 0.055, material: 'teak', cast: false });
  box(0.38, 0.84, 2.0, mat('teak', 0.8, 2), -17.29, 0.42, -13.6, { parent: g });
  box(0.44, 0.055, 2.12, mat('teakDark', 0.8, 2), -17.32, 0.87, -13.6, { parent: g });
  tableLamp(g, -17.32, 0.9, -14.25, { scale: 0.9, base: 'ceramicDark' });
  tableLamp(g, -17.32, 0.9, -12.95, { scale: 0.9, base: 'ceramicSage' });
  ctx.addCollider(0, { x1: -17.54, x2: -17.1, z1: -14.75, z2: -12.45, tag: 'console' });

  const art = createSignMaterial([
    { text: 'THE COVE', size: 64, spacing: 12, color: '#d8b37a' },
    { text: 'A quiet arrival', size: 30, spacing: 3, color: '#f1e4cd', serif: false, weight: 400 },
  ], { width: 900, height: 420 });
  planeY(1.5, 0.7, art, -17.13, 2.2, -10.65, { parent: g, ry: -Math.PI / 2 });

  potPlant(g, -18.72, 0, -10.55, { kind: 'monstera', scale: 1.05, pot: 'stone', potR: 0.34, potH: 0.52 });
  ctx.addCollider(0, { x1: -19.1, x2: -18.34, z1: -10.93, z2: -10.17, tag: 'planter' });

  // Pendant over the walk
  pendantDome(g, -18.1, H, -15.6, { r: 0.24, drop: 0.55, h: 0.28 });
  ctx.light('passage', { x: -18.1, y: 2.55, z: -14.0, color: 0xffd2a0, intensity: 11, distance: 9 });
}

/* Straight staircase: 20 risers over an 8 m run, with a woven runner, sloped
   handrails on both walls and warm sconces following the incline. */
export function buildStairs(ctx) {
  const g = ctx.zone('stair').group;
  const x1 = -21.4, x2 = -19.2, zBot = -9.2, zTop = -17.2;
  const steps = 20;
  const rise = FLOOR_H / steps;
  const run = (zBot - zTop) / steps;
  const rampY = (z) => Math.max(0, Math.min(1, (zBot - z) / (zBot - zTop))) * FLOOR_H;

  // Landing strip between the lobby and the first riser
  floorSlab(g, x1, x2, -10, -9.2, 0.004, 'floorStone', { unit: 2 });

  // Stairwell walls, full height to the core roof
  wallZ(g, x1 + 0.05, zTop, -10, 0, 6.9, { thick: 0.18, material: 'plasterWarm', ry: 4 });
  wallZ(g, x2 - 0.05, zTop, -10, 0, 6.9, { thick: 0.18, material: 'plasterWarm', ry: 4 });
  // Dark timber dado and skirting following the flight
  for (const x of [x1 + 0.15, x2 - 0.15]) {
    box(0.05, 0.24, 8.25, mat('teakDark', 0.3, 4), x, 1.62, -13.2, { parent: g, rx: -Math.atan2(FLOOR_H, 8), cast: false });
    box(0.05, 0.2, 8.1, mat('teakDark', 0.3, 4), x, 0.1, -13.2, { parent: g, rx: -Math.atan2(FLOOR_H, 8), cast: false });
  }

  // Treads and risers as solid blocks
  const treadMat = mat('floorWood', 1.6, 0.8);
  const runnerMat = mat('jute', 1.2, 0.7);
  for (let i = 0; i < steps; i++) {
    const top = (i + 1) * rise;
    const zc = zBot - (i + 0.5) * run;
    box(x2 - x1 - 0.04, top, run + 0.01, treadMat, (x1 + x2) / 2, top / 2, zc, { parent: g });
    // Woven runner, slightly proud of each tread
    box(0.92, 0.018, run * 0.96, runnerMat, (x1 + x2) / 2, top + 0.009, zc, { parent: g, cast: false });
    // Brass stair rod at the nose of each tread
    cyl(0.014, 0.014, 0.98, mat('brass', 0.2, 1), (x1 + x2) / 2, top - 0.02, zc + run / 2 - 0.03, { parent: g, rz: Math.PI / 2, seg: 8, cast: false });
  }

  // Sloped handrails + posts
  const len = Math.hypot(8, FLOOR_H) + 0.35;
  const slope = Math.atan2(FLOOR_H, 8);
  for (const x of [x1 + 0.25, x2 - 0.25]) {
    box(0.075, 0.085, len, mat('teak', 1, 4), x, FLOOR_H / 2 + 0.94, (zBot + zTop) / 2, { parent: g, rx: slope });
    for (let i = 0; i <= 4; i++) {
      const z = -10.0 - i * 1.8;
      const base = rampY(z);
      box(0.04, 0.92, 0.04, mat('iron'), x, base + 0.46, z, { parent: g, cast: false });
    }
  }

  // Sconces climbing the flight
  for (const z of [-11.1, -14.0, -16.4]) {
    const y = rampY(z) + 1.6;
    wallSconce(g, x1 + 0.16, y, z, Math.PI / 2, { scale: 0.95 });
    wallSconce(g, x2 - 0.16, y, z, -Math.PI / 2, { scale: 0.95 });
  }

  // Two pendant lanterns hanging in the stairwell void
  pendantDome(g, (x1 + x2) / 2, 6.85, -11.6, { r: 0.28, drop: 3.5, h: 0.32 });
  pendantDome(g, (x1 + x2) / 2, 6.85, -15.0, { r: 0.34, drop: 2.5, h: 0.36 });

  ctx.light('stair', { x: (x1 + x2) / 2, y: 2.4, z: -11.0, color: 0xffd2a0, intensity: 10, distance: 8 });
  ctx.light('stair', { x: (x1 + x2) / 2, y: 5.4, z: -15.2, color: 0xffd2a0, intensity: 16, distance: 10 });
}
