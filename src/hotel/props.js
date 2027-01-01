import * as THREE from 'three';
import { mat, foliageMat } from './materials.js';
import { box, planeXZ, planeY, cyl, sphere, contactShadow, group, GEO } from './primitives.js';
import { bladeGeometry } from './foliagegeo.js';

/* Furniture, lights and planting kits. Every maker builds around a local
   origin (floor level, centre of the footprint) so it can be dropped into a
   room, lobby or terrace with a single call. */

const flow = (v) => Math.max(0.5, Math.round(v * 2) / 2);
const texMat = (name, rx, ry, tint) => {
  const m = mat(name === 'linen' ? 'linen' : name, flow(rx), flow(ry));
  if (!tint) return m;
  const c = m.clone();
  c.color.setHex(tint);
  return c;
};

function pillow(parent, w, h, d, x, y, z, matName, ry = 0, rz = 0) {
  const m = new THREE.Mesh(GEO.UNIT_SPHERE, mat(matName, 1, 1));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.rotation.set(0, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/* ----------------------------- Lobby seating ----------------------------- */

export function sofa(parent, x, y, z, ry, opts = {}) {
  const { w = 2.3, d = 0.95, fabric = 'linen', accent = 'linenSand' } = opts;
  const g = group(parent, x, y, z, ry);
  const wood = mat('teak', 2, 1);
  // Plinth and tapered legs
  box(w - 0.08, 0.13, d - 0.08, wood, 0, 0.25, 0, { parent: g });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(0.035, 0.028, 0.2, mat('teakDark', 1, 1), sx * (w / 2 - 0.16), 0.1, sz * (d / 2 - 0.14), { parent: g, seg: 8 });
    }
  }
  // Arms (woven back frame)
  for (const sx of [-1, 1]) {
    box(0.12, 0.55, d, wood, sx * (w / 2 - 0.04), 0.52, 0, { parent: g });
    box(0.16, 0.06, d + 0.04, mat('teakLight', 1.5, 1), sx * (w / 2 - 0.04), 0.82, 0, { parent: g });
  }
  // Seat cushions
  const seats = w > 1.9 ? 2 : 1;
  const cw = (w - 0.34) / seats;
  for (let i = 0; i < seats; i++) {
    const cx = -((w - 0.34) / 2) + cw / 2 + i * (cw + 0.02);
    box(cw - 0.02, 0.18, d - 0.2, texMat(fabric, cw * 1.5, 1), cx, 0.44, 0.06, { parent: g });
  }
  // Back frame + cushions
  box(w - 0.06, 0.62, 0.12, mat('teakSlat', 2.5, 1.2), 0, 0.7, -d / 2 + 0.07, { parent: g });
  box(w - 0.06, 0.05, 0.17, mat('teakLight', 2, 1), 0, 1.03, -d / 2 + 0.07, { parent: g });
  for (let i = 0; i < seats; i++) {
    const cx = -((w - 0.34) / 2) + cw / 2 + i * (cw + 0.02);
    box(cw - 0.05, 0.42, 0.15, texMat(fabric, cw * 1.5, 1), cx, 0.74, -d / 2 + 0.2, { parent: g, rx: -0.13 });
  }
  // Loose cushions
  pillow(g, 0.46, 0.42, 0.16, -w / 2 + 0.5, 0.72, -d / 2 + 0.37, accent, 0.18, 0.1);
  pillow(g, 0.42, 0.38, 0.15, w / 2 - 0.48, 0.7, -d / 2 + 0.36, accent === 'linenSand' ? 'linenWhite' : 'linenSand', -0.22, -0.08);
  contactShadow(g, w + 0.55, d + 0.45, 0, 0, 0.03, 0.55);
  return g;
}

export function armchair(parent, x, y, z, ry, opts = {}) {
  const { fabric = 'linen', accent = 'linenSand' } = opts;
  const g = group(parent, x, y, z, ry);
  const wood = mat('teak', 1.5, 1);
  box(0.72, 0.1, 0.72, wood, 0, 0.24, 0, { parent: g });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(0.032, 0.026, 0.2, mat('teakDark', 1, 1), sx * 0.3, 0.1, sz * 0.28, { parent: g, seg: 8 });
      box(0.08, 0.5, 0.76, wood, sx * 0.39, 0.54, 0, { parent: g });
      box(0.12, 0.055, 0.8, mat('teakLight', 1.2, 1), sx * 0.39, 0.81, 0, { parent: g });
    }
  }
  box(0.64, 0.17, 0.64, texMat(fabric, 1.5, 1), 0, 0.43, 0.03, { parent: g });
  box(0.66, 0.55, 0.11, mat('teakSlat', 1.5, 1), 0, 0.68, -0.34, { parent: g });
  box(0.62, 0.4, 0.17, texMat(fabric, 1.5, 1), 0, 0.72, -0.22, { parent: g, rx: -0.14 });
  pillow(g, 0.38, 0.36, 0.14, 0.02, 0.72, -0.06, accent, 0.1, -0.06);
  contactShadow(g, 1.35, 1.3, 0, 0, 0.04, 0.5);
  return g;
}

export function coffeeTable(parent, x, y, z, opts = {}) {
  const { r = 0.62, h = 0.38, matName = 'teak' } = opts;
  const g = group(parent, x, y, z);
  cyl(r, r * 0.92, 0.09, mat(matName, 1.5, 0.8), 0, h, 0, { parent: g, seg: 28 });
  cyl(r * 0.72, r * 0.8, h - 0.09, mat('teakDark', 1.5, 1), 0, (h - 0.09) / 2, 0, { parent: g, seg: 28 });
  contactShadow(g, r * 2.9, r * 2.9, 0, 0, 0, 0.55);
  return g;
}

export function drumStool(parent, x, y, z, opts = {}) {
  const { r = 0.24, h = 0.44, matName = 'teak' } = opts;
  const g = group(parent, x, y, z);
  cyl(r, r * 0.95, h, mat(matName, 1.5, 1.2), 0, h / 2, 0, { parent: g, seg: 18 });
  contactShadow(g, r * 2.7, r * 2.7, 0, 0, 0, 0.45);
  return g;
}

/* ------------------------------- Bedroom kit ------------------------------ */

export function bed(parent, x, y, z, ry, opts = {}) {
  const { w = 1.9, l = 2.15, head = 1.45, detail = 'slat', throwMat = 'linenSand' } = opts;
  const g = group(parent, x, y, z, ry);
  const wood = mat('teakDark', 1.5, 1);
  // Plinth base, slightly recessed
  box(w + 0.16, 0.24, l + 0.14, wood, 0, 0.17, 0, { parent: g });
  box(w + 0.03, 0.2, l, texMat('linenWhite', 2, 2), 0, 0.39, 0.02, { parent: g });
  // Duvet with a soft folded edge
  box(w + 0.12, 0.15, l * 0.7, texMat('linenWhite', 2, 1.5), 0, 0.54, l * 0.155, { parent: g });
  box(w + 0.14, 0.055, l * 0.34, texMat(throwMat, 1.5, 1), 0, 0.635, l * 0.25, { parent: g, cast: false });
  // Pillows: two sleeping + two accents
  pillow(g, w * 0.44, 0.2, 0.52, -w * 0.24, 0.66, -l * 0.3, 'linenWhite', 0.02, 0.02);
  pillow(g, w * 0.44, 0.2, 0.52, w * 0.24, 0.66, -l * 0.3, 'linenWhite', -0.02, -0.02);
  pillow(g, 0.52, 0.3, 0.2, -w * 0.2, 0.78, -l * 0.39, 'linenSand', 0.05, 0.02);
  pillow(g, 0.46, 0.27, 0.18, w * 0.2, 0.77, -l * 0.385, 'linenSand', -0.05, -0.02);
  // Headboard: framed woven / slatted panel
  const hbMat = detail === 'weave' ? mat('rattan', 2.2, 1.8) : mat('teakSlat', 2.6, 1.8);
  box(w + 0.32, head - 0.5, 0.11, hbMat, 0, 0.55 + (head - 0.5) / 2, -l / 2 - 0.1, { parent: g });
  box(w + 0.42, 0.1, 0.16, mat('teakLight', 2, 1), 0, head + 0.06, -l / 2 - 0.1, { parent: g });
  for (const sx of [-1, 1]) {
    box(0.09, head, 0.16, mat('teak', 1.5, 1.5), sx * (w / 2 + 0.16), head / 2 + 0.05, -l / 2 - 0.1, { parent: g });
  }
  contactShadow(g, w + 0.85, l + 0.65, 0, 0, 0.04, 0.6);
  return g;
}

export function bench(parent, x, y, z, ry, opts = {}) {
  const { w = 1.45, d = 0.42 } = opts;
  const g = group(parent, x, y, z, ry);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(0.06, 0.32, 0.06, mat('teakDark', 1, 1), sx * (w / 2 - 0.1), 0.16, sz * (d / 2 - 0.07), { parent: g });
    }
  }
  box(w, 0.09, d, mat('teak', 2, 1), 0, 0.32, 0, { parent: g });
  box(w - 0.1, 0.12, d - 0.05, mat('rattan', 2, 1), 0, 0.42, 0, { parent: g });
  contactShadow(g, w + 0.35, d + 0.3, 0, 0, 0, 0.45);
  return g;
}

export function nightstand(parent, x, y, z, ry = 0) {
  const g = group(parent, x, y, z, ry);
  box(0.52, 0.48, 0.44, mat('teak', 1.2, 1), 0, 0.24, 0, { parent: g });
  box(0.46, 0.16, 0.02, mat('rattan', 1.2, 0.6), 0, 0.34, 0.222, { parent: g, cast: false });
  box(0.46, 0.025, 0.04, mat('brassDark'), 0, 0.34, 0.245, { parent: g });
  box(0.46, 0.16, 0.02, mat('teakDark', 1, 1), 0, 0.12, 0.222, { parent: g, cast: false });
  box(0.5, 0.035, 0.42, mat('teakLight', 1.2, 1), 0, 0.5, 0, { parent: g });
  contactShadow(g, 0.85, 0.75, 0, 0, 0, 0.45);
  return g;
}

export function tableLamp(parent, x, y, z, opts = {}) {
  const { scale = 1, base = 'ceramicDark' } = opts;
  const g = group(parent, x, y, z);
  g.scale.setScalar(scale);
  cyl(0.085, 0.12, 0.25, mat(base), 0, 0.125, 0, { parent: g, seg: 16 });
  cyl(0.032, 0.04, 0.14, mat('brass', 1, 1), 0, 0.3, 0, { parent: g, seg: 10 });
  cyl(0.16, 0.23, 0.25, mat('lampRattan'), 0, 0.48, 0, { parent: g, seg: 20, cast: false });
  return g;
}

export function pendantOrb(parent, x, topY, z, opts = {}) {
  const { r = 0.55, drop = 2.6, seg = 20 } = opts;
  const g = group(parent, x, topY, z);
  const cy = -drop;
  const geo = new THREE.SphereGeometry(r, seg, 12, 0, Math.PI * 2, 0, Math.PI * 0.84);
  const shade = new THREE.Mesh(geo, mat('lampRattan'));
  shade.position.y = cy;
  shade.rotation.x = Math.PI; // opening at the bottom
  shade.castShadow = false;
  g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(r * 0.26, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2ad, toneMapped: false }));
  bulb.position.y = cy;
  g.add(bulb);
  cyl(0.014, 0.014, drop - r * 0.8, mat('iron'), 0, -((drop - r * 0.8) / 2) - r * 0.7, 0, { parent: g, seg: 6, cast: false });
  cyl(0.12, 0.12, 0.04, mat('brassDark'), 0, 0.0, 0, { parent: g, seg: 12, cast: false });
  return g;
}

export function pendantDome(parent, x, topY, z, opts = {}) {
  const { r = 0.3, drop = 0.9, h = 0.34, seg = 18 } = opts;
  const g = group(parent, x, topY, z);
  const cy = -drop;
  const geo = new THREE.CylinderGeometry(r * 0.46, r, h, seg, 1, true);
  const shade = new THREE.Mesh(geo, mat('lampRattan'));
  shade.position.y = cy;
  shade.castShadow = false;
  g.add(shade);
  cyl(r * 0.46, r * 0.46, 0.025, mat('brassDark'), 0, cy + h / 2, 0, { parent: g, seg: 16, cast: false });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 18), new THREE.MeshBasicMaterial({ color: 0xffdca4, toneMapped: false }));
  disc.rotation.x = Math.PI / 2;
  disc.position.y = cy - h * 0.48;
  g.add(disc);
  cyl(0.012, 0.012, drop - h / 2, mat('iron'), 0, -((drop - h / 2) / 2), 0, { parent: g, seg: 6, cast: false });
  cyl(0.07, 0.07, 0.03, mat('brassDark'), 0, 0, 0, { parent: g, seg: 10, cast: false });
  return g;
}

export function wallSconce(parent, x, y, z, ry = 0, opts = {}) {
  const { scale = 1, light = true } = opts;
  const g = group(parent, x, y, z, ry);
  g.scale.setScalar(scale);
  box(0.12, 0.46, 0.08, mat('brassDark'), 0, 0, 0.02, { parent: g, cast: false });
  box(0.16, 0.4, 0.12, mat(light ? 'lampCream' : 'ceramic'), 0, 0, 0.09, { parent: g, cast: false });
  box(0.2, 0.035, 0.16, mat('brass'), 0, 0.22, 0.08, { parent: g, cast: false });
  return g;
}

export function rug(parent, x, y, z, w, d, ry = 0, matName = 'jute') {
  const material = mat(matName, flow(w / 1.4), flow(d / 1.4));
  const m = planeXZ(w, d, material, x, y + 0.018, z, { parent, ry, receive: true });
  m.renderOrder = 0;
  return m;
}

export function desk(parent, x, y, z, ry, opts = {}) {
  const { w = 1.5, d = 0.55 } = opts;
  const g = group(parent, x, y, z, ry);
  box(w, 0.06, d, mat('teak', 2, 1), 0, 0.75, 0, { parent: g });
  box(w - 0.1, 0.16, 0.03, mat('teakSlat', 1.6, 0.7), 0, 0.62, -d / 2 + 0.02, { parent: g });
  for (const sx of [-1, 1]) {
    box(0.06, 0.73, d - 0.06, mat('teakDark', 1, 1), sx * (w / 2 - 0.08), 0.365, 0, { parent: g });
  }
  // Rattan chair
  const c = group(g, 0.05, 0, 0.45, 0);
  box(0.46, 0.06, 0.44, mat('rattan', 1.2, 1), 0, 0.45, 0, { parent: c });
  box(0.46, 0.46, 0.05, mat('rattan', 1.2, 1), 0, 0.68, -0.2, { parent: c, rx: -0.1 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(0.045, 0.45, 0.045, mat('teakDark', 1, 1), sx * 0.2, 0.225, sz * 0.18, { parent: c });
    }
  }
  contactShadow(g, w + 0.5, d + 1.15, 0, 0, 0.22, 0.45);
  return g;
}

/* ------------------------------- Planting -------------------------------- */

const POT = {
  stone: () => mat('stoneBase', 1, 0.6),
  terracotta: () => mat('terracotta'),
  ceramicDark: () => mat('ceramicDark'),
  ceramic: () => mat('ceramic'),
  sage: () => mat('ceramicSage'),
};

export function potPlant(parent, x, y, z, opts = {}) {
  const { kind = 'monstera', scale = 1, pot = 'stone', potR = 0.32, potH = 0.54, noPot = false } = opts;
  const g = group(parent, x, y, z);
  g.scale.setScalar(scale);
  if (!noPot) {
    cyl(potR, potR * 0.76, potH, POT[pot](), 0, potH / 2, 0, { parent: g, seg: 18 });
    cyl(potR * 0.86, potR * 0.86, 0.03, mat('soil'), 0, potH - 0.02, 0, { parent: g, seg: 18, cast: false });
  }
  const top = noPot ? 0 : potH - 0.02;

  const BLADE = {
    monstera: bladeGeometry({ arch: 0.38, droop: 0.62, fold: 0.12, rows: 3 }),
    banana: bladeGeometry({ arch: 0.72, droop: 1.02, fold: 0.16, rows: 4 }),
    palm: bladeGeometry({ arch: 0.55, droop: 0.82, fold: 0.16, rows: 4 }),
    fern: bladeGeometry({ arch: 0.5, droop: 1.05, fold: 0.14, rows: 4 }),
    flowerLeaf: bladeGeometry({ arch: 0.55, droop: 0.85, fold: 0.12, rows: 3 }),
    bloom: bladeGeometry({ arch: 0.4, droop: 0.2, fold: 0.04, rows: 3 }),
  };

  /* Attach a curved leaf at its base. Local +Z points outward from the pot. */
  const blade = (parent, matName, geo, w, l, y, z, rx = 0) => {
    const m = new THREE.Mesh(BLADE[geo], foliageMat(matName));
    m.position.set(0, y, z);
    m.rotation.x = rx;
    m.scale.set(w, l, l);
    m.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
    return m;
  };

  /* Short stem from the soil to the leaf base, leaning outward in the YZ plane. */
  const stem = (parent, y0, z0, y1, z1, r) => {
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.hypot(dy, dz);
    cyl(r * 0.78, r, len, mat('hedge'), 0, (y0 + y1) / 2, (z0 + z1) / 2, {
      parent, seg: 6, rx: Math.atan2(dz, dy), cast: false,
    });
  };

  if (kind === 'monstera') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const p = group(g, 0, top, 0, a);
      const ey = 0.43 + (i % 3) * 0.07;
      const ez = 0.08 + (i % 3) * 0.025;
      stem(p, 0, 0.025, ey, ez, 0.022);
      const l = 0.36 + (i % 3) * 0.04;
      blade(p, 'leafMonstera', 'monstera', 0.4 + (i % 3) * 0.04, l, ey, ez, -0.12);
    }
  } else if (kind === 'banana') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const p = group(g, 0, top, 0, a);
      const ey = 0.66 + (i % 3) * 0.09;
      const ez = 0.03 + (i % 3) * 0.02;
      stem(p, 0, 0.02 + (i % 2) * 0.03, ey, ez, 0.042);
      const l = 0.56 + (i % 3) * 0.06;
      blade(p, 'leafBanana', 'banana', 0.38 + (i % 2) * 0.05, l, ey, ez, -0.08);
    }
  } else if (kind === 'palm') {
    cyl(0.07, 0.1, 0.45, mat('teakDark', 1, 1), 0, 0.225, 0, { parent: g, seg: 8, cast: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = group(g, 0, top, 0, a);
      const l = 0.56 + (i % 2) * 0.08;
      blade(p, 'leafPalm', 'palm', 0.45, l, 0.45, 0.03, -0.05);
    }
  } else if (kind === 'fern') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const p = group(g, 0, top, 0, a);
      const l = 0.42 + (i % 2) * 0.06;
      blade(p, 'leafFern', 'fern', 0.46, l, 0, 0.02, -0.14);
    }
  } else if (kind === 'flower') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const p = group(g, 0, top, 0, a);
      const ey = 0.62 + (i % 2) * 0.1;
      const ez = 0.05 + (i % 2) * 0.03;
      stem(p, 0, 0.025, ey, ez, 0.028);
      blade(p, 'leafBanana', 'flowerLeaf', 0.3, 0.34, ey * 0.62, ez * 0.6, -0.1);
      blade(p, 'leafFlower', 'bloom', 0.26, 0.34, ey, ez, -0.95);
    }
  } else if (kind === 'tallPalm') {
    // A taller interior palm for double-height corners
    const th = 1.15;
    cyl(0.07, 0.11, th, foliageMat('palmTrunk'), 0, top + th / 2, 0, { parent: g, seg: 8, cast: false });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const p = group(g, 0, top + th - 0.02, 0, a);
      const l = 0.56 + (i % 3) * 0.04;
      blade(p, 'leafPalm', 'palm', 0.52, l, 0, 0.025, -0.12 + (i % 2) * 0.05);
    }
  }
  contactShadow(g, potR * 4.4, potR * 4.4, 0, 0, 0.01, 0.55);
  g.userData.kind = kind;
  return g;
}
