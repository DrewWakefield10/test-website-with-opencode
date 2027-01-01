import * as THREE from 'three';
import { mat, createSignMaterial } from '../materials.js';
import { box, planeY, cyl, GEO, group as groupAt } from '../primitives.js';
import { wallX, wallZ, floorSlab, ceiling, slatScreen, frameX } from '../architecture.js';
import { armchair, coffeeTable, rug, tableLamp, potPlant } from '../props.js';

function bookshelf(parent, x, z, ry, length, opts = {}) {
  const { height = 2.72, depth = 0.36, shelves = 6, y0 = 0 } = opts;
  const g = new THREE.Group();
  g.position.set(x, y0, z);
  g.rotation.y = ry;
  parent.add(g);
  // Carcass
  box(length + 0.08, height, depth, mat('teakDark', Math.max(1, length / 1.5), 2.4), 0, height / 2, -0.02, { parent: g });
  box(length + 0.16, 0.09, depth + 0.1, mat('teak', 2, 0.5), 0, height + 0.04, 0.01, { parent: g });
  box(length + 0.1, 0.16, depth + 0.04, mat('teakDark', 2, 0.4), 0, 0.08, 0.0, { parent: g });
  const inner = depth - 0.06;
  const shelfGap = (height - 0.2) / shelves;
  for (let s = 0; s < shelves; s++) {
    const sy = 0.18 + s * shelfGap;
    box(length, 0.045, depth - 0.02, mat('teak', Math.max(1, length / 1.2), 0.4), 0, sy, 0.01, { parent: g, cast: false });
  }
  // Books as one instanced draw per bay
  const perRow = Math.floor((length - 0.08) / 0.048);
  const maxCount = perRow * shelves;
  const inst = new THREE.InstancedMesh(GEO.UNIT_BOX, new THREE.MeshStandardMaterial({ roughness: 0.86 }), maxCount);
  const palette = [0x7c3b2a, 0x2f4a43, 0xbfa27a, 0x3e4d63, 0x9a6a45, 0xd8c7a8, 0x59372c, 0x6d7a5b, 0x8a4f3a, 0x24352f, 0xc9b18d, 0x4f3b58];
  const color = new THREE.Color();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  let idx = 0;
  let seed = 1337;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let s = 0; s < shelves; s++) {
    const base = 0.2 + s * shelfGap;
    const headroom = shelfGap - 0.07;
    let cursor = -length / 2 + 0.05;
    while (cursor < length / 2 - 0.06 && idx < maxCount) {
      if (rand() < 0.1) { cursor += 0.08 + rand() * 0.2; continue; }
      const thick = 0.026 + rand() * 0.024;
      const tall = Math.min(headroom, 0.22 + rand() * 0.16);
      const deep = inner * (0.62 + rand() * 0.3);
      const lean = rand() < 0.12 ? 0.12 : 0;
      e.set(0, 0, lean); q.setFromEuler(e);
      m.compose(new THREE.Vector3(cursor + thick / 2, base + tall / 2, 0.02 + (rand() - 0.5) * 0.03), q, new THREE.Vector3(thick, tall, deep));
      inst.setMatrixAt(idx, m);
      color.setHex(palette[Math.floor(rand() * palette.length)]);
      color.offsetHSL(0, 0, (rand() - 0.5) * 0.08);
      inst.setColorAt(idx, color);
      idx++;
      cursor += thick + 0.004;
    }
  }
  inst.count = idx;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.castShadow = false;
  inst.receiveShadow = true;
  g.add(inst);
  return g;
}

export function buildLibrary(ctx) {
  const g = ctx.zone('library').group;
  const x1 = -29.7, x2 = -21.4, z1 = -22, z2 = -10;
  const H = 3.06;

  floorSlab(g, x1, x2, z1, z2, 0.0, 'floorWood', { unit: 2.2 });
  ceiling(g, x1, x2, z1, z2, H, 'plasterWarm', { unit: 3 });
  // Dark timber cornice around the room
  box(x2 - x1, 0.16, 0.16, mat('teakDark', 4, 0.6), (x1 + x2) / 2, H - 0.16, z1 + 0.2, { parent: g, cast: false });
  box(x2 - x1, 0.16, 0.16, mat('teakDark', 4, 0.6), (x1 + x2) / 2, H - 0.16, z2 - 0.14, { parent: g, cast: false });

  // Shell walls (the window-free, book-lined room)
  wallZ(g, x1 + 0.08, z1, z2, 0, H, { thick: 0.2, material: 'plasterWarm' });
  wallX(g, z1 + 0.08, x1, x2, 0, H, { thick: 0.2, material: 'plasterWarm' });
  wallZ(g, x2 - 0.08, z1, z2, 0, H, { thick: 0.2, material: 'plasterWarm' });
  // South wall with the door opening x[-26.1,-24.9]
  wallX(g, z2 - 0.1, x1, -26.1, 0, H, { thick: 0.2 });
  wallX(g, z2 - 0.1, -24.9, x2, 0, H, { thick: 0.2 });
  wallX(g, z2 - 0.1, -26.1, -24.9, 2.28, H - 2.28, { thick: 0.2 });
  frameX(g, -26.1, -24.9, 0, 2.28, z2 - 0.1, { mullions: 1, depth: 0.24, material: 'teakDark' });

  /* Book walls */
  bookshelf(g, -29.18, -16.0, Math.PI / 2, 11.0, { shelves: 6 });
  bookshelf(g, -25.7, -21.55, 0, 6.9, { shelves: 6 });
  ctx.addCollider(0, { x1: -29.6, x2: -28.9, z1: -21.6, z2: -10.35, tag: 'shelf' });
  ctx.addCollider(0, { x1: -29.2, x2: -22.2, z1: -22.0, z2: -21.3, tag: 'shelf' });

  // Rolling library ladder on a brass rail
  cyl(0.02, 0.02, 10.4, mat('brass', 0.2, 6), -28.82, 2.46, -16.0, { parent: g, rx: Math.PI / 2, seg: 8, cast: false });
  for (const dz of [-0.17, 0.17]) {
    box(0.06, 2.55, 0.045, mat('teak', 1, 2), -28.52, 1.28, -18.3 + dz, { parent: g, rx: 0, rz: 0.12 });
  }
  for (let i = 0; i < 6; i++) box(0.3, 0.04, 0.4, mat('teak', 1, 1), -28.66 + i * 0.05, 0.28 + i * 0.36, -18.3, { parent: g });
  ctx.addCollider(0, { x1: -28.86, x2: -28.36, z1: -18.58, z2: -18.02, tag: 'ladder' });

  /* Reading table in the middle of the room */
  const tx = -25.55, tz = -16.15;
  rug(g, tx, 0.01, tz, 4.4, 3.4);
  box(2.5, 0.08, 1.06, mat('teak', 2, 0.8), tx, 0.76, tz, { parent: g });
  box(2.2, 0.62, 0.14, mat('teakDark', 2, 1), tx, 0.42, tz, { parent: g });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(0.1, 0.72, 0.1, mat('teakDark', 1, 1), tx + sx * 1.05, 0.36, tz + sz * 0.4, { parent: g });
  }
  // Table lamps, books and a bowl
  tableLampAt(g, tx - 0.75, 0.8, tz, 0.85, 'brass');
  tableLampAt(g, tx + 0.75, 0.8, tz, 0.85, 'ceramicSage');
  box(0.34, 0.05, 0.25, mat('terracotta', 1, 1), tx - 0.15, 0.825, tz + 0.15, { parent: g, ry: 0.2 });
  box(0.3, 0.04, 0.22, mat('linen', 1, 1), tx - 0.14, 0.87, tz + 0.15, { parent: g, ry: -0.12 });
  cyl(0.2, 0.12, 0.1, mat('ceramic'), tx + 0.25, 0.85, tz - 0.2, { parent: g, seg: 18 });
  ctx.addCollider(0, { x1: tx - 1.3, x2: tx + 1.3, z1: tz - 0.55, z2: tz + 0.55, tag: 'table' });
  // Four chairs (two per long side) pulled slightly out
  for (const [cx, cz, ry] of [[tx - 0.6, tz - 0.86, 0], [tx + 0.6, tz - 0.86, 0], [tx - 0.6, tz + 0.86, Math.PI], [tx + 0.6, tz + 0.86, Math.PI]]) {
    readingChair(g, cx, 0, cz, ry);
    ctx.addCollider(0, { x1: cx - 0.3, x2: cx + 0.3, z1: cz - 0.3, z2: cz + 0.3, tag: 'chair' });
  }

  /* Armchair corner by the door (south-east) */
  armchairAt(g, -22.55, 0, -12.35, Math.PI * 0.82, 'jute', 'linenSand');
  armchairAt(g, -23.55, 0, -13.25, Math.PI * 0.3, 'linen', 'linenSand');
  coffeeTableAt(g, -23.15, 0, -12.55, 0.42);
  ctx.addCollider(0, { x1: -23.05, x2: -22.05, z1: -12.85, z2: -11.85, tag: 'chair' });
  ctx.addCollider(0, { x1: -24.05, x2: -23.05, z1: -13.75, z2: -12.75, tag: 'chair' });
  ctx.addCollider(0, { x1: -23.65, x2: -22.65, z1: -13.05, z2: -12.05, tag: 'table' });

  /* Honesty coffee bar along the south wall east of the door */
  box(2.2, 0.86, 0.56, mat('teak', 1.5, 0.8), -23.15, 0.43, -10.48, { parent: g });
  box(2.3, 0.06, 0.64, mat('stoneBase', 1.2, 0.4), -23.15, 0.89, -10.48, { parent: g });
  // Coffee machine, jars and cups
  box(0.38, 0.44, 0.34, mat('iron'), -23.75, 1.14, -10.5, { parent: g });
  box(0.3, 0.1, 0.3, mat('chrome'), -23.75, 0.98, -10.42, { parent: g, cast: false });
  for (const dx of [-0.2, 0.0, 0.2, 0.4, 0.6]) {
    cyl(0.055, 0.06, 0.2, mat('glass'), -23.15 + dx, 1.02, -10.5, { parent: g, seg: 12, cast: false });
  }
  for (const [dx, matName] of [[-0.26, 'jute'], [-0.1, 'ceramicDark'], [0.06, 'brassDark'], [0.22, 'jute']]) {
    cyl(0.075, 0.075, 0.22, mat(matName), -22.2 + dx, 1.03, -10.52, { parent: g, seg: 12, cast: false });
  }
  for (let i = 0; i < 4; i++) cyl(0.045, 0.035, 0.08, mat('ceramic'), -23.6 + (i % 2) * 0.14, 0.96, -10.3 + Math.floor(i / 2) * 0.12, { parent: g, seg: 12, cast: false });
  ctx.addCollider(0, { x1: -24.3, x2: -22.0, z1: -10.78, z2: -10.15, tag: 'bar' });
  const wallArt = createSignMaterial([{ text: 'THE READING ROOM', size: 84, spacing: 14, color: '#d9b988' }], { width: 1200, height: 180 });
  planeY(3.6, 0.54, wallArt, -24.4, 2.62, z2 - 0.215, { parent: g, ry: Math.PI });

  /* Clerestory glow panels — the room has no exterior window, so warm
     diffused panels stand in for borrowed light high on the east wall. */
  for (const z of [-12.6, -15.4, -18.2]) {
    box(0.04, 1.0, 1.5, mat('lampCream'), x2 - 0.21, 2.45, z, { parent: g, cast: false });
    box(0.06, 1.12, 0.08, mat('teakDark', 1, 1), x2 - 0.22, 2.45, z - 0.79, { parent: g, cast: false });
    box(0.06, 1.12, 0.08, mat('teakDark', 1, 1), x2 - 0.22, 2.45, z + 0.79, { parent: g, cast: false });
    for (let i = 0; i < 3; i++) box(0.05, 1.0, 0.035, mat('teakDark', 1, 1), x2 - 0.22, 2.45, z - 0.38 + i * 0.38, { parent: g, cast: false });
    slatScreen(g, { axis: 'z', x: x2 - 0.25, z, width: 1.62, height: 1.14, y0: 1.88, count: 10, depth: 0.05, material: 'teakDark', cast: false });
  }

  /* Reading nook bench under a framed print on the south-west wall */
  box(1.9, 0.44, 0.52, mat('teak', 1.5, 0.6), -28.1, 0.24, -13.2, { parent: g, ry: 0 });
  box(1.8, 0.12, 0.46, mat('linenWhite', 1.5, 0.5), -28.1, 0.52, -13.2, { parent: g, rx: 0 });
  for (let i = 0; i < 3; i++) box(0.5, 0.44, 0.14, mat(i === 1 ? 'linenSand' : 'linen', 1, 1), -28.7 + i * 0.6, 0.78, -13.35, { parent: g, rx: -0.18 });
  ctx.addCollider(0, { x1: -29.1, x2: -27.1, z1: -13.55, z2: -12.85, tag: 'bench' });

  /* Plants and side lamps */
  for (const [x, z, kind, sc, pot] of [[-28.6, -10.85, 'fern', 1.1, 'ceramicDark'], [-22.05, -20.9, 'monstera', 1.15, 'stone'], [-28.75, -20.8, 'flower', 1.0, 'terracotta']]) {
    potPlant(g, x, 0, z, { kind, scale: sc, pot, potR: 0.32, potH: 0.5 });
    ctx.addCollider(0, { x1: x - 0.3, x2: x + 0.3, z1: z - 0.3, z2: z + 0.3, tag: 'planter' });
  }

  ctx.light('library', { x: -25.6, y: 2.5, z: -16.1, color: 0xffd2a0, intensity: 19, distance: 11 });
  ctx.light('library', { x: -25.2, y: 2.5, z: -11.8, color: 0xffd2a0, intensity: 13, distance: 9 });
  ctx.light('library', { x: -25.6, y: 2.5, z: -19.8, color: 0xffd2a0, intensity: 13, distance: 9 });
}

/* Local helpers built on the shared prop kit, kept small and explicit. */
function tableLampAt(parent, x, y, z, scale, base) {
  return tableLamp(parent, x, y, z, { scale, base });
}
function armchairAt(parent, x, y, z, ry, fabric, accent) {
  return armchair(parent, x, y, z, ry, { fabric, accent });
}
function coffeeTableAt(parent, x, y, z, r) {
  return coffeeTable(parent, x, y, z, { r });
}
function readingChair(parent, x, y, z, ry) {
  const g = groupAt(parent, x, y, z, ry);
  box(0.46, 0.07, 0.44, mat('rattan', 1.2, 1), 0, 0.45, 0, { parent: g });
  box(0.46, 0.5, 0.05, mat('teakSlat', 1.2, 1), 0, 0.72, -0.2, { parent: g, rx: -0.12 });
  box(0.42, 0.08, 0.4, mat('linenSand', 1, 1), 0, 0.5, 0.01, { parent: g });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(0.045, 0.44, 0.045, mat('teakDark', 1, 1), sx * 0.2, 0.22, sz * 0.18, { parent: g });
  }
  return g;
}
