/* Lumina — polish layer.
   Page-load curtain wipe, hero scroll-exit choreography, footer wordmark
   masked scroll reveal, back-to-top progress ring.
   One shared rAF scroll clock; reads are batched before writes; reduced motion
   is checked live and every inline style is cleared when it engages. */

(function () {
  'use strict';

  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => REDUCE.matches;
  const raf = (fn) => requestAnimationFrame(fn);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);

  /* ----------------------------------------------------------------
      Curtain wipe — .curtain.is-active
      The curtain is display:none by default (no-JS safe). JS activates
      it, then lifts it with a gold hairline riding the leading edge.
      Reduced motion, bfcache restores and non-top starts skip the wipe.
  ------------------------------------------------------------------ */
  function initCurtain() {
    const el = document.querySelector('.curtain');
    if (!el) return;

    const nav = performance.getEntriesByType ? performance.getEntriesByType('navigation') : [];
    const navType = nav.length ? nav[0].type : '';
    const nonPristine = navType === 'back_forward' || scrollY > 0;
    if (isReduced() || nonPristine || typeof el.animate !== 'function') {
      el.remove();
      return;
    }

    el.classList.add('is-active');
    const inner = el.querySelector('.curtain__inner');
    const bar = el.querySelector('.curtain__bar span');

    if (inner) {
      inner.animate(
        [
          { opacity: 0, transform: 'translateY(14px)' },
          { opacity: 1, transform: 'translateY(0)', offset: 0.35 },
          { opacity: 0, transform: 'translateY(-12px)' }
        ],
        { duration: 900, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)', fill: 'both' }
      );
    }
    if (bar) {
      bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: 820,
        delay: 110,
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
        fill: 'both'
      });
    }

    const anim = el.animate(
      [
        { transform: 'translate3d(0, 0, 0)' },
        { transform: 'translate3d(0, -101%, 0)' }
      ],
      { duration: 880, delay: 260, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', fill: 'both' }
    );

    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      el.classList.remove('is-active');
      el.classList.add('is-done');
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    if (anim.finished && typeof anim.finished.then === 'function') {
      anim.finished.then(finish).catch(() => {});
    } else {
      anim.onfinish = finish;
    }
    // Safety net if the tab is throttled mid-wipe.
    setTimeout(finish, 1700);

    REDUCE.addEventListener('change', () => {
      if (isReduced()) {
        try { anim.cancel(); } catch (e) { void e; }
        finish();
      }
    });
  }

  /* ----------------------------------------------------------------
      Shared scroll clock — hero exit, footer wordmark, ring, top progress
  ------------------------------------------------------------------ */
  function initScrollChoreography() {
    const root = document.documentElement;
    const hero = document.querySelector('[data-hero]') || document.getElementById('hero');
    const content = document.querySelector('[data-hero-exit]') || (hero ? hero.querySelector('.hero-content') : null);
    const title = document.querySelector('[data-hero-title]') || (hero ? hero.querySelector('.hero-title') : null);
    const indicator = document.querySelector('[data-hero-scroll]') || (hero ? hero.querySelector('.hero-scroll-indicator') : null);
    const stage = hero ? hero.querySelector('.hero-3d') : null;
    const footerMark = document.querySelector('[data-typ17]');
    const btn = document.querySelector('[data-back-top]');
    const ring = btn ? btn.querySelector('.bt-ring-prog') : null;

    let heroH = 0;
    let footerChars = [];
    let lastHeroP = -1;
    let lastFooterP = -1;
    let lastRingP = -1;
    let heroWritten = false;
    let footerWritten = false;
    let ticking = false;

    function collectFooterChars() {
      footerChars = footerMark ? Array.from(footerMark.querySelectorAll('.typ17__inner')) : [];
    }

    function measure() {
      if (hero) heroH = Math.max(1, hero.offsetHeight);
    }

    function clearHero() {
      if (content) {
        content.style.opacity = '';
        content.style.transform = '';
        content.style.filter = '';
      }
      if (title) {
        title.style.fontVariationSettings = '';
        title.style.letterSpacing = '';
        title.style.transform = '';
      }
      if (indicator) {
        indicator.style.removeProperty('opacity');
        indicator.style.removeProperty('transform');
      }
      if (stage) {
        stage.style.transform = '';
        stage.style.opacity = '';
      }
      lastHeroP = -1;
      heroWritten = false;
    }

    function clearFooter() {
      if (!footerMark) return;
      footerMark.style.clipPath = '';
      footerMark.style.removeProperty('opacity');
      footerChars.forEach((inner) => {
        inner.style.transform = '';
        inner.style.opacity = '';
      });
      lastFooterP = -1;
      footerWritten = false;
    }

    function clearAll() {
      clearHero();
      clearFooter();
      lastRingP = -1;
      if (ring) ring.style.strokeDashoffset = '';
      root.style.removeProperty('--scroll-progress');
    }

    function applyHero(p) {
      if (!content || !hero) return;
      if (p <= 0.001) {
        if (heroWritten) clearHero();
        return;
      }
      if (heroWritten && Math.abs(p - lastHeroP) < 0.0005) return;

      const eased = easeOutQuad(p);
      const fade = clamp(p * 1.25, 0, 1);
      content.style.opacity = (1 - fade).toFixed(3);
      content.style.transform = `translate3d(0, ${(-84 * eased).toFixed(2)}px, 0) scale(${(1 - 0.045 * eased).toFixed(4)})`;
      content.style.filter = p > 0.2 ? `blur(${(p * 3.2).toFixed(2)}px)` : '';

      if (title) {
        // WAAPI entry no longer fills forwards, so these inline values win after the intro.
        title.style.fontVariationSettings = `"wght" ${Math.round(600 - 130 * eased)}`;
        title.style.letterSpacing = `${(-0.05 + 0.03 * eased).toFixed(4)}em`;
        title.style.transform = `translate3d(0, ${(-22 * eased).toFixed(2)}px, 0)`;
      }
      if (indicator) {
        indicator.style.setProperty('opacity', Math.max(0, 0.9 * (1 - p * 3.2)).toFixed(3), 'important');
        indicator.style.setProperty('transform', `translate3d(-50%, ${(24 * eased).toFixed(1)}px, 0)`, 'important');
      }
      if (stage) {
        // Depth parallax: the crystal sinks and dims slower than the copy rises.
        stage.style.transform = `translate3d(0, ${(eased * 104).toFixed(2)}px, 0) scale(${(1 + 0.04 * eased).toFixed(4)})`;
        stage.style.opacity = Math.max(0, 1 - 0.55 * eased).toFixed(3);
      }
      lastHeroP = p;
      heroWritten = true;
    }

    function applyFooter(p) {
      if (!footerMark) return;
      if (p <= 0.001) {
        if (footerWritten) {
          footerMark.style.clipPath = 'inset(-10% 100% -10% 0%)';
          footerMark.style.opacity = '0.4';
          footerChars.forEach((inner) => {
            inner.style.transform = 'translate3d(0, 112%, 0) rotate(5deg)';
            inner.style.opacity = '0';
          });
          footerWritten = true;
        }
        lastFooterP = 0;
        return;
      }
      if (footerWritten && Math.abs(p - lastFooterP) < 0.0005) return;

      const wipe = easeOutCubic(clamp(p / 0.6, 0, 1));
      const clipRight = (1 - wipe) * 100;
      footerMark.style.clipPath = `inset(-10% ${clipRight.toFixed(2)}% -10% 0%)`;
      footerMark.style.opacity = String((0.4 + 0.6 * clamp(p * 1.4, 0, 1)).toFixed(3));

      const count = footerChars.length;
      footerChars.forEach((inner, i) => {
        const start = count > 1 ? (i / count) * 0.46 : 0;
        const local = clamp((p - start) / 0.54, 0, 1);
        const e = easeOutCubic(local);
        inner.style.transform = local >= 1
          ? 'none'
          : `translate3d(0, ${((1 - e) * 112).toFixed(2)}%, 0) rotate(${((1 - e) * 5).toFixed(2)}deg)`;
        inner.style.opacity = local <= 0 ? '0' : String(Math.min(1, local * 3).toFixed(3));
      });
      lastFooterP = p;
      footerWritten = true;
    }

    function tick() {
      ticking = false;

      // ---- Reads (batched) ----
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = Math.max(0, document.documentElement.scrollHeight - vh);
      const footerRect = footerMark ? footerMark.getBoundingClientRect() : null;

      // ---- Writes ----
      const ringP = max > 0 ? clamp(y / max, 0, 1) : 0;
      if (Math.abs(ringP - lastRingP) > 0.0004) {
        lastRingP = ringP;
        root.style.setProperty('--scroll-progress', ringP.toFixed(4));
        if (ring) ring.style.strokeDashoffset = String((100 - ringP * 100).toFixed(2));
      }

      if (isReduced()) {
        lastHeroP = -1;
        lastFooterP = -1;
        return;
      }

      if (hero && content) {
        const heroP = clamp(y / (heroH * 0.78), 0, 1);
        applyHero(heroP);
      }

      if (footerMark && footerRect) {
        const reachedEnd = max > 0 && y >= max - 2;
        const raw = (vh * 0.94 - footerRect.top) / Math.max(1, vh * 0.56);
        const footerP = reachedEnd ? 1 : clamp(raw, 0, 1);
        applyFooter(footerP);
      }
    }

    function schedule() {
      if (!ticking) {
        ticking = true;
        raf(tick);
      }
    }

    function onResize() {
      measure();
      pointerInvalidate();
      schedule();
    }

    function pointerInvalidate() {
      // Kept as a tiny hook for future resize-linked choreography.
    }

    function onReduceChange() {
      if (isReduced()) clearAll();
      else {
        measure();
        schedule();
      }
    }

    collectFooterChars();
    // Typography module may split the wordmark just after this script boots.
    if (!footerChars.length) {
      raf(collectFooterChars);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          collectFooterChars();
          measure();
          schedule();
        }).catch(() => {});
      }
    }
    if (footerMark && !isReduced()) {
      footerMark.style.clipPath = 'inset(-10% 100% -10% 0%)';
      footerMark.style.opacity = '0.4';
      footerWritten = true;
      lastFooterP = 0;
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('load', onResize, { passive: true });
    REDUCE.addEventListener('change', onReduceChange);
    measure();
    schedule();
  }

  function boot() {
    initCurtain();
    initScrollChoreography();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
