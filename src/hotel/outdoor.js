import * as THREE from 'three';
import { mat, foliageMat } from './materials.js';
import { box, cyl, contactShadow, group, sphere } from './primitives.js';
import { bladeGeometry } from './foliagegeo.js';

/* Poolside and garden furniture, plus the LOD palm system. Palms are the most
   repeated object in the scene, so each detail level draws its crown of
   fronds as one InstancedMesh and the whole tree switches detail by distance. */

/* One curved blade per frond: base at the crown, arching up then drooping.
   Its width stays horizontal (X) so the crown reads as a fountain of fronds
   instead of a fan of vertical blades. */
const FROND_GEO = bladeGeometry({ arch: 0.55, droop: 0.78, fold: 0.14, rows: 5 });

const frondMat = foliageMat('leafPalm');
const palmTrunkMat = foliageMat('palmTrunk');

function pillowMesh(parent, w, h, d, x, y, z, matName, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), mat(matName, 1, 1));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  parent.add(m);
  return m;
}

export function sunLounger(parent, x, z, ry, opts = {}) {
  const { cushion = 'linenWhite', y = 0 } = opts;
  const g = group(parent, x, y, z, ry);
  const wood = mat('teak', 1.5, 1);
  // Side rails
  for (const sx of [-1, 1]) {
    box(0.06, 0.1, 2.05, wood, sx * 0.4, 0.33, 0.0, { parent: g });
    for (const sz of [-0.82, 0.82]) box(0.07, 0.31, 0.07, mat('teakDark', 1, 1), sx * 0.4, 0.155, sz, { parent: g });
  }
  // Flat seat
  box(0.78, 0.11, 1.3, mat(cushion, 1, 1.5), 0, 0.43, 0.36, { parent: g });
  // Raised back
  const back = group(g, 0, 0.43, -0.28);
  back.rotation.x = 0.64;
  box(0.78, 0.11, 0.92, mat(cushion, 1, 1.2), 0, 0, -0.44, { parent: back });
  // Small woven head cushion
  pillowMesh(back, 0.48, 0.15, 0.3, 0, 0.1, -0.66, 'linenSand', 0.1, 0, 0);
  contactShadow(g, 1.35, 2.5, 0, 0, 0.05, 0.5);
  return g;
}

export function umbrella(parent, x, z, opts = {}) {
  const { r = 1.4, h = 2.5, y = 0, canopy = 'canvasCream', ry = 0.3, pole = 'teakDark' } = opts;
  const g = group(parent, x, y, z, ry);
  cyl(0.035, 0.045, h, mat(pole, 1, 2), 0, h / 2, 0, { parent: g, seg: 10 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 0.46, 18, 1, true), mat(canopy));
  cone.position.y = h + 0.13;
  cone.castShadow = true;
  cone.receiveShadow = false;
  g.add(cone);
  // Valance band
  cyl(r * 0.995, r * 0.995, 0.08, mat(canopy), 0, h - 0.1, 0, { parent: g, seg: 18, cast: false });
  sphere(0.055, mat('teakDark', 1, 1), 0, h + 0.4, 0, { parent: g });
  contactShadow(g, r * 2.3, r * 2.3, 0, 0, 0, 0.34);
  return g;
}

export function daybed(parent, x, z, ry, opts = {}) {
  const { w = 1.9, d = 1.15, y = 0, canopy = false, fabric = 'linen' } = opts;
  const g = group(parent, x, y, z, ry);
  const wood = mat('teak', 1.5, 1);
  box(w, 0.16, d, wood, 0, 0.28, 0, { parent: g });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(0.08, 0.22, 0.08, mat('teakDark', 1, 1), sx * (w / 2 - 0.12), 0.11, sz * (d / 2 - 0.1), { parent: g });
  }
  box(w - 0.14, 0.14, d - 0.12, mat(fabric, 2, 1.2), 0, 0.43, 0.02, { parent: g });
  for (let i = 0; i < 3; i++) {
    pillowMesh(g, 0.5, 0.42, 0.18, -w / 2 + 0.38 + i * 0.5, 0.65, -d / 2 + 0.22, i === 1 ? 'linenWhite' : 'linenSand', -0.2, i === 1 ? 0 : 0.12 * (i - 1), 0);
  }
  if (canopy) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(0.07, 2.35, 0.07, wood, sx * (w / 2 - 0.02), 1.17, sz * (d / 2 - 0.02), { parent: g });
    }
    box(w + 0.16, 0.08, 0.1, wood, 0, 2.36, -d / 2, { parent: g });
    box(w + 0.16, 0.08, 0.1, wood, 0, 2.36, d / 2, { parent: g });
    for (let i = 0; i < 7; i++) {
      box(0.07, 0.06, d + 0.24, mat('teakLight', 1, 1), -w / 2 + 0.1 + i * ((w - 0.2) / 6), 2.44, 0, { parent: g, cast: false });
    }
  }
  contactShadow(g, w + 0.6, d + 0.5, 0, 0, 0.03, 0.52);
  return g;
}

export function diningSet(parent, x, z, ry, opts = {}) {
  const { w = 1.5, d = 0.82, y = 0, chairs = 4, placeSettings = true } = opts;
  const g = group(parent, x, y, z, ry);
  const wood = mat('teak', 2, 1);
  box(w, 0.065, d, wood, 0, 0.75, 0, { parent: g });
  for (const sx of [-1, 1]) {
    box(0.09, 0.72, d - 0.18, mat('teakDark', 1.5, 1), sx * (w / 2 - 0.16), 0.36, 0, { parent: g });
  }
  box(w - 0.22, 0.08, 0.12, mat('teakDark', 0.8, 0.6), 0, 0.62, 0, { parent: g });
  if (placeSettings) {
    for (let i = 0; i < 4; i++) {
      const px = i < 2 ? -w * 0.24 + i * w * 0.48 : 0;
      const pz = i < 2 ? -d * 0.2 : d * 0.2;
      const cx = i < 2 ? px : (i === 2 ? -w * 0.22 : w * 0.22);
      cyl(0.13, 0.13, 0.018, mat('ceramic', 1, 1), cx, 0.792, pz, { parent: g, seg: 18, cast: false });
    }
  }
  const chairPos = [
    [-w * 0.27, -d / 2 - 0.4, 0], [w * 0.27, -d / 2 - 0.4, 0],
    [-w * 0.27, d / 2 + 0.4, Math.PI], [w * 0.27, d / 2 + 0.4, Math.PI],
  ];
  if (chairs === 2) {
    chairPos.splice(1, 1);
    chairPos.pop();
  }
  for (const [cx, cz, cr] of chairPos) diningChair(g, cx, cz, cr + (opts.chairJitter || 0));
  contactShadow(g, w + 1.4, d + 1.65, 0, 0, 0, 0.55);
  return g;
}

export function diningChair(parent, x, z, ry, opts = {}) {
  const { y = 0, seat = 'rattan' } = opts;
  const g = group(parent, x, y, z, ry);
  box(0.46, 0.07, 0.44, mat(seat, 1.2, 1), 0, 0.46, 0, { parent: g });
  box(0.46, 0.46, 0.055, mat(seat === 'rattan' ? 'teakSlat' : 'rattan', 1.2, 1), 0, 0.73, -0.2, { parent: g, rx: -0.1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(0.045, 0.46, 0.045, mat('teakDark', 1, 1), sx * 0.2, 0.23, sz * 0.18, { parent: g });
  }
  return g;
}

export function barStool(parent, x, z, y = 0, ry = 0) {
  const g = group(parent, x, y, z, ry);
  cyl(0.2, 0.17, 0.08, mat('rattan', 1, 1), 0, 0.74, 0, { parent: g, seg: 16 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    cyl(0.025, 0.03, 0.74, mat('teakDark', 1, 1), Math.cos(a) * 0.14, 0.37, Math.sin(a) * 0.14, { parent: g, seg: 6, rz: Math.cos(a) * 0.1, rx: -Math.sin(a) * 0.1 });
  }
  return g;
}

/* ------------------------------- LOD palms ------------------------------- */

function crownLevel(fronds, length, width, pitchBase) {
  const g = new THREE.Group();
  const inst = new THREE.InstancedMesh(FROND_GEO, frondMat, fronds);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + (i % 2) * 0.17;
    const pitch = pitchBase + ((i % 3) - 1) * 0.10;
    e.set(pitch, a, 0, 'YXZ');
    q.setFromEuler(e);
    pos.set(0, 0.03 * (i % 2), 0);
    const L = length * (0.86 + (i % 4) * 0.06);
    scl.set(width * (0.92 + (i % 3) * 0.05), L, L);
    m.compose(pos, q, scl);
    inst.setMatrixAt(i, m);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;
  inst.receiveShadow = false;
  inst.frustumCulled = true;
  inst.computeBoundingSphere();
  g.add(inst);
  return g;
}

export function palmTree(parent, x, z, opts = {}) {
  const { h = 8.5, leanX = 0.05, leanZ = -0.02, scale = 1, y = 0, lod = true, crown = 11, variant = 0 } = opts;
  const H = h * scale;
  const lodObj = new THREE.LOD();
  lodObj.position.set(x, y, z);

  /* Frond span follows the palm's height so short courtyard palms do not
     throw roof-sized crowns into nearby walls, eaves and balconies. */
  const frondLen = opts.frondLen ?? THREE.MathUtils.clamp(0.32 * H, 1.75, 3.4);
  const wScale = Math.max(0.78, frondLen / 2.8);

  const makeLevel = (fronds, len, width, pitch, trunkSeg) => {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.27 * scale, H, trunkSeg, 3), palmTrunkMat);
    trunk.position.set(-leanX * H * 0.5, H / 2, -leanZ * H * 0.5);
    trunk.rotation.z = Math.atan(leanX);
    trunk.rotation.x = -Math.atan(leanZ);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);
    const c = crownLevel(fronds, len, width, pitch);
    c.position.set(-leanX * H, H - 0.05, -leanZ * H);
    c.rotation.y = variant * 0.7;
    g.add(c);
    // A few coconuts tucked under the crown
    if (fronds >= 9) {
      for (let i = 0; i < 3; i++) {
        const nut = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 8, 6), mat('teakDark', 1, 1));
        nut.position.set(-leanX * H + Math.cos(i * 2.1) * 0.19, H - 0.2, -leanZ * H + Math.sin(i * 2.1) * 0.19);
        nut.castShadow = false;
        g.add(nut);
      }
    }
    return g;
  };

  const high = makeLevel(crown, frondLen, 1.15 * wScale, 0.04, 8);
  const mid = makeLevel(Math.max(7, crown - 4), frondLen * 0.98, 1.38 * wScale, 0.09, 6);
  const low = makeLevel(Math.max(5, Math.floor(crown / 2)), frondLen * 0.94, 1.7 * wScale, 0.14, 5);
  if (lod) {
    lodObj.addLevel(high, 0);
    lodObj.addLevel(mid, 36);
    lodObj.addLevel(low, 82);
    parent.add(lodObj);
  } else {
    parent.add(high);
    high.position.set(x, y, z);
    return high;
  }
  return lodObj;
}
