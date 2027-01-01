import { BOOKING_ENDPOINT, MAX_NIGHTS } from './config.js';
import { $, nightsBetween, isoDate, escapeHtml } from './ui.js';
import {
  renderBookingForm, estimateLine, renderBookingConceptResult, renderBookingSentResult,
  bookingEstimate, bookingSummaryText,
} from './content.js';

/* Reservation modal controller. In concept mode (the default) it validates,
   estimates and summarises a request without sending anything. With a
   BOOKING_ENDPOINT configured it POSTs the same payload as JSON. */
export function createBooking({ onChange = () => {}, toast = () => {} } = {}) {
  const modal = $('#booking');
  const body = $('#booking-body');
  let isOpen = false;
  let lastFocus = null;
  let currentData = null;
  let submitting = false;

  function open(presetType) {
    if (!modal) return;
    lastFocus = document.activeElement;
    currentData = null;
    body.innerHTML = renderBookingForm(presetType);
    const form = body.querySelector('#booking-form');
    if (form) {
      if (presetType) form.elements.roomType.value = presetType;
      updateEstimate();
    }
    modal.hidden = false;
    document.body.classList.add('hv-modal-open');
    isOpen = true;
    onChange(true);
    requestAnimationFrame(() => {
      modal.classList.add('is-open');
      const first = body.querySelector('select, input, button');
      if (first) first.focus({ preventScroll: true });
    });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    submitting = false;
    modal.classList.remove('is-open');
    modal.hidden = true;
    document.body.classList.remove('hv-modal-open');
    onChange(false);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }

  function readForm(form) {
    const fd = new FormData(form);
    return {
      roomType: String(fd.get('roomType') || 'standard'),
      arrival: String(fd.get('arrival') || ''),
      departure: String(fd.get('departure') || ''),
      adults: Number(fd.get('adults') || 2),
      children: Number(fd.get('children') || 0),
      name: String(fd.get('name') || '').trim(),
      email: String(fd.get('email') || '').trim(),
      notes: String(fd.get('notes') || '').trim(),
    };
  }

  function updateEstimate() {
    const form = body.querySelector('#booking-form');
    const box = body.querySelector('#bk-estimate');
    if (!form || !box) return;
    box.innerHTML = estimateLine(readForm(form));
  }

  function showError(msg, fieldName) {
    const err = body.querySelector('#bk-error');
    if (!err) return;
    err.textContent = msg;
    err.hidden = false;
    if (fieldName) {
      const el = body.querySelector(`[name="${fieldName}"]`);
      if (el) el.focus({ preventScroll: false });
    }
  }

  function validate(data) {
    if (!data.arrival || !data.departure) return ['Please choose an arrival and departure date.', 'arrival'];
    const today = isoDate(new Date());
    if (data.arrival < today) return ['Arrival cannot be in the past.', 'arrival'];
    const nights = nightsBetween(data.arrival, data.departure);
    if (nights <= 0) return ['Departure must be at least one day after arrival.', 'departure'];
    if (nights > MAX_NIGHTS) return [`Concept requests are limited to ${MAX_NIGHTS} nights.`, 'departure'];
    if (data.name.length < 2) return ['Please tell us your name.', 'name'];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) return ['Please enter a valid email address.', 'email'];
    const { t } = bookingEstimate(data);
    const maxAdults = data.roomType === 'standard' ? 2 : data.roomType === 'deluxe' ? 3 : 4;
    if (data.adults > maxAdults) return [`${t.name} sleeps up to ${maxAdults} adults. Choose a larger room or fewer adults.`, 'adults'];
    return null;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (submitting) return;
    const form = ev.target;
    const err = body.querySelector('#bk-error');
    if (err) err.hidden = true;
    const data = readForm(form);
    const problem = validate(data);
    if (problem) { showError(problem[0], problem[1]); return; }
    currentData = data;

    if (!BOOKING_ENDPOINT) {
      body.innerHTML = renderBookingConceptResult(data);
      body.scrollTop = 0;
      return;
    }

    submitting = true;
    const btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Sending request…'; }
    try {
      const res = await fetch(BOOKING_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, nights: nightsBetween(data.arrival, data.departure), currency: 'USD', source: 'aurelia-cove-concept-site' }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      let json = null;
      try { json = await res.json(); } catch { /* empty or non-JSON success */ }
      const ref = json && (json.reference || json.id || json.bookingId);
      body.innerHTML = renderBookingSentResult(data, ref);
      body.scrollTop = 0;
    } catch (error) {
      submitting = false;
      if (btn) { btn.disabled = false; btn.textContent = 'Review concept request'; }
      showError('We could not reach the booking engine just now. Nothing was sent — please try again, or configure the endpoint in src/hotel/config.js.');
    }
  }

  async function copySummary() {
    if (!currentData) return;
    const text = bookingSummaryText(currentData);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      ta.remove();
    }
    toast('Concept request summary copied');
  }

  body.addEventListener('input', (ev) => {
    if (ev.target.closest('#booking-form')) updateEstimate();
  });
  body.addEventListener('change', (ev) => {
    if (ev.target.closest('#booking-form')) updateEstimate();
  });
  body.addEventListener('submit', (ev) => {
    if (ev.target.id === 'booking-form') handleSubmit(ev);
  });
  body.addEventListener('click', (ev) => {
    const closeBtn = ev.target.closest('[data-booking-close]');
    if (closeBtn) { close(); return; }
    const action = ev.target.closest('[data-booking-action]');
    if (!action) return;
    if (action.dataset.bookingAction === 'copy') copySummary();
    if (action.dataset.bookingAction === 'again') {
      currentData = null;
      body.innerHTML = renderBookingForm();
      updateEstimate();
      const first = body.querySelector('select, input');
      if (first) first.focus({ preventScroll: true });
    }
  });
  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) close();
  });

  return {
    open, close,
    get isOpen() { return isOpen; },
    get conceptMode() { return !BOOKING_ENDPOINT; },
  };
}
