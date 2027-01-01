import * as THREE from 'three';
import { mat, createSignMaterial } from '../materials.js';
import { box, planeXZ, planeY, cyl, contactShadow, sphere } from '../primitives.js';
import { floorSlab, gableRoof, wallX, wallZ, slatScreen } from '../architecture.js';
import { potPlant, wallSconce, pendantDome } from '../props.js';
import { sunLounger, umbrella, daybed, diningSet, palmTree, barStool } from '../outdoor.js';
import { PLAN } from '../layout.js';

function bed(parent, ctx, x1, x2, z1, z2, opts = {}) {
  const h = opts.h ?? 0.16;
  box(x2 - x1, h, z2 - z1, mat('soil', 2, 2), (x1 + x2) / 2, 0.02 + h / 2, (z1 + z2) / 2, { parent, cast: false });
  // Stone edging
  const em = mat('stoneBase', 2, 0.4);
  const t = 0.12;
  box(x2 - x1 + t, 0.22, t, em, (x1 + x2) / 2, 0.11, z1, { parent, cast: false });
  box(x2 - x1 + t, 0.22, t, em, (x1 + x2) / 2, 0.11, z2, { parent, cast: false });
  box(t, 0.22, z2 - z1, em, x1, 0.11, (z1 + z2) / 2, { parent, cast: false });
  box(t, 0.22, z2 - z1, em, x2, 0.11, (z1 + z2) / 2, { parent, cast: false });
  if (ctx) ctx.addCollider(0, { x1, x2, z1, z2, tag: 'garden-bed' });
}

function lowWall(parent, axis, at, a1, a2, h, matName = 'stoneWall') {
  if (axis === 'x') {
    box(a2 - a1, h, 0.4, mat(matName, Math.max(1, (a2 - a1) / 2), h / 1.5), (a1 + a2) / 2, h / 2, at, { parent });
    box(a2 - a1 + 0.14, 0.13, 0.56, mat('stoneBase', Math.max(1, (a2 - a1) / 2), 0.5), (a1 + a2) / 2, h + 0.065, at, { parent });
  } else {
    box(0.4, h, a2 - a1, mat(matName, h / 1.5, Math.max(1, (a2 - a1) / 2)), at, h / 2, (a1 + a2) / 2, { parent });
    box(0.56, 0.13, a2 - a1 + 0.14, mat('stoneBase', 0.5, Math.max(1, (a2 - a1) / 2)), at, h + 0.065, (a1 + a2) / 2, { parent });
  }
}

function pillar(parent, x, z, h = 1.9, lamp = true) {
  box(0.62, h, 0.62, mat('stoneWall', 1, 2), x, h / 2, z, { parent });
  box(0.78, 0.14, 0.78, mat('stoneBase', 1, 0.5), x, h + 0.07, z, { parent });
  if (lamp) {
    box(0.3, 0.42, 0.3, mat('lampCream'), x, h + 0.36, z, { parent, cast: false });
    box(0.4, 0.06, 0.4, mat('brassDark'), x, h + 0.6, z, { parent, cast: false });
  }
}

function buildArrival(ctx) {
  const g = ctx.zone('arrival').group;
  const f = PLAN.forecourt;
  floorSlab(g, f.x1, f.x2, f.z1, f.z2, 0.02, 'floorDeck', { unit: 3.8 });

  // Inlaid darker stone runner from the gate to the doors
  box(3.2, 0.02, 9.8, mat('stoneBase', 3, 4), -24.3, 0.035, 19.4, { parent: g, cast: false });
  box(0.07, 0.015, 9.8, mat('brassDark', 0.2, 4), -25.95, 0.052, 19.4, { parent: g, cast: false });
  box(0.07, 0.015, 9.8, mat('brassDark', 0.2, 4), -22.65, 0.052, 19.4, { parent: g, cast: false });

  // Boundary walls + piers
  lowWall(g, 'z', -31, 13.8, 25, 1.2);
  lowWall(g, 'z', -13, 13.8, 25, 1.2);
  lowWall(g, 'x', 25, -31, -27.6, 1.2);
  lowWall(g, 'x', 25, -21.0, -13, 1.2);
  for (const [x, z] of [[-31, 25], [-27.5, 25], [-21.1, 25], [-13, 25], [-31, 13.9], [-13, 13.9]]) pillar(g, x, z, z === 25 && (x === -27.5 || x === -21.1) ? 2.05 : 1.75, true);
  // Closed slatted entrance gate between the gate piers (the public route stays inside the forecourt)
  slatScreen(g, { axis: 'x', x: -24.3, z: 25, width: 6.0, height: 1.95, y0: 0.28, count: 42, depth: 0.08, material: 'teak', cast: true });
  box(6.2, 0.14, 0.18, mat('teakDark', 3, 1), -24.3, 2.26, 25, { parent: g });
  box(6.2, 0.14, 0.18, mat('teakDark', 3, 1), -24.3, 0.26, 25, { parent: g });

  // Stone kerb beds along the side walls
  bed(g, ctx, -30.75, -29.55, 14.5, 24.5, { h: 0.2 });
  bed(g, ctx, -14.45, -13.25, 14.5, 24.5, { h: 0.2 });
  bed(g, ctx, -29.45, -27.8, 23.5, 24.7, { h: 0.2 });
  bed(g, ctx, -20.8, -14.55, 23.5, 24.7, { h: 0.2 });

  // Trees and underplanting inside the beds
  palmTree(g, -30.1, 22.7, { h: 7.4, leanX: 0.08, scale: 0.96, variant: 1 });
  palmTree(g, -30.15, 16.0, { h: 5.8, leanX: 0.04, scale: 0.9, variant: 2 });
  palmTree(g, -13.9, 22.3, { h: 7.8, leanX: -0.09, scale: 1.0, variant: 3 });
  palmTree(g, -13.9, 15.8, { h: 6.0, leanX: -0.05, scale: 0.9, variant: 0 });
  for (const [x, z, kind, sc] of [[-29.9, 19.0, 'banana', 0.9], [-29.95, 14.9, 'fern', 0.9], [-13.85, 19.0, 'banana', 0.95], [-13.85, 14.9, 'flower', 0.9], [-29.3, 24.1, 'monstera', 0.85], [-14.9, 24.1, 'fern', 0.9], [-19.6, 24.05, 'flower', 0.9]]) {
    potPlant(g, x, 0.22, z, { kind, scale: sc, noPot: true });
  }

  // Porte-cochère
  const colMat = mat('stoneWall', 1, 2.2);
  for (const cx of [-27.0, -21.6]) {
    box(0.5, 3.42, 0.5, colMat, cx, 1.71, 18.65, { parent: g });
    box(0.62, 0.22, 0.62, mat('stoneBase', 1, 0.5), cx, 0.11, 18.65, { parent: g });
    box(0.64, 0.16, 0.64, mat('teakDark', 1, 0.5), cx, 3.42, 18.65, { parent: g });
    ctx.addCollider(0, { x1: cx - 0.28, x2: cx + 0.28, z1: 18.37, z2: 18.93, tag: 'column' });
    wallSconce(g, cx, 2.16, 18.92, 0, { scale: 1.15 });
  }
  // Roof beams
  box(5.9, 0.22, 0.22, mat('teakDark', 2, 1), -24.3, 3.47, 18.65, { parent: g });
  for (const cx of [-27.0, -21.6]) box(0.2, 0.22, 5.5, mat('teakDark', 1, 2), cx, 3.47, 16.4, { parent: g });
  gableRoof(g, {
    x1: -27.7, x2: -20.9, z1: 13.2, z2: 19.25, eaveY: 3.62, ridgeY: 5.15,
    axis: 'z', overhang: 0.5, material: 'roofDark', rafterGap: 0.75, fill: true, fillMat: 'teakDark',
  });

  // Carved entrance sign
  box(4.15, 1.05, 0.1, mat('teakDark', 2, 0.6), -24.3, 3.15, 19.74, { parent: g });
  const signMat = createSignMaterial([
    { text: 'AURELIA COVE', size: 118, spacing: 15, color: '#f4e3c2', rule: false },
    { text: 'P A L A W A N   ·   P H I L I P P I N E S', size: 25, spacing: 4, color: '#d8b37a', serif: false, weight: 500 },
  ], { width: 1400, height: 360 });
  const sign = planeY(3.95, 0.98, signMat, -24.3, 3.16, 19.8, { parent: g });
  sign.renderOrder = 2;
  // Small chain drops holding the sign
  for (const dx of [-1.7, 1.7]) box(0.025, 0.55, 0.025, mat('brassDark'), -24.3 + dx, 3.8, 19.74, { parent: g, cast: false });

  // Lanterns hanging under the canopy
  pendantDome(g, -26.3, 3.44, 16.4, { r: 0.24, drop: 0.42, h: 0.3 });
  pendantDome(g, -22.3, 3.44, 16.4, { r: 0.24, drop: 0.42, h: 0.3 });

  // Tall planters flanking the lobby doors
  for (const [px, pz, kind, sc] of [[-26.7, 15.0, 'tallPalm', 0.88], [-21.9, 15.0, 'tallPalm', 0.88]]) {
    potPlant(g, px, 0.02, pz, { kind, scale: sc, pot: 'stone', potR: 0.36, potH: 0.62 });
    ctx.addCollider(0, { x1: px - 0.34, x2: px + 0.34, z1: pz - 0.34, z2: pz + 0.34, tag: 'planter' });
  }
  // Two planters on the outer edge of the arrival court
  for (const cx of [-28.0, -20.6]) {
    potPlant(g, cx, 0.02, 22.4, { kind: 'monstera', scale: 1.1, pot: 'stone', potR: 0.42, potH: 0.6 });
    ctx.addCollider(0, { x1: cx - 0.4, x2: cx + 0.4, z1: 22.0, z2: 22.8, tag: 'planter' });
  }
}

function addLounger(ctx, parent, x, z, ry, opts) {
  sunLounger(parent, x, z, ry, opts);
  const swap = Math.abs(Math.sin(ry)) > 0.7;
  const w = 0.95, d = 2.2;
  ctx.addCollider(0, { x1: x - (swap ? d : w) / 2, x2: x + (swap ? d : w) / 2, z1: z - (swap ? w : d) / 2, z2: z + (swap ? w : d) / 2, tag: 'lounger' });
}

function buildCourtyard(ctx) {
  const g = ctx.zone('exterior').group;
  const c = PLAN.courtyard;
  const p = PLAN.pool;
  floorSlab(g, c.x1, c.x2, c.z1, c.z2, 0.02, 'floorStone', { unit: 3.3 });
  // A subtle darker stone apron around the pool
  box((p.x2 - p.x1) + 2.4, 0.02, (p.z2 - p.z1) + 2.4, mat('stoneBase', 6, 6), 0, 0.03, (p.z1 + p.z2) / 2, { parent: g, cast: false });

  /* Pool basin, water and coping */
  const cx = (p.x1 + p.x2) / 2;
  const cz = (p.z1 + p.z2) / 2;
  const pw = p.x2 - p.x1;
  const pd = p.z2 - p.z1;
  // Basin floor and walls
  planeXZ(pw, pd, mat('poolTile', 4, 4), cx, -0.28, cz, { parent: g, receive: true });
  box(pw + 0.16, 0.5, 0.12, mat('poolTile', 4, 0.4), cx, -0.04, p.z1, { parent: g, cast: false });
  box(pw + 0.16, 0.5, 0.12, mat('poolTile', 4, 0.4), cx, -0.04, p.z2, { parent: g, cast: false });
  box(0.12, 0.5, pd, mat('poolTile', 0.4, 4), p.x1, -0.04, cz, { parent: g, cast: false });
  box(0.12, 0.5, pd, mat('poolTile', 0.4, 4), p.x2, -0.04, cz, { parent: g, cast: false });
  // Underwater entry steps at the north end
  for (let i = 0; i < 3; i++) {
    box(4.6, 0.14, 0.42, mat('poolTile', 1.2, 0.2), cx, -0.08 - i * 0.09, p.z1 + 0.3 + i * 0.42, { parent: g, cast: false });
  }
  // Caustic shimmer shapes beneath the surface
  for (const [x, z, w, d, o] of [[-3.2, -8.2, 5.4, 4.6, 2.2], [2.8, -4.6, 6.2, 5.0, 1.9], [0.4, -10.2, 5.0, 3.8, 1.7], [-1.2, -1.0, 6.4, 4.2, 1.8]]) {
    const m = planeXZ(w, d, mat('caustic'), x, -0.262, z, { parent: g, receive: false });
    m.rotation.z = o;
    m.renderOrder = 2;
  }
  // Water surface
  const water = planeXZ(pw - 0.04, pd - 0.04, mat('water', 3.2, 3.4), cx, 0.07, cz, { parent: g, receive: false });
  water.renderOrder = 1;
  ctx.water = water;
  // Stone coping, slightly proud of the deck
  const copMat = mat('stoneBase', 7, 0.5);
  box(pw + 0.78, 0.14, 0.36, copMat, cx, 0.09, p.z1 - 0.19, { parent: g, cast: false });
  box(pw + 0.78, 0.14, 0.36, copMat, cx, 0.09, p.z2 + 0.19, { parent: g, cast: false });
  box(0.36, 0.14, pd + 0.1, mat('stoneBase', 0.5, 6), p.x1 - 0.19, 0.09, cz, { parent: g, cast: false });
  box(0.36, 0.14, pd + 0.1, mat('stoneBase', 0.5, 6), p.x2 + 0.19, 0.09, cz, { parent: g, cast: false });
  // Chrome pool ladder at the north-east corner
  for (const dx of [5.9, 6.4]) {
    cyl(0.025, 0.025, 0.95, mat('chrome', 1, 1), dx, 0.45, p.z1 + 0.28, { parent: g, seg: 8 });
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 8, 12, Math.PI), mat('chrome', 1, 1));
    top.rotation.set(0, Math.PI / 2, 0);
    top.position.set(dx, 0.92, p.z1 + 0.45);
    g.add(top);
  }

  /* Planting beds around the courtyard */
  bed(g, ctx, -15.95, -14.35, -21.4, -7.9);
  bed(g, ctx, -15.95, -14.35, 1.0, 9.9);
  bed(g, ctx, -15.6, 15.05, 10.75, 12.35);
  bed(g, ctx, -15.9, -11.55, -21.55, -19.75);
  bed(g, ctx, -8.85, 7.65, -21.55, -19.75);
  bed(g, ctx, 10.25, 16.8, -21.55, -19.75);
  bed(g, ctx, 15.15, 16.85, -21.4, -18.55);
  bed(g, ctx, 15.15, 16.85, -13.85, -6.55);
  bed(g, ctx, 15.15, 16.85, -1.85, 10.65);

  // Courtyard palms (each is a three-level LOD with instanced fronds)
  const palms = [
    // West bed, leaning into the courtyard so crowns clear the lobby wall/eaves.
    [-14.7, -16.5, 6.1, -0.14, 0.0, 1], [-14.7, -11.8, 5.8, -0.12, 0.0, 2],
    [-14.7, 3.0, 5.5, -0.14, 0.0, 3], [-14.7, 8.2, 5.3, -0.13, 0.0, 1],
    // North bed, leaning south away from the balcony, awning and roof eave.
    [-13.4, -20.15, 5.1, 0.03, -0.18, 2], [-5.1, -20.15, 6.2, -0.03, -0.18, 0],
    [-1.0, -20.15, 5.3, 0.04, -0.18, 3], [3.8, -20.15, 6.4, -0.04, -0.18, 1],
    [6.9, -20.15, 4.9, 0.05, -0.18, 2], [11.0, -20.15, 5.9, -0.05, -0.18, 0],
    // East bed, leaning west clear of the gallery, veranda and roof.
    [15.15, -19.7, 5.9, 0.20, -0.16, 3], [15.15, -10.8, 6.2, 0.20, 0.0, 1],
    [15.15, -4.2, 5.6, 0.18, 0.0, 2], [15.15, 2.7, 6.4, 0.20, 0.0, 0], [15.15, 7.1, 5.5, 0.18, 0.0, 3],
    // South bed; the only wall behind these is the low garden wall.
    [-11.8, 11.45, 5.9, -0.03, -0.02, 2], [-5.7, 11.5, 6.5, 0.02, -0.02, 1],
    [1.2, 11.5, 5.0, -0.02, -0.02, 0], [7.6, 11.45, 6.1, 0.02, -0.02, 3], [12.4, 11.45, 5.4, 0.03, -0.02, 2],
  ];
  for (const [x, z, h, leanX, leanZ, variant] of palms) palmTree(g, x, z, { h, leanX, leanZ, variant, y: 0.16 });

  // Underplanting
  const plants = [
    [-14.95, -17.3, 'banana', 0.95], [-14.95, -15.1, 'monstera', 1.05], [-14.95, -10.4, 'fern', 1.0], [-14.95, -8.7, 'flower', 0.9],
    [-14.95, 2.0, 'banana', 0.95], [-14.95, 6.1, 'fern', 0.95], [-14.95, 9.2, 'monstera', 0.95],
    [-10.3, -20.0, 'banana', 1.0], [-7.6, -20.0, 'fern', 1.0],
    [-3.0, -20.0, 'banana', 1.0], [1.5, -20.0, 'flower', 0.95], [5.4, -20.0, 'fern', 0.95],
    [8.9, -20.0, 'monstera', 1.05], [13.0, -20.0, 'banana', 0.95],
    [15.75, -19.15, 'fern', 1.0], [15.75, -12.4, 'banana', 1.0], [15.75, -10.2, 'monstera', 1.0], [15.75, -7.4, 'flower', 0.9],
    [15.75, -0.7, 'banana', 1.0], [15.75, 0.9, 'fern', 0.95], [15.75, 5.2, 'monstera', 1.0], [15.75, 9.4, 'banana', 0.95],
    [-14.2, 11.55, 'banana', 0.95], [-8.8, 11.55, 'flower', 0.9], [-3.0, 11.55, 'monstera', 1.0], [4.4, 11.55, 'banana', 1.0], [9.9, 11.55, 'fern', 0.95], [14.2, 11.55, 'flower', 0.9],
  ];
  for (const [x, z, kind, sc] of plants) potPlant(g, x, 0.19, z, { kind, scale: sc, noPot: true });

  // A few loose pots on the deck framing the portal and doors
  for (const [x, z, kind, sc, pot] of [[-14.7, -7.0, 'monstera', 1.45, 'stone'], [-14.7, 0.4, 'tallPalm', 1.18, 'stone'], [11.9, -19.9, 'monstera', 1.35, 'terracotta'], [12.0, 8.6, 'fern', 1.35, 'ceramicDark']]) {
    potPlant(g, x, 0.02, z, { kind, scale: sc, pot, potR: 0.4, potH: 0.62 });
    ctx.addCollider(0, { x1: x - 0.38, x2: x + 0.38, z1: z - 0.38, z2: z + 0.38, tag: 'planter' });
  }

  /* Poolside furniture */
  addLounger(ctx, g, -9.55, -10.2, Math.PI / 2);
  addLounger(ctx, g, -9.55, -7.55, Math.PI / 2);
  addLounger(ctx, g, -9.55, -4.9, Math.PI / 2);
  umbrella(g, -10.75, -8.85, { r: 1.32, h: 2.42, ry: 0.2 });
  umbrella(g, -10.75, -6.1, { r: 1.32, h: 2.42, ry: 0.9 });
  addLounger(ctx, g, 9.55, -11.55, -Math.PI / 2);
  addLounger(ctx, g, 9.55, -8.9, -Math.PI / 2);
  umbrella(g, 10.75, -10.2, { r: 1.36, h: 2.42, ry: 0.4 });
  for (const x of [-3.15, 0, 3.15]) addLounger(ctx, g, x, 5.65, Math.PI);
  umbrella(g, -1.62, 4.95, { r: 1.34, h: 2.42, ry: 0.1 });
  umbrella(g, 1.62, 4.95, { r: 1.34, h: 2.42, ry: 0.7 });
  // Woven drum side tables
  for (const [x, z] of [[-9.0, -8.88], [-9.0, -6.22], [9.05, -10.2], [-1.65, 6.35], [1.62, 6.35]]) {
    cyl(0.21, 0.19, 0.4, mat('rattan', 1, 1), x, 0.22, z, { parent: g, seg: 18 });
    ctx.addCollider(0, { x1: x - 0.22, x2: x + 0.22, z1: z - 0.22, z2: z + 0.22, tag: 'table' });
  }
  // Daybeds: a canopied cabana on the east deck and a low sun bed to the south
  daybed(g, 13.5, -10.1, -Math.PI / 2, { w: 2.0, d: 1.2, canopy: true });
  ctx.addCollider(0, { x1: 12.85, x2: 14.15, z1: -11.25, z2: -8.95, tag: 'daybed' });
  daybed(g, 12.8, 4.6, -Math.PI / 2, { w: 2.0, d: 1.2, canopy: false });
  ctx.addCollider(0, { x1: 12.15, x2: 13.45, z1: 3.45, z2: 5.75, tag: 'daybed' });
}

function buildBackdrop(ctx) {
  const g = ctx.zone('exterior').group;
  // Sea, island lawn and far headlands
  const ocean = new THREE.MeshStandardMaterial({ color: 0x2f7f86, roughness: 0.24, metalness: 0.12, envMapIntensity: 0.9 });
  planeXZ(520, 520, ocean, 0, -0.55, 0, { parent: g, receive: false });
  const lawn = new THREE.MeshStandardMaterial({ color: 0x4b6c45, roughness: 1 });
  planeXZ(126, 118, lawn, 0, -0.1, -4, { parent: g, receive: true });
  // Sandy edge to the south
  planeXZ(140, 9, new THREE.MeshStandardMaterial({ color: 0xd8c39c, roughness: 1 }), 0, -0.07, 38, { parent: g, receive: false });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x51756a, roughness: 1 });
  for (const [x, z, w, h, d] of [[-72, -22, 34, 9, 22], [64, -48, 46, 12, 28], [-45, -80, 50, 15, 30], [95, 12, 32, 8, 22], [38, -92, 38, 13, 24]]) {
    sphere(1, hillMat, x, -1.8, z, { parent: g, low: true, sy: h / 2 }).scale.set(w, h, d);
  }
  // Drifting clouds as soft flattened volumes (very few, no animation)
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfff4e2, transparent: true, opacity: 0.34, depthWrite: false });
  for (const [x, y, z, w, h, d] of [[-30, 34, -70, 46, 6, 18], [42, 29, -86, 34, 5, 16], [82, 25, -32, 30, 4, 14]]) {
    sphere(1, cloudMat, x, y, z, { parent: g, low: true, cast: false }).scale.set(w, h, d);
  }

  // Palms beyond the walls create a dense tropical horizon.
  const bg = [
    [-36, 4, 11.0, 0.05, 0], [-39, -12, 12.5, 0.04, 1], [-36, -25, 10.6, -0.03, 2], [-29, 30, 9.0, 0.06, 3],
    [-17.5, 28.5, 9.8, 0.03, 1], [-37, 23, 10.2, 0.04, 2], [-24, -38, 11.5, -0.04, 0], [-8, -39, 12.0, 0.03, 3],
    [8, -40, 10.6, 0.05, 2], [22, -38, 11.8, -0.03, 1], [36, -30, 12.2, -0.05, 0], [37, -14, 10.4, -0.04, 2],
    [37, 3, 11.4, -0.03, 1], [34, 18, 9.4, -0.06, 3], [26, 29, 10.2, -0.03, 0], [9, 32, 8.8, 0.02, 2],
    [46, -4, 13.0, 0.04, 1], [47, -34, 14.0, 0.03, 0], [-47, 12, 12.0, 0.04, 3], [-46, -30, 13.0, 0.02, 2],
    [20, 37, 9.2, 0.03, 1], [-6, 36, 8.6, -0.03, 0], [47, 26, 11.6, 0.02, 3], [-45, 31, 10.0, 0.04, 1],
  ];
  const bgPalms = [];
  for (const [x, z, h, leanX, variant] of bg) bgPalms.push(palmTree(g, x, z, { h, leanX, leanZ: -0.01, variant, lod: false, crown: 8, scale: 0.98 }));
  if (ctx) ctx.backdropPalms = bgPalms;

  // Low tropical hedges outside the courtyard walls to soften the horizon line.
  for (const [x1, x2, z1, z2] of [[-39, -31.4, 3, 12], [-39, -31.4, -32, 2], [30.6, 41, -32, -22], [33, 42, 10, 22], [-11, 12, -35.5, -32.4], [21, 32, -35.5, -32.4]]) {
    box(x2 - x1, 1.6, z2 - z1, mat('hedge', 2, 1), (x1 + x2) / 2, 0.7, (z1 + z2) / 2, { parent: g, cast: false });
  }
}

export function buildExterior(ctx) {
  buildBackdrop(ctx);
  buildArrival(ctx);
  buildCourtyard(ctx);
}
