import * as THREE from 'three';
import { mat, createSignMaterial } from '../materials.js';
import { box, planeXZ, planeY, cyl, contactShadow } from '../primitives.js';
import { wallX, wallZ, floorSlab, gableRoof, frameX, frameZ, glassX, glassZ, slatScreen } from '../architecture.js';
import { FLOOR_H, PLAN } from '../layout.js';

const flow = (v) => Math.max(0.5, Math.round(v * 1.5) / 1.5);

export function wallWindowX(parent, o) {
  const { z, x1, x2, yBase, wallH, openX1, openX2, openY0, openY1, material = 'plasterWarm', thick = 0.22, mullions = 3, glass = true } = o;
  const top = yBase + wallH;
  if (openX1 > x1) wallX(parent, z, x1, openX1, yBase, wallH, { material, thick });
  if (openX2 < x2) wallX(parent, z, openX2, x2, yBase, wallH, { material, thick });
  if (openY0 > yBase) wallX(parent, z, openX1, openX2, yBase, openY0 - yBase, { material, thick, rx: flow((openX2 - openX1) / 3) });
  if (openY1 < top) wallX(parent, z, openX1, openX2, openY1, top - openY1, { material, thick, rx: flow((openX2 - openX1) / 3) });
  if (glass) glassX(parent, openX1, openX2, openY0, openY1, z);
  frameX(parent, openX1, openX2, openY0, openY1, z, { mullions, depth: 0.16 });
}

export function wallWindowZ(parent, o) {
  const { x, z1, z2, yBase, wallH, openZ1, openZ2, openY0, openY1, material = 'plasterWarm', thick = 0.22, mullions = 3, glass = true } = o;
  const top = yBase + wallH;
  if (openZ1 > z1) wallZ(parent, x, z1, openZ1, yBase, wallH, { material, thick });
  if (openZ2 < z2) wallZ(parent, x, openZ2, z2, yBase, wallH, { material, thick });
  if (openY0 > yBase) wallZ(parent, x, openZ1, openZ2, yBase, openY0 - yBase, { material, thick, ry: flow((openZ2 - openZ1) / 3) });
  if (openY1 < top) wallZ(parent, x, openZ1, openZ2, openY1, top - openY1, { material, thick, ry: flow((openZ2 - openZ1) / 3) });
  if (glass) glassZ(parent, x, openZ1, openZ2, openY0, openY1);
  frameZ(parent, x, openZ1, openZ2, openY0, openY1, { mullions, depth: 0.16 });
}

function stoneBase(parent, axis, at, a1, a2, h = 0.75, y0 = 0) {
  if (axis === 'x') box(a2 - a1, h, 0.1, mat('stoneBase', flow((a2 - a1) / 2.2), 0.5), (a1 + a2) / 2, y0 + h / 2, at, { parent, cast: false });
  else box(0.1, h, a2 - a1, mat('stoneBase', 0.5, flow((a2 - a1) / 2.2)), at, y0 + h / 2, (a1 + a2) / 2, { parent, cast: false });
}

function lobbyFacadeArt(parent) {
  // South facade dark-timber windows and shutters, layered on the plaster shell.
  // West bay
  box(2.7, 2.20, 0.12, mat('dark'), -27.55, 2.25, 13.68, { parent, cast: false });
  frameX(parent, -28.9, -26.2, 1.15, 3.35, 13.67, { mullions: 2, depth: 0.15 });
  slatScreen(parent, { axis: 'x', x: -27.55, z: 13.69, width: 2.85, height: 2.45, y0: 3.85, count: 15, depth: 0.07, material: 'teakDark', cast: false });
  // East bay (two tall windows)
  for (const cx of [-21.9, -18.2]) {
    box(2.55, 2.20, 0.12, mat('dark'), cx, 2.25, 13.68, { parent, cast: false });
    frameX(parent, cx - 1.4, cx + 1.4, 1.15, 3.35, 13.67, { mullions: 2, depth: 0.15 });
    slatScreen(parent, { axis: 'x', x: cx, z: 13.69, width: 2.85, height: 2.45, y0: 3.85, count: 15, depth: 0.07, material: 'teakDark', cast: false });
  }
  // Portal wall (east side) folding glass leaves, drawn open against the piers.
  const leaves = [[-6.42, 1], [-6.42, 2], [-0.2, -1], [-0.2, -2]];
  for (const [z0, n] of leaves) {
    const zz = z0 + n * 0.55;
    glassZ(parent, -16.05, Math.min(z0 + n * 0.06, zz), Math.max(z0 + n * 0.06, zz), 0.12, 3.52);
    frameZ(parent, -16.04, Math.min(z0 + n * 0.06, zz), Math.max(z0 + n * 0.06, zz), 0.12, 3.52, { mullions: 1, material: 'teakDark', depth: 0.09 });
  }
  // Slatted screens above the portal and on the courtyard-facing lobby wall.
  slatScreen(parent, { axis: 'z', x: -16.08, z: -3.3, width: 6.25, height: 2.45, y0: 3.95, count: 32, depth: 0.07, material: 'teakDark', cast: false });
  slatScreen(parent, { axis: 'z', x: -16.08, z: 6.7, width: 13.6, height: 2.45, y0: 3.95, count: 56, depth: 0.07, material: 'teakDark', cast: false });
}

function buildLobbyShell(ctx) {
  const g = ctx.zone('exterior').group;
  const H = 6.95;
  const p = PLAN.lobby;
  // South wall: full-height segments either side of the entrance + lintel.
  wallX(g, 13.8, -29.7, -25.3, 0, H, { thick: 0.26 });
  wallX(g, 13.8, -23.3, -16.2, 0, H, { thick: 0.26 });
  wallX(g, 13.8, -25.3, -23.3, 2.85, H - 2.85, { thick: 0.26, rx: 1.2 });
  // West wall
  wallZ(g, -29.7, -10, 13.8, 0, H, { thick: 0.26 });
  // East wall: segments around the 6.2m pool portal + lintel
  wallZ(g, -16.2, -10, -6.4, 0, H, { thick: 0.26 });
  wallZ(g, -16.2, -0.2, 13.8, 0, H, { thick: 0.26 });
  wallZ(g, -16.2, -6.4, -0.2, 3.7, H - 3.7, { thick: 0.26 });
  // Portal frame posts
  for (const z of [-6.4, -0.2]) {
    box(0.32, 3.78, 0.32, mat('teakDark', 1, 2), -16.2, 1.89, z, { parent: g });
    box(0.44, 0.2, 0.44, mat('stoneBase', 1, 1), -16.2, 0.1, z, { parent: g });
  }
  box(0.38, 0.34, 6.6, mat('teakDark', 2, 1), -16.2, 3.72, -3.3, { parent: g });
  // Stone plinth
  stoneBase(g, 'x', 13.93, -29.7, -16.2, 0.8);
  stoneBase(g, 'z', -16.07, -10, -6.4, 0.8);
  stoneBase(g, 'z', -16.07, -0.2, 13.8, 0.8);
  stoneBase(g, 'z', -29.83, -10, 13.8, 0.8);
  lobbyFacadeArt(g);

  // High pitched roof and ridge.
  gableRoof(g, {
    x1: -29.7, x2: -16.2, z1: -10, z2: 13.8, eaveY: 6.95, ridgeY: 11.15,
    axis: 'z', overhang: 1.15, material: 'roof', rafterGap: 1.1, fill: true, fillMat: 'plasterWarm',
  });

  // Rear service / library ground shell.
  wallZ(g, -29.85, -28, -10, 0, 3.45, { material: 'stoneWall' });
  wallX(g, -28, -29.85, -21.4, 0, 3.45, { material: 'stoneWall', rx: 3 });
  // Louvered windows on the service wing (decorative, never entered).
  for (const z of [-25.6, -20.8, -15.6, -12.2]) {
    box(0.12, 1.4, 2.2, mat('dark'), -29.73, 2.0, z, { parent: g, cast: false });
    slatScreen(g, { axis: 'z', x: -29.64, z, width: 2.35, height: 1.7, y0: 1.15, count: 12, depth: 0.07, material: 'teakDark', cast: false });
  }
  // Flat roof garden over the library wing (kept west of the stairwell).
  floorSlab(g, -29.95, -21.4, -17.2, -10, 3.62, 'plasterWarm', { unit: 3, thickness: 0.18 });
  box(8.65, 0.3, 0.22, mat('plasterWarm'), -25.67, 3.78, -10.1, { parent: g, cast: false });
  // Timber pergola on the flat roof for visual layering from the upper gallery.
  for (let i = 0; i < 7; i++) {
    box(0.1, 2.0, 0.1, mat('teakDark', 1, 1), -29.3 + i * 1.25, 4.6, -11.2, { parent: g, cast: false });
  }
  box(8.1, 0.14, 0.14, mat('teakDark', 1, 1), -25.55, 5.58, -11.2, { parent: g, cast: false });

  // Tall courtyard-facing wall over the stair / lift core, with slatted screens.
  wallZ(g, -16.2, -22, -10, 0, 6.95, { thick: 0.26, material: 'plasterWarm' });
  slatScreen(g, { axis: 'z', x: -16.0, z: -16.1, width: 4.4, height: 2.55, y0: 3.95, count: 24, depth: 0.08, material: 'teakDark', cast: false });
  slatScreen(g, { axis: 'z', x: -16.0, z: -12.4, width: 2.4, height: 1.1, y0: 5.3, count: 14, depth: 0.08, material: 'teak', cast: false });
  // Stairwell west wall above the library ceiling and the flat core roof.
  wallZ(g, -21.4, -17.2, -9.9, 3.3, 3.72, { thick: 0.2, material: 'plasterWarm' });
  floorSlab(g, -21.55, -16.2, -17.2, -10.0, 7.02, 'plasterWarm', { unit: 3, thickness: 0.22 });
  // Coffer beams under the core roof
  for (const z of [-16.3, -14.6, -12.9, -11.2]) {
    box(4.9, 0.2, 0.14, mat('teakDark', 1, 1), -18.88, 6.86, z, { parent: g, cast: false });
  }
}

function buildLiftTower(ctx) {
  const g = ctx.zone('exterior').group;
  const x1 = -19.2, x2 = -17.0, z1 = -21.0, z2 = -18.8;
  const top = 8.15;
  // East + north walls full height
  wallZ(g, -16.95, z1 - 0.15, z2 + 0.1, 0, top, { material: 'plasterWarm', thick: 0.28 });
  box(2.55, top, 0.26, mat('plasterWarm', 2, 4), (x1 + x2) / 2, top / 2, z1 - 0.05, { parent: g });
  // South wall with ground lift opening x[-18.8,-17.4], height 2.35
  box(0.4, top, 0.24, mat('plasterWarm', 1, 4), -19.0, top / 2, z2, { parent: g });
  box(0.4, top, 0.24, mat('plasterWarm', 1, 4), -17.2, top / 2, z2, { parent: g });
  box(1.4, top - 2.35, 0.24, mat('plasterWarm', 1, 2), -18.1, 2.35 + (top - 2.35) / 2, z2, { parent: g });
  // West wall with upper lift opening z[-20.55,-19.25], y 3.7..6.05
  box(0.24, FLOOR_H, 2.2, mat('plasterWarm', 1, 2), x1, FLOOR_H / 2, -19.9, { parent: g });
  box(0.24, top - 6.05, 2.2, mat('plasterWarm', 1, 1.5), x1, 6.05 + (top - 6.05) / 2, -19.9, { parent: g });
  box(0.24, 2.35, 0.45, mat('plasterWarm', 1, 1), x1, FLOOR_H + 1.175, -20.775, { parent: g });
  box(0.24, 2.35, 0.45, mat('plasterWarm', 1, 1), x1, FLOOR_H + 1.175, -19.025, { parent: g });
  // Brass call buttons
  box(0.05, 0.22, 0.12, mat('brass', 1, 1), -18.1, 1.28, z2 + 0.14, { parent: g, cast: false });
  box(0.05, 0.22, 0.12, mat('brass', 1, 1), x1 - 0.14, FLOOR_H + 1.28, -19.9, { parent: g, cast: false });
  // Courtyard-facing vertical garden screen on the tower
  slatScreen(g, { axis: 'z', x: -16.78, z: -19.9, width: 2.1, height: 3.6, y0: 4.1, count: 12, depth: 0.08, material: 'teak', cast: false });
  slatScreen(g, { axis: 'z', x: -16.78, z: -19.9, width: 2.1, height: 1.6, y0: 0.6, count: 12, depth: 0.08, material: 'teak', cast: false });
  // Tower cap roof
  gableRoof(g, {
    x1: -19.45, x2: -16.72, z1: -21.25, z2: -18.55, eaveY: 8.15, ridgeY: 9.15,
    axis: 'z', overhang: 0.35, material: 'roof', rafterGap: 0.8, fill: true,
  });
  // Soft warm wash on tower
  box(0.06, 0.5, 0.16, mat('lampCream'), -16.73, 3.4, -19.9, { parent: g, cast: false });
}

function buildGroundShell(ctx) {
  const g = ctx.zone('exterior').group;
  const H = 3.45;
  /* North wing ground (spa + gym + service strips) */
  wallZ(g, -21.4, -31.8, -22, 0, H, { material: 'stoneWall', thick: 0.26 });
  wallX(g, -31.8, -21.4, 29.7, 0, H, { material: 'stoneWall', thick: 0.26, rx: 16 });
  wallZ(g, 29.7, -31.8, -22, 0, H, { material: 'stoneWall', thick: 0.26 });
  // South facade of the north wing at z=-22: x[-16.2,-15], spa door, mid pier, gym door, right
  wallX(g, -22, -16.2, -10.9, 0, H, { material: 'stoneWall', rx: 2 });
  wallX(g, -22, -10.9, -9.5, 2.5, H - 2.5, { material: 'stoneWall', rx: 1 });
  wallX(g, -22, -9.5, 8.2, 0, H, { material: 'stoneWall', rx: 6 });
  wallX(g, -22, 8.2, 9.6, 2.5, H - 2.5, { material: 'stoneWall', rx: 1 });
  wallX(g, -22, 9.6, 17.2, 0, H, { material: 'stoneWall', rx: 3 });
  wallX(g, -22, 17.2, 29.7, 0, H, { material: 'plasterWarm', rx: 4 });
  // Facade timber frames around the two doors
  for (const [cx, w] of [[-10.2, 1.4], [8.9, 1.4]]) {
    box(0.2, 2.62, 0.34, mat('teakDark', 1, 1.5), cx - w / 2, 1.31, -21.95, { parent: g });
    box(0.2, 2.62, 0.34, mat('teakDark', 1, 1.5), cx + w / 2, 1.31, -21.95, { parent: g });
    box(w + 0.4, 0.22, 0.36, mat('teakDark', 1.5, 1), cx, 2.63, -21.95, { parent: g });
  }
  // Wall sconces along the north facade
  for (const x of [-13.7, -5.6, 3.7, 12.4]) {
    box(0.18, 0.52, 0.1, mat('lampCream'), x, 2.3, -21.84, { parent: g, cast: false });
  }

  /* Restaurant shell */
  const r = PLAN.restaurant;
  wallZ(g, 29.7, r.z1, r.z2, 0, H, { material: 'stoneWall', thick: 0.26 });
  wallX(g, 9.5, 17.2, 29.7, 0, H, { material: 'stoneWall', thick: 0.26, rx: 6 });
  // West wall facing pool, two full-height openings z[-18.2,-14.2] and [-6.2,-2.2]
  wallZ(g, 17.2, -22, -18.2, 0, H, { material: 'stoneWall' });
  wallZ(g, 17.2, -18.2, -14.2, 3.02, H - 3.02, { material: 'stoneWall', ry: 2 });
  wallZ(g, 17.2, -14.2, -6.2, 0, H, { material: 'stoneWall', ry: 3 });
  wallZ(g, 17.2, -6.2, -2.2, 3.02, H - 3.02, { material: 'stoneWall', ry: 2 });
  wallZ(g, 17.2, -2.2, 9.5, 0, H, { material: 'stoneWall' });
  for (const z of [-18.2, -14.2, -6.2, -2.2]) {
    box(0.34, 3.08, 0.28, mat('teakDark', 1, 2), 17.2, 1.54, z, { parent: g });
  }
  for (const [za, zb] of [[-18.2, -14.2], [-6.2, -2.2]]) {
    box(0.36, 0.28, zb - za + 0.3, mat('teakDark', 2, 1), 17.2, 3.08, (za + zb) / 2, { parent: g });
    // Bi-fold glass leaves stacked open at either side
    for (const side of [za, zb]) {
      const dir = side === za ? 1 : -1;
      glassZ(g, 17.05, Math.min(side + dir * 0.1, side + dir * 0.55), Math.max(side + dir * 0.1, side + dir * 0.55), 0.12, 3.0);
      frameZ(g, 17.04, Math.min(side + dir * 0.1, side + dir * 0.55), Math.max(side + dir * 0.1, side + dir * 0.55), 0.12, 3.0, { mullions: 1, material: 'teakDark', depth: 0.08 });
    }
  }
  // Carved sign above the south-west opening
  const signMat = createSignMaterial([{ text: 'SALT & PALM', size: 96, spacing: 14, color: '#f4e3c4' }], { width: 1024, height: 192 });
  const sign = planeY(3.4, 0.62, signMat, 17.04, 3.15, 3.2, { ry: -Math.PI / 2, parent: g });
  sign.renderOrder = 2;

  /* Flat awning over the lift passage entry on the north? not needed. */
}

function buildDiningVeranda(ctx) {
  // A shallow timber veranda roof over the restaurant's pool-facing openings,
  // supported by posts just outside the wall. Purely architectural: no collision.
  const g = ctx.zone('exterior').group;
  for (const z of [-18.4, -14.0, -6.4, -2.0]) {
    box(0.14, 3.05, 0.14, mat('teak', 1, 2), 16.1, 1.52, z, { parent: g });
  }
  box(1.6, 0.1, 17.1, mat('roofDark', 2, 1), 16.35, 3.1, -6.3, { parent: g, cast: false });
  box(1.66, 0.12, 17.2, mat('teakDark', 1, 5), 16.0, 3.02, -6.3, { parent: g, cast: false });
  // Hanging lanterns along the veranda
  for (const z of [-16.2, -12.0, -8.2, -4.2, 0.6]) {
    const shade = cyl(0.13, 0.22, 0.34, mat('lampRattan'), 16.05, 2.55, z, { parent: g, seg: 16, cast: false });
    shade.castShadow = false;
    cyl(0.01, 0.01, 0.28, mat('iron'), 16.05, 2.86, z, { parent: g, seg: 6, cast: false });
  }
}

export function buildShell(ctx) {
  buildLobbyShell(ctx);
  buildLiftTower(ctx);
  buildGroundShell(ctx);
  buildDiningVeranda(ctx);
}
