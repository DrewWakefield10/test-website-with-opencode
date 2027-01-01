#!/usr/bin/env node
/* Lightweight static checks for the Aurelia Cove walkthrough. No linter
   dependency is installed, so this script checks the invariants that matter:
   DOM hooks exist, event delegations are wired, asset references resolve and
   no unexpected network or eval usage sneaks in. */

import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const notes = [];
const read = (p) => readFile(path.join(root, p), 'utf8');
const exists = (p) => access(path.join(root, p)).then(() => true, () => false);
const fail = (msg) => problems.push(msg);

const hotelHtml = await read('hotel.html');
const app = await read('src/hotel/app.js');
const content = await read('src/hotel/content.js');
const booking = await read('src/hotel/booking.js');
const css = await read('css/hotel.css');

/* 1. Every single-id lookup in the app must exist in hotel.html or a renderer. */
const idLookups = new Set([...app.matchAll(/\$\('#([a-zA-Z0-9_-]+)'/g)].map((m) => m[1]));
const idSources = hotelHtml + content;
for (const id of idLookups) {
  const rx = new RegExp(`id=["'\`]${id}["'\`]`);
  if (!rx.test(idSources)) fail(`app.js looks up #${id} but no template defines it`);
}
notes.push(`checked ${idLookups.size} id lookups`);

/* 2. Every data-action in markup is handled by the delegated click handler. */
const actionsInHtml = new Set([...hotelHtml.matchAll(/data-action="([a-z-]+)"/g)].map((m) => m[1]));
for (const action of actionsInHtml) {
  if (!app.includes(`action === '${action}'`)) fail(`data-action="${action}" in hotel.html has no handler in app.js`);
}
notes.push(`checked ${actionsInHtml.size} data-action values`);

/* 3. data-* hooks used in renderers. */
for (const hook of ['data-drawer-close', 'data-goto', 'data-book', 'data-booking-close', 'data-booking-action', 'data-quality', 'data-travel', 'data-tour-index', 'data-lite-book']) {
  const inSrc = app.includes(hook) || content.includes(hook) || booking.includes(hook);
  if (!inSrc) fail(`hook ${hook} is not referenced anywhere`);
}
if (!app.includes("closest('[data-drawer-close]')") && !app.includes("closest('[data-drawer-close]')")) fail('drawer close hook not wired');
if (!app.includes("closest('[data-travel]')")) fail('quick-nav travel hook not wired');
if (!app.includes("closest('[data-goto]')")) fail('drawer goto hook not wired');
if (!app.includes("closest('[data-book]')")) fail('booking hook not wired');

/* 4. Local asset references resolve. */
const localRefs = new Set();
for (const m of hotelHtml.matchAll(/(?:href|src)="([^"#][^"]*)"/g)) localRefs.add(m[1]);
for (const m of content.matchAll(/assets\/[a-zA-Z0-9_./-]+/g)) localRefs.add(m[0]);
for (const m of css.matchAll(/url\("([^"]+)"\)/g)) {
  if (m[1].startsWith('data:')) continue;
  localRefs.add(path.posix.normalize(path.posix.join('css', m[1])));
}
for (const ref of localRefs) {
  if (/^(https?:)?\/\//.test(ref) || ref.startsWith('mailto:') || ref.startsWith('tel:') || ref.startsWith('data:')) continue;
  if (ref.endsWith('.html') && ref.includes('?')) {
    const base = ref.split('?')[0];
    if (!(await exists(base))) fail(`missing linked page ${base}`);
    continue;
  }
  if (ref.startsWith('hotel.html')) continue;
  if (!(await exists(ref))) fail(`referenced local asset is missing: ${ref}`);
}
notes.push(`checked ${localRefs.size} local references`);

/* 5. Source hygiene: no remote module imports, no eval, no surprise hosts. */
const sources = ['app.js', 'booking.js', 'content.js', 'config.js', 'controls.js', 'catalog.js', 'data.js', 'layout.js', 'materials.js', 'primitives.js', 'props.js', 'outdoor.js', 'architecture.js', 'textures.js', 'foliage.js', 'ui.js', 'world/index.js'];
for (const f of sources) {
  const src = await read('src/hotel/' + f);
  if (/from\s+['"]https?:/.test(src)) fail(`${f} imports from a remote URL`);
  if (/\beval\s*\(|new Function\s*\(/.test(src)) fail(`${f} uses eval/new Function`);
  for (const m of src.matchAll(/https?:\/\/[^\s'"`)]+/g)) {
    notes.push(`${f}: external URL ${m[0]}`);
  }
}
const htmlExternal = [...hotelHtml.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1]);
for (const url of htmlExternal) {
  if (!/^https:\/\/fonts\.(googleapis|gstatic)\.com(\/|$)/.test(url)) fail(`hotel.html loads an unexpected remote resource: ${url}`);
}
if (/<script[^>]+src="https?:/.test(hotelHtml)) fail('hotel.html must not load remote scripts');

/* 6. Booking defaults to honest concept mode. */
const config = await read('src/hotel/config.js');
if (!/export const BOOKING_ENDPOINT = '';/.test(config)) fail('BOOKING_ENDPOINT should default to empty (concept mode)');
if (!config.includes('concept')) fail('config.js should explain concept mode');
if (!/nothing (has been|was) sent/i.test(content)) fail('booking concept result must state that nothing was sent');
if (!/fictional concept resort/i.test(content)) fail('booking form must state the property is fictional');

/* 7. CSS braces balance and required phase styles exist. */
let depth = 0;
for (const ch of css) {
  if (ch === '{') depth++;
  else if (ch === '}') depth--;
  if (depth < 0) { fail('css/hotel.css has an unmatched }'); break; }
}
if (depth !== 0) fail(`css/hotel.css has ${depth} unclosed block(s)`);
for (const sel of ['#loader', '#entry', '#tour-bar', '.hv-modal', '#lite', '#drawer', '#nav', '.hv-pause', '#minimap', '.hv-joy', '#btn-interact', '#look-prompt']) {
  if (!css.includes(sel)) fail(`css/hotel.css has no rules for ${sel}`);
}
if (!css.includes('100dvh')) notes.push('css: uses 100dvh');

/* 8. hotel.html contract. */
for (const id of ['scene', 'loader', 'entry', 'intro-ui', 'hud-top', 'quality-panel', 'minimap', 'hotspot-layer', 'prompt', 'hints', 'look-prompt', 'zone-toast', 'touch-ui', 'joy', 'btn-interact', 'drawer', 'drawer-body', 'nav', 'nav-list', 'pause', 'tour-bar', 'tour-play', 'tour-dots', 'tour-exit', 'lite', 'booking', 'booking-body', 'toast', 'curtain', 'curtain-label']) {
  if (!new RegExp(`id="${id}"`).test(hotelHtml)) fail(`hotel.html is missing #${id}`);
}
if (!hotelHtml.includes('<noscript>')) fail('hotel.html should offer a noscript fallback');
if (!hotelHtml.includes('hotel.html?lite=1')) fail('hotel.html should link the lite fallback');
if (!hotelHtml.includes('js/hotel.js')) fail('hotel.html must load js/hotel.js');

/* 9. Landing page integration (checked once the entry section exists). */
const index = await read('index.html');
const hasEntry = index.includes('id="hotel-experience"') && index.includes('hotel.html');
if (!hasEntry) fail('index.html is missing the #hotel-experience entry section linking hotel.html');
else {
  if (!index.includes('css/hotel-entry.css')) fail('index.html must link css/hotel-entry.css');
  if (!(await exists('css/hotel-entry.css'))) fail('css/hotel-entry.css is missing');
  if (!/Virtual tour|Explore the hotel/i.test(index)) fail('index.html should label the hotel experience entry');
}

/* 10. Homepage scripts untouched contract: existing scripts still referenced. */
for (const s of ['js/main.js', 'js/effects.js', 'js/typography-animations.js', 'js/experience.js', 'js/polish.js']) {
  if (!index.includes(s)) notes.push(`index.html does not reference ${s} (may be intentional)`);
}

/* 11. Built bundle freshness / presence. */
const bundle = await exists('js/hotel.js');
if (!bundle) fail('js/hotel.js has not been built — run npm run build');
else {
  const js = await read('js/hotel.js');
  if (js.length < 200000) fail('js/hotel.js looks suspiciously small; did esbuild bundle three.js?');
  if (!js.includes('Aurelia Cove')) fail('js/hotel.js does not look like the hotel bundle');
}

/* 12. Tests directory presence. */
if (!(await exists('tests/static.test.mjs'))) fail('tests/static.test.mjs is missing');

if (problems.length) {
  console.error(`lint failed (${problems.length}):`);
  for (const p of problems) console.error('  ✗ ' + p);
  process.exit(1);
}
console.log(`lint ok — ${notes.length} notes, 0 problems`);
for (const n of notes) console.log('  · ' + n);
