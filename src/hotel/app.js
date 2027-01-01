import * as THREE from 'three';
import gsap from 'gsap';
import { buildWorld } from './world/index.js';
import { PlayerControls } from './controls.js';
import { BRAND, ROOMS, ROOM_TYPES } from './data.js';
import { DESTINATIONS, TOUR_STEPS, INTRO_STEPS, QUALITY_PRESETS } from './catalog.js';
import { PLAN, LIFT, HOTSPOTS, FLOOR_H, roomHotspot } from './layout.js';
import * as UI from './ui.js';
import { createBooking } from './booking.js';
import { createModelLoader } from './gltf.js';
import { CUSTOM_GLBS } from './config.js';
import { renderDrawer, renderNav, renderLite } from './content.js';

const { $, icon, escapeHtml } = UI;
const HOTSPOT_LIST = [...HOTSPOTS, ...ROOMS.map(roomHotspot)];
const ROOM_BY_ID = new Map(ROOMS.map((r) => [r.id, r]));
const DEST_BY_ID = new Map(DESTINATIONS.map((d) => [d.id, d]));
const MAP_BOUNDS = { x1: -33, x2: 33, z1: -34, z2: 27 };
const FLOOR_LABEL = { 0: 'Ground floor', 1: 'Upper gallery', stairs: 'Staircase' };
const DEFAULT_POSE = { x: -23.8, z: 8.6, floor: 0, look: [-19.6, 1.6, -4.2] };

const state = {
  phase: 'boot', qualityKey: 'auto', touch: false, reduced: false, fastMode: false, lastRenderAt: 0,
  world: null, camera: null, renderer: null, controls: null, booking: null,
  elapsed: 0, lastTime: 0, raf: 0,
  activeHotspot: null, drawerHotspot: null, navOpen: false, lifting: false,
  suppressPause: false, activeZone: '', zoneTimer: 0,
  markerEls: new Map(), hotVisible: false,
  mapStatic: null, mapKey: '', mapLabel: '', lastMapT: -1,
  introTl: null, introProxy: null,
  tourTween: null, tourIndex: 0, tourPlaying: true, tourProxy: null, savedPose: null,
  hintDismissed: false, curtainBusy: false,
};

/* ------------------------------- Quality ------------------------------- */

function resolveQuality(key) {
  const base = (QUALITY_PRESETS[key] || QUALITY_PRESETS.auto);
  const out = { ...base };
  if (key === 'auto') {
    const mem = navigator.deviceMemory || 8;
    const cores = navigator.hardwareConcurrency || 8;
    if (state.touch) { out.pixelRatio = 1.0; out.shadows = true; out.shadowSize = 1024; out.detail = 'low'; }
    else if (mem <= 2 || cores <= 2) { out.pixelRatio = 0.65; out.shadows = false; out.shadowSize = 512; out.detail = 'low'; out.exposure = 1.04; out.fast = true; }
    else if (mem <= 4 || cores <= 4) { out.pixelRatio = 1.0; out.shadows = true; out.shadowSize = 1024; out.detail = 'medium'; }
    else { out.pixelRatio = 'auto'; out.shadows = true; out.shadowSize = 2048; out.detail = 'high'; }
  }
  return out;
}

function isFastQuality(key) {
  return key === 'low' || resolveQuality(key).fast === true;
}

function updateQualityButtons() {
  document.querySelectorAll('[data-quality]').forEach((b) => {
    const on = b.dataset.quality === state.qualityKey;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function setQuality(key, announce = true) {
  if (!QUALITY_PRESETS[key]) key = 'auto';
  state.qualityKey = key;
  state.fastMode = isFastQuality(key);
  state.lastRenderAt = 0;
  document.body.classList.toggle('hv-quality-low', key === 'low' || state.fastMode);
  try { localStorage.setItem('aurelia-quality', key); } catch { /* ignore */ }
  if (state.world) state.world.setQuality(key, resolveQuality(key));
  updateQualityButtons();
  if (announce) showToast(`Quality · ${QUALITY_PRESETS[key].label}`);
}

/* ------------------------------- Loader -------------------------------- */

const loaderState = { target: 0, shown: 0, raf: 0 };
function setLoader(pct, label) {
  loaderState.target = Math.max(loaderState.target, pct);
  const bar = $('#loader-bar'), num = $('#loader-pct'), stage = $('#loader-stage');
  if (stage && label) {
    stage.classList.remove('is-in'); void stage.offsetWidth; stage.textContent = label; stage.classList.add('is-in');
  }
  if (!num) return;
  const from = loaderState.shown, to = loaderState.target, start = performance.now();
  cancelAnimationFrame(loaderState.raf);
  const anim = (now) => {
    const k = Math.min(1, (now - start) / 320);
    loaderState.shown = from + (to - from) * (1 - Math.pow(1 - k, 3));
    const p = Math.round(loaderState.shown * 100);
    if (bar) bar.style.transform = `scaleX(${loaderState.shown.toFixed(3)})`;
    num.textContent = p + '%';
    if (k < 1) loaderState.raf = requestAnimationFrame(anim);
  };
  loaderState.raf = requestAnimationFrame(anim);
}

/* ------------------------------- Toast --------------------------------- */

let toastTimer = 0;
function showToast(text, ms = 2400) {
  const el = $('#toast'); if (!el) return;
  el.textContent = text;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), ms);
}

function setCurtainLabel(text) {
  const el = $('#curtain-label');
  if (el) el.textContent = text || '';
}

function focusSoon(el) { if (el) requestAnimationFrame(() => el.focus({ preventScroll: true })); }

/* ----------------------------- Phase helpers ---------------------------- */

function setPhase(p) {
  state.phase = p;
  document.body.dataset.phase = p;
}

function releasePointer() {
  if (state.controls && state.controls.isLocked) {
    if (state.phase === 'explore') state.suppressPause = true;
    state.controls.unlock();
  }
}

function hideHotspots(clearMarkers = false) {
  for (const el of state.markerEls.values()) el.classList.remove('is-on');
  if (clearMarkers) for (const el of state.markerEls.values()) el.classList.remove('is-active');
  state.hotVisible = false;
}

/* ----------------------------- Lite fallback ---------------------------- */

function showLite(reason) {
  setPhase('lite');
  document.documentElement.classList.add('hv-lite-on');
  document.body.classList.toggle('is-lite', true);
  const lite = $('#lite');
  lite.innerHTML = renderLite(reason);
  lite.querySelectorAll('[data-lite-book]').forEach((b) => b.addEventListener('click', () => state.booking.open()));
  $('#loader')?.setAttribute('aria-hidden', 'true');
  if (location.hash === '#reserve') state.booking.open();
}

/* ------------------------------- Boot ---------------------------------- */

async function init() {
  state.touch = UI.isTouchDevice();
  state.reduced = UI.prefersReducedMotion();
  document.body.classList.toggle('is-touch', state.touch);
  document.body.dataset.phase = 'loading';
  try { state.qualityKey = localStorage.getItem('aurelia-quality') || 'auto'; } catch { state.qualityKey = 'auto'; }
  if (!QUALITY_PRESETS[state.qualityKey]) state.qualityKey = 'auto';
  state.fastMode = isFastQuality(state.qualityKey);
  document.body.classList.toggle('hv-quality-low', state.qualityKey === 'low' || state.fastMode);
  state.booking = createBooking({ onChange: onBookingToggle, toast: showToast });
  updateQualityButtons();
  bindGlobalUI();
  const params = new URLSearchParams(location.search);
  const liteParam = params.get('lite') === '1';
  if (liteParam) { showLite('requested'); return; }
  if (!UI.hasWebGL2()) { showLite('unavailable'); return; }
  if (UI.prefersLite()) { showLite('requested'); return; }
  try {
    await start3D();
  } catch (err) {
    console.error('[Aurelia Cove] 3D start failed:', err);
    if (state.raf) cancelAnimationFrame(state.raf);
    document.body.classList.remove('is-lite');
    showLite('error');
  }
}

async function start3D() {
  setLoader(0.03, 'Opening the doors');
  const canvas = $('#scene');
  const initialQuality = resolveQuality(state.qualityKey);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !initialQuality.fast, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  state.renderer = renderer;

  const qKey = state.qualityKey;
  const world = await buildWorld({
    renderer, qualityKey: qKey, quality: initialQuality,
    onProgress: (p, label) => setLoader(p, label),
  });
  state.world = world;
  state.camera = world.camera;
  state.loadGLB = createModelLoader(world.scene);
  world.applySize();
  for (const spec of CUSTOM_GLBS) {
    if (!spec || !spec.url) continue;
    state.loadGLB(spec.url, spec).catch((err) => console.warn('[Aurelia Cove] GLB load failed:', spec.url, err));
  }

  const controls = new PlayerControls({
    camera: world.camera, domElement: canvas, world,
    onLockChange: handleLockChange,
  });
  state.controls = controls;
  controls.onInteract = interact;
  controls.teleport(DEFAULT_POSE);

  /* HUD quality popover */
  const qp = $('#quality-panel');
  if (qp) {
    qp.innerHTML = `<p class="hv-pop__title">${icon('quality', 15)} Render quality</p>` +
      Object.entries(QUALITY_PRESETS).map(([k, q]) =>
        `<button type="button" class="hv-quality-opt" data-quality="${k}"><span>${escapeHtml(q.label)}</span><small>${k === 'auto' ? 'Match this device' : k === 'high' ? 'Shadows · max detail' : k === 'medium' ? 'Shadows · balanced' : 'Fastest · no shadows'}</small></button>`).join('');
  }

  canvas.addEventListener('click', () => {
    if (state.phase === 'explore' && !state.touch && !controls.isLocked && !state.drawerHotspot && !state.navOpen && !state.lifting && !state.booking.isOpen) controls.lock();
  });
  window.addEventListener('resize', () => { world.applySize(); state.mapKey = ''; });
  document.addEventListener('visibilitychange', () => { state.lastTime = performance.now(); });
  setupTouchControls();

  world.finalize?.();
  setLoader(1, 'Welcome to Aurelia Cove');
  state.elapsed = 0; state.lastTime = performance.now();
  renderer.render(world.scene, world.camera);
  startLoop();

  await new Promise((r) => setTimeout(r, 420));
  const hash = location.hash.replace('#', '');
  showEntry();
  if (hash === 'tour') startTour();
  else if (hash === 'reserve') state.booking.open();
  else if (hash === 'explore') startExplore({ lock: false });
}

/* ------------------------------- Main loop ------------------------------ */

function startLoop() {
  const loop = (now) => {
    state.raf = requestAnimationFrame(loop);
    /* Fast mode renders at 30 fps: on integrated GPUs the saved frames cost
       far less than running the full pipeline every 16 ms. */
    if (state.fastMode) {
      if (now - state.lastRenderAt < 1000 / 30 - 1) return;
      state.lastRenderAt = now;
    }
    const raw = (now - state.lastTime) / 1000;
    state.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    state.elapsed += dt;
    try { step(dt, state.elapsed); } catch (err) {
      console.error('[Aurelia Cove] frame error:', err);
    }
  };
  state.raf = requestAnimationFrame(loop);
}

function step(dt, t) {
  const { world, camera, controls } = state;
  if (!world) return;
  const phase = state.phase;
  if (phase === 'entry') {
    /* Slow drifting establishing shot in front of the porte-cochère */
    const sway = Math.sin(t * 0.07) * 0.85;
    camera.position.set(-24.3 + sway, 3.3 + Math.sin(t * 0.11) * 0.14, 20.55 + Math.cos(t * 0.055) * 0.4);
    camera.lookAt(-24.3 - sway * 0.22, 2.6, 11.2);
    world.update(dt, t, null);
  } else if (phase === 'explore' || phase === 'paused') {
    if (phase === 'explore') controls.update(dt);
    const c = controls;
    world.setView(viewForPlayer());
    world.update(dt, t, { x: c.x, z: c.z, layer: c.layer });
    if (phase === 'explore') {
      if (!state.lifting && !state.drawerHotspot && !state.navOpen && !state.booking.isOpen) updateHotspots();
      else { hideHotspots(); hidePrompt(); }
      updateZoneToast();
      const mapGap = state.fastMode ? 0.13 : 0.055;
      if (t - state.lastMapT > mapGap) { state.lastMapT = t; drawMinimap(); }
    } else if (t - state.lastMapT > 0.15) { state.lastMapT = t; drawMinimap(); }
  } else if (phase === 'tour' || phase === 'intro') {
    world.update(dt, t, null);
    if (t - state.lastMapT > (state.fastMode ? 0.18 : 0.08)) { state.lastMapT = t; drawMinimap(); }
  }
  state.renderer.render(world.scene, camera);
}

/* ---------------------------- View + zones ------------------------------ */

function neededRooms(x, z) {
  const out = [];
  for (const r of ROOMS) {
    const dd = Math.hypot(x - r.door.x, z - r.door.z);
    const inside = x > r.rect.x1 - 1.5 && x < r.rect.x2 + 1.5 && z > r.rect.z1 - 1.5 && z < r.rect.z2 + 1.5;
    if (inside || dd < 13) out.push(r.id);
  }
  return out;
}

function viewForPlayer() {
  const c = state.controls;
  if (!c) return { mode: 'ground', rooms: [], onStairs: false };
  const layer = c.layer;
  if (layer === 'stairs') return { mode: 'ground', rooms: [], onStairs: true };
  if (layer === 1) return { mode: 'upper', rooms: neededRooms(c.x, c.z), onStairs: false };
  return { mode: 'ground', rooms: [], onStairs: false };
}

function inRect(x, z, r, pad = 0) {
  return x > r.x1 - pad && x < r.x2 + pad && z > r.z1 - pad && z < r.z2 + pad;
}

function zoneLabelNow() {
  const c = state.controls;
  if (c.layer === 'stairs') return 'Staircase';
  if (c.layer === 1) {
    const room = ROOMS.find((r) => inRect(c.x, c.z, r.rect));
    return room ? room.name : 'Upper gallery';
  }
  if (inRect(c.x, c.z, PLAN.pool, 0.3)) return 'Cove Pool';
  if (inRect(c.x, c.z, PLAN.lobby)) return 'Lobby';
  if (inRect(c.x, c.z, PLAN.library)) return 'The Reading Room';
  if (inRect(c.x, c.z, PLAN.passage) || inRect(c.x, c.z, PLAN.liftShaft)) return 'Lift passage';
  if (inRect(c.x, c.z, PLAN.stair)) return 'Staircase';
  if (inRect(c.x, c.z, PLAN.restaurant)) return 'Salt & Palm';
  if (inRect(c.x, c.z, PLAN.spa)) return 'Halia Spa';
  if (inRect(c.x, c.z, PLAN.gym)) return 'Fitness pavilion';
  if (inRect(c.x, c.z, PLAN.forecourt)) return 'Arrival forecourt';
  if (inRect(c.x, c.z, PLAN.courtyard)) return 'Pool courtyard';
  return 'Aurelia Cove';
}

function updateZoneToast() {
  const label = zoneLabelNow();
  if (label === state.activeZone) return;
  state.activeZone = label;
  const el = $('#zone-toast'); if (!el) return;
  el.textContent = label;
  el.classList.remove('is-on'); void el.offsetWidth; el.classList.add('is-on');
  clearTimeout(state.zoneTimer);
  state.zoneTimer = setTimeout(() => el.classList.remove('is-on'), 2300);
}

/* --------------------------- Entry / explore ---------------------------- */

function killIntroTour() {
  if (state.introTl) { state.introTl.kill(); state.introTl = null; }
  if (state.tourTween) { state.tourTween.kill(); state.tourTween = null; }
}

function hidePauseOverlay() { const p = $('#pause'); if (p) p.hidden = true; }

function closeAllPanels() {
  closeDrawer(false);
  closeNav(false);
  hideQualityPanel();
  hidePauseOverlay();
}

function showEntry() {
  killIntroTour();
  closeAllPanels();
  setPhase('entry');
  if (state.controls) { state.controls.setEnabled(false); state.controls.unlock(); }
  if (state.world) state.world.setView({ mode: 'ground', rooms: [], onStairs: false });
  state.activeZone = ''; state.savedPose = null; state.lifting = false;
  state.suppressPause = false;
  hideHotspots(true); hidePrompt();
  setCurtainLabel('');
  gsap.killTweensOf('#curtain');
  gsap.set('#curtain', { opacity: 0 });
  state.lastTime = performance.now();
  updateLookPrompt();
  focusSoon($('#btn-explore'));
}

function startExplore({ lock = true } = {}) {
  if (!state.world) return;
  hidePauseOverlay();
  if (state.introTl) { state.introTl.kill(); state.introTl = null; }
  if (state.tourTween) { state.tourTween.kill(); state.tourTween = null; }
  setPhase('explore');
  const c = state.controls;
  c.setEnabled(true);
  state.world.setView(viewForPlayer());
  state.lastTime = performance.now();
  state.activeZone = ''; state.lastMapT = -1;
  ensureMinimap();
  if (lock && !state.touch) c.lock();
  updateLookPrompt();
  hideHintsSoon();
}

function hideHintsSoon() {
  const hints = $('#hints'); if (!hints) return;
  hints.classList.add('is-on');
  clearTimeout(state.hintTimer);
  state.hintTimer = setTimeout(() => hints.classList.remove('is-on'), state.touch ? 6500 : 8000);
}

function resumeFromPause() {
  if (state.phase !== 'paused') return;
  hidePauseOverlay();
  setPhase('explore');
  state.controls.setEnabled(true);
  state.lastTime = performance.now();
  if (!state.touch) state.controls.lock();
  updateLookPrompt();
}

function showPause() {
  if (state.phase !== 'explore') return;
  state.suppressPause = false;
  state.controls.setEnabled(false);
  setPhase('paused');
  if (state.controls.isLocked) state.controls.unlock();
  hideQualityPanel();
  hidePrompt();
  $('#pause').hidden = false;
  updateLookPrompt();
  focusSoon($('#btn-resume'));
}

function handleLockChange(locked) {
  if (state.phase === 'explore') {
    if (!locked) {
      if (state.suppressPause) state.suppressPause = false;
      else if (!state.lifting && !state.drawerHotspot && !state.navOpen && !state.booking.isOpen) { showPause(); return; }
    }
  }
  updateLookPrompt();
}

function updateLookPrompt() {
  const el = $('#look-prompt'); if (!el) return;
  const show = state.phase === 'explore' && !state.touch && state.controls && !state.controls.isLocked
    && !state.drawerHotspot && !state.navOpen && !state.lifting && !state.booking.isOpen;
  el.classList.toggle('is-on', !!show);
  el.setAttribute('aria-hidden', show ? 'false' : 'true');
}

function onBookingToggle(open) {
  if (open) {
    closeDrawer(false);
    closeNav(false);
    hideQualityPanel();
    releasePointer();
    if (state.phase === 'explore' && state.controls) state.controls.setEnabled(false);
  } else if (state.phase === 'explore' && state.controls) {
    state.controls.setEnabled(!state.drawerHotspot);
  }
  updateLookPrompt();
}

/* ------------------------------ Curtain travel -------------------------- */

function travelTo(dest) {
  if (!dest || state.lifting || !state.controls) return;
  const c = state.controls;
  if (state.phase === 'tour' || state.phase === 'intro') killIntroTour();
  closeAllPanels();
  setPhase('explore');
  c.setEnabled(false);
  if (!state.touch && !c.isLocked && !state.suppressPause) c.lock();
  const label = `${dest.label} · ${dest.floor === 1 ? 'First floor' : 'Ground floor'}`;
  gsap.killTweensOf('#curtain');
  setCurtainLabel(label);
  gsap.to('#curtain', {
    opacity: 1, duration: 0.28, ease: 'power1.in',
    onComplete: () => {
      c.teleport({ x: dest.x, z: dest.z, floor: dest.floor, look: dest.look });
      state.world.setView(viewForPlayer());
      state.activeZone = ''; state.lastMapT = -1;
      c.setEnabled(true);
      state.lastTime = performance.now();
      gsap.to('#curtain', {
        opacity: 0, duration: 0.5, delay: 0.14, ease: 'power1.out',
        onComplete: () => { setCurtainLabel(''); updateLookPrompt(); },
      });
    },
  });
  updateLookPrompt();
}

/* ----------------------------- Drawer + hotspots ------------------------- */

function openDrawer(hs) {
  const room = hs.info.startsWith('room:') ? ROOM_BY_ID.get(hs.info.slice(5)) : null;
  state.drawerHotspot = hs;
  const drawer = $('#drawer');
  const body = $('#drawer-body');
  body.innerHTML = renderDrawer(hs, room);
  drawer.hidden = false;
  drawer.scrollTop = 0; body.scrollTop = 0;
  requestAnimationFrame(() => drawer.classList.add('is-open'));
  state.controls.setEnabled(false);
  releasePointer();
  hidePrompt();
  updateLookPrompt();
}

function closeDrawer(relock = true) {
  const drawer = $('#drawer');
  if (!drawer || drawer.hidden) { state.drawerHotspot = null; return; }
  drawer.classList.remove('is-open');
  drawer.hidden = true;
  state.drawerHotspot = null;
  if (state.phase === 'explore' && state.controls) {
    if (!state.booking.isOpen) {
      state.controls.setEnabled(true);
      if (relock && !state.touch) state.controls.lock();
    }
  }
  updateLookPrompt();
}

function hidePrompt() {
  const p = $('#prompt'); if (p) p.classList.remove('is-on');
  const b = $('#btn-interact'); if (b) b.classList.remove('is-on');
}

function showPrompt(hs) {
  const p = $('#prompt');
  const txt = hs.prompt || ('View ' + hs.label);
  const pt = $('#prompt-text'); if (pt) pt.textContent = txt;
  if (p) p.classList.add('is-on');
  const b = $('#btn-interact');
  if (b) {
    const bl = $('#interact-label'); if (bl) bl.textContent = hs.special === 'lift' ? 'Call lift' : (hs.prompt || ('View ' + hs.label));
    b.classList.add('is-on');
  }
}

function ensureMarker(hs) {
  let el = state.markerEls.get(hs.id);
  if (!el) {
    el = document.createElement('button');
    el.type = 'button';
    el.className = 'hv-hotspot';
    el.dataset.hotspot = hs.id;
    el.setAttribute('aria-label', hs.prompt || ('View ' + hs.label));
    el.innerHTML = `<span class="hv-hotspot__dot"></span><span class="hv-hotspot__label">${escapeHtml(hs.label)}</span>`;
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (state.phase !== 'explore' || state.lifting) return;
      activateHotspot(hs);
    });
    $('#hotspot-layer').appendChild(el);
    state.markerEls.set(hs.id, el);
  }
  return el;
}

function hotspotZoneVisible(hs) {
  if (hs.zone === 'courtyard' || hs.zone === 'pool') return true;
  const g = state.world.zones.get(hs.zone);
  return g ? g.visible : true;
}

const _v = new THREE.Vector3();
function updateHotspots() {
  const c = state.controls;
  if (c.layer === 'stairs') { hideHotspots(); state.activeHotspot = null; hidePrompt(); return; }
  if (state.booking.isOpen) { hideHotspots(); hidePrompt(); return; }
  const canvas = $('#scene');
  const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
  const layer = c.layer;
  let best = null, bestDist = Infinity;
  const visibleIds = new Set();
  for (const hs of HOTSPOT_LIST) {
    if (hs.floor !== layer || !hotspotZoneVisible(hs)) { const el = state.markerEls.get(hs.id); if (el) el.classList.remove('is-on'); continue; }
    const dx = c.x - hs.x, dz = c.z - hs.z;
    const dist = Math.hypot(dx, dz);
    if (dist > hs.radius) { const el = state.markerEls.get(hs.id); if (el) el.classList.remove('is-on'); continue; }
    _v.set(hs.x, hs.y, hs.z).project(state.camera);
    if (_v.z > 1 || _v.z < -1 || Math.abs(_v.x) > 1.25 || Math.abs(_v.y) > 1.3) { const el = state.markerEls.get(hs.id); if (el) el.classList.remove('is-on'); continue; }
    const el = ensureMarker(hs);
    const sx = (_v.x * 0.5 + 0.5) * w, sy = (-_v.y * 0.5 + 0.5) * h;
    el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    el.style.opacity = Math.max(0.45, Math.min(1, 1.15 - dist / hs.radius)).toFixed(2);
    el.classList.add('is-on');
    visibleIds.add(hs.id);
    /* Horizontal distance only: a hotspot's height is decorative. */
    const hDist = Math.hypot(dx, dz);
    const act = hs.special === 'lift' ? 2.15 : hs.id === 'pool' ? 10.5 : Math.min(hs.radius, 4.2);
    if (hDist <= act && hDist < bestDist) { bestDist = hDist; best = hs; }
  }
  for (const [id, el] of state.markerEls) {
    if (!visibleIds.has(id)) el.classList.remove('is-on');
    el.classList.toggle('is-active', !!best && best.id === id);
  }
  state.activeHotspot = best;
  if (best) showPrompt(best); else hidePrompt();
  state.hotVisible = true;
}

function activateHotspot(hs) {
  if (!hs || state.phase !== 'explore' || state.lifting) return;
  if (hs.special === 'lift') { startLiftRide(hs.floor); return; }
  openDrawer(hs);
}

function interact() {
  if (state.phase !== 'explore' || state.lifting || state.booking.isOpen || state.navOpen || state.drawerHotspot) return;
  if (state.activeHotspot) activateHotspot(state.activeHotspot);
}

/* ------------------------------ Lift rides ------------------------------ */

function startLiftRide(fromFloor) {
  if (state.lifting || state.phase !== 'explore') return;
  state.lifting = true;
  hidePrompt(); hideHotspots();
  state.controls.setEnabled(false);
  const toUpper = fromFloor === 0;
  const dest = toUpper ? LIFT.rideToUpper : LIFT.rideToGround;
  const arriveLabel = toUpper ? 'First floor · Guest galleries' : 'Ground floor · Lobby';
  state.world.setLiftForced(fromFloor, true);
  gsap.killTweensOf('#curtain');
  setCurtainLabel('Lift · ' + (toUpper ? 'going up' : 'going down'));
  gsap.to('#curtain', {
    opacity: 1, duration: 0.5, delay: 0.34, ease: 'power1.in',
    onComplete: () => {
      state.world.setLiftForced(fromFloor, false);
      state.world.setView({ mode: dest.floor === 1 ? 'upper' : 'ground', rooms: dest.floor === 1 ? neededRooms(dest.x, dest.z) : [], onStairs: false });
      state.controls.teleport({ x: dest.x, z: dest.z, floor: dest.floor, look: dest.look });
      state.world.setView(viewForPlayer());
      state.activeZone = ''; state.lastMapT = -1;
      setCurtainLabel(arriveLabel);
      gsap.to('#curtain', {
        opacity: 0, duration: 0.55, delay: 0.22, ease: 'power1.out',
        onComplete: () => {
          setCurtainLabel('');
          state.lifting = false;
          state.controls.setEnabled(true);
          state.lastTime = performance.now();
          state.world.setLiftForced(dest.floor, false);
          updateLookPrompt();
          showToast(toUpper ? 'Welcome to the guest gallery' : 'Lobby · ground floor');
        },
      });
    },
  });
}

/* ------------------------------- Intro --------------------------------- */

const INTRO_CAPTIONS = [
  'Aurelia Cove · Palawan, Philippines',
  'Through the porte-cochère',
  'Into the lobby',
];

function setIntroCaption(i) {
  const el = $('#intro-caption'); if (el) el.textContent = INTRO_CAPTIONS[Math.min(i, INTRO_CAPTIONS.length - 1)] || '';
  document.querySelectorAll('#intro-steps span').forEach((s, k) => s.classList.toggle('is-on', k === i));
}

function applyIntro(proxy) {
  const cam = state.camera;
  cam.position.set(proxy.px, proxy.py, proxy.pz);
  cam.lookAt(proxy.lx, proxy.ly, proxy.lz);
}

function startIntro() {
  if (!state.world || state.phase === 'intro' || state.phase === 'lite') return;
  killIntroTour();
  closeAllPanels();
  releasePointer();
  setPhase('intro');
  state.controls.setEnabled(false);
  hideHotspots(true); hidePrompt(); updateLookPrompt();
  state.world.setView({ mode: 'ground', rooms: [], onStairs: false });
  const first = INTRO_STEPS[0];
  const proxy = { px: first.from[0], py: first.from[1], pz: first.from[2], lx: first.lookFrom[0], ly: first.lookFrom[1], lz: first.lookFrom[2] };
  applyIntro(proxy);
  setIntroCaption(0);
  const fill = $('#intro-bar-fill');
  const tl = gsap.timeline({
    onUpdate: () => { if (fill) fill.style.transform = `scaleX(${tl.progress().toFixed(3)})`; },
    onComplete: () => { state.introTl = null; endIntro(); },
  });
  INTRO_STEPS.forEach((s, i) => {
    tl.call(() => setIntroCaption(i));
    const dur = state.reduced ? s.duration * 0.6 : s.duration;
    tl.to(proxy, {
      px: s.to[0], py: s.to[1], pz: s.to[2],
      duration: dur, ease: s.ease || 'power2.inOut',
      onUpdate: () => applyIntro(proxy),
    });
    /* tween the look target alongside the position */
    tl.to(proxy, {
      lx: s.lookTo[0], ly: s.lookTo[1], lz: s.lookTo[2],
      duration: dur, ease: s.ease || 'power2.inOut',
      onUpdate: () => applyIntro(proxy),
    }, '<');
  });
  state.introTl = tl;
  state.lastTime = performance.now();
  focusSoon($('#btn-skip-intro'));
}

function endIntro() {
  if (state.phase !== 'intro') return;
  if (state.introTl) { state.introTl.kill(); state.introTl = null; }
  const last = INTRO_STEPS[INTRO_STEPS.length - 1];
  state.controls.teleport({ x: last.to[0], z: last.to[2], floor: 0, look: last.lookTo });
  startExplore({ lock: false });
  showToast('Welcome to Aurelia Cove · walk with WASD, look around with the mouse', 3600);
}

/* ------------------------------- Guided tour ---------------------------- */

function applyTourCam(proxy) {
  const cam = state.camera;
  cam.position.set(proxy.px, proxy.py, proxy.pz);
  cam.lookAt(proxy.lx, proxy.ly, proxy.lz);
}

function tourViewFor(step) {
  const upper = (step.floor || 0) === 1;
  if (!upper) return { mode: 'ground', rooms: [], onStairs: false };
  const rooms = neededRooms(step.from[0], step.from[2]);
  if (ROOM_BY_ID.has(step.zone) && !rooms.includes(step.zone)) rooms.push(step.zone);
  return { mode: 'upper', rooms, onStairs: false };
}

function updateTourUI() {
  const step = TOUR_STEPS[state.tourIndex];
  if (!step) return;
  const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  set('#tour-kicker', step.kicker);
  set('#tour-title', step.title);
  set('#tour-body', step.body);
  set('#tour-count', `${String(state.tourIndex + 1).padStart(2, '0')} / ${String(TOUR_STEPS.length).padStart(2, '0')}`);
  const play = $('#tour-play');
  if (play) {
    play.innerHTML = state.tourPlaying ? icon('pause', 16) : icon('play', 16);
    play.setAttribute('aria-label', state.tourPlaying ? 'Pause tour' : 'Resume tour');
    play.setAttribute('aria-pressed', state.tourPlaying ? 'false' : 'true');
  }
  document.querySelectorAll('#tour-dots button').forEach((b, i) => {
    b.classList.toggle('is-on', i === state.tourIndex);
    b.classList.toggle('is-done', i < state.tourIndex);
  });
}

function runTourStep(i) {
  if (state.tourTween) { state.tourTween.kill(); state.tourTween = null; }
  state.tourIndex = Math.max(0, Math.min(TOUR_STEPS.length - 1, i));
  const step = TOUR_STEPS[state.tourIndex];
  const proxy = state.tourProxy || (state.tourProxy = {});
  proxy.px = step.from[0]; proxy.py = step.from[1]; proxy.pz = step.from[2];
  proxy.lx = step.lookFrom[0]; proxy.ly = step.lookFrom[1]; proxy.lz = step.lookFrom[2];
  applyTourCam(proxy);
  state.world.setView(tourViewFor(step));
  const bar = $('#tour-bar'); if (bar) { bar.classList.remove('is-swapping'); void bar.offsetWidth; bar.classList.add('is-swapping'); }
  updateTourUI();
  const dur = state.reduced ? step.duration * 0.65 : step.duration;
  state.tourTween = gsap.to(proxy, {
    px: step.to[0], py: step.to[1], pz: step.to[2],
    lx: step.lookTo[0], ly: step.lookTo[1], lz: step.lookTo[2],
    duration: dur, ease: step.ease || 'power2.inOut',
    onUpdate: () => applyTourCam(proxy),
    onComplete: () => {
      state.tourTween = null;
      if (state.phase !== 'tour') return;
      if (state.tourIndex < TOUR_STEPS.length - 1) runTourStep(state.tourIndex + 1);
      else finishTour();
    },
  });
  if (!state.tourPlaying) state.tourTween.pause(0);
  state.lastTime = performance.now();
}

function startTour(from = 0) {
  if (!state.world || state.phase === 'lite') return;
  killIntroTour();
  closeAllPanels();
  releasePointer();
  state.controls.setEnabled(false);
  setPhase('tour');
  state.tourPlaying = true;
  state.savedPose = state.controls.getPose();
  hideHotspots(true); hidePrompt(); updateLookPrompt();
  runTourStep(from);
  focusSoon($('#tour-exit'));
}

function finishTour() {
  const last = TOUR_STEPS[TOUR_STEPS.length - 1];
  state.tourTween = null;
  state.controls.teleport({ x: last.to[0], z: last.to[2], floor: last.floor || 0, look: last.lookTo });
  startExplore({ lock: false });
  showToast('The cove is yours to explore', 2800);
}

function toggleTourPlay() {
  if (state.phase !== 'tour') return;
  state.tourPlaying = !state.tourPlaying;
  if (state.tourTween) {
    if (state.tourPlaying) state.tourTween.play(); else state.tourTween.pause();
  }
  updateTourUI();
  state.lastTime = performance.now();
}

function tourStep(dir) {
  if (state.phase !== 'tour') return;
  const next = state.tourIndex + dir;
  if (next < 0) return;
  if (next >= TOUR_STEPS.length) { if (state.tourTween) state.tourTween.kill(); state.tourTween = null; finishTour(); return; }
  runTourStep(next);
}

function jumpTour(i) {
  if (state.phase !== 'tour' || i === state.tourIndex) return;
  runTourStep(i);
}

/* ------------------------------ Quick nav ------------------------------- */

function openNav() {
  if (state.phase !== 'explore' || state.navOpen || state.lifting || state.booking.isOpen) return;
  closeDrawer(false);
  hideQualityPanel();
  state.navOpen = true;
  const nav = $('#nav');
  nav.hidden = false;
  requestAnimationFrame(() => nav.classList.add('is-open'));
  state.controls.setEnabled(false);
  releasePointer();
  hidePrompt();
  updateLookPrompt();
  focusSoon(nav.querySelector('.hv-x'));
}

function closeNav(relock = true) {
  if (!state.navOpen) return;
  state.navOpen = false;
  const nav = $('#nav');
  if (nav) { nav.classList.remove('is-open'); nav.hidden = true; }
  if (state.phase === 'explore' && state.controls && !state.drawerHotspot && !state.booking.isOpen) {
    state.controls.setEnabled(true);
    if (relock && !state.touch && !state.controls.isLocked) state.controls.lock();
  }
  updateLookPrompt();
}

function toggleNav() { if (state.navOpen) closeNav(); else openNav(); }

/* ------------------------------- Quality UI ----------------------------- */

function toggleQualityPanel() {
  const p = $('#quality-panel'); if (!p) return;
  const willOpen = !p.classList.contains('is-on');
  p.classList.toggle('is-on', willOpen);
  if (state.phase === 'explore' && state.controls) {
    if (willOpen) {
      state.controls.setEnabled(false);
      releasePointer();
      hidePrompt();
    } else if (!state.booking.isOpen && !state.drawerHotspot && !state.navOpen) {
      state.controls.setEnabled(true);
      if (!state.touch) state.controls.lock();
    }
  }
  updateLookPrompt();
}

function hideQualityPanel() {
  const p = $('#quality-panel'); if (p) p.classList.remove('is-on');
}

function chooseQuality(key) {
  setQuality(key);
  const p = $('#quality-panel');
  if (p && p.classList.contains('is-on')) {
    p.classList.remove('is-on');
    if (state.phase === 'explore' && state.controls && !state.booking.isOpen && !state.drawerHotspot && !state.navOpen) {
      state.controls.setEnabled(true);
      if (!state.touch) state.controls.lock();
    }
    updateLookPrompt();
  }
}

/* -------------------------------- Minimap ------------------------------- */

const MAP_W = 200, MAP_H = 185;
const MAP_FONT = 'Manrope, system-ui, -apple-system, "Segoe UI", sans-serif';

function mapPt(x, z) {
  return [
    ((x - MAP_BOUNDS.x1) / (MAP_BOUNDS.x2 - MAP_BOUNDS.x1)) * MAP_W,
    ((z - MAP_BOUNDS.z1) / (MAP_BOUNDS.z2 - MAP_BOUNDS.z1)) * MAP_H,
  ];
}

function mapRoundRect(g, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

function mapRect(g, r, fill, stroke, lw = 1, radius = 1.5) {
  const [ax, ay] = mapPt(r.x1, r.z1);
  const [bx, by] = mapPt(r.x2, r.z2);
  /* Tolerate rects authored with swapped edges so a bad plan never breaks the HUD. */
  const x1 = Math.min(ax, bx), y1 = Math.min(ay, by);
  const w = Math.abs(bx - ax), h = Math.abs(by - ay);
  mapRoundRect(g, x1, y1, w, h, radius);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}

function buildMapStatic(layer, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.round(MAP_W * dpr); c.height = Math.round(MAP_H * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const grad = g.createLinearGradient(0, 0, 0, MAP_H);
  grad.addColorStop(0, '#10271f'); grad.addColorStop(1, '#0a1a15');
  g.fillStyle = grad; g.fillRect(0, 0, MAP_W, MAP_H);
  const cream = 'rgba(246, 239, 226,';
  const upper = layer === 1;

  /* Landscape underlay, kept dim on the upper floor */
  mapRect(g, PLAN.courtyard, upper ? 'rgba(42, 84, 66, 0.25)' : 'rgba(54, 98, 74, 0.55)', upper ? null : 'rgba(152, 196, 162, 0.35)', 1, 3);
  const deck = { x1: PLAN.pool.x1 - 1.8, x2: PLAN.pool.x2 + 1.8, z1: PLAN.pool.z1 - 1.8, z2: PLAN.pool.z2 + 1.8 };
  mapRect(g, deck, upper ? 'rgba(232, 214, 180, 0.06)' : 'rgba(232, 214, 180, 0.16)', null, 1, 2);
  if (upper) {
    mapRect(g, PLAN.pool, 'rgba(94, 180, 204, 0.22)', 'rgba(150, 215, 230, 0.28)', 1, 3);
    mapRect(g, PLAN.forecourt, 'rgba(255, 255, 255, 0.03)', null, 1, 2);
  } else {
    mapRect(g, PLAN.forecourt, 'rgba(190, 170, 130, 0.13)', 'rgba(240, 220, 180, 0.25)', 1, 2);
    const pg = g.createLinearGradient(0, mapPt(0, PLAN.pool.z1)[1], 0, mapPt(0, PLAN.pool.z2)[1]);
    pg.addColorStop(0, '#7fd2e2'); pg.addColorStop(1, '#3d9cba');
    mapRect(g, PLAN.pool, pg, 'rgba(236, 250, 255, 0.75)', 1.2, 4);
    g.strokeStyle = 'rgba(255, 255, 255, 0.18)'; g.lineWidth = 0.8;
    for (let k = 1; k < 4; k++) {
      const y = mapPt(0, PLAN.pool.z1 + ((PLAN.pool.z2 - PLAN.pool.z1) * k) / 4)[1];
      const [ax] = mapPt(PLAN.pool.x1 + 1.2, 0), [bx] = mapPt(PLAN.pool.x2 - 1.2, 0);
      g.beginPath(); g.moveTo(ax, y); g.lineTo(bx, y); g.stroke();
    }
  }

  const bFill = upper ? null : 'rgba(236, 221, 196, 0.16)';
  const bStroke = upper ? null : cream + ' 0.62)';
  if (!upper) {
    /* Ground floor rooms */
    for (const key of ['lobby', 'library', 'passage', 'restaurant', 'spa', 'gym']) {
      mapRect(g, PLAN[key], key === 'lobby' ? 'rgba(236, 221, 196, 0.24)' : bFill, bStroke, 1, key === 'lobby' ? 2.5 : 1.5);
    }
    // Lobby skylight ribs
    g.strokeStyle = cream + ' 0.16)'; g.lineWidth = 0.8;
    const lx1 = mapPt(PLAN.lobby.x1 + 2.2, 0)[0], lx2 = mapPt(PLAN.lobby.x2 - 2.2, 0)[0];
    for (let z = PLAN.lobby.z1 + 3; z < PLAN.lobby.z2 - 1; z += 4.2) {
      const y = mapPt(0, z)[1];
      g.beginPath(); g.moveTo(lx1, y); g.lineTo(lx2, y); g.stroke();
    }
    // Stair underlay (ground) with tread ticks
    mapRect(g, PLAN.stair, 'rgba(222, 186, 138, 0.38)', 'rgba(250, 228, 190, 0.6)', 1, 1.5);
    g.strokeStyle = 'rgba(40, 26, 12, 0.35)'; g.lineWidth = 0.8;
    const [sx1, sy1] = mapPt(PLAN.stair.x1 + 0.4, PLAN.stair.z1);
    const [sx2, sy2] = mapPt(PLAN.stair.x2 - 0.4, PLAN.stair.z2);
    for (let k = 1; k < 9; k++) {
      const y = sy1 + ((sy2 - sy1) * k) / 9;
      g.beginPath(); g.moveTo(sx1, y); g.lineTo(sx2, y); g.stroke();
    }
    // Lift shaft marker
    mapRect(g, PLAN.liftShaft, 'rgba(214, 170, 96, 0.35)', 'rgba(250, 220, 160, 0.65)', 1, 1.5);
    // Service wings
    for (const r of [{ x1: -31.8, x2: -21.4, z1: -31.8, z2: -22 }, { x1: 14, x2: 29.7, z1: -31.8, z2: -22 }, { x1: -21.4, x2: -16.2, z1: -31.8, z2: -22 }, { x1: 15, x2: 17.2, z1: -31.8, z2: -22 }]) {
      mapRect(g, r, 'rgba(255, 255, 255, 0.035)', 'rgba(246, 239, 226, 0.14)', 0.8, 1.5);
    }
    g.fillStyle = 'rgba(246, 239, 226, 0.5)';
    g.font = `600 5.6px ${MAP_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const poolMid = mapPt((PLAN.pool.x1 + PLAN.pool.x2) / 2, (PLAN.pool.z1 + PLAN.pool.z2) / 2);
    g.fillStyle = 'rgba(9, 40, 52, 0.62)';
    g.fillText('COVE POOL', poolMid[0], poolMid[1]);
    g.fillStyle = 'rgba(246, 239, 226, 0.42)';
    g.fillText('L O B B Y', ...mapPt((PLAN.lobby.x1 + PLAN.lobby.x2) / 2 - 3.2, 2.0));
    g.fillText('SALT & PALM', ...mapPt(23.4, -6));
  } else {
    const wallStroke = cream + ' 0.72)';
    /* First-floor corridor plates */
    const corrFill = 'rgba(246, 239, 226, 0.13)';
    for (const key of ['westCorridor', 'northCorridor', 'eastCorridor', 'stair']) {
      mapRect(g, PLAN[key], key === 'stair' ? 'rgba(222, 186, 138, 0.34)' : corrFill, null, 1, 1.2);
    }
    mapRect(g, PLAN.liftShaft, 'rgba(214, 170, 96, 0.36)', 'rgba(250, 220, 160, 0.7)', 1, 1.5);
    /* Room plates, coloured by type */
    const roomFill = {
      standard: ['rgba(196, 205, 188, 0.30)', 'rgba(214, 226, 206, 0.72)'],
      deluxe: ['rgba(222, 188, 136, 0.34)', 'rgba(244, 214, 164, 0.78)'],
      suite: ['rgba(232, 162, 104, 0.40)', 'rgba(252, 200, 150, 0.85)'],
    };
    for (const room of ROOMS) {
      const [fill, stroke] = roomFill[room.type] || roomFill.standard;
      mapRect(g, room.rect, fill, stroke, 1, 1.8);
      const [cx, cy] = mapPt((room.rect.x1 + room.rect.x2) / 2, (room.rect.z1 + room.rect.z2) / 2);
      g.fillStyle = 'rgba(255, 250, 240, 0.82)';
      g.font = `700 6.2px ${MAP_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(room.number, cx, cy);
    }
    /* Lift landing + corridor strokes on top for legibility */
    mapRect(g, PLAN.westCorridor, null, wallStroke, 1, 1.2);
    mapRect(g, PLAN.northCorridor, null, wallStroke, 1, 1.2);
    mapRect(g, PLAN.eastCorridor, null, wallStroke, 1, 1.2);
    mapRect(g, PLAN.liftShaft, null, 'rgba(250, 220, 160, 0.7)', 1, 1.5);
    mapRect(g, PLAN.stair, null, 'rgba(250, 228, 190, 0.62)', 1, 1.2);
  }

  /* North indicator */
  g.save();
  g.translate(MAP_W - 13, 14);
  g.strokeStyle = 'rgba(246, 239, 226, 0.5)'; g.fillStyle = 'rgba(246, 239, 226, 0.7)';
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, 4); g.lineTo(0, -5); g.moveTo(-2.6, -1.8); g.lineTo(0, -5); g.lineTo(2.6, -1.8); g.stroke();
  g.font = `700 5.4px ${MAP_FONT}`; g.textAlign = 'center'; g.textBaseline = 'top';
  g.fillText('N', 0, 5.6);
  g.restore();

  /* Soft vignette edge */
  const vg = g.createRadialGradient(MAP_W / 2, MAP_H / 2, MAP_H * 0.32, MAP_W / 2, MAP_H / 2, MAP_H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4, 12, 9, 0.42)');
  g.fillStyle = vg; g.fillRect(0, 0, MAP_W, MAP_H);
  return c;
}

function ensureMinimap() {
  state.mapKey = '';
  drawMinimap();
}

function drawMinimap() {
  const canvas = $('#minimap');
  if (!canvas || !state.world || !state.camera) return;
  const cam = state.camera;
  const inTour = state.phase === 'tour' || state.phase === 'intro';
  const c = state.controls;
  let x, z, yaw, layer;
  if (inTour || !c) {
    x = cam.position.x; z = cam.position.z;
    _v.set(0, 0, -1).applyQuaternion(cam.quaternion);
    yaw = Math.atan2(-_v.x, -_v.z);
    layer = inTour ? (cam.position.y > FLOOR_H * 1.25 ? 1 : 0) : 0;
  } else {
    x = c.x; z = c.z; yaw = c.yaw; layer = c.layer === 1 ? 1 : 0;
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const key = layer + ':' + dpr;
  if (state.mapKey !== key || !state.mapStatic) {
    state.mapKey = key;
    state.mapStatic = buildMapStatic(layer, dpr);
    canvas.width = Math.round(MAP_W * dpr); canvas.height = Math.round(MAP_H * dpr);
  }
  const g = canvas.getContext('2d');
  if (!g) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(state.mapStatic, 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  const [px, py] = mapPt(x, z);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const ang = Math.atan2(fz, fx);
  /* Field-of-view cone */
  g.save();
  g.translate(px, py); g.rotate(ang);
  const cone = g.createRadialGradient(0, 0, 2, 0, 0, 36);
  cone.addColorStop(0, 'rgba(255, 205, 128, 0.34)'); cone.addColorStop(1, 'rgba(255, 205, 128, 0)');
  g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 36, -0.62, 0.62); g.closePath();
  g.fillStyle = cone; g.fill();
  g.restore();
  /* Player arrow */
  g.save();
  g.translate(px, py); g.rotate(ang + Math.PI / 2);
  g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5.2); g.lineTo(0, 2.8); g.lineTo(-5, 5.2); g.closePath();
  g.fillStyle = '#ffd68c'; g.strokeStyle = 'rgba(12, 28, 22, 0.95)'; g.lineWidth = 1.6;
  g.fill(); g.stroke();
  g.restore();

  const floorEl = $('#map-floor');
  if (floorEl) {
    const label = inTour ? 'Aerial' : layer === 1 ? 'First floor' : 'Ground floor';
    if (state.mapLabel !== label) { state.mapLabel = label; floorEl.textContent = label; }
  }
  const zoneEl = $('#map-zone');
  if (zoneEl) {
    const zn = inTour ? 'Guided view' : zoneLabelNow();
    if (zoneEl.textContent !== zn) zoneEl.textContent = zn;
  }
}

/* ----------------------------- Touch controls --------------------------- */

function setupTouchControls() {
  /* Virtual joystick */
  const joy = $('#joy'), stick = $('#joy-stick');
  if (joy && stick) {
    let joyId = null, ox = 0, oy = 0;
    const R = 42;
    const moveStick = (e) => {
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const len = Math.hypot(dx, dy);
      if (len > R) { dx = (dx / len) * R; dy = (dy / len) * R; }
      stick.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      const nx = dx / R, ny = -dy / R;
      const dead = 0.14;
      const l = Math.hypot(nx, ny);
      if (l < dead) { state.controls.touchMove.x = 0; state.controls.touchMove.y = 0; }
      else { state.controls.touchMove.x = nx; state.controls.touchMove.y = ny; }
    };
    const endJoy = (e) => {
      if (e.pointerId !== joyId) return;
      joyId = null; joy.classList.remove('is-active');
      stick.style.transform = 'translate3d(0,0,0)';
      if (state.controls) { state.controls.touchMove.x = 0; state.controls.touchMove.y = 0; }
    };
    joy.addEventListener('pointerdown', (e) => {
      if (joyId !== null) return;
      joyId = e.pointerId;
      const r = joy.getBoundingClientRect();
      ox = r.left + r.width / 2; oy = r.top + r.height / 2;
      joy.classList.add('is-active');
      try { joy.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      moveStick(e);
      e.preventDefault();
    });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) { moveStick(e); e.preventDefault(); } });
    joy.addEventListener('pointerup', endJoy);
    joy.addEventListener('pointercancel', endJoy);
    joy.addEventListener('lostpointercapture', endJoy);
  }

  /* Drag to look on the canvas (touch / pen only) */
  const canvas = $('#scene');
  if (canvas) {
    let lookId = null, lx = 0, ly = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || !state.touch) return;
      if (state.phase !== 'explore' || state.drawerHotspot || state.navOpen || state.lifting || state.booking.isOpen) return;
      if (document.body.classList.contains('quality-open')) return;
      lookId = e.pointerId; lx = e.clientX; ly = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lookId) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      if (state.controls) state.controls.lookDelta(dx, dy, 0.0052);
    });
    const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
    canvas.addEventListener('pointerup', endLook);
    canvas.addEventListener('pointercancel', endLook);
    canvas.addEventListener('lostpointercapture', endLook);
  }
}

/* ------------------------------- Global UI ------------------------------- */

function bindGlobalUI() {
  /* Tour dots are built once */
  const dots = $('#tour-dots');
  if (dots) {
    dots.innerHTML = TOUR_STEPS.map((s, i) => `<button type="button" data-tour-index="${i}" aria-label="Chapter ${i + 1}: ${escapeHtml(s.kicker)}"></button>`).join('');
  }
  const navList = $('#nav-list');
  if (navList) navList.innerHTML = renderNav();

  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;

    const qualityBtn = t.closest('[data-quality]');
    if (qualityBtn) {
      ev.preventDefault();
      chooseQuality(qualityBtn.dataset.quality);
      return;
    }

    const tourDot = t.closest('[data-tour-index]');
    if (tourDot) { jumpTour(Number(tourDot.dataset.tourIndex)); return; }

    const actionEl = t.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      if (action === 'intro') { ev.preventDefault(); startIntro(); return; }
      if (action === 'explore') { ev.preventDefault(); startExplore({ lock: !state.touch }); return; }
      if (action === 'tour') { ev.preventDefault(); startTour(0); return; }
      if (action === 'skip-intro') { ev.preventDefault(); endIntro(); return; }
      if (action === 'resume') { ev.preventDefault(); resumeFromPause(); return; }
      if (action === 'entry') { ev.preventDefault(); showEntry(); return; }
      if (action === 'pause') { ev.preventDefault(); showPause(); return; }
      if (action === 'open-nav') { ev.preventDefault(); toggleNav(); return; }
      if (action === 'close-nav') { ev.preventDefault(); closeNav(); return; }
      if (action === 'open-reserve') { ev.preventDefault(); state.booking.open(); return; }
      if (action === 'toggle-quality') { ev.preventDefault(); toggleQualityPanel(); return; }
      if (action === 'tour-play') { ev.preventDefault(); toggleTourPlay(); return; }
      if (action === 'tour-prev') { ev.preventDefault(); tourStep(-1); return; }
      if (action === 'tour-next') { ev.preventDefault(); tourStep(1); return; }
      if (action === 'tour-exit') { ev.preventDefault(); finishTour(); return; }
      if (action === 'close-drawer') { ev.preventDefault(); closeDrawer(); return; }
      return;
    }

    if (t.closest('#btn-interact')) { ev.preventDefault(); interact(); return; }
    if (t.closest('[data-drawer-close]')) { closeDrawer(); return; }
    if (t.closest('[data-nav-close]') || t.id === 'nav') { closeNav(); return; }
    if (t.id === 'look-prompt') { if (state.controls && state.phase === 'explore') state.controls.lock(); return; }

    const gotoBtn = t.closest('[data-goto]');
    if (gotoBtn) {
      const dest = DEST_BY_ID.get(gotoBtn.dataset.goto);
      if (dest) { closeDrawer(false); travelTo(dest); }
      return;
    }
    const travelBtn = t.closest('[data-travel]');
    if (travelBtn) {
      const dest = DEST_BY_ID.get(travelBtn.dataset.travel);
      if (dest) { closeNav(false); travelTo(dest); }
      return;
    }
    const bookBtn = t.closest('[data-book]');
    if (bookBtn) { state.booking.open(bookBtn.dataset.book || undefined); return; }
  });

  window.addEventListener('keydown', (ev) => {
    const tag = (ev.target && ev.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (ev.code === 'Escape') {
      if (state.booking.isOpen) { state.booking.close(); return; }
      if (state.drawerHotspot) { closeDrawer(); return; }
      if (state.navOpen) { closeNav(); return; }
      const qp = $('#quality-panel');
      if (qp && qp.classList.contains('is-on')) { toggleQualityPanel(); return; }
      if (state.phase === 'paused') { resumeFromPause(); return; }
      return;
    }
    if (typing) return;
    if (ev.code === 'KeyN' && !ev.repeat) {
      if (state.phase === 'explore' && !state.booking.isOpen && !state.drawerHotspot && !state.lifting) { ev.preventDefault(); toggleNav(); }
    }
  });

  document.addEventListener('pointerlockerror', () => {
    if (state.phase === 'explore') showToast('Mouse capture is unavailable here — drag or use the arrow keys to look around', 3200);
  });

  const bar = $('#tour-bar');
  if (bar) {
    bar.addEventListener('keydown', (ev) => {
      if (ev.code === 'ArrowRight') { ev.preventDefault(); tourStep(1); }
      if (ev.code === 'ArrowLeft') { ev.preventDefault(); tourStep(-1); }
    });
  }
}

/* Small read-mostly diagnostics hook (used by the browser smoke checks and
   handy in the console: window.__aurelia.pose, .state.phase, .travel('pool')). */
Object.defineProperty(window, '__aurelia', {
  value: {
    get state() { return state; },
    get pose() { return state.controls ? state.controls.getPose() : null; },
    get zone() { return state.activeZone; },
    travel(id) { const d = DEST_BY_ID.get(id); if (d) travelTo(d); return !!d; },
    setView(key) { if (state.world) state.world.setView(key); },
    teleport(p) { if (state.controls) state.controls.teleport(p); },
    loadGLB(url, options) { return state.loadGLB ? state.loadGLB(url, options) : Promise.reject(new Error('World not ready')); },
    noLag() { gsap.ticker.lagSmoothing(0); },
  },
});

init();
