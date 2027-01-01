/* HTML builders for the info drawer, quick-navigation list, lite story and
   booking form. Kept free of app state so they can be unit-checked. */
import { BRAND, ROOMS, ROOM_TYPES } from './data.js';
import { FACILITIES, DESTINATIONS } from './catalog.js';
import { BOOKING_EMAIL } from './config.js';
import { icon, money, escapeHtml, isoDate, prettyDate, nightsBetween } from './ui.js';

export function renderDrawer(hs, room) {
  if (room) {
    const t = ROOM_TYPES[room.type];
    const facts = [
      ['Size', `${t.size} m²`],
      ['View', room.facts.view],
      ['Bed', room.facts.bed],
      ['Sleeps', t.occupancy],
      ['From', `${money(t.rate)} / night`],
      ['Rate', 'Illustrative'],
    ];
    return `
      <button class="hv-x hv-drawer__close" data-drawer-close aria-label="Close details">${icon('close', 20)}</button>
      <p class="hv-eyebrow">${icon('bed', 15)} First floor · Room ${escapeHtml(room.number)}</p>
      <h2 class="hv-drawer__title">${escapeHtml(room.name)}</h2>
      <p class="hv-drawer__text">${escapeHtml(t.blurb)}</p>
      <dl class="hv-facts">${facts.map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}</dl>
      <h3 class="hv-subhead">In the room</h3>
      <ul class="hv-amenities">${t.amenities.map((a) => `<li>${icon('check', 15)}<span>${escapeHtml(a)}</span></li>`).join('')}</ul>
      <p class="hv-concept-note">${icon('info', 15)}<span>Concept room. Rates are illustrative and no real reservation can be made.</span></p>
      <div class="hv-drawer__actions">
        <button class="hv-btn hv-btn--primary" data-goto="${escapeHtml(room.id)}">Take me there ${icon('arrow', 16)}</button>
        <button class="hv-btn hv-btn--ghost" data-book="${escapeHtml(room.type)}">Request this room</button>
      </div>`;
  }
  const f = FACILITIES[hs.info];
  if (!f) return '';
  const dest = DESTINATIONS.find((d) => d.id === hs.info);
  const facts = (f.facts || []).map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
  const menu = f.menu ? `
      <h3 class="hv-subhead">A taste of the menu</h3>
      <ul class="hv-menu">${f.menu.map(([name, desc, price]) => `<li><div><strong>${escapeHtml(name)}</strong><span>${escapeHtml(desc)}</span></div><em>${escapeHtml(price)}</em></li>`).join('')}</ul>
      <p class="hv-menu__note">Sample dishes and prices are illustrative.</p>` : '';
  const amenities = (f.amenities || []).length ? `
      <h3 class="hv-subhead">Highlights</h3>
      <ul class="hv-amenities">${f.amenities.map((a) => `<li>${icon('check', 15)}<span>${escapeHtml(a)}</span></li>`).join('')}</ul>` : '';
  return `
      <button class="hv-x hv-drawer__close" data-drawer-close aria-label="Close details">${icon('close', 20)}</button>
      <p class="hv-eyebrow">${icon(dest ? dest.icon : 'info', 15)} ${escapeHtml(f.kicker)}</p>
      <h2 class="hv-drawer__title">${escapeHtml(f.title)}</h2>
      <p class="hv-drawer__text">${escapeHtml(f.text)}</p>
      <dl class="hv-facts">${facts}</dl>
      ${menu}${amenities}
      <p class="hv-concept-note">${icon('info', 15)}<span>Concept venue · opening hours and offerings are illustrative.</span></p>
      <div class="hv-drawer__actions">
        ${dest ? `<button class="hv-btn hv-btn--primary" data-goto="${escapeHtml(dest.id)}">Take me there ${icon('arrow', 16)}</button>` : ''}
        <button class="hv-btn hv-btn--ghost" data-book="">Request a stay</button>
      </div>`;
}

export function renderNav() {
  const groups = [];
  for (const d of DESTINATIONS) {
    let g = groups.find((x) => x.name === d.group);
    if (!g) { g = { name: d.group, items: [] }; groups.push(g); }
    g.items.push(d);
  }
  return groups.map((g) => `
    <section class="hv-nav__group">
      <h3>${escapeHtml(g.name)}</h3>
      <ul>
        ${g.items.map((d) => `<li><button class="hv-nav__item" data-travel="${escapeHtml(d.id)}">
          <span class="hv-nav__icon">${icon(d.icon, 18)}</span>
          <span class="hv-nav__copy"><strong>${escapeHtml(d.label)}</strong><small>${escapeHtml(d.blurb)}</small></span>
          <span class="hv-nav__go">${icon('arrow', 15)}</span>
        </button></li>`).join('')}
      </ul>
    </section>`).join('');
}

export function renderRoomTypeOptions() {
  return Object.entries(ROOM_TYPES).map(([key, t]) =>
    `<option value="${key}">${escapeHtml(t.name)} · from ${money(t.rate)} / night</option>`).join('');
}

function defaultDates() {
  const a = new Date();
  a.setDate(a.getDate() + 21);
  const b = new Date(a);
  b.setDate(a.getDate() + 4);
  return { arrival: isoDate(a), departure: isoDate(b) };
}

export function renderBookingForm(presetType) {
  const { arrival, departure } = defaultDates();
  const today = isoDate(new Date());
  return `
    <p class="hv-eyebrow">${icon('calendar', 15)} Reservations · concept request</p>
    <h2 id="booking-title" class="hv-modal__title">Request a stay</h2>
    <p class="hv-modal__lead">Tell us how you would like to spend your days at the cove. <strong>Aurelia Cove is a fictional concept resort</strong> — this form does not make a real reservation or send your details to a hotel.</p>
    <form id="booking-form" novalidate>
      <div class="hv-form-grid">
        <label class="hv-field hv-field--wide"><span>Room</span>
          <select name="roomType" aria-label="Room type">${renderRoomTypeOptions()}</select>
        </label>
        <label class="hv-field"><span>Arrival</span><input type="date" name="arrival" value="${arrival}" min="${today}" required></label>
        <label class="hv-field"><span>Departure</span><input type="date" name="departure" value="${departure}" min="${today}" required></label>
        <label class="hv-field"><span>Adults</span>
          <select name="adults">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === 2 ? 'selected' : ''}>${n}</option>`).join('')}</select>
        </label>
        <label class="hv-field"><span>Children</span>
          <select name="children">${[0, 1, 2, 3].map((n) => `<option value="${n}">${n}</option>`).join('')}</select>
        </label>
        <label class="hv-field"><span>Full name</span><input type="text" name="name" autocomplete="name" placeholder="Your name" required></label>
        <label class="hv-field"><span>Email</span><input type="email" name="email" autocomplete="email" placeholder="you@example.com" required></label>
        <label class="hv-field hv-field--wide"><span>Anything we should know? <em>optional</em></span>
          <textarea name="notes" rows="2" placeholder="A celebration, dietary needs, a quiet room…"></textarea>
        </label>
      </div>
      <div class="hv-estimate" id="bk-estimate" aria-live="polite"></div>
      <p class="hv-error" id="bk-error" role="alert" hidden></p>
      <div class="hv-modal__actions">
        <button type="button" class="hv-btn hv-btn--ghost" data-booking-close>Cancel</button>
        <button type="submit" class="hv-btn hv-btn--primary">Review concept request ${icon('arrow', 16)}</button>
      </div>
    </form>`;
}

export function bookingEstimate(data) {
  const nights = nightsBetween(data.arrival, data.departure);
  const t = ROOM_TYPES[data.roomType] || ROOM_TYPES.standard;
  const total = nights > 0 ? nights * t.rate : 0;
  return { nights, t, total };
}

export function estimateLine(data) {
  const { nights, t, total } = bookingEstimate(data);
  if (nights <= 0) return 'Choose an arrival and departure date to see an illustrative estimate.';
  const guests = `${data.adults} adult${String(data.adults) !== '1' ? 's' : ''}${Number(data.children) ? ` · ${data.children} child${String(data.children) !== '1' ? 'ren' : ''}` : ''}`;
  return `<div><span><strong>${nights} night${nights === 1 ? '' : 's'}</strong> · ${escapeHtml(t.name)} · ${escapeHtml(guests)}</span><span>Illustrative total <strong>${money(total)}</strong></span></div>
    <small>Estimated at ${money(t.rate)} per night. Illustrative only — not a quotation or a real offer.</small>`;
}

export function summaryLines(data) {
  const { nights, t, total } = bookingEstimate(data);
  const dates = `${prettyDate(data.arrival)} → ${prettyDate(data.departure)}`;
  const guests = `${data.adults} adult${String(data.adults) !== '1' ? 's' : ''}${Number(data.children) ? `, ${data.children} child${String(data.children) !== '1' ? 'ren' : ''}` : ''}`;
  return [
    ['Room', `${t.name} (concept)`],
    ['Dates', `${dates} · ${nights} night${nights === 1 ? '' : 's'}`],
    ['Guests', guests],
    ['Estimated total', `${money(total)} (illustrative)`],
    ['Requested by', `${data.name} · ${data.email}`],
    ['Notes', data.notes ? data.notes : '—'],
  ];
}

export function renderBookingConceptResult(data) {
  const rows = summaryLines(data).map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
  const mail = BOOKING_EMAIL
    ? `<a class="hv-btn hv-btn--ghost" href="mailto:${encodeURIComponent(BOOKING_EMAIL)}?subject=${encodeURIComponent('Concept stay request — ' + (ROOM_TYPES[data.roomType]?.name || 'Aurelia Cove'))}&body=${encodeURIComponent(bookingSummaryText(data))}">Open in email ${icon('arrow', 15)}</a>` : '';
  return `
    <p class="hv-eyebrow">${icon('info', 15)} Concept request · nothing was sent</p>
    <h2 id="booking-title" class="hv-modal__title">Your cove escape, sketched.</h2>
    <p class="hv-modal__lead">This is where a live confirmation would appear. Aurelia Cove is a fictional concept property, so <strong>nothing has been sent or reserved</strong> — the details below are only a summary you can keep, copy or share.</p>
    <dl class="hv-facts hv-facts--booking">${rows}</dl>
    <p class="hv-concept-note">${icon('info', 15)}<span>No booking engine is connected. In a live deployment this form posts to the endpoint set in <code>src/hotel/config.js</code>.</span></p>
    <div class="hv-modal__actions hv-modal__actions--wrap">
      <button class="hv-btn hv-btn--primary" data-booking-action="copy">${icon('check', 16)} Copy summary</button>
      ${mail}
      <button class="hv-btn hv-btn--ghost" data-booking-action="again">Plan another stay</button>
      <button class="hv-btn hv-btn--ghost" data-booking-close>Close</button>
    </div>`;
}

export function renderBookingSentResult(data, reference) {
  const rows = summaryLines(data).map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
  return `
    <p class="hv-eyebrow">${icon('check', 15)} Request received</p>
    <h2 id="booking-title" class="hv-modal__title">Thank you, ${escapeHtml(data.name.split(' ')[0])}.</h2>
    <p class="hv-modal__lead">Your request was sent to the booking engine${reference ? ` (reference <strong>${escapeHtml(reference)}</strong>)` : ''}. This is a concept demonstration property, so treat the response as illustrative.</p>
    <dl class="hv-facts hv-facts--booking">${rows}</dl>
    <div class="hv-modal__actions">
      <button class="hv-btn hv-btn--primary" data-booking-close>Done</button>
    </div>`;
}

export function bookingSummaryText(data) {
  const r = bookingEstimate(data);
  return [
    'Aurelia Cove — concept stay request (not a real reservation)',
    ...summaryLines(data).map(([k, v]) => `${k}: ${v}`),
    `Estimated at ${money(r.t.rate)} per night, illustrative only.`,
  ].join('\n');
}

/* ------------------------------ Lite story ------------------------------ */

const LITE_CARDS = [
  { img: 'lobby.webp', title: 'The lobby', text: 'A seven-metre teak roof, hand-placed rattan pendants and a sightline straight through to the pool.', tag: 'Lobby' },
  { img: 'pool.webp', title: 'The Cove Pool', text: 'Fifteen metres of still water held between the lobby, Salt & Palm and a wall of tropical planting.', tag: 'Courtyard' },
  { img: 'suite.webp', title: 'Suite Azure', text: 'A corner living room, a bed dressed in washed linen and sliding walls that disappear into the garden.', tag: 'Suite · 149 m²' },
  { img: 'aerial.webp', title: 'Salt & Palm', text: 'Coastal Philippine cooking over coconut charcoal, open to the pool and built for long lunches.', tag: 'Restaurant' },
];

export function renderLite(reason) {
  const unavailable = reason === 'unavailable';
  const error = reason === 'error';
  const notice = unavailable
    ? 'Your browser or device could not start WebGL 2, so the interactive 3D walkthrough is unavailable. Here is the story of the cove instead.'
    : error
      ? 'The 3D walkthrough hit an unexpected problem while starting. Here is the story of the cove instead — you can try the 3D tour again below.'
      : 'You are viewing the lightweight story version of the tour. The full first-person walkthrough is one tap away on a WebGL 2 capable device.';
  const facilities = Object.values(FACILITIES).map((f) => `
      <article class="hv-lite-card">
        <p class="hv-eyebrow">${escapeHtml(f.kicker)}</p>
        <h3>${escapeHtml(f.title)}</h3>
        <p>${escapeHtml(f.text)}</p>
        <dl class="hv-facts">${(f.facts || []).map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}</dl>
      </article>`).join('');
  const rooms = ROOMS.map((r) => {
    const t = ROOM_TYPES[r.type];
    return `<li><strong>${escapeHtml(r.name)}</strong><span>${escapeHtml(r.facts.size)} m² · ${escapeHtml(r.facts.view)}</span><em>from ${money(t.rate)}</em></li>`;
  }).join('');
  return `
    <div class="hv-lite__inner">
      <header class="hv-lite__top">
        <a class="hv-lite__back" href="index.html">${icon('back', 16)} Lumina</a>
        <span class="hv-pill hv-pill--concept">Concept property</span>
      </header>
      <div class="hv-lite__hero">
        <p class="hv-eyebrow">Aurelia Cove · Palawan, Philippines</p>
        <h1>${escapeHtml(BRAND.tagline)}</h1>
        <p class="hv-lite__lead">A fictional concept resort, imagined and built in WebGL by Lumina. Thirty-eight keys around a single swimming pool, a lobby that opens to the sky and a restaurant that spills onto the deck.</p>
        <div class="hv-lite__notice" role="status">${icon(unavailable || error ? 'info' : 'info', 18)}<span>${escapeHtml(notice)}</span></div>
        <div class="hv-lite__actions">
          ${unavailable ? '' : `<a class="hv-btn hv-btn--primary" href="hotel.html">${icon('play', 16)} Open the 3D walkthrough</a>`}
          <button class="hv-btn hv-btn--ghost" data-lite-book>Request a stay ${icon('arrow', 16)}</button>
        </div>
      </div>
      <div class="hv-lite__gallery">
        ${LITE_CARDS.map((c) => `<figure class="hv-lite-photo"><img src="assets/hotel/${c.img}" alt="${escapeHtml(c.title)} — concept visual for Aurelia Cove" width="640" height="420" loading="lazy" /><figcaption><span>${escapeHtml(c.tag)}</span><strong>${escapeHtml(c.title)}</strong><p>${escapeHtml(c.text)}</p></figcaption></figure>`).join('')}
      </div>
      <section class="hv-lite__section">
        <div class="hv-lite__section-head"><p class="hv-eyebrow">The resort</p><h2>Five places to lose an afternoon.</h2></div>
        <div class="hv-lite__cards">${facilities}</div>
      </section>
      <section class="hv-lite__section">
        <div class="hv-lite__section-head"><p class="hv-eyebrow">Rooms & suites</p><h2>Ten keys in the 3D model, thirty-eight in the story.</h2></div>
        <ul class="hv-lite__rooms">${rooms}</ul>
        <p class="hv-concept-note">${icon('info', 15)}<span>${escapeHtml(BRAND.conceptNote)}</span></p>
      </section>
      <footer class="hv-lite__footer">
        <p>${escapeHtml(BRAND.name)} is a fictional concept property, designed and built as a WebGL demonstration by <a href="index.html">Lumina</a>.</p>
        <button class="hv-btn hv-btn--primary" data-lite-book>Request a stay ${icon('arrow', 16)}</button>
      </footer>
    </div>`;
}
