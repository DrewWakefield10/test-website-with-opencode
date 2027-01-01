/* Small DOM + formatting helpers shared by the walkthrough app. */

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const PATHS = {
  gate: '<path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-6h6v6"/><path d="M2 21h20"/>',
  lobby: '<path d="M3 21h18"/><path d="M5 21V10l7-6 7 6v11"/><path d="M9 21v-6h6v6"/>',
  bell: '<path d="M4 18h16"/><path d="M6 18a6 6 0 0 1 12 0"/><path d="M12 6v2"/><path d="M10 6h4"/><path d="M12 21v-1"/>',
  wave: '<path d="M2 9c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 5-2.5 7.5 0" transform="translate(-1.5 0)"/><path d="M2 15c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 5-2.5 7.5 0" transform="translate(-1.5 0)"/>',
  dining: '<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3"/><path d="M9.5 10v11"/><path d="M17 3c-1.6 2-2.2 4.4-2.2 6.5H19C19 7.4 18.4 5 17 3z"/><path d="M17 9.5V21"/>',
  lotus: '<path d="M12 20c-4.5-2-8-5.6-8-10.5 3.5 0 6 2 8 5.5 2-3.5 4.5-5.5 8-5.5 0 4.9-3.5 8.5-8 10.5z"/><path d="M12 20c-2.5-3-2.5-8 0-13 2.5 5 2.5 10 0 13z"/>',
  fitness: '<path d="M3 9v6"/><path d="M6.5 7v10"/><path d="M17.5 7v10"/><path d="M21 9v6"/><path d="M6.5 12h11"/>',
  book: '<path d="M3 5.5c3-1 6-1 9 1 3-2 6-2 9-1V19c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6.5V20"/>',
  lift: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M10 8.5 12 6.5l2 2"/><path d="M10 15.5l2 2 2-2"/>',
  bed: '<path d="M3 19v-9h18v9"/><path d="M3 15h18"/><path d="M6 10V7h5v3"/><path d="M3 19v1.5"/><path d="M21 19v1.5"/>',
  suite: '<path d="M4 21V5l8-3 8 3v16"/><path d="M9 21v-6h6v6"/><path d="M9 8h.01"/><path d="M15 8h.01"/>',
  nav: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5z"/>',
  menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
  close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  pause: '<path d="M9 5v14"/><path d="M15 5v14"/>',
  prev: '<path d="M15 5l-8 7 8 7"/>',
  next: '<path d="M9 5l8 7-8 7"/>',
  quality: '<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2"/>',
  arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
  check: '<path d="M5 12.5 10 17.5 19 7"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/>',
  map: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5"/><path d="M15 6.5V20"/>',
  volume: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.6h.01"/>',
};

export function icon(name, size = 18, stroke = 1.6) {
  const d = PATHS[name] || PATHS.info;
  return `<svg class="hv-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
}

export const money = (n) => '$' + Number(n).toLocaleString('en-US');

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function isoDate(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function prettyDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function nightsBetween(a, b) {
  const da = new Date(a + 'T12:00:00'), db = new Date(b + 'T12:00:00');
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return 0;
  return Math.round((db - da) / 86400000);
}

export function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isTouchDevice() {
  if (typeof window === 'undefined') return false;
  return matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0) || window.innerWidth < 760;
}

export function prefersLite() {
  if (typeof window === 'undefined') return false;
  const q = new URLSearchParams(window.location.search);
  if (q.get('lite') === '1') return true;
  const conn = navigator.connection;
  if (conn && conn.saveData) return true;
  const mem = navigator.deviceMemory;
  if (mem && mem <= 1) return true;
  return false;
}

export function hasWebGL2() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    return true;
  } catch {
    return false;
  }
}
