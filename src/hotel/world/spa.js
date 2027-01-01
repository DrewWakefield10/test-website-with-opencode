import * as THREE from 'three';
import { mat, createSignMaterial } from '../materials.js';
import { box, planeXZ, planeY, cyl, contactShadow } from '../primitives.js';
import { floorSlab, ceiling, wallX, wallZ, slatScreen, frameX } from '../architecture.js';
import { sofa, armchair, coffeeTable, drumStool, tableLamp, potPlant, pendantDome, wallSconce, rug, drumStool as stool } from '../props.js';

function candleCluster(parent, x, y, z, n = 3) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const px = x + Math.cos(a) * 0.12 * (i ? 1 : 0);
    const pz = z + Math.sin(a) * 0.12 * (i ? 1 : 0);
    const h = 0.12 + (i % 3) * 0.06;
    cyl(0.035, 0.04, h, mat('lampCream'), px, y + h / 2, pz, { parent, seg: 10, cast: false });
  }
}

function massageBed(parent, x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  parent.add(g);
  // Carved teak base
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.09, 0.46, 0.09, mat('teakDark', 1, 1), sx * 0.33, 0.23, sz * 0.86, { parent: g });
  box(0.8, 0.12, 2.0, mat('teak', 1.2, 2.2), 0, 0.52, 0, { parent: g });
  // Cushion, coverlet, folded towel and face pillow
  box(0.84, 0.14, 2.04, mat('linenWhite', 1.2, 2), 0, 0.65, 0, { parent: g });
  box(0.86, 0.035, 0.62, mat('linenSand', 1.2, 0.8), 0, 0.735, 0.6, { parent: g, cast: false });
  box(0.86, 0.05, 0.18, mat('linen', 1.2, 0.3), 0, 0.75, 0.48, { parent: g, cast: false });
  // Rolled towels
  for (let i = 0; i < 2; i++) cyl(0.075, 0.075, 0.3, mat('linenWhite', 1, 1), 0.2, 0.805, 0.2 + i * 0.19, { parent: g, rx: 0, rz: Math.PI / 2, seg: 12, cast: false });
  // Face cradle pillow
  cyl(0.17, 0.2, 0.1, mat('linenWhite', 1, 1), 0, 0.78, -0.82, { parent: g, seg: 16, cast: false });
  // Small side table with oils and a candle
  const t = new THREE.Group();
  t.position.set(0.82, 0, -0.25);
  g.add(t);
  cyl(0.26, 0.22, 0.5, mat('teakDark', 1, 1), 0, 0.25, 0, { parent: t, seg: 18 });
  cyl(0.28, 0.28, 0.04, mat('teak', 1, 1), 0, 0.52, 0, { parent: t, seg: 20 });
  for (let i = 0; i < 3; i++) cyl(0.035, 0.045, 0.13, mat(['ceramicSage', 'brassDark', 'ceramic'][i]), -0.09 + i * 0.09, 0.6, 0.06, { parent: t, seg: 10, cast: false });
  cyl(0.05, 0.05, 0.08, mat('lampCream'), 0.02, 0.62, -0.12, { parent: t, seg: 10, cast: false });
  contactShadow(g, 1.55, 2.6, 0.15, 0, 0, 0.5);
  return g;
}

export function buildSpa(ctx) {
  const g = ctx.zone('spa').group;
  const x1 = -15, x2 = 2, z1 = -31.8, z2 = -22;
  const H = 3.06;

  floorSlab(g, x1, x2, z1, z2, 0.006, 'floorStone', { unit: 2.8 });
  ceiling(g, x1, x2, z1, z2, H, 'plasterWarm', { unit: 3 });
  // The room's own walls (west, east, north)
  wallZ(g, x1 + 0.1, z1, z2, 0, H, { thick: 0.2, material: 'stoneWall', ry: 4 });
  wallZ(g, x2 - 0.1, z1, z2, 0, H, { thick: 0.2, material: 'stoneWall', ry: 4 });
  wallX(g, z1 + 0.1, x1, x2, 0, H, { thick: 0.2, material: 'stoneWall', rx: 6 });
  // Door dressing on the existing south wall
  const doorMat = mat('teakDark', 1, 1.6);
  box(0.14, 2.5, 0.3, doorMat, -10.97, 1.25, -21.86, { parent: g });
  box(0.14, 2.5, 0.3, doorMat, -9.43, 1.25, -21.86, { parent: g });
  box(1.72, 0.15, 0.32, doorMat, -10.2, 2.56, -21.86, { parent: g });
  // Exposed ceiling beams running east-west
  for (const z of [-30.9, -28.9, -26.9, -24.9, -22.9]) {
    box(16.6, 0.14, 0.18, mat('teakDark', 6, 0.8), -6.5, 2.94, z, { parent: g, cast: false });
  }
  // Floor inlay border around the central walk
  box(3.0, 0.012, 9.0, mat('stoneBase', 1.4, 4), -10.2, 0.012, -26.4, { parent: g, cast: false });

  /* Reception desk */
  const dx = -7.25, dz = -27.35;
  box(2.2, 0.96, 0.66, mat('teakSlat', 1.8, 1), dx, 0.5, dz, { parent: g });
  box(2.34, 0.08, 0.8, mat('stoneBase', 1.6, 0.5), dx, 1.02, dz, { parent: g });
  box(0.7, 0.3, 0.5, mat('teakDark', 0.8, 0.6), dx, 0.17, dz, { parent: g });
  tableLamp(g, dx - 0.72, 1.06, dz - 0.05, { scale: 0.85, base: 'ceramicSage' });
  cyl(0.16, 0.1, 0.09, mat('ceramic'), dx + 0.55, 1.1, dz + 0.02, { parent: g, seg: 16 });
  ctx.addCollider(0, { x1: dx - 1.2, x2: dx + 1.2, z1: dz - 0.42, z2: dz + 0.42, tag: 'desk' });
  // Back wall shelf and sign behind the desk
  box(3.8, 0.05, 0.34, mat('teak', 2, 0.3), dx, 1.42, z1 + 0.36, { parent: g });
  box(3.8, 0.05, 0.34, mat('teak', 2, 0.3), dx, 2.02, z1 + 0.36, { parent: g });
  for (let i = 0; i < 7; i++) {
    cyl(0.075, 0.075, 0.26, mat(i % 3 === 0 ? 'linenSand' : 'linenWhite'), dx - 1.45 + i * 0.46, 1.58, z1 + 0.38, { parent: g, rz: Math.PI / 2, seg: 10, cast: false });
  }
  for (let i = 0; i < 5; i++) {
    cyl(0.045, 0.06, 0.2 + (i % 2) * 0.06, mat(['ceramicSage', 'ceramicDark', 'brassDark', 'terracotta'][i % 4]), dx - 1.2 + i * 0.55, 2.15, z1 + 0.38, { parent: g, seg: 10, cast: false });
  }
  const spaSign = createSignMaterial([{ text: 'HALIA SPA', size: 100, spacing: 18, color: '#f0dcb6' }, { text: 'H I L O T   ·   S T O N E   ·   Y L A N G - Y L A N G', size: 24, spacing: 3, color: '#d2aa72', serif: false }], { width: 1300, height: 360 });
  planeY(3.1, 0.86, spaSign, dx, 2.6, z1 + 0.22, { parent: g });

  /* Tea lounge (west side) */
  rug(g, -12.7, 0.014, -29.15, 3.7, 4.1);
  sofa(g, -14.0, 0.01, -29.15, Math.PI / 2, { w: 2.3, fabric: 'linen', accent: 'linenSand' });
  coffeeTable(g, -12.6, 0.01, -29.15, { r: 0.5, matName: 'teakDark' });
  armchair(g, -11.15, 0.01, -30.1, -Math.PI / 2, { fabric: 'jute', accent: 'linenSand' });
  armchair(g, -11.15, 0.01, -28.2, -Math.PI / 2, { fabric: 'jute', accent: 'linenSand' });
  drumStool(g, -13.95, 0.01, -27.5, { r: 0.2, h: 0.42 });
  tableLamp(g, -13.95, 0.43, -27.5, { scale: 0.8, base: 'ceramicDark' });
  candleCluster(g, -12.6, 0.43, -29.15, 4);
  ctx.addCollider(0, { x1: -14.5, x2: -13.5, z1: -30.3, z2: -28.0, tag: 'sofa' });
  ctx.addCollider(0, { x1: -13.1, x2: -12.1, z1: -29.65, z2: -28.65, tag: 'table' });
  ctx.addCollider(0, { x1: -11.65, x2: -10.65, z1: -30.6, z2: -29.6, tag: 'chair' });
  ctx.addCollider(0, { x1: -11.65, x2: -10.65, z1: -28.7, z2: -27.7, tag: 'chair' });
  ctx.addCollider(0, { x1: -14.15, x2: -13.75, z1: -27.7, z2: -27.3, tag: 'table' });

  /* Treatment suites behind slatted screens (east side) */
  const px = -4.9;
  const screens = [[-31.35, -29.72], [-28.68, -25.02], [-24.0, -22.45]];
  for (const [a, b] of screens) {
    slatScreen(g, { axis: 'z', x: px, z: (a + b) / 2, width: b - a, height: 2.52, y0: 0, count: Math.round((b - a) / 0.13), depth: 0.1, thick: 0.06, material: 'teak', cast: true });
    ctx.addCollider(0, { x1: px - 0.1, x2: px + 0.1, z1: a, z2: b, tag: 'screen' });
  }
  // Cross screen dividing the two treatment rooms
  slatScreen(g, { axis: 'x', x: -2.55, z: -26.85, width: 4.5, height: 2.52, y0: 0, count: 33, depth: 0.1, thick: 0.06, material: 'teak', cast: true });
  ctx.addCollider(0, { x1: -4.8, x2: -0.4, z1: -26.95, z2: -26.75, tag: 'screen' });
  // Teak thresholds at the two suite openings
  for (const z of [-29.2, -24.5]) box(0.26, 0.025, 1.02, mat('teakDark', 0.3, 0.6), px, 0.02, z, { parent: g, cast: false });

  massageBed(g, -1.85, -29.25);
  ctx.addCollider(0, { x1: -2.45, x2: -1.05, z1: -30.38, z2: -28.12, tag: 'bed' });
  massageBed(g, -1.85, -24.35);
  ctx.addCollider(0, { x1: -2.45, x2: -1.05, z1: -25.48, z2: -23.22, tag: 'bed' });
  // Linen chest on the east wall of each suite
  box(0.48, 0.82, 1.5, mat('teak', 0.6, 1.4), 1.48, 0.43, -29.3, { parent: g });
  box(0.54, 0.05, 1.6, mat('teakDark', 0.6, 1.4), 1.48, 0.86, -29.3, { parent: g });
  candleCluster(g, 1.48, 0.89, -29.3, 3);
  box(0.48, 0.82, 1.5, mat('teak', 0.6, 1.4), 1.48, 0.43, -24.3, { parent: g });
  box(0.54, 0.05, 1.6, mat('teakDark', 0.6, 1.4), 1.48, 0.86, -24.3, { parent: g });
  potPlant(g, 1.35, 0.01, -30.75, { kind: 'flower', scale: 1.1, pot: 'stone', potR: 0.28, potH: 0.44 });
  potPlant(g, 1.35, 0.01, -22.95, { kind: 'fern', scale: 1.1, pot: 'ceramicDark', potR: 0.3, potH: 0.46 });
  ctx.addCollider(0, { x1: 1.0, x2: 1.75, z1: -30.1, z2: -28.5, tag: 'chest' });
  ctx.addCollider(0, { x1: 1.0, x2: 1.75, z1: -25.1, z2: -23.5, tag: 'chest' });

  /* Corridor side console + flower petals bowl */
  box(1.9, 0.82, 0.44, mat('teak', 1.4, 0.6), -8.8, 0.42, z1 + 0.42, { parent: g });
  mixer(g, -8.8, 0.86, z1 + 0.42);
  ctx.addCollider(0, { x1: -9.8, x2: -7.8, z1: z1 + 0.15, z2: z1 + 0.72, tag: 'console' });
  wallSconce(g, -10.4, 1.95, z1 + 0.25, 0, { scale: 1.0 });
  wallSconce(g, -6.2, 1.95, z1 + 0.25, 0, { scale: 1.0 });

  /* Plants by the entrance and in corners */
  for (const [x, z, kind, sc, pot] of [[-14.1, -22.75, 'tallPalm', 0.95, 'stone'], [-0.2, -31.05, 'monstera', 1.1, 'terracotta'], [-0.15, -22.85, 'fern', 1.05, 'stone'], [-9.35, -31.25, 'flower', 1.0, 'ceramicDark']]) {
    potPlant(g, x, 0.01, z, { kind, scale: sc, pot, potR: 0.32, potH: 0.5 });
    ctx.addCollider(0, { x1: x - 0.3, x2: x + 0.3, z1: z - 0.3, z2: z + 0.3, tag: 'planter' });
  }

  /* Pendants */
  for (const [x, z, r, drop] of [[-7.25, -26.6, 0.3, 0.72], [-12.6, -29.15, 0.34, 0.95], [-8.6, -30.3, 0.24, 0.6], [-1.85, -29.25, 0.26, 0.66], [-1.85, -24.35, 0.26, 0.66]]) {
    pendantDome(g, x, H, z, { r, drop, h: r * 0.95 });
  }

  ctx.light('spa', { x: -12.6, y: 2.05, z: -29.15, color: 0xffc287, intensity: 16, distance: 10 });
  ctx.light('spa', { x: -8.5, y: 2.3, z: -25.6, color: 0xffc994, intensity: 12, distance: 10 });
  ctx.light('spa', { x: -1.85, y: 2.15, z: -29.25, color: 0xffbe80, intensity: 10, distance: 8 });
  ctx.light('spa', { x: -1.85, y: 2.15, z: -24.35, color: 0xffbe80, intensity: 10, distance: 8 });
  ctx.light('spa', { x: -7.25, y: 2.0, z: -28.6, color: 0xffcb96, intensity: 8, distance: 7 });
}

function mixer(parent, x, y, z) {
  cyl(0.26, 0.16, 0.09, mat('ceramicSage'), x, y + 0.045, z, { parent, seg: 20 });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(i % 2 ? 'linenWhite' : 'terracotta', 1, 1));
    m.position.set(x + Math.cos(a) * 0.13, y + 0.11, z + Math.sin(a) * 0.1);
    m.scale.set(1, 0.6, 1);
    m.castShadow = false;
    parent.add(m);
  }
  // frangipani blossom
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat('linenWhite', 1, 1));
    petal.position.set(x - 0.05 + Math.cos(a) * 0.055, y + 0.16, z - 0.02 + Math.sin(a) * 0.055);
    petal.scale.set(1, 0.28, 0.6);
    petal.castShadow = false;
    parent.add(petal);
  }
}
