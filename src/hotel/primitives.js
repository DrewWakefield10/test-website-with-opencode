import * as THREE from 'three';
import { mat } from './materials.js';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);
const UNIT_SPHERE = new THREE.SphereGeometry(0.5, 16, 12);
const UNIT_SPHERE_LO = new THREE.SphereGeometry(0.5, 10, 8);
const cylCache = new Map();

function cylGeo(ratio, seg) {
  const key = `${ratio.toFixed(3)}:${seg}`;
  if (!cylCache.has(key)) cylCache.set(key, new THREE.CylinderGeometry(ratio, 1, 1, seg, 1, false));
  return cylCache.get(key);
}

export function box(w, h, d, material, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(UNIT_BOX, material);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast !== false;
  m.receiveShadow = opts.receive !== false;
  if (opts.parent) opts.parent.add(m);
  if (opts.name) m.name = opts.name;
  return m;
}

export function planeXZ(w, d, material, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(UNIT_PLANE, material);
  m.scale.set(w, d, 1);
  m.rotation.x = -Math.PI / 2;
  if (opts.ry) m.rotation.z = opts.ry;
  m.position.set(x, y, z);
  m.receiveShadow = opts.receive !== false;
  m.castShadow = false;
  if (opts.parent) opts.parent.add(m);
  return m;
}

export function planeY(w, h, material, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(UNIT_PLANE, material);
  m.scale.set(w, h, 1);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = false;
  m.receiveShadow = false;
  if (opts.parent) opts.parent.add(m);
  return m;
}

export function cyl(rt, rb, h, material, x = 0, y = 0, z = 0, opts = {}) {
  const seg = opts.seg || 14;
  const g = cylGeo(rb > 0 ? rt / rb : 0, seg);
  const m = new THREE.Mesh(g, material);
  const r = rb > 0 ? rb : Math.max(rt, 0.001);
  m.scale.set(r, h, r);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast !== false;
  m.receiveShadow = opts.receive !== false;
  if (opts.parent) opts.parent.add(m);
  return m;
}

export function sphere(r, material, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(opts.low ? UNIT_SPHERE_LO : UNIT_SPHERE, material);
  m.scale.set(r * 2, (opts.sy || r) * 2, r * 2);
  m.position.set(x, y, z);
  m.castShadow = opts.cast === true;
  m.receiveShadow = opts.receive === true;
  if (opts.parent) opts.parent.add(m);
  return m;
}

export function contactShadow(parent, w, d, x, y, z, opacity = 0.6, ry = 0) {
  const material = mat('contactShadow');
  const m = planeXZ(w, d, material, x, y + 0.012, z, { parent, receive: false, ry });
  m.renderOrder = 1;
  m.userData.contactShadow = true;
  if (opacity !== 1) {
    m.material = material.clone();
    m.material.opacity = opacity;
  }
  return m;
}

export function glowPlane(parent, w, h, x, y, z, opts = {}) {
  const m = planeY(w, h, mat('glow'), x, y, z, { parent, ...opts });
  m.renderOrder = 2;
  return m;
}

export function group(parent, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  if (parent) parent.add(g);
  return g;
}

export function setShadows(obj, cast = true, receive = true) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material) || o.material?.transparent) {
      if (o.material?.blending === THREE.AdditiveBlending) {
        o.castShadow = false;
        o.receiveShadow = false;
        return;
      }
    }
    o.castShadow = cast;
    o.receiveShadow = receive;
  });
  return obj;
}

export function noShadows(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  return obj;
}

export const GEO = { UNIT_BOX, UNIT_PLANE, UNIT_SPHERE };
