(function () {
  'use strict';

  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)');
  const MOTION_OFF = REDUCE.matches;

  function initSectionReveals() {
    const containers = document.querySelectorAll('.section-reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const container = entry.target;
          container.classList.add('revealed');
          const children = Array.from(container.querySelectorAll(':scope > *'));
          children.forEach((child, index) => {
            const stagger = parseFloat(child.dataset.stagger || '0', 10);
            const delay = MOTION_OFF ? 0 : stagger || index * 80;
            child.style.transitionDelay = delay + 'ms';
            child.style.animationDelay = delay + 'ms';
          });
          observer.unobserve(container);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -80px 0px' }
    );
    containers.forEach((container) => observer.observe(container));
  }

  function initStatCounters() {
    if (MOTION_OFF) {
      document.querySelectorAll('.stat-counter[data-target]').forEach((el) => {
        el.textContent = (el.dataset.prefix || '') + (Number(el.dataset.target) || 0).toLocaleString() + (el.dataset.suffix || '');
      });
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = Number(el.dataset.target) || 0;
          const prefix = el.dataset.prefix || '';
          const suffix = el.dataset.suffix || '';
          const duration = Number(el.dataset.duration) || 1200;
          const startTime = performance.now();
          function frame(now) {
            const t = Math.min((now - startTime) / duration, 1);
            const ease = 1 - Math.pow(1 - t, 3);
            el.textContent = prefix + Math.floor(target * ease).toLocaleString() + suffix;
            if (t < 1) requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
          observer.unobserve(el);
        });
      },
      { threshold: 0.5, rootMargin: '0px 0px -100px 0px' }
    );
    document.querySelectorAll('.stat-counter[data-target]').forEach((el) => observer.observe(el));
  }

  function initDirectionAware() {
    const cards = document.querySelectorAll('.glass-card[data-direction-aware]');
    cards.forEach((card) => {
      const overlay = card.querySelector('.glass-card__overlay');
      if (!overlay) return;
      function setTransform(dir) {
        return dir === 0 ? 'translateY(-100%)' : dir === 1 ? 'translateX(100%)' : dir === 2 ? 'translateY(100%)' : 'translateX(-100%)';
      }
      function onMove(ev) {
        const rect = card.getBoundingClientRect();
        const x = ev.clientX - rect.left - rect.width / 2;
        const y = ev.clientY - rect.top - rect.height / 2;
        const dir = Math.round(((Math.atan2(y, x) * 180) / Math.PI + 180) / 90 + 3) % 4;
        overlay.style.transform = setTransform(dir);
        overlay.style.opacity = '1';
      }
      function onLeave(ev) {
        const rect = card.getBoundingClientRect();
        const x = ev.clientX - rect.left - rect.width / 2;
        const y = ev.clientY - rect.top - rect.height / 2;
        const dir = Math.round(((Math.atan2(y, x) * 180) / Math.PI + 180) / 90 + 3) % 4;
        overlay.style.transform = setTransform(dir);
        overlay.style.opacity = '0';
      }
      card.addEventListener('pointerenter', onMove);
      card.addEventListener('pointerleave', onLeave);
    });
  }

  function initMagnetic() {
    if (MOTION_OFF || !window.matchMedia('(pointer: fine)').matches) return;
    const buttons = document.querySelectorAll('.btn-premium.magnetic');
    buttons.forEach((btn) => {
      let rafId = null;
      let tx = 0;
      let ty = 0;
      let bx = 0;
      let by = 0;
      let active = false;
      function onMove(ev) {
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = ev.clientX - cx;
        const dy = ev.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const radius = 140;
        if (dist > radius) {
          active = false;
          btn.style.transform = '';
          return;
        }
        active = true;
        const strength = 1 - dist / radius;
        tx = dx * strength * 0.4;
        ty = dy * strength * 0.4;
        if (!rafId) rafId = requestAnimationFrame(loop);
      }
      function onLeave() {
        active = false;
        tx = 0;
        ty = 0;
        btn.style.transform = '';
      }
      function loop() {
        bx = bx + (tx - bx) * 0.22;
        by = by + (ty - by) * 0.22;
        btn.style.transform = `translate(${bx}px,${by}px)`;
        if (Math.abs(bx - tx) > 0.05 || Math.abs(by - ty) > 0.05) {
          rafId = requestAnimationFrame(loop);
        } else {
          rafId = null;
        }
      }
      btn.addEventListener('pointermove', onMove, { passive: true });
      btn.addEventListener('pointerleave', onLeave);
      REDUCE.addEventListener('change', () => {
        if (REDUCE.matches) {
          onLeave();
          btn.removeEventListener('pointermove', onMove);
          btn.removeEventListener('pointerleave', onLeave);
        }
      });
    });
  }

  function boot() {
    initSectionReveals();
    initStatCounters();
    initDirectionAware();
    initMagnetic();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
