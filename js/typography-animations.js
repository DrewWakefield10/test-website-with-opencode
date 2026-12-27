const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

const REDUCE = isBrowser ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

const CAN_WAAPI =
  isBrowser &&
  typeof Element.prototype.animate === 'function' &&
  typeof Animation === 'function' &&
  typeof KeyframeEffect === 'function';

const tokens = {
  out: 'cubic-bezier(.2,.75,.25,1)',
  balanced: 'cubic-bezier(.42,0,.58,1)',
  glide: 'cubic-bezier(.35,0,.2,1)',
  brake: 'cubic-bezier(.55,0,.8,1)',
  drift: 'linear',
  exit: 'cubic-bezier(.4,0,1,1)',
  confirmation: 120,
  disclosure: 220,
  feature: 700,
  trace: 850,
  wave: 900,
  stagger: 64,
  staggerCap: 128,
  reduced: { duration: 0, stagger: 0 }
};

const controllers = new Set();
let initialized = false;
let paused = false;

const reduceMotion = () => Boolean(REDUCE && REDUCE.matches);

const isInView = (element) => {
  const rect = element.getBoundingClientRect();
  return rect.top < window.innerHeight * 0.9 && rect.bottom > 0;
};

const start = (animations, animation) => {
  animations.add(animation);
  if (paused) animation.pause();
  else animation.play();
};

const cancelAll = (animations) => {
  animations.forEach((animation) => {
    try {
      animation.cancel();
    } catch (error) {
      void error;
    }
  });
  animations.clear();
};

function makeController(el, animations, play, reset, cleanup) {
  const controller = {
    el,
    play,
    cancel() {
      cancelAll(animations);
    },
    reset() {
      reset();
    },
    setPaused(value) {
      animations.forEach((animation) => {
        if (value) {
          if (animation.playState === 'running' || animation.playState === 'paused') {
            animation.pause();
          }
        } else if (animation.playState === 'paused') {
          animation.play();
        }
      });
    },
    dispose() {
      cancelAll(animations);
      reset();
      if (cleanup) cleanup();
      controllers.delete(controller);
    }
  };
  controllers.add(controller);
  return controller;
}

const revealObserver = (() => {
  if (!isBrowser || !('IntersectionObserver' in window)) return null;

  const items = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const callback = items.get(entry.target);
        if (!callback) return;
        observer.unobserve(entry.target);
        items.delete(entry.target);
        callback(entry.target);
      });
    },
    { threshold: 0.25, rootMargin: '0px 0px -8% 0px' }
  );

  return {
    observe(el, callback) {
      items.set(el, callback);
      observer.observe(el);
    },
    disconnect() {
      items.clear();
      observer.disconnect();
    }
  };
})();

function observeReveal(el, callback) {
  if (reduceMotion()) return;
  if (revealObserver) {
    revealObserver.observe(el, callback);
  } else if (isInView(el)) {
    callback();
  }
}

function createWordEffect(root) {
  if (!root || !root.textContent.trim() || root.querySelector('.typ13__word, svg, img, button, a')) return null;

  const originalHTML = root.innerHTML;
  const originalAria = root.getAttribute('aria-label');
  const animations = new Set();
  let spans = [];

  const HIDDEN = 'opacity:0;transform:translateY(0.62em) rotate(1.2deg);filter:blur(7px);';

  function restore() {
    cancelAll(animations);
    root.innerHTML = originalHTML;
    if (originalAria == null) root.removeAttribute('aria-label');
    else root.setAttribute('aria-label', originalAria);
    spans = [];
  }

  function split() {
    // Walk the existing markup (so inline accents like <em> survive) and wrap
    // each word while leaving nested elements and whitespace intact.
    const text = (root.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return [];
    const sourceNodes = Array.from(root.childNodes);
    root.textContent = '';
    const words = [];

    function walk(node, parent) {
      if (node.nodeType === 3) {
        const parts = node.textContent.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            parent.appendChild(document.createTextNode(' '));
            return;
          }
          // Never let a lone comma/period wrap onto its own line: glue it to
          // the previous word so line balancing keeps punctuation attached.
          if (words.length && /^[,.;:!?%)\]»”’]+$/.test(part)) {
            words[words.length - 1].textContent += part;
            return;
          }
          const span = document.createElement('span');
          span.className = 'typ13__word';
          span.textContent = part;
          span.style.cssText = HIDDEN;
          parent.appendChild(span);
          words.push(span);
        });
      } else if (node.nodeType === 1) {
        const clone = node.cloneNode(false);
        parent.appendChild(clone);
        Array.from(node.childNodes).forEach((child) => walk(child, clone));
      }
    }

    sourceNodes.forEach((node) => walk(node, root));
    root.setAttribute('aria-label', text);
    return words;
  }

  function reset() {
    cancelAll(animations);
    restore();
  }

  function play() {
    if (reduceMotion() || !CAN_WAAPI) return;
    // Prime words at init (before the heading scrolls into view) so copy never
    // flashes fully visible and then re-hides when the reveal fires.
    if (!spans.length || !root.querySelector('.typ13__word')) spans = split();
    if (!spans.length) return;
    cancelAll(animations);
    spans.forEach((span) => {
      span.style.cssText = HIDDEN;
    });

    const stagger = spans.length > 1
      ? Math.min(tokens.stagger, tokens.staggerCap / (spans.length - 1))
      : 0;

    spans.forEach((span, index) => {
      const delay = index * stagger;
      const animation = span.animate(
        [
          { opacity: '0', transform: 'translateY(0.62em) rotate(1.2deg)', filter: 'blur(7px)' },
          { opacity: '0.85', transform: 'translateY(0.08em) rotate(0deg)', filter: 'blur(0.6px)', offset: 0.62 },
          { opacity: '1', transform: 'translateY(0) rotate(0deg)', filter: 'blur(0)' }
        ],
        {
          duration: 680,
          easing: tokens.out,
          delay,
          fill: 'both'
        }
      );
      animation.onfinish = () => {
        // Settle to natural inline styles once done; keeps WAAPI effects from piling up.
        if (animation.playState === 'finished') span.style.cssText = '';
      };
      start(animations, animation);
    });
  }

  if (!reduceMotion() && CAN_WAAPI) spans = split();
  return makeController(root, animations, play, reset, null);
}

function createCursorEffect(root) {
  if (!root || !root.textContent.trim() || root.children.length !== 0) return null;
  if (!isBrowser) return null;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return null;

  const originalHTML = root.innerHTML;
  const animations = new Set();
  const radius = 180; // Increased for more generous hover area
  let cleanup = null;
  let disposed = false;
  let items = [];
  let active = null;
  let activeAnimation = null;
  let pointerX = 0;
  let pointerY = 0;
  let inside = false;
  let frame = 0;
  let measureFrame = 0;

  const measure = () => {
    items = Array.from(root.querySelectorAll('.typ17__char')).map((span) => ({
      span,
      rect: span.getBoundingClientRect()
    }));
  };

  const clearActive = () => {
    if (activeAnimation) {
      try {
        activeAnimation.cancel();
      } catch (error) {
        void error;
      }
      activeAnimation = null;
    }
    if (active) {
      active.span.style.transform = 'none';
      active = null;
    }
  };

  const setActive = (item) => {
    if (!item) {
      clearActive();
      return;
    }
    if (active === item) return;

    clearActive();
    active = item;
    activeAnimation = active.span.animate(
      [
        { transform: 'scale(1) translateY(0)' },
        { transform: 'scale(1.16) translateY(-0.05em)', offset: 0.45 },
        { transform: 'scale(1.1) translateY(0)' }
      ],
      {
        duration: 320,
        easing: tokens.out,
        fill: 'forwards'
      }
    );
    animations.add(activeAnimation);
    if (paused) activeAnimation.pause();
    else activeAnimation.play();
  };

  const update = () => {
    frame = 0;
    if (!inside) return;

    let nearest = null;
    let nearestDistance = Infinity;

    items.forEach((item) => {
      const rect = item.rect;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const distance = Math.hypot(pointerX - cx, pointerY - cy);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = item;
      }
    });

    if (nearest && nearestDistance <= radius) setActive(nearest);
    else setActive(null);
  };

  const onPointerMove = (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  };

  const onPointerEnter = (event) => {
    inside = true;
    pointerX = event.clientX;
    pointerY = event.clientY;
    measure();
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  const onPointerLeave = () => {
    inside = false;
    clearActive();
  };

  // Coalesce scroll/resize re-measures into one rAF so scrolling never thrashes layout.
  const onResizeOrScroll = () => {
    if (measureFrame) return;
    measureFrame = window.requestAnimationFrame(() => {
      measureFrame = 0;
      measure();
      if (active) {
        const rect = active.span.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const distance = Math.hypot(pointerX - cx, pointerY - cy);
        if (distance > radius) clearActive();
      }
    });
  };

  const cleanupListeners = () => {
    root.removeEventListener('pointermove', onPointerMove);
    root.removeEventListener('pointerenter', onPointerEnter);
    root.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('resize', onResizeOrScroll);
    window.removeEventListener('scroll', onResizeOrScroll, { passive: true });
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    if (measureFrame) {
      cancelAnimationFrame(measureFrame);
      measureFrame = 0;
    }
  };

  function reset() {
    cancelAll(animations);
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
    root.innerHTML = originalHTML;
    active = null;
    activeAnimation = null;
    items = [];
  }

  function setup() {
    disposed = false;
    const text = root.textContent || '';
    root.innerHTML = '';

    const segmenter =
      typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
        ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
        : null;
    const graphemes = segmenter
      ? Array.from(segmenter.segment(text), (entry) => entry.segment)
      : Array.from(text);

    graphemes.forEach((part) => {
      const outer = document.createElement('span');
      outer.className = 'typ17__char';
      const inner = document.createElement('span');
      inner.className = 'typ17__inner';
      inner.textContent = /\s/.test(part) ? '\u00A0' : part;
      outer.appendChild(inner);
      root.appendChild(outer);
    });
    root.setAttribute('aria-label', text);

    measure();

    root.addEventListener('pointermove', onPointerMove, { passive: true });
    root.addEventListener('pointerenter', onPointerEnter, { passive: true });
    root.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, { passive: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!disposed) measure();
        })
        .catch(() => {});
    }

    cleanup = () => {
      disposed = true;
      cleanupListeners();
    };
  }

  function play() {
    reset();
    if (reduceMotion() || !CAN_WAAPI) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    setup();
  }

  return makeController(root, animations, play, reset, () => {
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
  });
}

function onReduceChange() {
  if (!REDUCE || !REDUCE.matches) return;
  controllers.forEach((controller) => {
    controller.cancel();
    controller.reset();
  });
}

export function setPaused(value) {
  paused = Boolean(value);
  controllers.forEach((controller) => controller.setPaused(paused));
}

export function init(scope = document) {
  if (initialized) return;
  initialized = true;

  if (!isBrowser) return;

  const root = scope && scope.querySelectorAll ? scope : document;

  root.querySelectorAll('[data-typ13]').forEach((el) => {
    const effect = createWordEffect(el);
    if (effect) controllers.add(effect);
  });

  root.querySelectorAll('[data-typ17]').forEach((el) => {
    const effect = createCursorEffect(el);
    if (effect) controllers.add(effect);
  });

  if (REDUCE) {
    REDUCE.addEventListener('change', onReduceChange);
  }

  root.querySelectorAll('[data-typ13]').forEach((el) => {
    const controller = Array.from(controllers).find((item) => item.el === el);
    if (!controller) return;
    observeReveal(el, () => controller.play());
  });

  controllers.forEach((controller) => {
    if (
      controller.el.matches('[data-typ17]') &&
      !reduceMotion()
    ) {
      controller.play();
    }
  });

  if (paused) controllers.forEach((controller) => controller.setPaused(true));
}

export function dispose() {
  controllers.forEach((controller) => controller.dispose());
  controllers.clear();
  if (revealObserver) revealObserver.disconnect();
  if (REDUCE) REDUCE.removeEventListener('change', onReduceChange);
  initialized = false;
}

if (isBrowser) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => init(), { once: true });
  } else {
    init();
  }
}

export { tokens };