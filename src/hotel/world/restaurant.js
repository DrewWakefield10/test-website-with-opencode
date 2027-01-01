import * as THREE from 'three';
import { mat, createSignMaterial } from '../materials.js';
import { box, planeXZ, planeY, cyl, contactShadow } from '../primitives.js';
import { floorSlab, ceiling, slatScreen } from '../architecture.js';
import { pendantDome, pendantOrb, potPlant, tableLamp, sofa, armchair, coffeeTable, drumStool, rug } from '../props.js';
import { diningSet, diningChair, barStool, palmTree } from '../outdoor.js';

function ceilingFan(parent, x, y, z, tick, speed = 0.9) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  cyl(0.03, 0.03, 0.55, mat('brassDark'), 0, -0.275, 0, { parent: g, seg: 8, cast: false });
  const hub = new THREE.Group();
  hub.position.y = -0.55;
  hub.userData.noMerge = true; // animated: spin the hub, never bake into static geometry
  g.add(hub);
  cyl(0.12, 0.1, 0.14, mat('teakDark', 1, 1), 0, 0, 0, { parent: hub, seg: 14, cast: false });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const blade = box(0.16, 0.025, 1.25, mat('teak', 0.6, 1.2), Math.sin(a) * 0.72, -0.02, Math.cos(a) * 0.72, { parent: hub, cast: false });
    blade.rotation.y = a;
    blade.rotation.x = 0.08;
  }
  tick((t) => { hub.rotation.y = t * speed; });
}

export function buildRestaurant(ctx) {
  const g = ctx.zone('restaurant').group;
  const x1 = 17.2, x2 = 29.7, z1 = -22, z2 = 9.5;
  const H = 3.06;

  floorSlab(g, x1, x2, z1, z2, 0.012, 'floorStone', { unit: 3.1 });
  ceiling(g, x1, x2, z1, z2, H, 'plasterWarm', { unit: 3.2 });
  // Exposed tie beams running east-west across the dining room
  for (const z of [-20.2, -17.2, -14.2, -11.2, -8.2, -5.2, -2.2, 0.8, 3.8, 6.8]) {
    box(12.3, 0.16, 0.2, mat('teakDark', 5, 0.8), 23.4, 2.93, z, { parent: g, cast: false });
  }
  // Dark timber skirting around the room
  box(0.05, 0.18, 31.3, mat('teakDark', 0.4, 8), x1 + 0.13, 0.1, -6.25, { parent: g, cast: false });
  box(0.05, 0.18, 31.3, mat('teakDark', 0.4, 8), x2 - 0.13, 0.1, -6.25, { parent: g, cast: false });

  /* Bar along the east wall */
  const bx = 28.35, bz = -3.5;
  box(0.95, 0.12, 14.7, mat('teak', 1.2, 5), bx, 1.09, bz, { parent: g });
  box(0.64, 0.98, 14.4, mat('teakSlat', 0.8, 6), bx + 0.02, 0.55, bz, { parent: g, cast: false });
  box(0.72, 0.14, 14.5, mat('stoneBase', 0.5, 5), bx + 0.02, 0.07, bz, { parent: g, cast: false });
  box(0.07, 0.1, 14.7, mat('brass', 0.3, 6), bx - 0.49, 1.06, bz, { parent: g, cast: false });
  // Back bar shelving
  box(0.3, 2.65, 14.2, mat('teakDark', 0.4, 4), 29.38, 1.36, bz, { parent: g });
  for (let i = 0; i < 4; i++) box(0.42, 0.055, 13.9, mat('teak', 0.5, 5), 29.34, 0.62 + i * 0.48, bz, { parent: g, cast: false });
  // Bottles on the back bar
  const bottleCols = ['ceramicSage', 'ceramicDark', 'terracotta', 'brass', 'ceramic', 'iron'];
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j < 26; j++) {
      if ((row * 3 + j * 5) % 7 === 0) continue;
      const z = bz - 6.6 + j * 0.52;
      const h = 0.2 + ((row + j) % 3) * 0.07;
      cyl(0.036, 0.05, h, mat(bottleCols[(row + j * 2) % bottleCols.length]), 29.28, 0.65 + row * 0.48 + h / 2, z, { parent: g, seg: 8, cast: false });
    }
  }
  for (let i = 0; i < 7; i++) {
    barStool(g, 27.45, bz - 6.3 + i * 2.1);
  }
  ctx.addCollider(0, { x1: 27.85, x2: 29.7, z1: -10.95, z2: 3.95, tag: 'bar' });
  const barSign = createSignMaterial([{ text: 'SALT & PALM', size: 104, spacing: 16, color: '#eddaaf' }, { text: 'C O A S T A L   K I T C H E N   ·   R U M   B A R', size: 26, spacing: 3, color: '#d2a868', serif: false }], { width: 1400, height: 380 });
  planeY(4.6, 1.0, barSign, 29.18, 2.86, bz, { parent: g, ry: -Math.PI / 2 });

  /* Open kitchen pass along the north wall */
  box(8.3, 0.94, 0.86, mat('stoneBase', 2.4, 0.6), 22.7, 0.47, -21.35, { parent: g });
  box(8.5, 0.1, 0.98, mat('teak', 2.4, 0.5), 22.7, 0.98, -21.35, { parent: g });
  // Warm open kitchen behind: glowing panel, shelf and hanging copper pans
  box(8.0, 1.25, 0.06, mat('lampCream'), 22.7, 1.95, -21.82, { parent: g, cast: false });
  box(8.2, 0.14, 0.5, mat('teakDark', 2.4, 0.4), 22.7, 2.66, -21.6, { parent: g, cast: false });
  box(8.3, 0.18, 0.9, mat('iron', 2.4, 0.4), 22.7, 2.8, -21.45, { parent: g, cast: false });
  for (const [x, r] of [[19.8, 0.23], [20.9, 0.18], [22.0, 0.26], [23.4, 0.2], [24.6, 0.24], [25.8, 0.19], [26.6, 0.16]]) {
    cyl(r, r * 0.88, 0.09, mat('terracotta', 1, 1), x, 2.12, -21.3, { parent: g, rx: Math.PI / 2, seg: 16, cast: false });
    cyl(0.035, 0.045, 0.22, mat('brass', 1, 1), x, 2.32, -21.32, { parent: g, seg: 8, cast: false });
  }
  // Plates, bowls and a fruit bowl on the pass
  for (let i = 0; i < 6; i++) cyl(0.15, 0.15, 0.025, mat('ceramic', 1, 1), 19.4 + i * 1.2, 1.05, -21.22, { parent: g, seg: 16, cast: false });
  cyl(0.26, 0.14, 0.14, mat('ceramicSage'), 25.8, 1.14, -21.3, { parent: g, seg: 18 });
  for (let i = 0; i < 5; i++) cyl(0.055, 0.06, 0.02, mat(i % 2 ? 'terracotta' : 'brass'), 25.66 + (i % 3) * 0.12, 1.22 + Math.floor(i / 3) * 0.06, -21.3 + (i % 2) * 0.1, { parent: g, seg: 10, cast: false });
  ctx.addCollider(0, { x1: 18.45, x2: 26.95, z1: -22, z2: -20.72, tag: 'kitchen' });
  // Pass menu board
  const menu = createSignMaterial([
    { text: 'TODAY', size: 56, spacing: 12, color: '#e7c88e', rule: true },
    { text: 'Kinilaw · charred prawns', size: 34, spacing: 2, color: '#f2e6d0', serif: false, weight: 400 },
    { text: 'Banana-leaf snapper · coconut', size: 34, spacing: 2, color: '#f2e6d0', serif: false, weight: 400 },
  ], { width: 1000, height: 560, bg: 'rgba(22,28,22,0.9)' });
  planeY(1.5, 0.84, menu, 18.25, 1.75, -21.3, { parent: g, ry: Math.PI / 2 });

  /* Host stand near the southern pool entrance */
  box(0.78, 1.0, 0.5, mat('teak', 0.8, 0.6), 18.1, 0.5, -13.4, { parent: g });
  box(0.86, 0.06, 0.58, mat('stoneBase', 0.8, 0.4), 18.1, 1.03, -13.4, { parent: g });
  tableLamp(g, 18.1, 1.06, -13.45, { scale: 0.8, base: 'brass' });
  ctx.addCollider(0, { x1: 17.66, x2: 18.54, z1: -13.72, z2: -13.08, tag: 'host stand' });

  /* Dining tables */
  const tables = [
    [21.2, -17.0, Math.PI / 2], [24.7, -18.4, 0], [23.3, -12.6, Math.PI / 2], [25.2, -7.6, 0],
    [21.0, -7.4, Math.PI / 2], [20.8, 1.3, 0], [23.9, 4.4, Math.PI / 2], [19.8, 6.9, 0], [24.5, -1.6, Math.PI / 2],
  ];
  for (const [x, z, ry] of tables) {
    diningSet(g, x, z, ry, { w: 1.5, d: 0.82, y: 0.012, chairs: 4 });
    ctx.addCollider(0, { x1: x - 1.0, x2: x + 1.0, z1: z - 1.0, z2: z + 1.0, tag: 'table' });
  }

  /* Bar-height sharing table by the west opening with a pair of stools */
  box(1.9, 0.09, 0.72, mat('teak', 1.4, 0.6), 22.6, 0.98, 2.9, { parent: g });
  for (const sx of [-1, 1]) box(0.12, 0.94, 0.6, mat('teakDark', 1, 0.6), 22.6 + sx * 0.78, 0.48, 2.9, { parent: g });
  barStool(g, 22.2, 3.62); barStool(g, 23.0, 3.62);
  ctx.addCollider(0, { x1: 21.6, x2: 23.6, z1: 2.5, z2: 3.3, tag: 'table' });

  /* Lounge in the south-east corner */
  rug(g, 24.9, 0.016, 7.6, 4.6, 3.4);
  sofa(g, 24.9, 0.012, 8.78, Math.PI, { w: 2.4, fabric: 'linen', accent: 'linenSand' });
  coffeeTable(g, 24.9, 0.012, 7.25, { r: 0.52 });
  armchair(g, 23.25, 0.012, 7.05, 0.72, { fabric: 'jute', accent: 'linenSand' });
  armchair(g, 26.5, 0.012, 7.05, -0.72, { fabric: 'jute', accent: 'linenSand' });
  ctx.addCollider(0, { x1: 23.6, x2: 26.2, z1: 8.25, z2: 9.4, tag: 'sofa' });
  ctx.addCollider(0, { x1: 24.3, x2: 25.5, z1: 6.63, z2: 7.87, tag: 'table' });
  ctx.addCollider(0, { x1: 22.75, x2: 23.75, z1: 6.5, z2: 7.5, tag: 'chair' });
  ctx.addCollider(0, { x1: 26.0, x2: 27.0, z1: 6.5, z2: 7.5, tag: 'chair' });

  /* Planting */
  for (const [x, z, kind, sc, pot] of [[17.85, -21.15, 'tallPalm', 0.95, 'stone'], [29.05, 9.0, 'monstera', 1.15, 'terracotta'], [17.85, 8.95, 'flower', 1.05, 'ceramicDark'], [26.75, -21.1, 'banana', 1.0, 'stone']]) {
    potPlant(g, x, 0.012, z, { kind, scale: sc, pot, potR: 0.34, potH: 0.54 });
    ctx.addCollider(0, { x1: x - 0.34, x2: x + 0.34, z1: z - 0.34, z2: z + 0.34, tag: 'planter' });
  }

  /* Ceiling fans and pendant lights */
  ceilingFan(g, 21.6, 3.04, -14.4, ctx.tick, 0.85);
  ceilingFan(g, 22.7, 3.04, -1.0, ctx.tick, -0.75);
  ceilingFan(g, 22.2, 3.04, 6.2, ctx.tick, 0.7);
  const pendants = [
    [21.2, -17.0, 0.8], [24.7, -18.4, 0.86], [23.3, -12.6, 0.78], [25.2, -7.6, 0.82], [21.0, -7.4, 0.8],
    [20.8, 1.3, 0.84], [23.9, 4.4, 0.8], [19.8, 6.9, 0.84], [24.5, -1.6, 0.82],
  ];
  for (const [x, z, drop] of pendants) pendantDome(g, x, 3.04, z, { r: 0.22, drop, h: 0.24 });
  for (const z of [-8.6, -3.5, 1.4]) pendantDome(g, 28.0, 3.04, z, { r: 0.3, drop: 1.05, h: 0.32 });
  pendantOrb(g, 24.9, 3.04, 8.6, { r: 0.34, drop: 1.25 });

  ctx.light('restaurant', { x: 21.8, y: 2.25, z: -13.4, color: 0xffd2a0, intensity: 20, distance: 13 });
  ctx.light('restaurant', { x: 22.6, y: 2.25, z: -1.4, color: 0xffd2a0, intensity: 20, distance: 13 });
  ctx.light('restaurant', { x: 23.6, y: 2.25, z: 6.2, color: 0xffd2a0, intensity: 18, distance: 12 });
  ctx.light('restaurant', { x: 27.6, y: 2.35, z: -3.5, color: 0xffc388, intensity: 14, distance: 10 });
  ctx.light('restaurant', { x: 22.7, y: 2.0, z: -20.2, color: 0xffb877, intensity: 10, distance: 8 });
}
