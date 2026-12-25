/* Lumina — secondary effects layer.
   Stat counters, 3D tilt, process timeline, quote rotator, command
   palette, local time, ambient particle canvas. Same contract as main.js: one rAF clock per
   effect, reduced-motion first, pointer/scroll work coalesced per frame.
*/

(function () {
  'use strict';

  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = matchMedia('(pointer: fine)');
  const isReduced = () => REDUCE.matches;

  const raf = (fn) => requestAnimationFrame(fn);
  const caf = (id) => cancelAnimationFrame(id);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const tau = Math.PI * 2;

  // While the Jump-To overlay is morphing, the ambient canvases and CSS
  // loops behind it hold still so the staged unfold keeps a steady frame
  // rate even on software-rendered or low-power machines.
  function setAmbientHold(on) {
    document.documentElement.classList.toggle('palette-open', !!on);
    document.dispatchEvent(new CustomEvent('lumina:hold', { detail: { open: !!on } }));
  }

  /* ----------------------------------------------------------------
      Stat counters — [data-counter]
      IntersectionObserver (threshold 0.4) fires a ~1400ms easeOutCubic
      count-up; zero-pad then suffix. Unobserved after running.
      Reduced motion (or no IO): final value set immediately.
  ------------------------------------------------------------------ */
  function initCounters() {
    const els = Array.from(document.querySelectorAll('[data-counter]'));
    if (!els.length) return;

    function render(el, value) {
      let out = String(value);
      const pad = Number(el.dataset.pad);
      if (pad > 1) out = out.padStart(pad, '0');
      out += el.dataset.suffix || '';
      el.textContent = out;
    }

    if (isReduced() || !('IntersectionObserver' in window)) {
      els.forEach((el) => render(el, Number(el.dataset.target || '0')));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          io.unobserve(el);
          const target = Number(el.dataset.target || '0');
          if (isReduced()) {
            render(el, target);
            return;
          }
          const start = performance.now();
          const duration = 1400;
          function tick(now) {
            const t = clamp((now - start) / duration, 0, 1);
            render(el, t >= 1 ? target : Math.round(easeOutCubic(t) * target));
            if (t < 1) raf(tick);
          }
          raf(tick);
        });
      },
      { threshold: 0.15 }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ----------------------------------------------------------------
      3D tilt — [data-tilt] (work cards)
      Fine pointer + no reduced motion only. Pointer offsets normalize
      to [-1, 1] about the card center; rotateX = dy * -8deg,
      rotateY = dx * 8deg, perspective 900px. Per-card rAF loop lerps
      toward the target and settles (<0.05deg); perlin-inspired drift
      added for organic feel when idle.
  ------------------------------------------------------------------ */
  function initTilt() {
    const cards = Array.from(document.querySelectorAll('[data-tilt]'));
    if (!cards.length) return;
    if (!FINE.matches || isReduced()) return;

    cards.forEach((card) => {
      let trX = 0;
      let trY = 0;
      let crX = 0;
      let crY = 0;
      let rafId = null;
      let active = false;

      function loop() {
        crX = lerp(crX, trX, 0.12);
        crY = lerp(crY, trY, 0.12);
        if (Math.abs(crX - trX) < 0.05 && Math.abs(crY - trY) < 0.05) {
          crX = trX;
          crY = trY;
          card.style.transform =
            trX === 0 && trY === 0
              ? 'none'
              : `perspective(900px) rotateX(${crX.toFixed(2)}deg) rotateY(${crY.toFixed(2)}deg)`;
          return;
        }
        card.style.transform = `perspective(900px) rotateX(${crX.toFixed(2)}deg) rotateY(${crY.toFixed(2)}deg)`;
        rafId = raf(loop);
      }

      function kick() {
        if (!rafId) rafId = raf(loop);
      }

      function onMove(ev) {
        if (ev.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        const nx = clamp(((ev.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
        const ny = clamp(((ev.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
        trX = ny * -8;
        trY = nx * 8;
        kick();
      }

      function onLeave() {
        trX = 0;
        trY = 0;
        kick();
      }

      function onReduce() {
        if (REDUCE.matches) {
          if (rafId) {
            caf(rafId);
            rafId = null;
          }
          card.style.transform = 'none';
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerleave', onLeave);
          REDUCE.removeEventListener('change', onReduce);
        }
      }

      card.addEventListener('pointermove', onMove, { passive: true });
      card.addEventListener('pointerleave', onLeave);
      REDUCE.addEventListener('change', onReduce);
    });
  }

  /* ----------------------------------------------------------------
      Process timeline — [data-timeline]
      rAF-throttled scroll: 0% when the steps container top hits 65% of
      viewport height, 100% when its bottom leaves 40%; the fill span
      height tracks it. Each [data-step] gains .is-active once its top
      has passed 55% of viewport height; steps below stay inactive.
      Reduced motion: all active, progress full, no listeners.
  ------------------------------------------------------------------ */
  function initTimeline() {
    const root = document.querySelector('[data-timeline]');
    if (!root) return;
    const progress = root.querySelector('[data-timeline-progress]');
    const steps = Array.from(root.querySelectorAll('[data-step]'));

    if (isReduced()) {
      steps.forEach((s) => s.classList.add('is-active'));
      if (progress) progress.style.height = '100%';
      return;
    }

    function update() {
      const vh = innerHeight;
      if (isReduced()) {
        steps.forEach((s) => s.classList.add('is-active'));
        if (progress) progress.style.height = '100%';
        return;
      }
      // Read all rects up front, then write, to avoid layout thrash.
      const rootRect = root.getBoundingClientRect();
      const stepTops = steps.map((s) => s.getBoundingClientRect().top);

      const start = vh * 0.65;
      const end = vh * 0.4 - rootRect.height;
      const span = start - end;
      const p = clamp(span > 0 ? (start - rootRect.top) / span : 1, 0, 1);
      if (progress) progress.style.height = `${(p * 100).toFixed(2)}%`;

      const line = vh * 0.55;
      steps.forEach((step, i) => {
        step.classList.toggle('is-active', stepTops[i] <= line);
      });
    }

    let ticking = false;
    function schedule() {
      if (ticking) return;
      ticking = true;
      raf(() => {
        ticking = false;
        update();
      });
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
  }

  /* ----------------------------------------------------------------
      Quotes rotator — [data-quotes]
      Builds dots into .quote-dots, drives .is-active on slides + dots
      with wrap-around prev/next. Autoplay is a 6000ms setTimeout chain
      (reset on manual nav, paused on stage hover/focus-within, stopped
      while the tab is hidden). Reduced motion: no autoplay; manual nav
      still swaps .is-active. Active slide loses aria-hidden; others keep it.
  ------------------------------------------------------------------ */
  function initQuotes() {
    const stage = document.querySelector('[data-quotes]');
    if (!stage) return;
    const slides = Array.from(stage.querySelectorAll('figure[data-quote]'));
    if (!slides.length) return;
    const prev = stage.querySelector('[data-quote-prev]');
    const next = stage.querySelector('[data-quote-next]');
    const dotsWrap = stage.querySelector('.quote-dots');
    const currentLabel = document.querySelector('[data-quote-current]');
    const n = slides.length;

    let current = 0;
    let timer = null;
    let hovering = false;
    let focusing = false;

    const dots = slides.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot';
      dot.setAttribute('aria-label', `Quote ${i + 1}`);
      dot.addEventListener('click', () => goTo(i, true));
      if (dotsWrap) dotsWrap.appendChild(dot);
      return dot;
    });

    function show(i) {
      current = ((i % n) + n) % n;
      slides.forEach((slide, idx) => {
        const active = idx === current;
        slide.classList.toggle('is-active', active);
        if (active) slide.removeAttribute('aria-hidden');
        else slide.setAttribute('aria-hidden', 'true');
      });
      dots.forEach((dot, idx) => {
        const active = idx === current;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-pressed', String(active));
      });
      if (currentLabel) currentLabel.textContent = String(current + 1).padStart(2, '0');
    }

    function clearTimer() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function schedule() {
      clearTimer();
      if (isReduced() || document.hidden || hovering || focusing) return;
      timer = setTimeout(() => {
        timer = null;
        show(current + 1);
        schedule();
      }, 6000);
    }

    function goTo(i, manual) {
      show(i);
      if (manual) schedule();
    }

    if (prev) prev.addEventListener('click', () => goTo(current - 1, true));
    if (next) next.addEventListener('click', () => goTo(current + 1, true));

    stage.addEventListener('pointerenter', () => {
      hovering = true;
      clearTimer();
    });
    stage.addEventListener('pointerleave', () => {
      hovering = false;
      schedule();
    });
    stage.addEventListener('focusin', () => {
      focusing = true;
      clearTimer();
    });
    stage.addEventListener('focusout', (ev) => {
      if (stage.contains(ev.relatedTarget)) return;
      focusing = false;
      schedule();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimer();
      else schedule();
    });

    show(0);
    schedule();
  }

  /* ----------------------------------------------------------------
      Command palette — [data-palette] + [data-palette-trigger]
       Mod/Ctrl+K toggles. Open: unhide, inert the page behind, .is-open
       (panel animates in), input focused, aria-activedescendant tracked.
       Close: remove .is-open, un-inert, hidden after 200ms (guarded).
      Arrow keys move .is-active among filtered items, Enter follows,
      Escape closes and restores focus to the trigger. Backdrop and
      item clicks close. Reduced motion: instant scroll instead of smooth.
  ------------------------------------------------------------------ */
  function initPalette() {
    const overlay = document.querySelector('[data-palette]');
    if (!overlay) return;
    const panel = overlay.querySelector('[data-palette-panel]');
    const input = overlay.querySelector('[data-palette-input]');
    const list = overlay.querySelector('[data-palette-list]');
    const trigger = document.querySelector('[data-palette-trigger]');
    if (!panel || !input || !list) return;

    const ITEMS = [
      { label: 'Home', target: '#hero' },
      { label: 'Expertise', target: '#expertise' },
      { label: 'Console', target: '#hero' },
      { label: 'Reel', target: '#reel' },
      { label: 'Work', target: '#work', key: 'W' },
      { label: 'Studio', target: '#studio' },
      { label: 'Numbers', target: '#numbers' },
      { label: 'Field Notes', target: '#notes' },
      { label: 'Process', target: '#process' },
      { label: 'Contact', target: '#contact' },
      { label: 'Back to top', target: '#hero' }
    ];
    // Panel fold-back: vertical collapse, then horizontal retract + settle.
    const HIDE_MS = 980;

    let open = false;
    let closing = false;
    let closeTimer = null;
    let openRaf = 0;
    let activeIndex = 0;
    let visible = ITEMS.slice();

    function navigate(item) {
      const el = document.querySelector(item.target);
      if (!el) return;
      if (item.target.charAt(0) === '#' && history.pushState) history.pushState(null, '', item.target);
      el.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth' });
      close();
    }

    function renderItem(item, index) {
      const li = document.createElement('li');
      li.className = 'palette-item';
      li.setAttribute('role', 'option');
      li.id = `palette-opt-${index}`;
      li.dataset.index = String(index);
      // Drives the staggered entrance / reverse exit in CSS.
      li.style.setProperty('--i', String(index));
      if (item.key) {
        const key = document.createElement('span');
        key.className = 'pi-key';
        key.textContent = item.key;
        li.appendChild(key);
      }
      const label = document.createElement('span');
      label.textContent = item.label;
      li.appendChild(label);
      li.addEventListener('click', () => navigate(item));
      return li;
    }

    function render(filter, instant) {
      const q = String(filter || '').trim().toLowerCase();
      visible = ITEMS.filter((it) => !q || it.label.toLowerCase().includes(q));
      // Re-filtering while open should update rows immediately instead of
      // replaying the entrance stagger on every keystroke.
      list.classList.toggle('is-instant', !!instant);
      list.textContent = '';
      if (!visible.length) {
        const li = document.createElement('li');
        li.className = 'palette-item palette-item--empty';
        li.setAttribute('role', 'option');
        li.setAttribute('aria-disabled', 'true');
        li.textContent = 'No results';
        list.appendChild(li);
        activeIndex = 0;
        setActiveDescendant(null);
        return;
      }
      visible.forEach((it, i) => list.appendChild(renderItem(it, i)));
      activeIndex = 0;
      markActive();
    }

    function setActiveDescendant(index) {
      input.setAttribute('aria-activedescendant', index == null ? '' : `palette-opt-${index}`);
    }

    function markActive() {
      Array.from(list.children).forEach((li, i) => {
        li.classList.toggle('is-active', i === activeIndex);
        li.setAttribute('aria-selected', String(i === activeIndex));
      });
      setActiveDescendant(activeIndex);
      const activeLi = list.children[activeIndex];
      if (activeLi) activeLi.scrollIntoView({ block: 'nearest' });
    }

    function setInert(on) {
      [document.querySelector('header'), document.querySelector('main'), document.querySelector('footer')].forEach((el) => {
        if (el) el.toggleAttribute('inert', on);
      });
    }

    // Where the expansion starts: the centre and size of the Menu pill. When
    // the header has slid away, its slot is clamped to the top of the viewport
    // so Ctrl/Cmd-K still unfolds from the header rather than off-screen.
    function measureOrigin() {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      let ox = vw / 2;
      let oy = 54;
      let bw = 132;
      let bh = 38;
      if (trigger) {
        const tr = trigger.getBoundingClientRect();
        if (tr.width > 2 && tr.height > 2) {
          bw = tr.width;
          bh = tr.height;
          ox = clamp(tr.left + bw / 2, 0, vw);
          oy = clamp(tr.top + bh / 2, 22, vh - 22);
        }
      }
      return { ox, oy, bw, bh };
    }

    const panelBox = panel.querySelector('.palette-panel__box') || panel;
    function pinClosedPose(origin) {
      const pw = panel.offsetWidth || 1;
      const ph = panel.offsetHeight || 1;
      const cx = panel.offsetLeft + pw / 2;
      const cy = panel.offsetTop + ph / 2;
      panel.style.setProperty('--pal-x', `${(origin.ox - cx).toFixed(1)}px`);
      panel.style.setProperty('--pal-y', `${(origin.oy - cy).toFixed(1)}px`);
      panel.style.setProperty('--pal-sx', clamp(origin.bw / pw, 0.04, 1).toFixed(4));
      panel.style.setProperty('--pal-sy', clamp(origin.bh / ph, 0.04, 1).toFixed(4));
      // Capture the collapsed pose without animating either layer, then hand
      // transitions back to the stylesheet so adding .is-open animates from here.
      panel.style.transition = 'none';
      panelBox.style.transition = 'none';
      void panel.offsetWidth;
      panel.style.transition = '';
      panelBox.style.transition = '';
    }

    function reveal() {
      openRaf = 0;
      if (!open) return;
      overlay.classList.add('is-open');
      input.focus({ preventScroll: true });
    }

    function doOpen() {
      if (open) return;
      // Re-opening mid-fold (rapid click or double Ctrl-K) reverses the same
      // transition from the panel's current pose instead of snapping.
      const midClose = closing && !overlay.hidden;
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      closing = false;
      open = true;
      if (openRaf) {
        caf(openRaf);
        openRaf = 0;
      }
      setInert(true);
      setAmbientHold(true);
      overlay.hidden = false;
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'true');
        trigger.classList.add('is-morphing');
      }
      if (!midClose) {
        input.value = '';
        list.classList.remove('is-instant');
        render('', false);
        pinClosedPose(measureOrigin());
      }
      if (isReduced()) reveal();
      else openRaf = raf(reveal);
    }

    function close() {
      if (!open) return;
      closing = true;
      open = false;
      if (openRaf) {
        caf(openRaf);
        openRaf = 0;
      }
      setInert(false);
      overlay.classList.remove('is-open');
      list.classList.remove('is-instant');
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
        trigger.classList.remove('is-morphing');
        trigger.focus({ preventScroll: true });
      }
      if (closeTimer) clearTimeout(closeTimer);
      const finishClose = () => {
        closeTimer = null;
        overlay.hidden = true;
        closing = false;
        setAmbientHold(false);
      };
      if (isReduced()) finishClose();
      else closeTimer = setTimeout(finishClose, HIDE_MS);
    }

    if (trigger) trigger.addEventListener('click', () => (open ? close() : doOpen()));

    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) close();
    });

    input.addEventListener('input', () => render(input.value, true));

    document.addEventListener('keydown', (ev) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        if (open) close();
        else doOpen();
        return;
      }
      if (!open) return;
      if (ev.key === 'ArrowDown') {
        if (!visible.length) return;
        ev.preventDefault();
        activeIndex = (activeIndex + 1) % visible.length;
        markActive();
      } else if (ev.key === 'ArrowUp') {
        if (!visible.length) return;
        ev.preventDefault();
        activeIndex = (activeIndex - 1 + visible.length) % visible.length;
        markActive();
      } else if (ev.key === 'Enter') {
        if (!visible.length) return;
        ev.preventDefault();
        navigate(visible[activeIndex]);
      } else if (ev.key === 'Tab') {
        // The search field is the only focusable control inside the modal;
        // keep keyboard focus there instead of letting Tab escape behind it.
        ev.preventDefault();
        input.focus();
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        close();
      }
    });
  }

  /* ----------------------------------------------------------------
      Local time — [data-local-time]
      Europe/Lisbon clock via Intl, refreshed on load and every 30s.
  ------------------------------------------------------------------ */
  function initLocalTime() {
    const el = document.querySelector('[data-local-time]');
    if (!el) return;
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Lisbon',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    function tick() {
      el.textContent = fmt.format(new Date());
    }
    tick();
    setInterval(tick, 30000);
  }

  /* ----------------------------------------------------------------
      Ambient particle field — fixed canvas, seeded drift, soft links
      One instance (effects.js owns the canvas). Bounded count, capped DPR,
      pauses when hidden or reduced-motion; pointer gently repels dust.
  ------------------------------------------------------------------ */
  function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = !isReduced();
    if (isReduced()) {
      canvas.style.display = 'none';
      return;
    }

    let w = 0;
    let h = 0;
    let frameId = null;
    let held = false;
    let mouse = { x: -9999, y: -9999 };
    let mouseActive = false;

    function mulberry32(seed) {
      let a = seed >>> 0;
      return function rand() {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const rand = mulberry32(202603);
    const targetCount = () => clamp(Math.floor((innerWidth * innerHeight) / 30000), 22, 46);
    const particles = [];
    const palette = ['255, 210, 60', '255, 178, 36', '255, 241, 196', '143, 182, 255'];

    function seed(p, index) {
      p.x = rand() * w;
      p.y = rand() * h;
      p.baseVx = (rand() - 0.5) * 0.22;
      p.baseVy = (rand() - 0.5) * 0.22;
      p.vx = p.baseVx;
      p.vy = p.baseVy;
      p.baseSize = 0.55 + rand() * 1.25;
      p.size = p.baseSize;
      p.alpha = 0.12 + rand() * 0.3;
      p.phase = rand() * tau;
      p.speed = 0.25 + rand() * 0.45;
      p.color = palette[index % palette.length];
    }

    function ensureParticles() {
      const n = targetCount();
      while (particles.length < n) {
        const p = {};
        seed(p, particles.length);
        particles.push(p);
      }
      if (particles.length > n) particles.length = n;
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const prevW = w || innerWidth;
      const prevH = h || innerHeight;
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ensureParticles();
      // Keep the field proportional after a viewport resize.
      if (prevW > 0 && prevH > 0 && (prevW !== w || prevH !== h)) {
        for (const p of particles) {
          p.x = clamp((p.x / prevW) * w, 0, w);
          p.y = clamp((p.y / prevH) * h, 0, h);
        }
      }
    }

    function frame(now) {
      if (!running || held) { frameId = null; return; }
      ctx.clearRect(0, 0, w, h);
      const t = now * 0.001;

      for (const p of particles) {
        if (mouseActive) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150 && dist > 0.5) {
            const force = (1 - dist / 150) * 0.16;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }
        // Return gently to base drift so the field never becomes chaotic.
        p.vx += (p.baseVx + Math.sin(p.phase + t * p.speed) * 0.12 - p.vx) * 0.018;
        p.vy += (p.baseVy + Math.cos(p.phase + t * p.speed * 0.8) * 0.1 - p.vy) * 0.018;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -8) p.x = w + 8;
        if (p.x > w + 8) p.x = -8;
        if (p.y < -8) p.y = h + 8;
        if (p.y > h + 8) p.y = -8;

        const twinkle = 0.72 + Math.sin(p.phase * 2 + t * 0.7) * 0.28;
        p.size = p.baseSize * (0.9 + Math.sin(p.phase + t * 0.9) * 0.1);
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = `rgb(${p.color})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, tau);
        ctx.fill();
      }

      ctx.lineWidth = 0.6;
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 12100) {
            const d = Math.sqrt(d2);
            ctx.globalAlpha = (1 - d / 110) * 0.14;
            ctx.strokeStyle = 'rgb(255, 210, 60)';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      frameId = raf(frame);
    }

    window.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return;
      mouse.x = ev.clientX;
      mouse.y = ev.clientY;
      mouseActive = true;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
      mouseActive = false;
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        running = false;
        if (frameId) caf(frameId);
        frameId = null;
      } else if (!isReduced() && !held) {
        running = true;
        if (!frameId) frameId = raf(frame);
      }
    });

    document.addEventListener('lumina:hold', (ev) => {
      held = !!(ev.detail && ev.detail.open);
      if (held) {
        if (frameId) caf(frameId);
        frameId = null;
      } else if (!document.hidden && !isReduced() && !frameId) {
        running = true;
        frameId = raf(frame);
      }
    });

    REDUCE.addEventListener('change', () => {
      if (isReduced()) {
        running = false;
        if (frameId) caf(frameId);
        frameId = null;
        canvas.style.display = 'none';
      } else {
        canvas.style.display = '';
        running = true;
        if (!frameId) frameId = raf(frame);
      }
    });

    resize();
    frameId = raf(frame);
  }

  function boot() {
    initCounters();
    initTilt();
    initTimeline();
    initQuotes();
    initPalette();
    initParticles();
    initLocalTime();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();