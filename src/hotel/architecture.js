import * as THREE from 'three';
import { mat } from './materials.js';
import { box, planeXZ, GEO } from './primitives.js';

const flow = (v) => Math.max(0.5, Math.round(v * 1.5) / 1.5);

export function wallX(parent, z, x1, x2, y0, h, opts = {}) {
  const { thick = 0.22, material = 'plasterWarm', rx = 3, ry = 1.5, cast = true, receive = true } = opts;
  return box(x2 - x1, h, thick, mat(material, flow(rx), flow(ry)), (x1 + x2) / 2, y0 + h / 2, z, { parent, cast, receive });
}

export function wallZ(parent, x, z1, z2, y0, h, opts = {}) {
  const { thick = 0.22, material = 'plasterWarm', rx = 1.5, ry = 3, cast = true, receive = true } = opts;
  return box(thick, h, z2 - z1, mat(material, flow(rx), flow(ry)), x, y0 + h / 2, (z1 + z2) / 2, { parent, cast, receive });
}

export function floorSlab(parent, x1, x2, z1, z2, y, material = 'floorStone', opts = {}) {
  const { unit = 2.6, cast = false, thickness = 0 } = opts;
  const w = x2 - x1;
  const d = z2 - z1;
  if (thickness > 0) {
    return box(w, thickness, d, mat(material, flow(w / unit), flow(d / unit)), (x1 + x2) / 2, y - thickness / 2, (z1 + z2) / 2, { parent, cast, receive: true });
  }
  return planeXZ(w, d, mat(material, flow(w / unit), flow(d / unit)), (x1 + x2) / 2, y, (z1 + z2) / 2, { parent, receive: true });
}

export function ceiling(parent, x1, x2, z1, z2, y, material = 'plaster', opts = {}) {
  const { unit = 3.0, cast = false } = opts;
  const w = x2 - x1;
  const d = z2 - z1;
  return box(w, 0.12, d, mat(material, flow(w / unit), flow(d / unit)), (x1 + x2) / 2, y, (z1 + z2) / 2, { parent, cast, receive: true });
}

/* Pitched, hipped-look tropical roof with exposed instanced rafters. Roofs
   deliberately do not cast sun shadows: they keep the interior warm and
   evenly lit, while walls, columns and furniture still cast crisp shadows. */
export function gableRoof(parent, o) {
  const {
    x1, x2, z1, z2, eaveY, ridgeY, axis = 'z', overhang = 0.8,
    material = 'roof', rafterMat = 'teakDark', rafterGap = 1.15, fill = true, fillMat = 'plasterWarm',
  } = o;
  const g = new THREE.Group();
  parent.add(g);
  const rise = ridgeY - eaveY;
  const roofMat = mat(material, flow((axis === 'z' ? z2 - z1 : x2 - x1) / 4), flow(2));
  const beamMat = mat(rafterMat, 1, 1);

  if (axis === 'z') {
    const xC = (x1 + x2) / 2;
    const half = (x2 - x1) / 2;
    const span = half + overhang;
    const angle = Math.atan2(rise, half);
    const tan = Math.tan(angle);
    const slope = span / Math.cos(angle);
    const len = z2 - z1 + overhang * 2;
    const zC = (z1 + z2) / 2;
    const yMid = ridgeY - (span * tan) / 2;
    box(slope + 0.16, 0.17, len, roofMat, xC - span / 2, yMid, zC, { parent: g, rz: angle, cast: false });
    box(slope + 0.16, 0.17, len, roofMat, xC + span / 2, yMid, zC, { parent: g, rz: -angle, cast: false });
    box(0.28, 0.2, len + 0.2, beamMat, xC, ridgeY + 0.1, zC, { parent: g, cast: false });
    // Eave fascia beams
    for (const s of [-1, 1]) {
      box(0.12, 0.18, len, beamMat, xC + s * (span - 0.05), ridgeY - span * tan - 0.1, zC, { parent: g, cast: false });
    }
    // Rafters as one InstancedMesh
    const n = Math.max(3, Math.floor(len / rafterGap));
    const inst = new THREE.InstancedMesh(GEO.UNIT_BOX, beamMat, n * 2);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const rLen = slope - 0.3;
    for (let i = 0; i < n; i++) {
      const z = z1 - overhang + 0.2 + (i * (len - 0.4)) / (n - 1);
      e.set(0, 0, angle); q.setFromEuler(e);
      m.compose(new THREE.Vector3(xC - span / 2 + 0.07, yMid - 0.14, z), q, new THREE.Vector3(rLen, 0.1, 0.09));
      inst.setMatrixAt(i * 2, m);
      e.set(0, 0, -angle); q.setFromEuler(e);
      m.compose(new THREE.Vector3(xC + span / 2 - 0.07, yMid - 0.14, z), q, new THREE.Vector3(rLen, 0.1, 0.09));
      inst.setMatrixAt(i * 2 + 1, m);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = false; inst.receiveShadow = true;
    g.add(inst);
    if (fill) {
      for (const zz of [z1, z2]) gableFill(g, 'z', zz, xC, half, eaveY, ridgeY, fillMat);
    }
  } else {
    const zC = (z1 + z2) / 2;
    const half = (z2 - z1) / 2;
    const span = half + overhang;
    const angle = Math.atan2(rise, half);
    const tan = Math.tan(angle);
    const slope = span / Math.cos(angle);
    const len = x2 - x1 + overhang * 2;
    const xC = (x1 + x2) / 2;
    const yMid = ridgeY - (span * tan) / 2;
    box(len, 0.17, slope + 0.16, roofMat, xC, yMid, zC + span / 2, { parent: g, rx: angle, cast: false });
    box(len, 0.17, slope + 0.16, roofMat, xC, yMid, zC - span / 2, { parent: g, rx: -angle, cast: false });
    box(len + 0.2, 0.2, 0.28, beamMat, xC, ridgeY + 0.1, zC, { parent: g, cast: false });
    for (const s of [-1, 1]) {
      box(len, 0.18, 0.12, beamMat, xC, ridgeY - span * tan - 0.1, zC + s * (span - 0.05), { parent: g, cast: false });
    }
    const n = Math.max(3, Math.floor(len / rafterGap));
    const inst = new THREE.InstancedMesh(GEO.UNIT_BOX, beamMat, n * 2);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const rLen = slope - 0.3;
    for (let i = 0; i < n; i++) {
      const x = x1 - overhang + 0.2 + (i * (len - 0.4)) / (n - 1);
      e.set(angle, 0, 0); q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, yMid - 0.14, zC + span / 2 - 0.07), q, new THREE.Vector3(0.09, 0.1, rLen));
      inst.setMatrixAt(i * 2, m);
      e.set(-angle, 0, 0); q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, yMid - 0.14, zC - span / 2 + 0.07), q, new THREE.Vector3(0.09, 0.1, rLen));
      inst.setMatrixAt(i * 2 + 1, m);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = false; inst.receiveShadow = true;
    g.add(inst);
    if (fill) {
      for (const xx of [x1, x2]) gableFill(g, 'x', xx, zC, half, eaveY, ridgeY, fillMat);
    }
  }
  return g;
}

function gableFill(parent, axis, at, centerAcross, half, eaveY, ridgeY, material) {
  const pos = [];
  if (axis === 'z') {
    pos.push(centerAcross - half, eaveY, at, centerAcross + half, eaveY, at, centerAcross, ridgeY, at);
  } else {
    pos.push(at, eaveY, centerAcross - half, at, eaveY, centerAcross + half, at, ridgeY, centerAcross);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const m = mat(material, 1, 1).clone();
  m.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/* A run of vertical timber slats drawn in a single instanced draw call. */
export function slatScreen(parent, o) {
  const { axis = 'x', x = 0, z = 0, width = 3, height = 2.4, y0 = 0, count = 24, depth = 0.07, thick = 0.055, material = 'teak', cast = true } = o;
  const inst = new THREE.InstancedMesh(GEO.UNIT_BOX, mat(material, 1, 1), count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const a = (t - 0.5) * width;
    if (axis === 'x') {
      m.compose(new THREE.Vector3(x + a, y0 + height / 2, z), q, new THREE.Vector3(thick, height, depth));
    } else {
      m.compose(new THREE.Vector3(x, y0 + height / 2, z + a), q, new THREE.Vector3(depth, height, thick));
    }
    inst.setMatrixAt(i, m);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = cast;
  inst.receiveShadow = true;
  parent.add(inst);
  return inst;
}

/* Slim timber frame around a window or opening, in one local group. */
export function frameX(parent, x1, x2, y0, y1, z, opts = {}) {
  const { material = 'teakDark', thick = 0.08, depth = 0.14, mullions = 2 } = opts;
  const mt = mat(material, 1, 1);
  box(x2 - x1, thick, depth, mt, (x1 + x2) / 2, y0, z, { parent, cast: false });
  box(x2 - x1, thick, depth, mt, (x1 + x2) / 2, y1, z, { parent, cast: false });
  box(thick, y1 - y0, depth, mt, x1, (y0 + y1) / 2, z, { parent, cast: false });
  box(thick, y1 - y0, depth, mt, x2, (y0 + y1) / 2, z, { parent, cast: false });
  for (let i = 1; i <= mullions; i++) {
    const x = x1 + ((x2 - x1) * i) / (mullions + 1);
    box(thick * 0.65, y1 - y0, depth * 0.8, mt, x, (y0 + y1) / 2, z, { parent, cast: false });
  }
}

export function frameZ(parent, x, z1, z2, y0, y1, opts = {}) {
  const { material = 'teakDark', thick = 0.08, depth = 0.14, mullions = 2 } = opts;
  const mt = mat(material, 1, 1);
  box(depth, thick, z2 - z1, mt, x, y0, (z1 + z2) / 2, { parent, cast: false });
  box(depth, thick, z2 - z1, mt, x, y1, (z1 + z2) / 2, { parent, cast: false });
  box(depth, y1 - y0, thick, mt, x, (y0 + y1) / 2, z1, { parent, cast: false });
  box(depth, y1 - y0, thick, mt, x, (y0 + y1) / 2, z2, { parent, cast: false });
  for (let i = 1; i <= mullions; i++) {
    const z = z1 + ((z2 - z1) * i) / (mullions + 1);
    box(depth * 0.8, y1 - y0, thick * 0.65, mt, x, (y0 + y1) / 2, z, { parent, cast: false });
  }
}

export function glassX(parent, x1, x2, y0, y1, z, opts = {}) {
  const m = box(x2 - x1, y1 - y0, 0.02, mat('glass'), (x1 + x2) / 2, (y0 + y1) / 2, z, { parent, cast: false, receive: false });
  m.renderOrder = 3;
  return m;
}

export function glassZ(parent, x, z1, z2, y0, y1, opts = {}) {
  const m = box(0.02, y1 - y0, z2 - z1, mat('glass'), x, (y0 + y1) / 2, (z1 + z2) / 2, { parent, cast: false, receive: false });
  m.renderOrder = 3;
  return m;
}

/* Wooden handrail between two points on a flat landing or balcony. */
export function railing(parent, x1, z1, x2, z2, y, opts = {}) {
  const { h = 1.05, material = 'teakDark', posts = 4, balusters = 0 } = opts;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const ry = Math.atan2(dx, dz);
  const g = new THREE.Group();
  g.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  g.rotation.y = ry;
  parent.add(g);
  const mt = mat(material, 1, 1);
  box(0.07, 0.07, len, mt, 0, h, 0, { parent: g, cast: false });
  box(0.05, 0.05, len, mt, 0, h * 0.5, 0, { parent: g, cast: false });
  for (let i = 0; i <= posts; i++) {
    const zz = -len / 2 + (i * len) / posts;
    box(0.075, h, 0.075, mt, 0, h / 2, zz, { parent: g });
  }
  if (balusters > 0) {
    const inst = new THREE.InstancedMesh(GEO.UNIT_BOX, mt, balusters);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < balusters; i++) {
      const zz = -len / 2 + ((i + 0.5) * len) / balusters;
      m.compose(new THREE.Vector3(0, h * 0.5, zz), q, new THREE.Vector3(0.035, h * 0.9, 0.035));
      inst.setMatrixAt(i, m);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = false;
    g.add(inst);
  }
  return g;
}
