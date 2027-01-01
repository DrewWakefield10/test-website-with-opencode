#!/usr/bin/env node
/* Static + data-level tests for the Aurelia Cove walkthrough.
   Run with `npm test`. Browser behaviour (WebGL, pointer lock, rendering) is
   verified separately; these tests lock down the invariants that are easy to
   regress: room data, collision gaps, tour wiring, honest booking copy,
   storefront assets, and the built bundle. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ROOMS, ROOM_TYPES, BRAND } from '../src/hotel/data.js';
import { FACILITIES, DESTINATIONS, TOUR_STEPS, INTRO_STEPS, QUALITY_PRESETS } from '../src/hotel/catalog.js';
import { PLAN, LIFT, HOTSPOTS, roomHotspot, buildBaseColliders, FLOOR_H, EYE_H, GROUND_DOORS } from '../src/hotel/layout.js';
import { STAIR, rampY } from '../src/hotel/controls.js';
import * as content from '../src/hotel/content.js';
import { escapeHtml } from '../src/hotel/ui.js';
import { BOOKING_ENDPOINT, MAX_NIGHTS } from '../src/hotel/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFile(path.join(root, p), 'utf8');
const exists = (p) => access(path.join(root, p)).then(() => true, () => false);
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

/* --------------------------------- Data --------------------------------- */

test('room catalogue: ten rooms, valid types, doors on the right walls', () => {
  assert.equal(ROOMS.length, 10);
  assert.equal(new Set(ROOMS.map((r) => r.id)).size, 10);
  assert.equal(new Set(ROOMS.map((r) => r.number)).size, 10);
  for (const room of ROOMS) {
    assert.ok(ROOM_TYPES[room.type], `${room.id} has a known type`);
    assert.ok(room.rect.x1 < room.rect.x2 && room.rect.z1 < room.rect.z2, `${room.id} rect is ordered`);
    const { x, z } = room.door;
    assert.ok(x >= room.rect.x1 && x <= room.rect.x2 && z >= room.rect.z1 && z <= room.rect.z2, `${room.id} door sits on its rect boundary`);
    if (room.door.axis === 'x') assert.ok(near(z, room.rect.z1) || near(z, room.rect.z2), `${room.id} x-axis door lies on z boundary`);
    else assert.ok(near(x, room.rect.x1) || near(x, room.rect.x2), `${room.id} z-axis door lies on x boundary`);
    // hotspot and destination sit inside the room
    for (const [label, p] of [['hotspot', room.hotspot], ['dest', room.dest]]) {
      assert.ok(p.x > room.rect.x1 && p.x < room.rect.x2 && p.z > room.rect.z1 && p.z < room.rect.z2, `${room.id} ${label} is inside the room`);
    }
    assert.equal(room.floor, 1);
  }
  for (const [key, t] of Object.entries(ROOM_TYPES)) {
    assert.ok(t.rate > 0 && t.size > 0, `${key} has illustrative rate and size`);
    assert.ok(t.amenities.length >= 4);
  }
  assert.match(BRAND.conceptNote, /fictional/i);
});

test('rooms do not overlap each other', () => {
  for (let i = 0; i < ROOMS.length; i++) {
    for (let j = i + 1; j < ROOMS.length; j++) {
      const a = ROOMS[i].rect, b = ROOMS[j].rect;
      const overlap = a.x1 < b.x2 && a.x2 > b.x1 && a.z1 < b.z2 && a.z2 > b.z1;
      assert.equal(overlap, false, `${ROOMS[i].id} overlaps ${ROOMS[j].id}`);
    }
  }
});

test('catalog: facilities, destinations, tours and quality presets are wired', () => {
  assert.ok(Object.keys(FACILITIES).length >= 6);
  const destIds = DESTINATIONS.map((d) => d.id);
  assert.equal(new Set(destIds).size, destIds.length, 'destination ids are unique');
  for (const room of ROOMS) assert.ok(destIds.includes(room.id), `destination exists for ${room.id}`);
  assert.ok(destIds.includes('lift') && destIds.includes('pool') && destIds.includes('lobby'));
  for (const d of DESTINATIONS) {
    assert.ok(['forecourt', 'lobby', 'pool', 'restaurant', 'spa', 'gym', 'library', 'passage', 'corridor', ...ROOMS.map((r) => r.id)].includes(d.zone) || d.zone === 'arrival', `${d.id} zone ${d.zone} is a known zone`);
    assert.equal(d.look.length, 3);
    // Destination stand points must not start inside a pool or outside the map.
    assert.ok(d.floor === 0 || d.floor === 1);
    assert.ok(d.x > -40 && d.x < 40 && d.z > -40 && d.z < 40);
  }
  assert.ok(TOUR_STEPS.length >= 5);
  assert.ok(INTRO_STEPS.length >= 2);
  for (const step of TOUR_STEPS) {
    assert.ok(step.kicker && step.title && step.body, 'tour step has copy');
    assert.ok(step.duration > 2 && step.duration < 20);
    for (const v of [step.from, step.to, step.lookFrom, step.lookTo]) assert.equal(v.length, 3);
    const known = ['exterior', 'lobby', 'restaurant', 'corridor', ...ROOMS.map((r) => r.id)];
    assert.ok(known.includes(step.zone), `tour zone ${step.zone} exists`);
    assert.ok(step.floor !== 1 || ROOMS.some((r) => r.id === step.zone), 'upper-floor tour step is inside a modelled room');
  }
  assert.ok(INTRO_STEPS.length >= 2);
  assert.deepEqual(Object.keys(QUALITY_PRESETS), ['auto', 'low', 'medium', 'high']);
  for (const q of Object.values(QUALITY_PRESETS)) assert.ok(q.label && 'shadows' in q && 'pixelRatio' in q);
});

test('fast quality preserves high/medium visuals and strips low-end costs', () => {
  const low = QUALITY_PRESETS.low;
  assert.equal(low.fast, true);
  assert.equal(low.shadows, false);
  assert.ok(low.pixelRatio > 0.4 && low.pixelRatio <= 0.65, 'low quality renders at a reduced pixel ratio');
  assert.ok(!QUALITY_PRESETS.medium.fast && !QUALITY_PRESETS.high.fast);
  return (async () => {
    const app = await read('src/hotel/app.js');
    assert.ok(app.includes('antialias: !initialQuality.fast'), 'fast quality starts without MSAA');
    assert.ok(app.includes('1000 / 30'), 'fast mode caps rendering cadence at 30 fps');
    assert.ok(app.includes('minimap') || app.includes('drawMinimap'));
    const world = await read('src/hotel/world/index.js');
    assert.ok(world.includes('lights[i].light.visible = !fast'), 'fast mode disables local point lights');
    assert.ok(world.includes('contactShadowMeshes[i].visible = !fast'), 'fast mode hides contact-shadow decals');
    assert.ok(world.includes('fastPhysical'), 'fast mode swaps clearcoat glass/water to standard materials');
    assert.ok(world.includes('bgGroup.visible = !lowDetail'), 'low detail hides far backdrop palms');
  })();
});

test('foliage and door geometry fixes remain in place', async () => {
  const world = await read('src/hotel/world/index.js');
  assert.ok(world.includes('box(width, height, thick, material, uc, yc, vc'), 'x-axis door leaves keep height vertical');
  assert.ok(world.includes('box(thick, height, width, material, vc, yc, uc'), 'z-axis door leaves keep height vertical');
  assert.ok(!world.includes('box(u, h, v, material, uc, yc, vc'), 'flat horizontal door leaf regression removed');
  const geo = await read('src/hotel/foliagegeo.js');
  assert.ok(geo.includes('export function bladeGeometry'), 'curved blade helper shared by palms and pots');
  assert.ok(geo.includes('positions.push(x, y, t)'), 'blades grow outward from their base');
  const outdoor = await read('src/hotel/outdoor.js');
  assert.ok(outdoor.includes("from './foliagegeo.js'"), 'palms use curved blade geometry');
  assert.ok(outdoor.includes('frondLen') && outdoor.includes('0.32 * H'), 'frond length scales with palm height');
  const props = await read('src/hotel/props.js');
  assert.ok(props.includes("from './foliagegeo.js'"), 'potted plants use curved blade geometry');
  assert.ok(props.includes('stem(p, 0, 0.025, ey, ez') && props.includes('stem(p, 0, 0.02 + (i % 2) * 0.03, ey, ez'), 'potted stems terminate at leaf bases');
});

test('every hotspot points at real copy, on the right floor, and within reach of a walkable spot', () => {
  const all = [...HOTSPOTS, ...ROOMS.map(roomHotspot)];
  assert.equal(new Set(all.map((h) => h.id)).size, all.length, 'hotspot ids are unique');
  for (const h of all) {
    if (h.info) {
      if (h.info.startsWith('room:')) assert.ok(ROOMS.some((r) => 'room:' + r.id === h.info));
      else assert.ok(FACILITIES[h.info], `facility copy exists for ${h.info}`);
    }
    assert.ok(h.radius > 0);
    if (h.floor === 1) assert.ok(h.y > FLOOR_H, 'upper hotspots sit on the first floor');
    if (h.floor === 0) assert.ok(h.y < FLOOR_H);
  }
  const liftHotspots = all.filter((h) => h.special === 'lift');
  assert.equal(liftHotspots.length, 2, 'a lift hotspot on each floor');
  // lift hotspots must be reachable from their landing spots
  assert.ok(Math.hypot(LIFT.rideToUpper.x - liftHotspots[1].x, LIFT.rideToUpper.z - liftHotspots[1].z) < liftHotspots[1].radius);
  assert.ok(Math.hypot(LIFT.rideToGround.x - liftHotspots[0].x, LIFT.rideToGround.z - liftHotspots[0].z) < liftHotspots[0].radius);
});

/* ------------------------------- Collision ------------------------------- */

const colliders = buildBaseColliders(ROOMS);
const overlaps = (a, b, eps = 0.01) => a.x1 < b.x2 - eps && a.x2 > b.x1 + eps && a.z1 < b.z2 - eps && a.z2 > b.z1 + eps;
const hitting = (list, probe) => list.filter((b) => overlaps(b, probe));

test('base colliders cover every floor layer', () => {
  assert.ok(colliders[0].length > 20 && colliders[1].length > 30 && colliders.stairs.length >= 2);
  for (const list of [colliders[0], colliders[1], colliders.stairs]) {
    for (const b of list) assert.ok(b.x1 <= b.x2 && b.z1 <= b.z2, 'collider bounds are ordered');
  }
});

test('ground floor doorways and lift passage are walkable gaps', () => {
  // Main entry gap at z = 13.8, width 2.0
  assert.equal(hitting(colliders[0], { x1: -25.1, x2: -23.5, z1: 13.6, z2: 14.0 }).length, 0);
  // Library door gap
  assert.equal(hitting(colliders[0], { x1: -25.9, x2: -25.1, z1: -10.2, z2: -9.8 }).length, 0);
  // Spa and gym door gaps on the courtyard facade
  assert.equal(hitting(colliders[0], { x1: -10.7, x2: -9.7, z1: -22.2, z2: -21.8 }).length, 0);
  assert.equal(hitting(colliders[0], { x1: 8.5, x2: 9.3, z1: -22.2, z2: -21.8 }).length, 0);
  // Pool safety border stops a swimmer
  assert.ok(hitting(colliders[0], { x1: -3, x2: -2, z1: -6, z2: -5 }).length > 0);
  // Ground lift door gap at z = -18.72
  assert.equal(hitting(colliders[0], { x1: -18.5, x2: -17.7, z1: -18.9, z2: -18.5 }).length, 0);
});

test('first-floor lift opening is clear and the stair pocket is sealed', () => {
  // The lift door gap at x = -19.2, z in [-20.55, -19.25] must not be blocked by base walls.
  assert.equal(hitting(colliders[1], { x1: -19.35, x2: -19.05, z1: -20.45, z2: -19.35 }).length, 0, 'lift door opening is clear');
  // Wall above and below the gap exists
  assert.ok(hitting(colliders[1], { x1: -19.3, x2: -19.1, z1: -20.8, z2: -20.6 }).length > 0, 'lift wall above the gap');
  assert.ok(hitting(colliders[1], { x1: -19.3, x2: -19.1, z1: -19.2, z2: -18.9 }).length > 0, 'lift wall below the gap');
  // Player can stand at the lift landing and walk through the opening
  assert.equal(hitting(colliders[1], { x1: -20.4, x2: -20.0, z1: -20.2, z2: -19.6 }).length, 0, 'landing spot is clear');
  // Dead pocket between the lift and the stairs is closed off at z = -17.2
  assert.ok(hitting(colliders[1], { x1: -18.9, x2: -17.3, z1: -17.35, z2: -17.1 }).length > 0, 'pocket wall exists');
});

test('first-floor room doors line up with the corridor wall gaps', () => {
  const f1 = colliders[1];
  for (const room of ROOMS) {
    const { x, z, axis } = room.door;
    const probe = axis === 'x'
      ? { x1: x - 0.45, x2: x + 0.45, z1: z - 0.12, z2: z + 0.12 }
      : { x1: x - 0.12, x2: x + 0.12, z1: z - 0.45, z2: z + 0.45 };
    assert.equal(hitting(f1, probe).length, 0, `${room.id} door gap is clear of base colliders`);
    // And there is wall on both sides just past the 1.1 m door.
    const sideProbeA = axis === 'x'
      ? { x1: x - 1.1, x2: x - 0.75, z1: z - 0.02, z2: z + 0.02 }
      : { x1: x - 0.02, x2: x + 0.02, z1: z - 1.1, z2: z - 0.75 };
    assert.ok(hitting(f1, sideProbeA).length > 0, `${room.id} wall adjacent to door exists`);
  }
  // Every room's entry point outside the door is walkable on the upper floor.
  for (const room of ROOMS) {
    const probe = { x1: room.entry.x - 0.2, x2: room.entry.x + 0.2, z1: room.entry.z - 0.2, z2: room.entry.z + 0.2 };
    assert.equal(hitting(f1, probe).length, 0, `${room.id} entry point is clear`);
  }
});

test('ground doors and lift specs are consistent', () => {
  assert.equal(GROUND_DOORS.length, 4);
  assert.ok(GROUND_DOORS.some((d) => d.id === 'main-entry' && d.kind === 'main'));
  assert.ok(near(PLAN.lobby.z2, 13.8));
  assert.ok(near(EYE_H, 1.68));
});

/* --------------------------------- Stairs -------------------------------- */

test('stair ramp rises smoothly from ground to first floor', () => {
  assert.ok(near(FLOOR_H, 3.7));
  assert.ok(near(STAIR.zBot, -9.2) && near(STAIR.zTop, -17.2));
  assert.ok(near(rampY(STAIR.zBot), 0));
  assert.ok(near(rampY(STAIR.zTop), FLOOR_H));
  assert.ok(near(rampY(STAIR.zTop - 5), FLOOR_H), 'clamped above the top');
  assert.ok(near(rampY(STAIR.zBot + 5), 0), 'clamped below the bottom');
  let prev = -1;
  for (let z = STAIR.zBot; z >= STAIR.zTop; z -= 0.25) {
    const y = rampY(z);
    assert.ok(y >= prev - 1e-9 && y >= 0 && y <= FLOOR_H + 1e-9);
    prev = y;
  }
  // Stair layer has side walls at both x edges
  assert.ok(hitting(colliders.stairs, { x1: -21.5, x2: -21.3, z1: -13, z2: -12.8 }).length > 0);
  assert.ok(hitting(colliders.stairs, { x1: -19.3, x2: -19.1, z1: -13, z2: -12.8 }).length > 0);
  assert.equal(hitting(colliders.stairs, { x1: -20.4, x2: -20.2, z1: -13, z2: -12.8 }).length, 0);
});

/* ---------------------------- Content builders --------------------------- */

test('drawer copy is complete and escapes injected markup', () => {
  for (const hs of HOTSPOTS.filter((h) => h.info)) {
    const html = content.renderDrawer(hs, null);
    assert.ok(html.includes(escapeHtml(FACILITIES[hs.info].title)), `${hs.id} drawer title`);
    assert.ok(html.includes('data-goto='), `${hs.id} drawer has Take me there`);
    assert.ok(html.includes('Concept venue'), `${hs.id} drawer carries concept note`);
    assert.ok(html.includes('data-drawer-close'), 'drawer has a close button');
  }
  for (const room of ROOMS) {
    const html = content.renderDrawer({ info: 'room:' + room.id }, room);
    assert.ok(html.includes(room.name));
    assert.ok(html.includes('Illustrative'));
    assert.ok(html.includes(`data-goto="${room.id}"`));
    assert.ok(html.includes(`data-book="${room.type}"`));
    assert.ok(html.includes(String(ROOM_TYPES[room.type].rate)));
  }
  const evil = content.renderDrawer({ info: 'x' }, { id: 'x', number: '1', name: '<img src=x onerror=alert(1)>', type: 'standard', facts: { view: '<b>v</b>', bed: 'king' } });
  assert.ok(!evil.includes('<img src=x'));
  assert.ok(evil.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.equal(content.renderDrawer({ info: 'missing' }, null), '');
});

test('quick navigation renders every destination in groups', () => {
  const html = content.renderNav();
  for (const d of DESTINATIONS) {
    assert.ok(html.includes(`data-travel="${d.id}"`), `nav has ${d.id}`);
    assert.ok(html.includes(escapeHtml(d.label)));
  }
  assert.ok(html.includes('Rooms') && html.includes('Suites') && html.includes('Ground floor'));
});

test('booking form is honest about concept mode and estimates correctly', () => {
  assert.equal(BOOKING_ENDPOINT, '', 'concept mode is the default');
  const html = content.renderBookingForm('deluxe');
  assert.ok(html.includes('fictional concept resort'));
  assert.ok(html.includes('does not make a real reservation'));
  assert.ok(html.includes('name="arrival"') && html.includes('name="departure"'));
  assert.ok(html.includes('value="deluxe"') || html.includes('<option value="deluxe"'));
  assert.ok(MAX_NIGHTS >= 14);

  const a = new Date(); a.setDate(a.getDate() + 30);
  const b = new Date(a); b.setDate(a.getDate() + 3);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const data = { roomType: 'suite', arrival: iso(a), departure: iso(b), adults: 2, children: 0, name: 'Ada Lovelace', email: 'ada@example.com', notes: '' };
  const est = content.bookingEstimate(data);
  assert.equal(est.nights, 3);
  assert.equal(est.total, 3 * ROOM_TYPES.suite.rate);
  assert.ok(content.estimateLine(data).includes('$2,340'));
  assert.ok(content.estimateLine({ ...data, departure: data.arrival }).includes('Choose an arrival'));
  assert.ok(content.estimateLine({ ...data, departure: iso(new Date(a.getFullYear(), a.getMonth(), a.getDate() - 1)) }).includes('Choose an arrival'));

  const concept = content.renderBookingConceptResult(data);
  assert.ok(concept.includes('nothing has been sent') || concept.includes('nothing was sent'));
  assert.ok(concept.includes('Ada Lovelace'));
  assert.ok(concept.includes('Cove Suite'));
  assert.ok(!/https?:\/\//.test(concept), 'concept result has no remote resources');

  const summary = content.bookingSummaryText(data);
  assert.ok(summary.includes('not a real reservation'));
  assert.ok(summary.includes('Cove Suite'));
  assert.ok(summary.includes('Ada Lovelace'));

  const sent = content.renderBookingSentResult(data, 'REF-42');
  assert.ok(sent.includes('REF-42'));
});

test('lite story covers the property and respects unavailable devices', () => {
  const requested = content.renderLite('requested');
  assert.ok(requested.includes('Open the 3D walkthrough'));
  assert.ok(requested.includes('assets/hotel/lobby.webp'));
  assert.ok(requested.includes('assets/hotel/pool.webp'));
  assert.ok(requested.includes('assets/hotel/suite.webp'));
  assert.ok(requested.includes('assets/hotel/aerial.webp'));
  assert.ok(requested.includes('fictional concept'));
  assert.ok(requested.includes('data-lite-book'));
  for (const room of ROOMS) assert.ok(requested.includes(room.name), `lite story lists ${room.name}`);
  const unavailable = content.renderLite('unavailable');
  assert.ok(!unavailable.includes('href="hotel.html"'), 'unavailable fallback must not link back into the 3D viewer as a primary action');
  assert.ok(unavailable.includes('WebGL 2'));
  const errored = content.renderLite('error');
  assert.ok(errored.includes('href="hotel.html"'));
  assert.ok(errored.includes('unexpected problem'));
});

/* ------------------------------ Static pages ----------------------------- */

test('hotel.html is self-contained and exposes the required hooks', async () => {
  const html = await read('hotel.html');
  assert.ok(html.includes('<script src="js/hotel.js" defer></script>'));
  assert.ok(!/<script[^>]+src="https?:/.test(html), 'no remote scripts');
  for (const id of ['scene', 'loader', 'entry', 'intro-ui', 'hud-top', 'quality-panel', 'minimap', 'hotspot-layer', 'prompt', 'hints', 'look-prompt', 'zone-toast', 'touch-ui', 'joy', 'btn-interact', 'drawer', 'nav', 'pause', 'tour-bar', 'lite', 'booking', 'toast', 'curtain']) {
    assert.ok(new RegExp(`id="${id}"`).test(html), `hotel.html has #${id}`);
  }
  for (const action of ['explore', 'intro', 'tour', 'skip-intro', 'resume', 'entry', 'pause', 'open-nav', 'close-nav', 'open-reserve', 'toggle-quality', 'tour-play', 'tour-prev', 'tour-next', 'tour-exit']) {
    assert.ok(html.includes(`data-action="${action}"`), `hotel.html wires ${action}`);
  }
  assert.ok(html.includes('hotel.html?lite=1'));
  assert.ok(html.includes('<noscript>'));
  assert.ok(html.includes('Concept'));
  assert.ok(html.includes('css/hotel.css'));
});

test('homepage integration is isolated to the new entry section and footer link', async () => {
  const index = await read('index.html');
  assert.ok(index.includes('id="hotel-experience"'));
  assert.ok(index.includes('href="hotel.html"'));
  assert.ok(index.includes('href="hotel.html#tour"'));
  assert.ok(index.includes('href="hotel.html?lite=1"'));
  assert.ok(index.includes('css/hotel-entry.css'));
  assert.ok(/Virtual tour/.test(index));
  // New section sits before </main>, after the existing panels
  const mainEnd = index.indexOf('</main>');
  const sectionAt = index.indexOf('id="hotel-experience"');
  assert.ok(sectionAt > 0 && sectionAt < mainEnd);
  assert.ok(index.indexOf('class="lx-panels"') < sectionAt);
  // Existing sections untouched
  for (const id of ['hero', 'expertise', 'reel', 'work', 'studio', 'process', 'numbers', 'contact']) assert.ok(index.includes(`id="${id}"`));
  // Entry images exist
  for (const img of ['aerial.webp', 'lobby.webp', 'suite.webp', 'pool.webp']) assert.ok(await exists('assets/hotel/' + img));
  // Only one main closing tag remains
  assert.equal(index.split('</main>').length - 1, 1);
  assert.equal(index.split('<main').length - 1, 1);
});

test('CSS has balanced braces and no unresolved placeholder markers', async () => {
  for (const file of ['css/hotel.css', 'css/hotel-entry.css']) {
    const css = await read(file);
    let depth = 0;
    for (const ch of css) {
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      assert.ok(depth >= 0, `${file} unmatched closing brace`);
    }
    assert.equal(depth, 0, `${file} has unclosed blocks`);
    assert.ok(!css.includes('__PART2__'), `${file} placeholder removed`);
    assert.ok(css.includes('prefers-reduced-motion'), `${file} respects reduced motion`);
  }
});

test('built bundle is current, self-contained and free of dev leftovers', async () => {
  assert.ok(await exists('js/hotel.js'));
  const js = await read('js/hotel.js');
  assert.ok(js.length > 300_000, 'bundle inlines three.js and GSAP');
  assert.ok(js.includes('Aurelia Cove'));
  assert.ok(!js.includes('__PART2__'));
  assert.ok(!js.includes('sourceMappingURL'));
  // The same source markers the app relies on survive minification.
  for (const token of ['lift-u', 'lift-g', 'main-entry', 'booking-form', 'concept']) assert.ok(js.includes(token), `bundle contains ${token}`);
});

test('src/hotel has no stray placeholder or duplicated lift door registration', async () => {
  for (const f of ['app.js', 'content.js', 'booking.js', 'world/index.js']) {
    const src = await read('src/hotel/' + f);
    assert.ok(!src.includes('__PART2__'), `${f} has no placeholder`);
  }
  const corridor = await read('src/hotel/world/corridor.js');
  const passage = await read('src/hotel/world/passage.js');
  assert.equal((corridor.match(/id: 'lift-u'/g) || []).length, 1);
  assert.equal((passage.match(/id: 'lift-u'/g) || []).length, 0);
  assert.equal((passage.match(/id: 'lift-g'/g) || []).length, 1);
  assert.equal((corridor.match(/id: 'lift-g'/g) || []).length, 0);
  // world/index.js must import the primitive helpers it calls
  const world = await read('src/hotel/world/index.js');
  assert.match(world, /import \{[^}]*\bbox\b[^}]*\bcyl\b[^}]*\} from '\.\.\/primitives\.js'/);
  const rest = await read('src/hotel/world/restaurant.js');
  assert.ok(!rest.includes('ctx.tick((t) => {});'));
});

test('optional GLB pipeline is wired and shipped empty by default', async () => {
  const config = await read('src/hotel/config.js');
  assert.match(config, /export const CUSTOM_GLBS = \[\];/);
  const gltf = await read('src/hotel/gltf.js');
  assert.ok(gltf.includes("from 'three/addons/loaders/GLTFLoader.js'"));
  assert.ok(gltf.includes('loadAsync(url)'));
  const app = await read('src/hotel/app.js');
  assert.ok(app.includes('createModelLoader(world.scene)'));
  assert.ok(app.includes('loadGLB(url, options)'));
  const js = await read('js/hotel.js');
  assert.ok(js.includes('KHR_materials_clearcoat'), 'GLTFLoader is bundled');
  const readme = await read('README.md');
  assert.ok(readme.includes('CUSTOM_GLBS') && readme.includes('loadGLB'));
});

test('README documents the walkthrough and its build/test commands', async () => {
  const readme = await read('README.md');
  assert.ok(readme.includes('hotel.html'));
  assert.ok(readme.includes('npm run build'));
  assert.ok(readme.includes('npm test'));
  assert.ok(/fictional|concept/i.test(readme));
  assert.ok(readme.includes('BOOKING_ENDPOINT'));
});
