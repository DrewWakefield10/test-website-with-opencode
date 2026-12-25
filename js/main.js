/* Lumina — core motion engine.
   Motion-director contract: one clock per effect, reduced-motion first,
   semantic content independent of rendering, all pointer work coalesced per frame.
*/

(function () {
  'use strict';

  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = matchMedia('(pointer: fine)');
  const SUPPORTS_WAAPI = typeof Element.prototype.animate === 'function';
  const isReduced = () => REDUCE.matches;

  const raf = (fn) => requestAnimationFrame(fn);
  const caf = (id) => cancelAnimationFrame(id);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  /* ----------------------------------------------------------------
      Kinetic type v2 — grapheme-masked hero title
      Each .kinetic-word is split into .kw-mask > .kw-char and revealed
      left-to-right with per-character stagger; the whole title settles
      from light to heavy on a variable display face.
  ------------------------------------------------------------------ */
  function initKineticType() {
    const title = document.querySelector('.hero-title');
    const words = Array.from(document.querySelectorAll('.kinetic-word'));
    if (!title || !words.length) return;

    const rampStops = [
      [255, 226, 122],
      [255, 210, 60],
      [240, 140, 26]
    ];
    const rampColor = (t) => {
      const scaled = Math.max(0, Math.min(1, t)) * (rampStops.length - 1);
      const i = Math.min(rampStops.length - 2, Math.floor(scaled));
      const f = scaled - i;
      const a = rampStops[i];
      const b = rampStops[i + 1];
      return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)}, ${Math.round(a[1] + (b[1] - a[1]) * f)}, ${Math.round(a[2] + (b[2] - a[2]) * f)})`;
    };

    const allChars = words.map((word) => {
      const text = word.textContent;
      const gradient = word.classList.contains('lh-title__grad');
      word.textContent = '';
      const chars = [];
      let ci = 0;
      for (const ch of text) {
        const mask = document.createElement('span');
        mask.className = 'kw-mask';
        const span = document.createElement('span');
        span.className = 'kw-char';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        if (gradient) span.style.color = rampColor(ci / Math.max(1, text.length - 1));
        ci += 1;
        mask.appendChild(span);
        word.appendChild(mask);
        chars.push(span);
      }
      return chars;
    });

    const chars = allChars.flat();
    if (!chars.length) return;

    if (isReduced() || !SUPPORTS_WAAPI) {
      chars.forEach((c) => (c.style.transform = 'none'));
      title.style.fontVariationSettings = '"wght" 600';
      title.style.letterSpacing = '-0.045em';
      return;
    }

    // The curtain begins lifting around 260ms and the title enters just after it,
    // so the first readable line is never hidden behind the wipe.
    const startWord = 440;
    const stepWord = 84;
    const baseStepChar = 31;
    const charsPerWord = words.length ? chars.length / words.length : 0;

    // Organic stagger: tiny deterministic ripple instead of a mechanical metronome.
    const charJitter = (ci) => baseStepChar + ((ci * 7) % 5 - 2) * 2.4;

    words.forEach((word, wi) => {
      const own = allChars[wi];
      own.forEach((char, ci) => {
        char.animate(
          [
            { transform: 'translateY(118%) rotate(3deg)', opacity: 0.15 },
            { transform: 'translateY(0) rotate(0deg)', opacity: 1 }
          ],
          {
            duration: 1080,
            easing: 'cubic-bezier(0.16, 0.84, 0.24, 1)',
            fill: 'backwards',
            delay: startWord + wi * stepWord + charJitter(ci)
          }
        );
      });
    });

    // Weight settles from airy 340 to confident 560. fill:'backwards' hands the
    // final style back to CSS so scroll-exit can drive font-variation inline.
    const weightDelay = startWord + 260;
    title.animate(
      [
        { fontVariationSettings: '"wght" 320', letterSpacing: '-0.02em' },
        { fontVariationSettings: '"wght" 600', letterSpacing: '-0.045em' }
      ],
      { duration: 1350, delay: Math.max(0, weightDelay), easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' }
    );
  }

  /* ----------------------------------------------------------------
      Scramble decode — [data-scramble]
      Resting state: target text. Trigger: page load. Settles in ~900ms.
  ------------------------------------------------------------------ */
  function initScramble() {
    const el = document.querySelector('[data-scramble]');
    if (!el) return;
    const target = el.dataset.text || el.textContent;
    if (isReduced()) {
      el.textContent = target;
      return;
    }
    const glyphs = '◆◇·—/\\|<>*+≡∆01';
    let startedAt = 0;
    const delay = 520;
    const decode = 760; // ms — wall-clock based so slow frames never stretch the decode
    function tick(now) {
      if (!startedAt) startedAt = now;
      const elapsed = now - startedAt;
      if (elapsed < delay) {
        el.textContent = glyphs.repeat(2).slice(0, target.length);
        raf(tick);
        return;
      }
      const t = clamp((elapsed - delay) / decode, 0, 1);
      if (t >= 1) {
        el.textContent = target;
        return;
      }
      const resolved = Math.floor(easeOutCubic(t) * target.length);
      const step = Math.floor(elapsed / 46); // glyph shuffle cadence independent of frame rate
      let out = '';
      for (let i = 0; i < target.length; i += 1) {
        const ch = target[i];
        if (ch === ' ' || i < resolved) {
          out += ch;
        } else {
          out += glyphs[(i * 7 + step * 5) % glyphs.length];
        }
      }
      el.textContent = out;
      raf(tick);
    }
    raf(tick);
  }

  /* ----------------------------------------------------------------
      Scroll reveals — [data-animate]
      IntersectionObserver adds .is-in; CSS owns the keyframes + delay.
  ------------------------------------------------------------------ */
  function initScrollReveals() {
    const els = Array.from(document.querySelectorAll('[data-animate]'));
    if (!els.length) return;
    if (isReduced() || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -64px 0px' }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ----------------------------------------------------------------
      Unified pointer clock — dot, glow, parallax, progress
      One pointermove handler, one rAF clock for all pointer-driven
      transforms; scroll progress + parallax share the same clock.
  ------------------------------------------------------------------ */
  function initGlobalClock() {
    const dot = document.querySelector('.cursor-dot');
    const glow = document.querySelector('.cursor-glow');
    const progress = document.querySelector('.scroll-progress span');
    const layers = Array.from(document.querySelectorAll('[data-parallax]'));

    const showCursors = FINE.matches && !isReduced();
    let px = innerWidth / 2;
    let py = innerHeight * 0.4;
    let dotX = px;
    let dotY = py;
    let glowX = px;
    let glowY = py;
    let lastY = 0;
    let ticking = false;
    let scrollUntil = 0;
    let now = 0;

    function tick() {
      ticking = false;
      now = performance.now();

      if (showCursors && dot && glow) {
        dotX = lerp(dotX, px, 0.65);
        dotY = lerp(dotY, py, 0.65);
        glowX = lerp(glowX, px, 0.07);
        glowY = lerp(glowY, py, 0.07);
        dot.style.transform = `translate(${dotX - 3}px, ${dotY - 3}px)`;
        glow.style.transform = `translate(${glowX - 240}px, ${glowY - 240}px)`;
      }

      const y = lastY;
      if (progress) {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        progress.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
      }

      for (const layer of layers) {
        if (isReduced()) {
          layer.style.transform = 'none';
          continue;
        }
        const speed = parseFloat(layer.dataset.parallax || '0');
        layer.style.transform = `translate3d(0, ${y * -speed}px, 0)`;
      }

      const pointerSettled =
        Math.abs(dotX - px) < 0.1 && Math.abs(dotY - py) < 0.1 && Math.abs(glowX - px) < 0.1 && Math.abs(glowY - py) < 0.1;
      if (!pointerSettled || now < scrollUntil) {
        ticking = true;
        raf(tick);
      }
    }

    function schedule() {
      if (!ticking) {
        ticking = true;
        raf(tick);
      }
    }

    function onPointer(ev) {
      px = ev.clientX;
      py = ev.clientY;
      if (showCursors && dot && glow) {
        // Stay hidden until the first real pointer movement so a stray gold dot
        // never floats in the middle of the layout for keyboard/touch users.
        dot.style.opacity = '1';
        glow.style.opacity = '1';
        schedule();
      }
    }

    function onScroll() {
      lastY = window.scrollY;
      scrollUntil = performance.now() + 260;
      schedule();
    }

    if (showCursors && dot && glow) {
      dot.style.opacity = '0';
      glow.style.opacity = '0';
      window.addEventListener('pointermove', onPointer, { passive: true });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    REDUCE.addEventListener('change', () => {
      if (isReduced() && dot && glow) {
        dot.style.opacity = '0';
        glow.style.opacity = '0';
      }
    });
  }

  /* ----------------------------------------------------------------
      Magnetic buttons — [data-magnetic]
      Fine pointer only; attraction with falloff, springs back on leave.
      Also feeds --mx/--my for the radial highlight on .btn-primary.
  ------------------------------------------------------------------ */
  function initMagnetic() {
    const buttons = Array.from(document.querySelectorAll('[data-magnetic]')).filter(
      (btn) => !btn.hasAttribute('data-hold-confirm')
    );
    if (!buttons.length || !FINE.matches || isReduced()) return;

    buttons.forEach((btn) => {
      let tx = 0;
      let ty = 0;
      let bx = 0;
      let by = 0;
      let rafId = null;
      let active = false;

      function loop() {
        rafId = null;
        bx = lerp(bx, tx, 0.22);
        by = lerp(by, ty, 0.22);
        const settled = Math.abs(bx - tx) < 0.05 && Math.abs(by - ty) < 0.05;
        if (settled) {
          bx = tx;
          by = ty;
        }
        if (Math.abs(bx) < 0.02 && Math.abs(by) < 0.02) {
          btn.style.transform = '';
        } else {
          btn.style.transform = `translate(${bx.toFixed(2)}px, ${by.toFixed(2)}px)`;
        }
        if (!settled) rafId = raf(loop);
      }

      function kick() {
        if (!rafId) rafId = raf(loop);
      }

      const onMove = (ev) => {
        if (ev.pointerType && ev.pointerType !== 'mouse') return;
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2 - bx;
        const cy = rect.top + rect.height / 2 - by;
        const dx = ev.clientX - cx;
        const dy = ev.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const radius = 130;
        if (dist <= radius) {
          active = true;
          const strength = 1 - dist / radius;
          tx = dx * strength * 0.32;
          ty = dy * strength * 0.32;
        } else if (active) {
          active = false;
          tx = 0;
          ty = 0;
        }
        btn.style.setProperty('--mx', `${((ev.clientX - rect.left) / rect.width) * 100}%`);
        btn.style.setProperty('--my', `${((ev.clientY - rect.top) / rect.height) * 100}%`);
        kick();
      };

      const onLeave = () => {
        active = false;
        tx = 0;
        ty = 0;
        kick();
      };

      btn.addEventListener('pointermove', onMove, { passive: true });
      btn.addEventListener('pointerleave', onLeave);
    });
  }

  /* ----------------------------------------------------------------
      Header — hide on scroll down, reveal on scroll up, active section
  ------------------------------------------------------------------ */
  function initHeader() {
    const header = document.querySelector('[data-header]');
    if (!header) return;
    let last = 0;

    function onScroll() {
      const y = window.scrollY;
      if (header.classList.contains('is-menu-open')) {
        last = y;
        return;
      }
      if (y > 140 && y > last + 4) {
        header.classList.add('is-hidden');
      } else if (y < last - 4 || y <= 40) {
        header.classList.remove('is-hidden');
      }
      last = y;
    }

    window.addEventListener('scroll', onScroll, { passive: true });

    const links = Array.from(document.querySelectorAll('[data-nav]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    const sections = links
      .map((l) => document.querySelector(l.getAttribute('href')))
      .filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((l) =>
            l.classList.toggle('is-active', l.getAttribute('href') === `#${entry.target.id}`)
          );
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach((s) => io.observe(s));
  }

  /* ----------------------------------------------------------------
      Mobile menu
  ------------------------------------------------------------------ */
  function setMenuLock(open) {
    const root = document.documentElement;
    if (open && !root.classList.contains('menu-open')) {
      // Measure the real scrollbar before overflow:hidden removes it. Zero on
      // overlay-scrollbar platforms (touch / headless), ~15px on classic ones;
      // CSS uses the variable to keep layout width unchanged while locked.
      root.style.setProperty('--menu-sbw', `${Math.max(0, window.innerWidth - root.clientWidth)}px`);
    }
    document.body.classList.toggle('menu-open', open);
    root.classList.toggle('menu-open', open);
    if (!open) root.style.removeProperty('--menu-sbw');
  }

  function initMenu() {
    const header = document.querySelector('[data-header]');
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.nav-links');
    if (!header || !toggle || !nav) return;

    function close() {
      header.classList.remove('is-menu-open');
      toggle.setAttribute('aria-expanded', 'false');
      setMenuLock(false);
    }

    toggle.addEventListener('click', () => {
      const willOpen = !header.classList.contains('is-menu-open');
      if (willOpen) {
        const r = toggle.getBoundingClientRect();
        nav.style.setProperty('--ox', `${r.left + r.width / 2}px`);
        nav.style.setProperty('--oy', `${r.top + r.height / 2}px`);
      }
      header.classList.toggle('is-menu-open', willOpen);
      toggle.setAttribute('aria-expanded', String(willOpen));
      setMenuLock(willOpen);
    });

    nav.addEventListener('click', (ev) => {
      const link = ev.target.closest('a.nav-link');
      if (!link) return;
      // Mobile overlay: close the menu; the browser follows the anchor.
      if (header.classList.contains('is-menu-open') && window.innerWidth <= 1024) close();
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      if (!header.classList.contains('is-menu-open')) return;
      close();
      toggle.focus();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1024) close();
    }, { passive: true });
  }

  /* ----------------------------------------------------------------
      Origin-aware menu — the overlay grows from the clicked trigger.
      · Mobile: the hamburger overlay opens from the toggle's centre.
      · Desktop: clicking a nav link grows the menu overlay from that
        link's centre, then navigates to the section.
  ------------------------------------------------------------------ */
  function initOriginNav() {
    const header = document.querySelector('[data-header]');
    const nav = document.querySelector('.nav-links');
    if (!header || !nav) return;

    // Desktop reveal runs 860ms (horizontal sweep, then vertical opening);
    // hold the overlay a beat longer so the whole motion is seen before the
    // page scrolls to the section.
    const NAV_DELAY = 1000;
    let closeTimer = null;
    let lastTrigger = null;

    function closeOrigin(restoreFocus) {
      const wasOpen = header.classList.contains('is-origin-open');
      header.classList.remove('is-origin-open');
      setMenuLock(false);
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      if (restoreFocus && wasOpen && lastTrigger && document.contains(lastTrigger)) {
        lastTrigger.focus({ preventScroll: true });
      }
      lastTrigger = null;
    }

    function navigateTo(href) {
      if (!href) return;
      if (href.charAt(0) === '#') {
        const target = document.querySelector(href);
        if (!target) return;
        if (history.pushState) history.pushState(null, '', href);
        target.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
      } else {
        location.href = href;
      }
    }

    function openOrigin(ox, oy, href) {
      nav.style.setProperty('--ox', `${ox}px`);
      nav.style.setProperty('--oy', `${oy}px`);
      header.classList.add('is-origin-open');
      setMenuLock(true);
      closeTimer = setTimeout(() => {
        closeTimer = null;
        header.classList.remove('is-origin-open');
        setMenuLock(false);
        lastTrigger = null;
        navigateTo(href);
      }, isReduced() ? 0 : NAV_DELAY);
    }

    nav.addEventListener('click', (ev) => {
      const link = ev.target.closest('a.nav-link');
      if (!link) return;
      const href = link.getAttribute('href') || '';

      // Link clicked inside the already-open overlay: close + navigate now.
      if (header.classList.contains('is-origin-open')) {
        ev.preventDefault();
        closeOrigin();
        navigateTo(href);
        return;
      }

      // Mobile overlay links follow their anchor (initMenu closes the menu).
      if (window.innerWidth <= 1024) return;
      // Modified clicks (new tab/window) and keyboard / assistive activation
      // navigate directly.
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
      if (ev.detail === 0 || isReduced()) return;

      ev.preventDefault();
      const rect = link.getBoundingClientRect();
      lastTrigger = link;
      openOrigin(rect.left + rect.width / 2, rect.top + rect.height / 2, href);
    });

    // Clicking the overlay backdrop (not a link) dismisses the menu.
    nav.addEventListener('click', (ev) => {
      if (!header.classList.contains('is-origin-open')) return;
      if (ev.target.closest('a.nav-link')) return;
      closeOrigin(true);
    });

    // During the ~1s reveal the clip-path has not reached the corners yet, so
    // a backdrop press can hit page content underneath. Swallow those
    // pointerdowns so the page never reacts, then dismiss on the click.
    const isHeaderControl = (target) =>
      target.closest('.nav-links, .site-header .brand, .site-header .header-actions');

    document.addEventListener('pointerdown', (ev) => {
      if (!header.classList.contains('is-origin-open')) return;
      if (isHeaderControl(ev.target)) return;
      ev.stopPropagation();
      ev.preventDefault();
    }, true);

    // Capture phase so backdrop clicks dismiss the menu and restore focus
    // before (and instead of) any page element beneath can act on them.
    // Brand / palette trigger float above the overlay: cancel the pending
    // navigation, then let their own action run normally.
    document.addEventListener('click', (ev) => {
      if (!header.classList.contains('is-origin-open')) return;
      if (ev.target.closest('.nav-links')) return;
      if (ev.target.closest('.site-header .brand, .site-header .header-actions')) {
        closeOrigin();
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      closeOrigin(true);
    }, true);

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && header.classList.contains('is-origin-open')) closeOrigin(true);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth <= 1024) closeOrigin();
    }, { passive: true });
  }

  /* ----------------------------------------------------------------
      Hold-to-confirm CTA — [data-hold-confirm]
      Press & hold >= 500ms: the fill completes, the button slides into
      its confirm state and then navigates. Release early: the fill
      drains back and nothing navigates (clicks are cancelled).
  ------------------------------------------------------------------ */
  function initHoldConfirm() {
    const els = Array.from(document.querySelectorAll('[data-hold-confirm]'));
    if (!els.length) return;
    const HOLD_MS = 500;
    const DRAIN_MS = 260;
    const CONFIRM_SETTLE_MS = 420;

    els.forEach((el) => {
      const label = el.querySelector('[data-hold-label]');
      const status = el.querySelector('[data-hold-status]');
      const href = el.getAttribute('href') || '';
      const idleLabel = label ? label.textContent : '';

      let phase = 'idle'; // idle | holding | confirmed | draining
      let holdStart = 0;
      let progress = 0;
      let rafId = null;
      let pointerId = null;
      let navTimer = null;
      let resetTimer = null;

      function setProgress(v) {
        progress = clamp(v, 0, 1);
        el.style.setProperty('--hold', progress.toFixed(3));
      }
      function setLabel(text) {
        if (label) label.textContent = text;
      }
      function setStatus(text) {
        if (status) status.textContent = text;
      }
      function clearRaf() {
        if (rafId) {
          caf(rafId);
          rafId = null;
        }
      }

      function resetButton() {
        phase = 'idle';
        el.classList.remove('is-holding', 'is-confirmed', 'is-draining');
        el.removeAttribute('data-holding');
        setProgress(0);
        setLabel(idleLabel);
        setStatus('');
        pointerId = null;
      }

      function navigate() {
        if (!href) return;
        // If the CTA lives in the mobile overlay menu, fold the menu first.
        const header = document.querySelector('[data-header]');
        if (header && header.classList.contains('is-menu-open')) {
          header.classList.remove('is-menu-open');
          const toggle = document.querySelector('.menu-toggle');
          if (toggle) toggle.setAttribute('aria-expanded', 'false');
          setMenuLock(false);
        }
        if (href.charAt(0) === '#') {
          const target = document.querySelector(href);
          if (!target) return;
          if (history.pushState) history.pushState(null, '', href);
          target.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
        } else {
          location.href = href;
        }
      }

      function confirm() {
        clearRaf();
        phase = 'confirmed';
        setProgress(1);
        el.classList.remove('is-holding', 'is-draining');
        el.classList.add('is-confirmed');
        el.removeAttribute('data-holding');
        setLabel('Opening…');
        setStatus('Confirmed — opening the contact section.');
        navTimer = setTimeout(() => {
          navTimer = null;
          navigate();
        }, isReduced() ? 30 : CONFIRM_SETTLE_MS);
        resetTimer = setTimeout(() => {
          resetTimer = null;
          resetButton();
        }, 1600);
      }

      function tickHold(now) {
        rafId = null;
        if (phase !== 'holding') return;
        const t = (now - holdStart) / HOLD_MS;
        if (t >= 1) {
          confirm();
          return;
        }
        setProgress(t);
        rafId = raf(tickHold);
      }

      function startHold(ev) {
        if (phase === 'holding' || phase === 'confirmed') return;
        if (ev && ev.type === 'pointerdown') {
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          pointerId = ev.pointerId;
        }
        if (resetTimer) {
          clearTimeout(resetTimer);
          resetTimer = null;
        }
        if (navTimer) {
          clearTimeout(navTimer);
          navTimer = null;
        }
        el.classList.remove('is-confirmed', 'is-draining');
        phase = 'holding';
        holdStart = performance.now();
        if (progress > 0) setProgress(0);
        el.classList.add('is-holding');
        el.setAttribute('data-holding', 'true');
        setLabel('Keep holding…');
        setStatus('Keep holding to confirm.');
        clearRaf();
        rafId = raf(tickHold);
      }

      function drain() {
        if (phase !== 'holding') return;
        clearRaf();
        phase = 'draining';
        el.classList.remove('is-holding');
        el.removeAttribute('data-holding');
        el.classList.add('is-draining');
        setLabel(idleLabel);
        setStatus('Released early — cancelled.');
        const from = progress;
        const t0 = performance.now();
        function step(now) {
          rafId = null;
          if (phase !== 'draining') return;
          const k = clamp((now - t0) / DRAIN_MS, 0, 1);
          const eased = 1 - Math.pow(1 - k, 2);
          setProgress(from * (1 - eased));
          if (k < 1) {
            rafId = raf(step);
          } else {
            setProgress(0);
            el.classList.remove('is-draining');
            phase = 'idle';
            setStatus('');
          }
        }
        rafId = raf(step);
      }

      function release() {
        pointerId = null;
        drain();
      }

      el.addEventListener('pointerdown', (ev) => {
        if (phase === 'confirmed') return;
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        ev.preventDefault();
        if (document.activeElement !== el) el.focus({ preventScroll: true });
        startHold(ev);
      });

      el.addEventListener('pointermove', (ev) => {
        if (phase !== 'holding' || pointerId === null || ev.pointerId !== pointerId) return;
        const r = el.getBoundingClientRect();
        const pad = 14;
        if (
          ev.clientX < r.left - pad ||
          ev.clientX > r.right + pad ||
          ev.clientY < r.top - pad ||
          ev.clientY > r.bottom + pad
        ) {
          drain();
        }
      });

      el.addEventListener('pointerleave', () => {
        if (phase === 'holding' && pointerId !== null) drain();
      });

      window.addEventListener('pointerup', (ev) => {
        if (phase !== 'holding' || pointerId === null) return;
        if (ev.pointerId !== pointerId) return;
        release();
      });

      window.addEventListener('pointercancel', () => {
        if (phase === 'holding') release();
      });

      // A plain click must never navigate this CTA: navigation happens only
      // through confirm(). Screen-reader activation (detail 0, idle) keeps
      // the normal link behaviour.
      el.addEventListener('click', (ev) => {
        if (ev.detail === 0 && phase === 'idle') {
          ev.preventDefault();
          navigate();
          return;
        }
        ev.preventDefault();
      });

      // Keyboard hold: Enter / Space >= 500ms confirms, early release cancels.
      el.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
        if (ev.repeat) {
          ev.preventDefault();
          return;
        }
        if (phase === 'holding' || phase === 'confirmed') return;
        ev.preventDefault();
        startHold(ev);
      });

      el.addEventListener('keyup', (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
        if (phase === 'holding') {
          ev.preventDefault();
          release();
        }
      });

      el.addEventListener('blur', () => {
        if (phase === 'holding') release();
      });

      // Losing the window or switching tabs must cancel the hold too — the
      // element itself does not always receive blur (e.g. touch / alt-tab).
      window.addEventListener('blur', () => {
        if (phase === 'holding') release();
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && phase === 'holding') release();
      });

      el.addEventListener('contextmenu', (ev) => ev.preventDefault());
      el.addEventListener('dragstart', (ev) => ev.preventDefault());
    });
  }

  /* ----------------------------------------------------------------
      Reverse magnetic text — words avoid the cursor.
      Wraps each word of section copy in .rm-word (preserving inline
      markup) and repels nearby words away from the pointer.

      Performance model: each block's geometry is measured once when it
      enters a generous viewport margin and cached in document coordinates,
      so the per-frame loop performs ZERO layout reads (no per-frame
      getBoundingClientRect), only visits blocks within FIELD px of the
      pointer, writes transforms only for words that actually move, and
      stops requesting frames as soon as words settle. Fine pointer +
      no reduced motion only.
  ------------------------------------------------------------------ */
  function initReverseMagneticText() {
    if (!FINE.matches || isReduced()) return;

    const SELECTOR = [
      '#expertise-title',
      '#reel-title',
      '.lx-sub',
      '.section-sub',
      '.lx-feature__copy h3',
      '.lx-feature__copy > p:not(.lx-eyebrow)',
      '.lx-numbers__title',
      '.lx-numbers__sub',
      '.studio-lead',
      '.cap-row h3',
      '.lx-note h3',
      '.lx-note p',
      '.process-note',
      '.step p',
      '.quote blockquote',
      '.contact-intro p',
      '.footer-news__copy h4',
      '.footer-news__copy p'
    ].join(', ');

    const blocks = Array.from(document.querySelectorAll(SELECTOR)).filter((el) => {
      if (el.closest('.work-overlay')) return false;
      // Typed reveals split copy into glyph spans and own their motion.
      if (el.closest('[data-text-anim="typed"]')) return false;
      // Split-word typography modules own these headings.
      if (el.hasAttribute('data-typ13') || el.closest('[data-typ13]')) return false;
      if (el.querySelector('.typ13__word, .tw-ch, svg, img, button, input, textarea, select')) return false;
      // Flex/grid children become separate flex items, so per-word spans
      // would stop the copy from wrapping — leave those blocks alone.
      const display = getComputedStyle(el).display;
      if (display === 'flex' || display === 'inline-flex' || display === 'grid' || display === 'inline-grid') return false;
      return (el.textContent || '').trim().length > 1;
    });
    if (!blocks.length) return;

    const RADIUS = 130;
    const RADIUS2 = RADIUS * RADIUS;
    const MAX_PUSH = 22;
    const FIELD = RADIUS + MAX_PUSH; // widest reach of a word's repulsion
    const EDGE = 4;
    const EASE = 0.24;
    const items = [];

    function splitIntoWords(root) {
      const words = [];
      function emitText(text, parent) {
        const parts = text.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            parent.appendChild(document.createTextNode(' '));
            return;
          }
          const span = document.createElement('span');
          span.className = 'rm-word';
          span.textContent = part;
          parent.appendChild(span);
          // tx/ty: live offset, wx/wy: last value written to the DOM,
          // bx/by: base centre in document coordinates (cached).
          words.push({ span, tx: 0, ty: 0, wx: 0, wy: 0, bx: 0, by: 0, halfW: 0, halfH: 0 });
        });
      }
      function walk(node, parent) {
        if (node.nodeType === 3) {
          emitText(node.textContent, parent);
        } else if (node.nodeType === 1) {
          const clone = node.cloneNode(false);
          parent.appendChild(clone);
          Array.from(node.childNodes).forEach((child) => walk(child, clone));
        }
      }
      const source = Array.from(root.childNodes);
      root.textContent = '';
      source.forEach((node) => walk(node, root));
      return words;
    }

    // Any ancestor that clips its overflow bounds where a word may travel;
    // the repulsion is clamped to these boxes and the viewport so a word
    // near an edge is never pushed out of sight.
    function clippingAncestors(el) {
      const clipX = [];
      const clipY = [];
      let node = el.parentElement;
      while (node && node !== document.documentElement) {
        const cs = getComputedStyle(node);
        if (cs.overflowX !== 'visible') clipX.push(node);
        if (cs.overflowY !== 'visible') clipY.push(node);
        node = node.parentElement;
      }
      return { clipX, clipY };
    }

    blocks.forEach((el) => {
      const words = splitIntoWords(el);
      if (!words.length) return;
      const clip = clippingAncestors(el);
      items.push({
        el, words,
        clipX: clip.clipX,
        clipY: clip.clipY,
        l: 0, t: 0, r: 0, b: 0,            // block box (document space)
        clipL: 0, clipR: 0, clipT: 0, clipB: 0,
        inRange: false, measured: false, stale: true, active: false
      });
    });
    if (!items.length) return;

    let pointerX = -1e9; // viewport coordinates of the latest pointer event
    let pointerY = -1e9;
    let pointerInside = false;
    let rafId = null;
    let scrollX = 0;
    let scrollY = 0;

    function readScroll() {
      scrollX = window.scrollX || 0;
      scrollY = window.scrollY || 0;
    }
    readScroll();

    // One layout read per block, only when it enters/leaves range or the
    // layout is known to have changed (resize, fonts, reveal animations).
    function measureItem(item) {
      const r = item.el.getBoundingClientRect();
      item.l = r.left + scrollX;
      item.t = r.top + scrollY;
      item.r = r.right + scrollX;
      item.b = r.bottom + scrollY;
      let clipL = scrollX + EDGE;
      let clipR = scrollX + innerWidth - EDGE;
      let clipT = scrollY + EDGE;
      let clipB = scrollY + innerHeight - EDGE;
      for (const a of item.clipX) {
        const cr = a.getBoundingClientRect();
        clipL = Math.max(clipL, cr.left + scrollX + 2);
        clipR = Math.min(clipR, cr.right + scrollX - 2);
      }
      for (const a of item.clipY) {
        const cr = a.getBoundingClientRect();
        clipT = Math.max(clipT, cr.top + scrollY + 2);
        clipB = Math.min(clipB, cr.bottom + scrollY - 2);
      }
      item.clipL = clipL;
      item.clipR = clipR;
      item.clipT = clipT;
      item.clipB = clipB;
      for (const w of item.words) {
        const wr = w.span.getBoundingClientRect();
        w.halfW = wr.width / 2;
        w.halfH = wr.height / 2;
        // Subtract the live offset: transforms do not move the base layout.
        w.bx = wr.left + w.halfW + scrollX - w.tx;
        w.by = wr.top + w.halfH + scrollY - w.ty;
      }
      item.measured = true;
      item.stale = false;
    }

    function resetItem(item) {
      item.active = false;
      for (const w of item.words) {
        w.tx = 0;
        w.ty = 0;
        w.wx = 0;
        w.wy = 0;
        if (w.span.style.transform) w.span.style.transform = '';
      }
    }

    function nearItem(item, pdx, pdy) {
      return pdx > item.l - FIELD && pdx < item.r + FIELD &&
        pdy > item.t - FIELD && pdy < item.b + FIELD;
    }

    function frame() {
      rafId = null;
      if (isReduced()) {
        items.forEach(resetItem);
        return;
      }
      const pdx = pointerX + scrollX;
      const pdy = pointerY + scrollY;
      let keepGoing = false;

      for (const item of items) {
        if (!item.inRange) continue;
        const near = pointerInside && item.measured && nearItem(item, pdx, pdy);
        if (!near && !item.active) continue;
        if (item.stale) measureItem(item);

        let active = false;
        let animating = false;

        for (const w of item.words) {
          let targetX = 0;
          let targetY = 0;
          if (pointerInside) {
            const dx = w.bx - pdx;
            const dy = w.by - pdy;
            const d2 = dx * dx + dy * dy;
            if (d2 < RADIUS2 && d2 > 1e-6) {
              const dist = Math.sqrt(d2);
              const strength = 1 - dist / RADIUS;
              const push = strength * strength * MAX_PUSH + strength * 3;
              targetX = (dx / dist) * push;
              targetY = (dy / dist) * push;
              // Never push a word past the viewport or a clipping ancestor.
              // Words already at an edge keep sliding inward / sideways.
              if (targetX > 0) targetX = Math.min(targetX, Math.max(0, item.clipR - (w.bx + w.halfW)));
              else if (targetX < 0) targetX = Math.max(targetX, Math.min(0, item.clipL - (w.bx - w.halfW)));
              if (targetY > 0) targetY = Math.min(targetY, Math.max(0, item.clipB - (w.by + w.halfH)));
              else if (targetY < 0) targetY = Math.max(targetY, Math.min(0, item.clipT - (w.by - w.halfH)));
            }
          }
          let nx = w.tx + (targetX - w.tx) * EASE;
          let ny = w.ty + (targetY - w.ty) * EASE;
          if (Math.abs(nx - targetX) < 0.08 && Math.abs(ny - targetY) < 0.08) {
            nx = targetX;
            ny = targetY;
          } else {
            animating = true;
          }
          w.tx = nx;
          w.ty = ny;
          if (nx !== 0 || ny !== 0) {
            active = true;
            // Write only when the on-screen value actually changed (0.005px).
            if (Math.abs(nx - w.wx) > 0.005 || Math.abs(ny - w.wy) > 0.005) {
              w.wx = nx;
              w.wy = ny;
              w.span.style.transform = `translate(${nx.toFixed(2)}px, ${ny.toFixed(2)}px)`;
            }
          } else if (w.wx !== 0 || w.wy !== 0) {
            w.wx = 0;
            w.wy = 0;
            w.span.style.transform = '';
          }
        }
        item.active = active;
        if (animating) keepGoing = true;
      }
      if (keepGoing) rafId = raf(frame);
    }

    function schedule() {
      if (rafId || isReduced()) return;
      // Only request a frame when the pointer is near an in-range block or
      // some words still need to ease back home.
      const pdx = pointerX + scrollX;
      const pdy = pointerY + scrollY;
      for (const item of items) {
        if (item.active) {
          rafId = raf(frame);
          return;
        }
        if (pointerInside && item.inRange && item.measured && nearItem(item, pdx, pdy)) {
          rafId = raf(frame);
          return;
        }
      }
    }

    // Measure blocks as they approach the viewport; release them once far off.
    const byEl = new Map(items.map((item) => [item.el, item]));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        readScroll();
        let touched = false;
        for (const entry of entries) {
          const item = byEl.get(entry.target);
          if (!item) continue;
          if (entry.isIntersecting) {
            item.inRange = true;
            item.stale = true;
            measureItem(item);
            touched = true;
          } else if (item.inRange) {
            item.inRange = false;
            resetItem(item);
          }
        }
        if (touched) schedule();
      }, { rootMargin: '180px 220px' });
      items.forEach((item) => io.observe(item.el));
    } else {
      items.forEach((item) => {
        item.inRange = true;
        measureItem(item);
      });
    }

    // Reveal animations (translate / letter-spacing / scale) settle after the
    // first measure: flag the affected block stale so it is re-measured on
    // its next frame instead of per-frame.
    document.addEventListener('animationend', (ev) => {
      const target = ev.target;
      if (!target || target.nodeType !== 1) return;
      let touched = false;
      for (const item of items) {
        if (!item.inRange) continue;
        if (target === item.el || (target.contains && target.contains(item.el))) {
          item.stale = true;
          touched = true;
        }
      }
      if (touched) schedule();
    }, true);

    window.addEventListener('pointermove', (ev) => {
      if (isReduced()) return;
      if (ev.pointerType && ev.pointerType !== 'mouse' && ev.pointerType !== 'pen') return;
      pointerX = ev.clientX;
      pointerY = ev.clientY;
      pointerInside = true;
      schedule();
    }, { passive: true });

    function leave() {
      if (!pointerInside) return;
      pointerInside = false;
      schedule();
    }

    document.documentElement.addEventListener('pointerleave', leave);
    document.documentElement.addEventListener('mouseleave', leave);

    window.addEventListener('blur', () => {
      pointerInside = false;
      schedule();
    });

    // Scrolling never changes document-space geometry, so only the cached
    // scroll offset is refreshed and the pointer's new doc position re-tested.
    window.addEventListener('scroll', () => {
      readScroll();
      schedule();
    }, { passive: true });

    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      if (resizeRaf) return;
      resizeRaf = raf(() => {
        resizeRaf = 0;
        readScroll();
        items.forEach((item) => {
          if (!item.inRange) return;
          item.stale = true;
          measureItem(item);
        });
        schedule();
      });
    }, { passive: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        readScroll();
        items.forEach((item) => {
          if (!item.inRange) return;
          item.stale = true;
          measureItem(item);
        });
        schedule();
      });
    }

    REDUCE.addEventListener('change', () => {
      if (isReduced()) {
        if (rafId) {
          caf(rafId);
          rafId = null;
        }
        pointerInside = false;
        items.forEach(resetItem);
      }
    });
  }

  /* ----------------------------------------------------------------
      Capabilities — tap/click/keyboard disclosure
      Desktop also reveals on hover/focus via CSS; .is-open keeps a row
      open on touch and keyboard so the copy is never hover-only.
  ------------------------------------------------------------------ */
  function initCapabilities() {
    const rows = Array.from(document.querySelectorAll('.cap-row'));
    if (!rows.length) return;

    function setOpen(row, open) {
      row.classList.toggle('is-open', open);
      row.setAttribute('aria-expanded', String(open));
    }

    rows.forEach((row) => {
      if (!row.hasAttribute('aria-expanded')) {
        setOpen(row, row.classList.contains('is-open'));
      }
      const toggle = () => {
        const next = !row.classList.contains('is-open');
        // Single-open accordion: opening a row folds the others so the list
        // never grows into a wall of stacked copy.
        if (next) rows.forEach((other) => { if (other !== row) setOpen(other, false); });
        setOpen(row, next);
      };
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        ev.preventDefault();
        toggle();
      });
    });
  }

  /* ----------------------------------------------------------------
      Inquiry form — validation + success choreography
  ------------------------------------------------------------------ */
  function initInquiry() {
    const form = document.querySelector('[data-inquiry]');
    if (!form) return;

    // Clear a field's error state as soon as the visitor starts correcting it.
    form.addEventListener('input', (ev) => {
      const field = ev.target.closest ? ev.target.closest('.field') : null;
      if (field && field.classList.contains('is-invalid')) field.classList.remove('is-invalid');
    });

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (form.classList.contains('is-sent')) {
        form.classList.remove('is-sent');
        const label = form.querySelector('.inquiry-label');
        if (label) label.textContent = 'Send inquiry';
      }
      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const msg = String(data.get('message') || '').trim();
      const note = form.querySelector('.inquiry-note');
      const problems = [];
      if (!name) problems.push('name');
      if (!msg) problems.push('message');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) problems.push('email');

      if (problems.length) {
        form.querySelectorAll('.field').forEach((f) => {
          const field = f;
          const input = field.querySelector('input, textarea, select');
          const key = input ? input.name : null;
          field.classList.toggle('is-invalid', problems.includes(key));
        });
        if (note) {
          note.textContent = problems.length === 3
            ? 'Please complete name, email, and a short brief.'
            : `Please complete: ${problems.join(', ')}.`;
        }
        return;
      }

      form.classList.add('is-sent');
      const label = form.querySelector('.inquiry-label');
      if (label) label.textContent = 'Sent';
      if (note && SUPPORTS_WAAPI && !isReduced()) {
        note.textContent = `Thanks, ${name.split(' ')[0] || 'friend'} — this is a motion study with no backend. Email hello@lumina.studio and we'll reply within two working days.`;
        note.animate(
          [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 500, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)', fill: 'both' }
        );
      } else if (note) {
        note.textContent = `Thanks, ${name.split(' ')[0] || 'friend'} — this is a motion study with no backend. Email hello@lumina.studio and we'll reply within two working days.`;
      }
    });
  }

  /* ----------------------------------------------------------------
      Back to top
  ------------------------------------------------------------------ */
  function initBackTop() {
    const btn = document.querySelector('[data-back-top]');
    if (!btn) return;
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' });
    });
  }

  /* ----------------------------------------------------------------
      Text animations — scroll-triggered reveal types
      [data-text-anim="sync-text|wiggle|cinematic-tracking|bounce-in|typed|blurry-reveal|flicker"]
      Reduced motion: animation disabled, copy shown immediately.
  ------------------------------------------------------------------ */
  function initTextAnimations() {
    const els = Array.from(document.querySelectorAll('[data-text-anim]'));
    if (!els.length) return;

    // Each `typed` block is split once into word wrappers (.tw-word, never
    // broken mid-word) and glyph spans (.tw-ch) that pop in one by one, so
    // the copy still wraps naturally and reads as live typing.
    const typed = new Map();
    function prepareTyped(el) {
      if (typed.has(el)) return typed.get(el);
      const chars = [];
      function emitText(text, parent) {
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            parent.appendChild(document.createTextNode(' '));
            return;
          }
          const word = document.createElement('span');
          word.className = 'tw-word';
          Array.from(part).forEach((ch) => {
            const glyph = document.createElement('span');
            glyph.className = 'tw-ch';
            glyph.textContent = ch;
            glyph.style.setProperty('--i', String(chars.length));
            word.appendChild(glyph);
            chars.push(glyph);
          });
          parent.appendChild(word);
        });
      }
      function walk(node, parent) {
        if (node.nodeType === 3) {
          emitText(node.textContent, parent);
        } else if (node.nodeType === 1) {
          const clone = node.cloneNode(false);
          parent.appendChild(clone);
          Array.from(node.childNodes).forEach((child) => walk(child, clone));
        }
      }
      const source = Array.from(el.childNodes);
      el.textContent = '';
      source.forEach((node) => walk(node, el));
      const count = Math.max(1, chars.length);
      const step = Math.min(30, Math.max(11, 1100 / count));
      const total = Math.round(count * step + step);
      el.style.setProperty('--tw-step', `${step.toFixed(1)}ms`);
      const rec = { total };
      typed.set(el, rec);
      return rec;
    }

    // Reduced motion (or no IO): leave copy untouched so it renders as authored.
    if (isReduced() || !('IntersectionObserver' in window)) return;

    els.forEach((el) => {
      if (el.dataset.textAnim === 'typed') {
        prepareTyped(el);
        // Apply the typed box model now so the hidden pre-reveal layout already
        // matches the revealed one (no layout shift when the reveal starts).
        if (!el.classList.contains('ta-typed')) el.classList.add('ta-typed');
      }
    });

    const timers = new Map();
    const hasOwnType = (el) => el.classList.contains(`ta-${el.dataset.textAnim}`);

    function apply(el) {
      const t = el.dataset.textAnim;
      if (!t) return;
      if (!el.classList.contains('ta-on')) {
        if (t !== 'typed' && getComputedStyle(el).display === 'inline') el.classList.add('ta-inline');
        el.classList.add('ta-on');
      }
      if (!hasOwnType(el)) el.classList.add(`ta-${t}`);
      if (t === 'typed') {
        const rec = typed.get(el);
        if (timers.has(el)) clearTimeout(timers.get(el));
        timers.delete(el);
        if (isReduced()) {
          el.classList.remove('is-typing');
          return;
        }
        el.classList.add('is-typing');
        timers.set(el, setTimeout(() => {
          timers.delete(el);
          el.classList.remove('is-typing');
        }, (rec ? rec.total : 800) + 140));
      }
    }

    // Replay a reveal from the start (work-card overlays on hover/focus).
    function restart(el) {
      const t = el.dataset.textAnim;
      if (!t) return;
      if (timers.has(el)) {
        clearTimeout(timers.get(el));
        timers.delete(el);
      }
      el.classList.remove('ta-on', `ta-${t}`, 'is-typing');
      void el.offsetWidth;
      apply(el);
    }

    // Reduced motion or no observer support: show everything, run nothing.
    document.documentElement.classList.add('js-ta');

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        apply(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));

    // Work-card overlay copy only shows on hover/focus: replay its typed +
    // tracking reveals each time the card is entered.
    document.querySelectorAll('.work-card').forEach((card) => {
      const replay = () => {
        card.querySelectorAll('.work-overlay [data-text-anim]').forEach(restart);
      };
      card.addEventListener('pointerenter', replay);
      card.addEventListener('focusin', replay);
    });

    // If the visitor switches reduced motion on mid-session, settle every
    // pending reveal to its final, visible state.
    REDUCE.addEventListener('change', () => {
      if (!isReduced()) return;
      document.documentElement.classList.remove('js-ta');
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      els.forEach((el) => {
        const t = el.dataset.textAnim;
        if (!t) return;
        el.classList.add('ta-on', `ta-${t}`);
        el.classList.remove('is-typing');
      });
    });
  }

  function boot() {
    initKineticType();
    initScramble();
    initScrollReveals();
    initGlobalClock();
    initMagnetic();
    initHoldConfirm();
    initHeader();
    initMenu();
    initOriginNav();
    initCapabilities();
    initInquiry();
    initBackTop();
    initTextAnimations();
    initReverseMagneticText();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
