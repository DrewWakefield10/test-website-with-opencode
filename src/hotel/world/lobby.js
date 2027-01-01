import { mat, createSignMaterial } from '../materials.js';
import { box, planeXZ, planeY, cyl, contactShadow } from '../primitives.js';
import { floorSlab, wallX, wallZ, slatScreen } from '../architecture.js';
import { sofa, armchair, coffeeTable, drumStool, tableLamp, pendantOrb, pendantDome, wallSconce, rug, desk, potPlant } from '../props.js';

/* The lobby: a tall teak-roofed arrival hall with a lounge on either side of
   the central walk, a long reception desk against the east wall, and a clear
   sightline through the portal to the pool. */
export function buildLobby(ctx) {
  const g = ctx.zone('lobby').group;

  /* Floor, inlays and rugs */
  floorSlab(g, -29.7, -16.2, -10, 13.8, 0.0, 'floorStone', { unit: 3.0 });
  // Brass-and-stone inlay bands framing the central walk
  for (const x of [-26.2, -22.4]) box(0.07, 0.012, 23.4, mat('brassDark', 0.2, 8), x, 0.012, 1.9, { parent: g, cast: false });
  for (const z of [5.6, -8.2]) box(4.2, 0.012, 0.07, mat('brassDark', 2, 0.2), -24.3, 0.012, z, { parent: g, cast: false });
  rug(g, -24.1, 0.01, 0.55, 5.8, 4.4);
  rug(g, -26.9, 0.01, 11.0, 4.4, 3.8);
  rug(g, -24.3, 0.01, 12.55, 2.4, 1.7);

  /* Ceiling zone walls that close the lobby from the back of house */
  wallX(g, -10, -29.7, -26.1, 0, 6.95, { thick: 0.26 });
  wallX(g, -10, -24.9, -21.4, 0, 6.95, { thick: 0.26 });
  wallX(g, -10, -21.4, -19.2, 3.72, 6.95, { thick: 0.26, material: 'plasterWarm' });
  wallX(g, -10, -17.0, -16.2, 0, 6.95, { thick: 0.26 });

  /* Exposed tie beams across the great roof */
  for (const z of [10.4, 5.9, 1.4, -3.1, -7.6]) {
    box(13.3, 0.3, 0.26, mat('teakDark', 5, 1), -22.95, 6.5, z, { parent: g, cast: false });
    for (const x of [-29.2, -16.7]) {
      box(0.5, 0.42, 0.36, mat('teak', 1, 1), x, 6.32, z, { parent: g, cast: false });
    }
    // Carved king-post drop under each beam
    box(0.2, 0.58, 0.2, mat('teak', 1, 1), -22.95, 6.06, z, { parent: g, cast: false });
  }
  // Wall pilasters on the west wall
  for (const z of [-7.2, -1.2, 4.8, 10.8]) {
    box(0.26, 6.9, 0.34, mat('teakDark', 1, 4), -29.5, 3.45, z, { parent: g, cast: false });
  }

  /* Rattan pendant orbs */
  const orbs = [
    [-22.8, 6.55, 8.2, 2.5, 0.86], [-22.7, 6.55, 1.7, 2.95, 0.98], [-22.4, 6.55, -5.0, 2.45, 0.82],
  ];
  for (const [x, topY, z, drop, r] of orbs) pendantOrb(g, x, topY, z, { drop, r, seg: 24 });
  for (const z of [2.9, 4.9, 6.9]) pendantDome(g, -17.25, 6.45, z, { r: 0.27, drop: 2.9, h: 0.32 });

  /* Reception desk and back shelving */
  const counterX = -17.08;
  box(1.0, 0.1, 5.5, mat('teak', 2, 3), counterX, 1.08, 4.7, { parent: g });
  box(0.9, 0.94, 5.36, mat('teakSlat', 2, 1), counterX - 0.02, 0.56, 4.7, { parent: g, cast: false });
  box(0.74, 0.14, 5.3, mat('stoneBase', 0.4, 2.4), counterX, 0.07, 4.7, { parent: g, cast: false });
  box(0.08, 0.1, 5.5, mat('brass', 0.2, 3), counterX - 0.53, 1.05, 4.7, { parent: g, cast: false });
  // Counter top objects: lamp, bell, guest book
  cyl(0.12, 0.16, 0.26, mat('ceramicDark'), counterX + 0.1, 1.26, 2.7, { parent: g, seg: 16 });
  cyl(0.2, 0.24, 0.2, mat('lampCream'), counterX + 0.1, 1.48, 2.7, { parent: g, seg: 18, cast: false });
  box(0.3, 0.07, 0.42, mat('linenWhite'), counterX - 0.1, 1.17, 4.6, { parent: g, cast: false });
  box(0.22, 0.12, 0.22, mat('brass'), counterX - 0.05, 1.19, 6.5, { parent: g, cast: false });
  // Back bar / shelving
  box(0.34, 2.85, 6.0, mat('teakDark', 0.6, 3), -16.42, 1.42, 4.7, { parent: g });
  for (let i = 0; i < 5; i++) {
    box(0.42, 0.05, 5.8, mat('teak', 0.6, 3), -16.4, 0.5 + i * 0.52, 4.7, { parent: g, cast: false });
  }
  // Books, boxes and ceramics on the shelves
  const shelfPalette = ['ceramic', 'ceramicDark', 'ceramicSage', 'terracotta', 'brass'];
  for (let i = 0; i < 5; i++) {
    const y = 0.56 + i * 0.52;
    for (let j = 0; j < 9; j++) {
      const z = 2.05 + j * 0.62 + ((i * 7 + j * 3) % 5) * 0.025;
      const h = 0.22 + ((i * 3 + j * 5) % 4) * 0.06;
      if ((i + j * 2) % 5 === 0) {
        // stacked books
        for (let k = 0; k < 3; k++) box(0.24, 0.035, 0.34, mat(['linen', 'terracotta', 'linenSand', 'jute'][(j + k) % 4], 1, 1), -16.3, y + 0.035 + k * 0.038, z, { parent: g, cast: false, ry: (k % 2) * 0.18 - 0.09 });
      } else {
        cyl(0.06 + ((i + j) % 3) * 0.02, 0.08 + ((i + j) % 2) * 0.03, h, mat(shelfPalette[(i * 2 + j) % shelfPalette.length]), -16.3, y + h / 2, z, { parent: g, seg: 12, cast: false });
      }
    }
  }
  // Reception sign
  const signMat = createSignMaterial([{ text: 'RECEPTION', size: 78, spacing: 16, color: '#e8cf9f' }], { width: 1024, height: 160 });
  planeY(3.2, 0.5, signMat, -16.17, 3.62, 4.7, { parent: g, ry: -Math.PI / 2 });
  ctx.addCollider(0, { x1: -16.3, x2: -16.2, z1: 1.7, z2: 7.7, tag: 'wall' }); // safety for shelf back

  /* Lounge A — centre of the hall */
  sofa(g, -25.55, 0, 0.6, Math.PI / 2, { w: 2.45, fabric: 'linen', accent: 'linenSand' });
  coffeeTable(g, -23.65, 0, 0.6, { r: 0.64 });
  armchair(g, -22.25, 0, -0.85, -Math.PI / 2, { fabric: 'linen' });
  armchair(g, -22.25, 0, 2.05, -Math.PI / 2, { fabric: 'linen' });
  drumStool(g, -23.75, 0, -0.95, { r: 0.22, h: 0.42 });
  tableLamp(g, -23.75, 0.42, -0.98, { scale: 0.8, base: 'ceramicSage' });
  drumStool(g, -23.75, 0, 2.15, { r: 0.22, h: 0.42 });
  ctx.addCollider(0, { x1: -26.15, x2: -24.95, z1: -0.95, z2: 2.15, tag: 'sofa' });
  ctx.addCollider(0, { x1: -24.3, x2: -23.0, z1: -0.05, z2: 1.25, tag: 'table' });
  ctx.addCollider(0, { x1: -22.75, x2: -21.75, z1: -1.3, z2: -0.4, tag: 'chair' });
  ctx.addCollider(0, { x1: -22.75, x2: -21.75, z1: 1.6, z2: 2.5, tag: 'chair' });
  ctx.addCollider(0, { x1: -23.98, x2: -23.52, z1: -1.2, z2: -0.72, tag: 'table' });
  ctx.addCollider(0, { x1: -23.98, x2: -23.52, z1: 1.9, z2: 2.4, tag: 'table' });

  /* Lounge B — by the entrance, west of the door */
  sofa(g, -28.25, 0, 11.0, Math.PI / 2, { w: 2.45, fabric: 'linenSand', accent: 'linenWhite' });
  coffeeTable(g, -26.7, 0, 11.0, { r: 0.58 });
  armchair(g, -25.6, 0, 9.6, -Math.PI / 2, { fabric: 'jute', accent: 'linenSand' });
  armchair(g, -25.6, 0, 12.4, -Math.PI / 2, { fabric: 'jute', accent: 'linenSand' });
  drumStool(g, -26.75, 0, 12.15, { r: 0.2, h: 0.4 });
  ctx.addCollider(0, { x1: -28.85, x2: -27.65, z1: 9.4, z2: 12.6, tag: 'sofa' });
  ctx.addCollider(0, { x1: -27.35, x2: -26.05, z1: 10.35, z2: 11.65, tag: 'table' });
  ctx.addCollider(0, { x1: -26.1, x2: -25.1, z1: 9.15, z2: 10.05, tag: 'chair' });
  ctx.addCollider(0, { x1: -26.1, x2: -25.1, z1: 11.95, z2: 12.85, tag: 'chair' });

  /* Console and mirror on the west wall */
  box(0.5, 0.86, 2.1, mat('teak', 1, 2), -29.2, 0.43, 4.2, { parent: g });
  box(0.56, 0.06, 2.2, mat('teakDark', 1, 2), -29.2, 0.89, 4.2, { parent: g });
  tableLamp(g, -29.2, 0.92, 3.5, { scale: 0.9, base: 'ceramicSage' });
  tableLamp(g, -29.2, 0.92, 4.9, { scale: 0.9, base: 'ceramicDark' });
  planeY(1.7, 1.9, mat('mirror'), -29.52, 2.3, 4.2, { parent: g, ry: Math.PI / 2 });
  box(0.06, 2.04, 0.08, mat('brass', 1, 1), -29.5, 2.3, 3.3, { parent: g, cast: false });
  box(0.06, 2.04, 0.08, mat('brass', 1, 1), -29.5, 2.3, 5.1, { parent: g, cast: false });
  box(0.06, 0.08, 1.88, mat('brass', 1, 1), -29.5, 3.3, 4.2, { parent: g, cast: false });
  box(0.06, 0.08, 1.88, mat('brass', 1, 1), -29.5, 1.3, 4.2, { parent: g, cast: false });
  ctx.addCollider(0, { x1: -29.6, x2: -28.88, z1: 3.05, z2: 5.35, tag: 'console' });

  /* A welcome bench and slatted screen by the entry (east side of the door) */
  slatScreen(g, { axis: 'z', x: -19.7, z: 11.8, width: 2.6, height: 2.9, y0: 0, count: 16, depth: 0.08, material: 'teak', cast: true });
  box(1.7, 0.09, 0.46, mat('teak', 1.5, 0.6), -20.9, 0.46, 12.9, { parent: g });
  for (const dx of [-0.72, 0.72]) box(0.08, 0.42, 0.4, mat('teakDark', 1, 1), -20.9 + dx, 0.21, 12.9, { parent: g });
  ctx.addCollider(0, { x1: -21.8, x2: -20.0, z1: 12.6, z2: 13.2, tag: 'bench' });
  ctx.addCollider(0, { x1: -19.85, x2: -19.55, z1: 10.45, z2: 13.15, tag: 'screen' });

  /* Guest amenities: planters, lanterns and a luggage bench */
  for (const [x, z, kind, sc, pot, h] of [
    [-28.85, -8.8, 'tallPalm', 1.05, 'stone', 0.66], [-28.85, 12.8, 'monstera', 1.35, 'stone', 0.62],
    [-17.2, 12.6, 'tallPalm', 1.0, 'terracotta', 0.6], [-17.2, -8.9, 'banana', 1.05, 'stone', 0.6],
    [-28.95, 7.6, 'fern', 1.1, 'ceramicDark', 0.5], [-18.7, 9.2, 'flower', 1.0, 'stone', 0.5],
  ]) {
    potPlant(g, x, 0, z, { kind, scale: sc, pot, potR: 0.36, potH: h });
    ctx.addCollider(0, { x1: x - 0.34, x2: x + 0.34, z1: z - 0.34, z2: z + 0.34, tag: 'planter' });
  }
  // Floor lanterns flanking the portal
  for (const z of [-5.6, -1.0]) {
    cyl(0.19, 0.22, 0.5, mat('lampRattan'), -16.95, 0.27, z, { parent: g, seg: 16, cast: false });
    cyl(0.015, 0.015, 0.9, mat('brassDark'), -16.95, 0.95, z, { parent: g, seg: 6, cast: false });
  }

  /* Warm point lights (only active while the lobby zone is visible) */
  ctx.light('lobby', { x: -22.7, y: 4.1, z: 1.7, color: 0xffd3a4, intensity: 34, distance: 17 });
  ctx.light('lobby', { x: -22.7, y: 4.4, z: 8.2, color: 0xffd3a4, intensity: 26, distance: 15 });
  ctx.light('lobby', { x: -22.4, y: 4.4, z: -5.2, color: 0xffd8ad, intensity: 26, distance: 15 });
  ctx.light('lobby', { x: -18.0, y: 2.6, z: 4.7, color: 0xffc98f, intensity: 15, distance: 10 });
}
