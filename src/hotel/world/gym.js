import * as THREE from 'three';
import { mat, createSignMaterial } from '../materials.js';
import { box, planeY, cyl, sphere, contactShadow, group, GEO } from '../primitives.js';
import { floorSlab, ceiling, wallZ, wallX } from '../architecture.js';
import { potPlant, pendantDome } from '../props.js';

function treadmill(parent, x, z) {
  const g = group(parent, x, 0.006, z, 0);
  // Running deck
  box(0.82, 0.14, 1.95, mat('iron', 1, 1), 0, 0.2, 0, { parent: g });
  box(0.6, 0.025, 1.62, mat('dark', 1, 2), 0, 0.285, 0.05, { parent: g, cast: false });
  for (const sx of [-1, 1]) box(0.07, 0.1, 1.9, mat('chrome', 0.5, 2), sx * 0.36, 0.29, 0, { parent: g, cast: false });
  // Uprights and console
  for (const sx of [-1, 1]) cyl(0.032, 0.04, 1.1, mat('iron', 1, 1), sx * 0.38, 0.78, -0.82, { parent: g, rx: -0.16, seg: 8 });
  box(0.86, 0.24, 0.1, mat('iron', 1, 1), 0, 1.33, -0.9, { parent: g, rx: -0.38 });
  box(0.46, 0.17, 0.013, mat('lampCream'), 0, 1.34, -0.84, { parent: g, rx: -0.38, cast: false });
  box(0.84, 0.045, 0.05, mat('chrome', 1, 0.3), 0, 1.12, -0.68, { parent: g });
  contactShadow(g, 1.35, 2.4, 0, 0, 0.02, 0.5);
  return g;
}

function spinBike(parent, x, z) {
  const g = group(parent, x, 0.006, z, 0);
  // Flywheel + frame
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 24), mat('iron', 1, 1));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.42, -0.62);
  wheel.castShadow = true;
  g.add(wheel);
  box(0.07, 0.7, 0.07, mat('teakDark', 1, 1), 0, 0.42, -0.32, { parent: g, rx: 0.42 });
  box(0.07, 0.68, 0.07, mat('teakDark', 1, 1), 0, 0.45, 0.25, { parent: g, rx: -0.36 });
  box(0.07, 0.07, 1.0, mat('teakDark', 1, 1), 0, 0.78, -0.08, { parent: g });
  // Seat post + saddle
  box(0.06, 0.5, 0.06, mat('chrome', 1, 1), 0, 0.88, 0.3, { parent: g, rx: -0.2 });
  const seat = new THREE.Mesh(GEO.UNIT_SPHERE, mat('dark', 1, 1));
  seat.scale.set(0.3, 0.09, 0.48);
  seat.position.set(0, 1.08, 0.24);
  seat.castShadow = true;
  g.add(seat);
  // Handlebar
  cyl(0.03, 0.03, 0.56, mat('chrome', 1, 1), 0, 1.1, -0.68, { parent: g, rz: Math.PI / 2, seg: 8 });
  const top = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 14, Math.PI), mat('chrome', 1, 1));
  top.position.set(0, 1.08, -0.66);
  top.rotation.set(0, 0, Math.PI);
  g.add(top);
  // Cross base
  box(0.08, 0.08, 0.9, mat('iron', 1, 1), 0, 0.07, 0, { parent: g });
  box(0.62, 0.08, 0.08, mat('iron', 1, 1), 0, 0.07, 0.34, { parent: g });
  box(0.62, 0.08, 0.08, mat('iron', 1, 1), 0, 0.07, -0.34, { parent: g });
  // Console
  box(0.24, 0.14, 0.05, mat('iron', 1, 1), 0, 1.15, -0.72, { parent: g, rx: -0.6 });
  contactShadow(g, 0.9, 1.55, 0, 0, 0.02, 0.45);
  return g;
}

function weightRack(parent, x, z) {
  const g = group(parent, x, 0.006, z, 0);
  const L = 3.6;
  // Two-tier dumbbell rack against the wall
  for (const y of [0.55, 1.02]) {
    box(0.6, 0.07, L, mat('teakDark', 0.6, 3), 0, y, 0, { parent: g });
    box(0.07, 0.1, L, mat('iron', 0.3, 3), 0.29, y + 0.06, 0, { parent: g });
  }
  for (const sz of [-1, 1]) {
    box(0.56, 0.42, 0.09, mat('iron', 0.5, 0.6), 0, 0.22, sz * (L / 2 - 0.12), { parent: g });
    box(0.1, 0.62, 0.1, mat('iron', 1, 1), -0.22, 0.6, sz * (L / 2 - 0.12), { parent: g });
  }
  // Dumbbells (instanced handles + heads for each tier)
  const n = 11;
  const heads = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 12), mat('iron', 1, 1), n * 4);
  const handles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 8), mat('chrome', 1, 1), n * 2);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  let hi = 0, gi = 0;
  for (let tier = 0; tier < 2; tier++) {
    const y = tier === 0 ? 0.58 : 1.05;
    for (let i = 0; i < n; i++) {
      const zz = -L / 2 + 0.32 + i * ((L - 0.64) / (n - 1));
      const s = 0.8 + (i % 3) * 0.14;
      e.set(0, 0, Math.PI / 2); q.setFromEuler(e);
      // handle along x
      m.compose(new THREE.Vector3(0.02, y + 0.08, zz), q, new THREE.Vector3(1, 1, 1));
      handles.setMatrixAt(gi++, m);
      for (const sx of [-0.2, 0.2]) {
        m.compose(new THREE.Vector3(0.02 + sx, y + 0.08, zz), q, new THREE.Vector3(s, 1, s));
        heads.setMatrixAt(hi++, m);
      }
    }
  }
  handles.count = gi; heads.count = hi;
  handles.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  g.add(handles, heads);
  // Kettlebells on the floor in front
  for (let i = 0; i < 4; i++) {
    const b = sphere(0.12, mat('iron', 1, 1), -0.62, 0.13, -1.1 + i * 0.7, { parent: g, low: true });
    b.scale.set(0.24, 0.25, 0.24);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.026, 8, 12, Math.PI), mat('iron', 1, 1));
    handle.position.set(-0.62, 0.25, -1.1 + i * 0.7);
    handle.castShadow = true;
    g.add(handle);
  }
  contactShadow(g, 1.6, L + 0.5, 0, 0, 0, 0.5);
  return g;
}

function benchPress(parent, x, z) {
  const g = group(parent, x, 0.006, z, 0);
  // Bench
  box(0.34, 0.1, 1.25, mat('dark', 1, 1.4), 0, 0.48, 0.4, { parent: g });
  for (const sz of [0.0, 0.82]) box(0.5, 0.06, 0.08, mat('iron', 1, 0.4), 0, 0.08, sz, { parent: g });
  box(0.08, 0.42, 0.08, mat('iron', 1, 1), 0, 0.27, -0.1, { parent: g });
  box(0.08, 0.42, 0.08, mat('iron', 1, 1), 0, 0.27, 0.86, { parent: g });
  // Press uprights + bar + plates
  for (const sx of [-1, 1]) {
    box(0.08, 1.5, 0.08, mat('iron', 1, 1), sx * 0.52, 0.75, -0.34, { parent: g });
    box(0.3, 0.07, 0.09, mat('iron', 1, 1), sx * 0.48, 0.62, -0.44, { parent: g });
    box(0.08, 0.08, 0.6, mat('iron', 1, 1), sx * 0.52, 0.07, -0.2, { parent: g });
  }
  cyl(0.022, 0.022, 2.0, mat('chrome', 1, 1), 0, 1.36, -0.44, { parent: g, rz: Math.PI / 2, seg: 8 });
  for (const sx of [-0.78, -0.66, 0.66, 0.78]) cyl(0.24, 0.24, 0.055, mat('iron', 1, 1), sx, 1.36, -0.44, { parent: g, rz: Math.PI / 2, seg: 20 });
  contactShadow(g, 1.8, 2.4, 0, 0, 0, 0.5);
  return g;
}

export function buildGym(ctx) {
  const g = ctx.zone('gym').group;
  const x1 = 2.0, x2 = 14.0, z1 = -31.8, z2 = -22.0;
  const H = 3.06;

  floorSlab(g, x1, x2, z1, z2, 0.006, 'floorWood', { unit: 2.2 });
  ceiling(g, x1, x2, z1, z2, H, 'plasterWarm', { unit: 3.2 });
  // North and east walls (west wall shared with the spa, south wall from the shell)
  wallX(g, z1 + 0.08, x1, x2, 0, H, { thick: 0.2, material: 'plasterWarm', rx: 6 });
  wallZ(g, x2 - 0.08, z1, z2, 0, H, { thick: 0.2, material: 'plasterWarm', ry: 4 });
  // Door casing on the south wall
  const dm = mat('teakDark', 1, 1.6);
  box(0.14, 2.5, 0.28, dm, 8.13, 1.25, -21.85, { parent: g });
  box(0.14, 2.5, 0.28, dm, 9.67, 1.25, -21.85, { parent: g });
  box(1.7, 0.15, 0.3, dm, 8.9, 2.56, -21.85, { parent: g });

  /* Exposed rafters and linear ceiling lights */
  for (const z of [-30.6, -28.6, -26.6, -24.6, -22.8]) {
    box(11.7, 0.12, 0.16, mat('teakDark', 5, 0.8), 8.0, 2.96, z, { parent: g, cast: false });
  }
  for (const x of [4.6, 8.0, 11.4]) {
    box(0.16, 0.05, 7.4, mat('lampCream'), x, 2.94, -27.0, { parent: g, cast: false });
    box(0.22, 0.07, 7.5, mat('teakDark', 0.4, 4), x, 2.985, -27.0, { parent: g, cast: false });
  }

  /* Mirror wall across the north side */
  planeY(10.6, 2.1, mat('mirror'), 8.0, 1.98, z1 + 0.195, { parent: g });
  for (const x of [2.65, 5.4, 8.0, 10.6, 13.35]) box(0.07, 2.2, 0.07, mat('teakDark', 1, 1), x, 1.98, z1 + 0.21, { parent: g, cast: false });
  box(10.9, 0.09, 0.1, mat('teakDark', 4, 0.4), 8.0, 3.08, z1 + 0.21, { parent: g, cast: false });
  box(10.9, 0.1, 0.1, mat('teakDark', 4, 0.4), 8.0, 0.9, z1 + 0.21, { parent: g, cast: false });
  const sign = createSignMaterial([{ text: 'FITNESS PAVILION', size: 70, spacing: 14, color: '#ead4aa' }], { width: 1200, height: 160 });
  planeY(2.7, 0.36, sign, 8.0, 2.84, z1 + 0.195, { parent: g });

  /* Turf lane along the mirror with agility ladder and kettlebells */
  box(11.1, 0.035, 1.15, mat('hedge', 4, 0.5), 8.0, 0.025, -30.78, { parent: g, cast: false });
  for (let i = 0; i < 9; i++) box(0.045, 0.012, 0.52, mat('canvasCream', 0.5, 0.3), 5.1 + i * 0.42, 0.05, -30.78, { parent: g, cast: false });
  for (const [x, z, s] of [[10.2, -30.72, 1.0], [10.65, -30.66, 0.85], [11.05, -30.78, 0.9]]) {
    const b = sphere(0.14 * s, mat('iron', 1, 1), x, 0.19, z, { parent: g, low: true });
    b.scale.set(0.28 * s, 0.3 * s, 0.28 * s);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.09 * s, 0.028, 8, 12, Math.PI), mat('iron', 1, 1));
    h.position.set(x, 0.3 * s + 0.02, z);
    h.castShadow = true;
    g.add(h);
  }

  /* Cardio row facing the mirror */
  const treadmills = [4.15, 5.6, 7.05];
  for (const x of treadmills) {
    treadmill(g, x, -24.05);
    ctx.addCollider(0, { x1: x - 0.46, x2: x + 0.46, z1: -25.1, z2: -22.98, tag: 'treadmill' });
  }
  for (const x of [11.1, 12.45]) {
    spinBike(g, x, -24.05);
    ctx.addCollider(0, { x1: x - 0.32, x2: x + 0.32, z1: -24.95, z2: -23.2, tag: 'bike' });
  }

  /* Yoga mats along the west side */
  const matCols = ['ceramicSage', 'terracotta', 'linenSand', 'jute'];
  for (let i = 0; i < 4; i++) {
    box(0.62, 0.018, 1.78, mat(matCols[i], 0.6, 1.2), 3.05, 0.024, -28.95 + i * 1.62, { parent: g, cast: false });
  }
  // Foam rollers / blocks by the mats
  for (let i = 0; i < 3; i++) cyl(0.075, 0.075, 0.32, mat('ceramicSage'), 3.55, 0.085, -29.55 + i * 0.3, { parent: g, rz: Math.PI / 2, seg: 12, cast: false });

  /* Free-weight zone on the east side */
  weightRack(g, 13.05, -28.6);
  ctx.addCollider(0, { x1: 12.45, x2: 13.75, z1: -30.55, z2: -26.65, tag: 'weights' });
  benchPress(g, 11.35, -28.6);
  ctx.addCollider(0, { x1: 10.55, x2: 12.15, z1: -29.35, z2: -27.55, tag: 'bench' });

  /* Water station and planting by the entrance */
  box(1.15, 0.86, 0.46, mat('teak', 0.8, 0.5), 13.1, 0.43, -22.55, { parent: g });
  box(1.24, 0.055, 0.54, mat('stoneBase', 0.8, 0.4), 13.1, 0.89, -22.55, { parent: g });
  cyl(0.14, 0.17, 0.36, mat('glass'), 13.3, 1.1, -22.55, { parent: g, seg: 14, cast: false });
  cyl(0.06, 0.07, 0.22, mat('ceramic'), 12.85, 1.03, -22.52, { parent: g, seg: 12, cast: false });
  for (let i = 0; i < 4; i++) cyl(0.04, 0.032, 0.085, mat('ceramic'), 12.62 + (i % 2) * 0.14, 0.97, -22.45 + Math.floor(i / 2) * 0.14, { parent: g, seg: 10, cast: false });
  ctx.addCollider(0, { x1: 12.48, x2: 13.74, z1: -22.86, z2: -22.2, tag: 'water' });
  potPlant(g, 2.75, 0.006, -22.85, { kind: 'monstera', scale: 1.15, pot: 'stone', potR: 0.34, potH: 0.52 });
  potPlant(g, 8.0, 0.006, -22.75, { kind: 'fern', scale: 0.9, pot: 'ceramicDark', potR: 0.26, potH: 0.4 });
  ctx.addCollider(0, { x1: 2.4, x2: 3.1, z1: -23.2, z2: -22.5, tag: 'planter' });

  ctx.light('gym', { x: 5.2, y: 2.5, z: -26.6, color: 0xfff0dc, intensity: 18, distance: 12 });
  ctx.light('gym', { x: 10.8, y: 2.5, z: -26.6, color: 0xfff0dc, intensity: 18, distance: 12 });
  ctx.light('gym', { x: 12.9, y: 1.7, z: -22.9, color: 0xffe6c4, intensity: 7, distance: 6 });
}
