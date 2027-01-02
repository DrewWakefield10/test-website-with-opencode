/* Shared floor plan and collision geometry.
   Coordinates are metres. +X is east, +Z is south; the sea lies beyond the
   courtyard's southern garden wall. Floor 0 is the ground floor and floor 1
   sits at FLOOR_H above it. Stairs are handled as a third, ramp-like layer. */

export const FLOOR_H = 3.7;
export const EYE_H = 1.68;
export const WALL_H = 3.0;

export const PLAN = {
  lobby: { x1: -29.7, x2: -16.2, z1: -10, z2: 13.8 },
  library: { x1: -29.7, x2: -21.4, z1: -22, z2: -10 },
  passage: { x1: -19.2, x2: -17.0, z1: -18.8, z2: -10 },
  stair: { x1: -21.4, x2: -19.2, z1: -17.2, z2: -9.2 },
  liftShaft: { x1: -19.2, x2: -17.0, z1: -21.0, z2: -18.8 },
  westCorridor: { x1: -22.0, x2: -19.2, z1: -28, z2: -17.2 },
  northCorridor: { x1: -22.0, x2: 30.3, z1: -30.6, z2: -28 },
  eastCorridor: { x1: 27.5, x2: 30.3, z1: -28, z2: 9.5 },
  courtyard: { x1: -16.2, x2: 17.2, z1: -22, z2: 12.6 },
  pool: { x1: -7.2, x2: 7.2, z1: -12.5, z2: 2.5 },
  restaurant: { x1: 17.2, x2: 29.7, z1: -22, z2: 9.5 },
  spa: { x1: -15.0, x2: 2.0, z1: -31.8, z2: -22.0 },
  gym: { x1: 2.0, x2: 14.0, z1: -31.8, z2: -22.0 },
  forecourt: { x1: -31.0, x2: -13.0, z1: 13.8, z2: 25.0 },
};

export const LIFT = {
  ground: { x: -18.1, z: -18.8, standX: -18.1, standZ: -17.55, floor: 0 },
  upper: { x: -19.2, z: -19.9, standX: -20.2, standZ: -19.9, floor: 1 },
  rideToUpper: { x: -20.25, z: -19.9, look: [-19.2, 5.15, -19.9], floor: 1 },
  rideToGround: { x: -18.1, z: -17.5, look: [-18.1, 1.45, -19.2], floor: 0 },
};

const T = 0.16;
const cx = (z, x1, x2, tag) => ({ x1, x2, z1: z - T / 2, z2: z + T / 2, tag });
const cz = (x, z1, z2, tag) => ({ x1: x - T / 2, x2: x + T / 2, z1, z2, tag });

/* Door openings on ground floor, shared by the collision builder and scene. */
export const GROUND_DOORS = [
  { id: 'main-entry', x: -24.3, z: 13.8, width: 2.0, axis: 'x', hinge: -1, swing: 1, floor: 0, kind: 'main' },
  { id: 'library', x: -25.5, z: -10, width: 1.2, axis: 'x', hinge: -1, swing: 1, floor: 0, kind: 'room' },
  { id: 'spa', x: -10.2, z: -22, width: 1.4, axis: 'x', hinge: -1, swing: 1, floor: 0, kind: 'facility' },
  { id: 'gym', x: 8.9, z: -22, width: 1.4, axis: 'x', hinge: -1, swing: 1, floor: 0, kind: 'facility' },
];

export function buildBaseColliders(rooms) {
  const f0 = [];
  const f1 = [];
  const stairs = [];

  /* ---------------- Ground floor ---------------- */
  // Lobby shell
  f0.push(cx(13.8, -29.7, -25.3, 'wall'), cx(13.8, -23.3, -16.2, 'wall'));
  f0.push(cz(-29.7, -10, 13.8, 'wall'));
  f0.push(cz(-16.2, -10, -6.4, 'wall'), cz(-16.2, -0.2, 13.8, 'wall'));
  f0.push(cx(-10, -29.7, -26.1, 'wall'), cx(-10, -24.9, -21.4, 'wall'), cx(-10, -17.0, -16.2, 'wall'));
  // Forecourt facade returns and boundary
  f0.push(cx(13.8, -31.0, -29.7, 'wall'), cx(13.8, -16.2, -13.0, 'wall'));
  f0.push(cz(-31.0, 13.8, 25, 'garden-wall'), cz(-13.0, 13.8, 25, 'garden-wall'), cx(25, -31.0, -13.0, 'garden-wall'));

  // Library
  f0.push(cz(-29.7, -22, -10, 'wall'), cz(-21.4, -22, -10, 'wall'), cx(-22, -29.7, -21.4, 'wall'));

  // Lift passage (ground) and shaft end
  f0.push(cz(-19.2, -18.8, -10, 'wall'), cz(-17.0, -18.8, -10, 'wall'));
  f0.push(cx(-18.8, -19.2, -18.8, 'wall'), cx(-18.8, -17.4, -17.0, 'wall'));

  // Courtyard edges
  f0.push(cz(-16.2, -22, -10, 'wall'));
  f0.push(cz(17.2, -22, -18.2, 'wall'), cz(17.2, -14.2, -6.2, 'wall'), cz(17.2, -2.2, 9.5, 'wall'));
  f0.push(cz(17.2, 9.5, 12.6, 'garden-wall'));
  f0.push(cx(12.6, -16.2, 17.2, 'garden-wall'));
  f0.push(cx(-22, -16.2, -10.9, 'wall'), cx(-22, -9.5, 8.2, 'wall'), cx(-22, 9.6, 17.2, 'wall'));

  // Pool safety border
  const p = PLAN.pool;
  f0.push({ x1: p.x1 - 0.25, x2: p.x2 + 0.25, z1: p.z1 - 0.25, z2: p.z2 + 0.25, tag: 'pool' });

  // Restaurant shell
  const r = PLAN.restaurant;
  f0.push(cz(29.7, r.z1, r.z2, 'wall'), cx(9.5, 17.2, 29.7, 'wall'), cx(-22, 17.2, 29.7, 'wall'));

  // Spa / gym shell
  const s = PLAN.spa;
  const g = PLAN.gym;
  f0.push(cz(s.x1, s.z1, s.z2, 'wall'), cz(s.x2, s.z1, s.z2, 'wall'), cx(s.z1, s.x1, s.x2, 'wall'));
  f0.push(cz(g.x1, g.z1, g.z2, 'wall'), cz(g.x2, g.z1, g.z2, 'wall'), cx(g.z1, g.x1, g.x2, 'wall'));
  // Service wings flanking the spa and gym (solid)
  f0.push(cz(-16.2, -31.8, -22, 'wall'), cz(15.0, -31.8, -22, 'wall'));
  f0.push(cx(-31.8, -21.4, -16.2, 'wall'), cx(-31.8, 15.0, 29.7, 'wall'));
  f0.push(cx(-22, -21.4, -15.0, 'wall'), cx(-22, 14.0, 15.0, 'wall'));

  /* ---------------- First floor ---------------- */
  // West corridor: room wall, lift wall
  f1.push(cz(-22.0, -28, -26.25, 'wall'), cz(-22.0, -25.15, -20.75, 'wall'), cz(-22.0, -19.65, -17.2, 'wall'));
  f1.push(cz(-19.2, -28, -21.0, 'wall'), cz(-19.2, -21.0, -20.55, 'wall'), cz(-19.2, -19.25, -18.8, 'wall'), cz(-19.2, -18.8, -17.2, 'wall'));
  // Close the dead pocket between the lift and the top of the stairs.
  f1.push(cx(-17.2, -19.2, -17.0, 'wall'));
  // Lift shaft shell (upper)
  f1.push(cz(-17.0, -21.0, -18.8, 'wall'), cx(-21.0, -19.2, -17.0, 'wall'), cx(-18.8, -19.2, -17.0, 'wall'));
  // North corridor: room wall, outer wall, west end
  f1.push(
    cx(-28, -19.2, -17.45, 'wall'), cx(-28, -16.35, -8.45, 'wall'), cx(-28, -7.35, 0.55, 'wall'),
    cx(-28, 1.65, 9.55, 'wall'), cx(-28, 10.65, 18.55, 'wall'), cx(-28, 19.65, 27.5, 'wall')
  );
  f1.push(cx(-30.6, -22.0, 30.3, 'wall'));
  f1.push(cz(-22.0, -30.6, -28, 'wall'));
  // East corridor: room wall, outer wall, end wall
  f1.push(
    cz(27.5, -28, -18.05, 'wall'), cz(27.5, -16.95, -9.75, 'wall'), cz(27.5, -8.65, 1.25, 'wall'),
    cz(27.5, 2.35, 9.5, 'wall')
  );
  f1.push(cz(30.3, -30.6, 9.5, 'wall'), cx(9.5, 27.5, 30.3, 'wall'));

  // Room perimeter walls (corridor side already exists)
  for (const room of rooms) {
    const { x1, x2, z1, z2 } = room.rect;
    if (room.door.axis === 'x') {
      // Door is on the north-wall corridor line (z1); the window wall is z2.
      f1.push(cz(x1, z1, z2, 'wall'), cz(x2, z1, z2, 'wall'), cx(z2, x1, x2, 'wall'));
    } else if (room.id.startsWith('suite-azure')) {
      f1.push(cz(x1, z1, z2, 'wall'), cx(z2, x1, x2, 'wall'), cx(z1, x1, x2, 'wall'));
    } else if (room.door.x === -22.0) {
      // West rooms: door wall at x = -22.0, outer wall at x1, side walls at z1/z2.
      f1.push(cz(x1, z1, z2, 'wall'), cx(z1, x1, x2, 'wall'), cx(z2, x1, x2, 'wall'));
    } else {
      // East rooms: door wall at x = 27.5, outer wall at x1, side walls at z1/z2.
      f1.push(cz(x1, z1, z2, 'wall'), cx(z1, x1, x2, 'wall'), cx(z2, x1, x2, 'wall'));
    }
  }

  /* ---------------- Stair layer ---------------- */
  stairs.push(cz(-21.4, -17.2, -9.2, 'stair-wall'), cz(-19.2, -17.2, -9.2, 'stair-wall'));

  return { 0: f0, 1: f1, stairs };
}

/* Which clickable information point belongs to which world-space hotspot. */
export const HOTSPOTS = [
  { id: 'reception', info: 'reception', label: 'Reception', x: -17.8, y: 1.35, z: 5.0, floor: 0, radius: 4.2, zone: 'lobby' },
  { id: 'pool', info: 'pool', label: 'Cove Pool', x: 0.0, y: 0.2, z: -5.0, floor: 0, radius: 15, zone: 'courtyard' },
  { id: 'restaurant', info: 'restaurant', label: 'Salt & Palm', x: 22.8, y: 1.35, z: -4.5, floor: 0, radius: 6.5, zone: 'restaurant' },
  { id: 'spa', info: 'spa', label: 'Halia Spa', x: -6.5, y: 1.3, z: -26.2, floor: 0, radius: 4.5, zone: 'spa' },
  { id: 'gym', info: 'gym', label: 'Fitness pavilion', x: 8.0, y: 1.3, z: -26.2, floor: 0, radius: 4.5, zone: 'gym' },
  { id: 'library', info: 'library', label: 'The Reading Room', x: -25.5, y: 1.35, z: -16.2, floor: 0, radius: 4.5, zone: 'library' },
  { id: 'lift-ground', special: 'lift', label: 'Lift', prompt: 'Call the lift', x: -18.1, y: 1.35, z: -18.8, floor: 0, radius: 2.4 },
  { id: 'lift-upper', special: 'lift', label: 'Lift', prompt: 'Call the lift', x: -19.2, y: 4.95, z: -19.9, floor: 1, radius: 2.4 },
];

export function roomHotspot(room) {
  return {
    id: room.id,
    info: 'room:' + room.id,
    label: room.name,
    prompt: 'View ' + room.name,
    x: room.hotspot.x,
    y: FLOOR_H + room.hotspot.y,
    z: room.hotspot.z,
    floor: 1,
    radius: 4.4,
    zone: room.id,
    anchor2: { x: room.entry.x, y: FLOOR_H + 1.45, z: room.entry.z },
  };
}

export const ZONE_LABELS = {
  forecourt: 'Arrival forecourt',
  exterior: 'Pool courtyard',
  lobby: 'Lobby',
  library: 'The Reading Room',
  passage: 'Lift passage',
  stair: 'Staircase',
  corridor: 'Upper gallery',
  restaurant: 'Salt & Palm',
  spa: 'Halia Spa',
  gym: 'Fitness pavilion',
};
