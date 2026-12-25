/* ==========================================================================
   Lumina — experience layer (landing expansion)
   1. Lumina Console  — hero light motion study: glowing wireframe globe,
      flowing ribbon fins, floating hex tiles, 3 states on an 8.4s loop.
   2. Lumina Reel     — 9.0s canvas ident (ignite / type / rings / build / mark)
      with play-pause, an automatic replay after a short rest, and a
      scrubbable timeline.
   3. Big numbers     — "Brilliant by the numbers" count-up grid.
   4. Newsletter      — footer signup micro-interaction.
   Each effect owns one clock, pauses offscreen/hidden, and ships a
   prefers-reduced-motion path.
   ========================================================================== */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, p) { return a + (b - a) * p; };
  var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); };
  var easeOutExpo = function (x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };
  var easeIn = function (x) { return x * x * x; };
  var easeInOut = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var easeOutBack = function (x) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  var easeOutQuart = function (x) { return 1 - Math.pow(1 - x, 4); };

  // The Jump-To overlay asks ambient canvases to hold while it morphs.
  var pageHeld = false;
  document.addEventListener('lumina:hold', function (ev) {
    pageHeld = !!(ev.detail && ev.detail.open);
  });

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function fitCanvas(canvas, logicalW, logicalH, maxDpr) {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    var w = Math.max(2, Math.round(rect.width * dpr));
    var h = Math.max(2, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(w / logicalW, 0, 0, h / logicalH, 0, 0);
    return ctx;
  }

  /* ======================================================================
     1 · LUMINA CONSOLE
     ====================================================================== */
  var CONSOLE_SLIDES = [
    { eyebrow: 'REINVENTING MOTION', title: 'Light as an interface', text: 'A real-time console that turns live data into glowing, legible motion — built for products that need to feel alive.', hex: 0 },
    { eyebrow: 'REINVENTING DEPTH', title: 'One engine, every screen', text: 'Particles, ribbon light and data layers rendered on a single clock at 60fps — with a crafted static frame for every fallback.', hex: 2 },
    { eyebrow: 'REINVENTING TYPE', title: 'Stories that stay in motion', text: 'Kinetic text, live numbers and soft light working together so every insight lands exactly when it should.', hex: 3 }
  ];
  var CONSOLE_MS = 2800; // 3 states × 2.8s = 8.4s loop

  var HEX_SHAPE = '<polygon class="hx-shape" points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5"/>';
  var HEX_ICONS = [
    '<path d="M23 40V30M29 40V24M35 40V27M41 40V21"/>', // bars
    '<path d="M24 22h16M24 42h16M26 22c0 7 6 8 6 10s-6 3-6 10M38 22c0 7-6 8-6 10s6 3 6 10"/>', // hourglass
    '<path d="M32 23l10 5.5v11L32 45l-10-5.5v-11z"/><circle cx="32" cy="29" r="1.7"/><circle cx="26.5" cy="37" r="1.7"/><circle cx="37.5" cy="37" r="1.7"/><path d="M32 30.7v4.2M28 36.2l2.7 1.1M36 36.2l-2.7 1.1"/>', // nodes
    '<path d="M23 25h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 5v-5h-4a2 2 0 0 1-2-2V27a2 2 0 0 1 2-2z"/><path d="M27 31h10M27 35h6"/>', // chat
    '<path d="M21 33h5l3-8 5 15 4-9h5"/>' // pulse
  ];
  var HEXES = [
    { x: 13, y: 37, s: 0.92, icon: 0 },
    { x: 23, y: 73, s: 1.0, icon: 1 },
    { x: 49, y: 12, s: 0.84, icon: 2 },
    { x: 85, y: 34, s: 0.96, icon: 3 },
    { x: 79, y: 77, s: 0.88, icon: 4 }
  ];

  function initConsole() {
    var stage = document.querySelector('[data-console]');
    if (!stage) return;
    var canvas = stage.querySelector('[data-console-canvas]');
    var card = stage; // the panel itself takes the hover tilt
    var copy = stage.querySelector('.lh-copy');
    var hexWrap = stage.querySelector('.lh-hexes');
    var els = {
      eyebrow: stage.querySelector('[data-console-eyebrow]'),
      title: stage.querySelector('[data-console-title]'),
      text: stage.querySelector('[data-console-text]'),
      index: stage.querySelector('[data-console-index]'),
      tag: stage.querySelector('[data-console-tag]')
    };
    var dots = Array.prototype.slice.call(stage.querySelectorAll('[data-console-dot]'));
    var sweep = stage.querySelector('.lh-card__sweep');
    var flare = (stage.closest('.lh-stage') || stage).querySelector('.lh-stage__flare');
    if (!canvas || !hexWrap) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    // ---- hex tiles (built once) ---------------------------------------
    hexWrap.innerHTML = HEXES.map(function (h, i) {
      return '<span class="lh-hex" style="--x:' + h.x + ';--y:' + h.y + ';--s:' + h.s + ';--i:' + i + '">' +
        '<span class="lh-hex__in"><svg viewBox="0 0 64 64" aria-hidden="true">' + HEX_SHAPE + '</svg></span></span>';
    }).join('');

    // ---- pre-rendered light sprites -----------------------------------
    function glowSprite(rgb) {
      var c = document.createElement('canvas');
      c.width = c.height = 64;
      var g = c.getContext('2d');
      var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(' + rgb + ',1)');
      gr.addColorStop(0.22, 'rgba(' + rgb + ',0.62)');
      gr.addColorStop(0.52, 'rgba(' + rgb + ',0.2)');
      gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return c;
    }
    var SPR = {
      white: glowSprite('255,244,214'),
      ice: glowSprite('255,214,120'),
      gold: glowSprite('255,214,96'),
      violet: glowSprite('255,186,80')
    };
    function glow(spr, x, y, size, alpha) {
      if (alpha <= 0.004) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(spr, x - size * 0.5, y - size * 0.5, size, size);
    }

    // ---- deterministic scene data -------------------------------------
    var rand = mulberry32(0x1a2b3c);
    var DOTS_N = 860, GOLDEN = Math.PI * (3 - Math.sqrt(5));
    var sphereKinds = [[], [], []];
    for (var i = 0; i < DOTS_N; i++) {
      var y = 1 - (i / (DOTS_N - 1)) * 2;
      var rr = Math.sqrt(Math.max(0, 1 - y * y));
      var th = i * GOLDEN;
      var kind = i % 13 === 0 ? 2 : (i % 5 === 0 ? 1 : 0);
      sphereKinds[kind].push([Math.cos(th) * rr, y, Math.sin(th) * rr, 0.78 + rand() * 0.46, rand() * TAU]);
    }
    var DOT_STYLE = [
      { color: '#ffe8b0', front: 0.86, back: 0.22, size: 1.9 },
      { color: '#ffcf4a', front: 0.78, back: 0.18, size: 1.75 },
      { color: '#fff6d0', front: 0.95, back: 0.3, size: 2.35 }
    ];
    var stars = [];
    for (var s = 0; s < 36; s++) {
      stars.push({
        a: rand() * TAU, rad: 1.1 + rand() * 0.44,
        size: 0.8 + rand() * 1.9, sp: 0.45 + rand() * 1.7,
        ph: rand() * TAU, warm: rand() < 0.32, cross: rand() < 0.3,
        spr: rand() < 0.32 ? 'gold' : (rand() < 0.6 ? 'ice' : 'white')
      });
    }
    // ---- globe spin physics -------------------------------------------
    // The cursor no longer drags the globe around as a hover offset. Instead
    // it grabs the sphere: the ambient spin stops on contact, drag deltas
    // rotate the globe in the cursor's direction, and letting go hands the
    // last drag velocity to the globe as momentum that relaxes back to the
    // slow idle drift. Pointer wiring lives after the rAF loop below.
    var hero = document.querySelector('.lh-hero');
    var SPIN_IDLE = 0.25;     // rad/s ambient drift (was t * 0.25 in drawGlobe)
    var SPIN_MAX = 7;         // rad/s cap for released momentum
    var SPIN_RECOVER = 0.7;   // 1/s rate momentum eases back to ambient drift
    var PITCH_MAX = 0.7;      // rad cap for the vertical drag tilt
    var spin = {
      yaw: 0, yawVel: SPIN_IDLE,
      pitch: 0, pitchVel: 0,
      grabbed: false, grabMix: 0
    };
    canvas.__globeSpin = spin; // read-only debug/QA hook, no DOM writes
    var drag = {
      active: false, id: -1, type: '', radius: 200,
      lastX: 0, lastY: 0, lastT: 0,
      yawVel: 0, pitchVel: 0, targetYawVel: 0, targetPitchVel: 0
    };
    var RIBBONS = [
      { start: 0.02, span: 0.88, speed: 0.4, amp: 0.98, width: 0.24, phase: 0.25, tilt: 0.36, c1: '255,224,120', c2: '255,170,40', alpha: 0.5, edge: 'rgba(255,238,170,0.62)' },
      { start: 0.46, span: 0.78, speed: -0.33, amp: 1.12, width: 0.165, phase: 2.15, tilt: -0.52, c1: '255,196,80', c2: '214,120,24', alpha: 0.38, edge: 'rgba(255,214,140,0.46)' },
      { start: 0.18, span: 0.66, speed: 0.52, amp: 0.74, width: 0.052, phase: 4.1, tilt: 0.8, c1: '255,230,142', c2: '255,204,58', alpha: 0.75, edge: 'rgba(255,240,186,0.86)' }
    ];
    var LAT = [-72, -48, -24, 0, 24, 48, 72].map(function (d) { return d * Math.PI / 180; });
    var LON = [];
    for (var lo = 0; lo < 10; lo++) LON.push(lo / 10 * Math.PI);

    // ---- render quality + cached layers --------------------------------
    // The globe is a soft glowing object, so its backing store does not need
    // to match CSS size × devicePixelRatio (1693 CSS px × 2 DPR = 3387² ≈
    // 11.5M px, most of it off-screen). Capping the longest edge keeps the
    // art crisp while cutting per-frame fill cost 7-10×. Low-power devices
    // start one tier lower and the frame guard below steps down further if
    // frames still run long.
    var lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
      (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
      (navigator.connection && navigator.connection.saveData);
    var quality = lowPower ? 1 : 0;          // 0 full · 1 reduced · 2 minimal
    var QUALITY_CAP = [1280, 960, 720];      // max backing-store edge (px)
    var QUALITY_DOTS = [1, 1, 2];            // sphere dot stride
    var staticCanvas = document.createElement('canvas');
    var staticCtx = staticCanvas.getContext('2d');

    // Unit-sphere samples for the wireframe, projected each frame with the
    // frame's shared sin/cos (no per-point trig, each point projected once).
    var GRID_LINES = [];
    LAT.forEach(function (lat) {
      var cl = Math.cos(lat), sl = Math.sin(lat), line = [];
      for (var n = 0; n <= 48; n++) {
        var lon = n / 48 * TAU;
        line.push([cl * Math.cos(lon), sl, cl * Math.sin(lon)]);
      }
      GRID_LINES.push(line);
    });
    LON.forEach(function (lon0) {
      var clon = Math.cos(lon0), slon = Math.sin(lon0), line = [];
      for (var n = 0; n <= 40; n++) {
        var la = -Math.PI / 2 + n / 40 * Math.PI, cl = Math.cos(la);
        line.push([cl * clon, Math.sin(la), cl * slon]);
      }
      GRID_LINES.push(line);
    });
    var gridRunsF = [], gridRunsB = [];

    // Ribbon working buffers (reused every frame; no per-frame allocation).
    var RIB_N = 60;
    var ribBuf = RIBBONS.map(function () {
      return {
        outer: new Float32Array((RIB_N + 1) * 2),
        inner: new Float32Array((RIB_N + 1) * 2),
        centre: new Float32Array((RIB_N + 1) * 2),
        grad: null, hi: null
      };
    });

    // Static art (atmosphere, core, shade, orbit arcs, rim) is painted once
    // per backing-store size and blitted each frame; only the rotating shell
    // and live sparkles are drawn per frame.
    function paintStatic() {
      var w = canvas.width, h = canvas.height;
      if (staticCanvas.width !== w || staticCanvas.height !== h) {
        staticCanvas.width = w; staticCanvas.height = h;
      }
      var g = staticCtx;
      g.setTransform(w / 1000, 0, 0, h / 1000, 0, 0);
      g.clearRect(0, 0, 1000, 1000);
      g.save();
      g.translate(500, 506);
      var R = 318;

      // 1 · outer atmosphere
      var atmo = g.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 1.5);
      atmo.addColorStop(0, 'rgba(255,196,60,0.14)');
      atmo.addColorStop(0.52, 'rgba(255,170,40,0.07)');
      atmo.addColorStop(1, 'rgba(140,80,16,0)');
      g.fillStyle = atmo;
      g.beginPath(); g.arc(0, 0, R * 1.5, 0, TAU); g.fill();

      // 2 · sphere body / luminous core
      var core = g.createRadialGradient(-R * 0.22, -R * 0.26, R * 0.03, 0, 0, R * 1.03);
      core.addColorStop(0, 'rgba(255,220,130,0.5)');
      core.addColorStop(0.17, 'rgba(238,176,58,0.38)');
      core.addColorStop(0.46, 'rgba(186,118,30,0.3)');
      core.addColorStop(0.78, 'rgba(104,62,18,0.28)');
      core.addColorStop(1, 'rgba(44,27,10,0.32)');
      g.fillStyle = core;
      g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();

      // dark limb on the lower-right for volume
      var shade = g.createRadialGradient(R * 0.42, R * 0.44, R * 0.1, R * 0.42, R * 0.44, R * 1.5);
      shade.addColorStop(0, 'rgba(10,7,3,0)');
      shade.addColorStop(0.34, 'rgba(10,7,3,0.38)');
      shade.addColorStop(0.52, 'rgba(8,5,2,0.6)');
      shade.addColorStop(0.72, 'rgba(8,5,2,0.3)');
      shade.addColorStop(1, 'rgba(8,5,2,0)');
      g.fillStyle = shade;
      g.beginPath(); g.arc(0, 0, R * 1.005, 0, TAU); g.fill();

      // 8 · rim highlight
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = 'rgba(255,210,110,0.34)';
      g.lineWidth = 1.4;
      g.beginPath(); g.arc(0, 0, R * 1.004, 0, TAU); g.stroke();

      // 10 · golden orbital arc cradling the sphere + thin orbit rings
      g.globalCompositeOperation = 'lighter';
      var ga = g.createLinearGradient(-R * 1.14, 0, R * 1.14, 0);
      ga.addColorStop(0, 'rgba(255,210,60,0)');
      ga.addColorStop(0.18, 'rgba(255,210,60,0.4)');
      ga.addColorStop(0.5, 'rgba(255,226,150,0.7)');
      ga.addColorStop(0.8, 'rgba(255,196,54,0.55)');
      ga.addColorStop(1, 'rgba(255,196,54,0)');
      g.strokeStyle = ga;
      g.globalAlpha = 0.6;
      g.lineWidth = 2;
      g.beginPath(); g.ellipse(0, 0, R * 1.13, R * 0.64, 0, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();

      g.globalAlpha = 0.22;
      g.strokeStyle = 'rgba(255,196,80,0.9)';
      g.lineWidth = 1;
      g.save(); g.rotate(0.74); g.beginPath(); g.ellipse(0, 0, R * 1.3, R * 0.42, 0, 0, TAU); g.stroke(); g.restore();
      g.globalAlpha = 0.14;
      g.save(); g.rotate(-0.92); g.beginPath(); g.ellipse(0, 0, R * 1.22, R * 0.54, 0, 0, TAU); g.stroke(); g.restore();
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      g.restore();
    }

    // Draw the globe. Logical space is 1000×1000, centre at 500,506.
    function drawGlobe(t, slideIdx, boost, camX, camY) {
      var R = 318, CX = 500, CY = 506;
      ctx.setTransform(canvas.width / 1000, 0, 0, canvas.height / 1000, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, 1000, 1000);
      ctx.drawImage(staticCanvas, 0, 0, 1000, 1000);
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      var breathe = 1 + Math.sin(t * 0.78) * 0.008;
      var parallax = 1 - spin.grabMix;
      ctx.translate(CX + camX * 12 * parallax, CY + camY * 9 * parallax);
      ctx.scale(breathe, breathe);

      var yaw = spin.yaw + camX * 0.16 * parallax;
      var pitch = clamp(0.33 + Math.sin(t * 0.31) * 0.06 + spin.pitch, 0.04, 0.96) - camY * 0.08 * parallax;
      var cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
      var cpitch = Math.cos(pitch), spitch = Math.sin(pitch);
      var dotStep = QUALITY_DOTS[quality];

      // slide-change lift: a warm bloom over the baked core (replaces the
      // per-frame alpha rebuild of the core gradient)
      if (boost > 0.02) {
        glow(SPR.gold, 0, 0, R * 2.9, boost * 0.2);
        ctx.globalAlpha = 1;
      }

      // 3 · wireframe — project every grid point once into front/back runs
      gridRunsF.length = 0; gridRunsB.length = 0;
      for (var li = 0; li < GRID_LINES.length; li++) {
        var line = GRID_LINES[li];
        var curF = null, curB = null;
        for (var n = 0; n < line.length; n++) {
          var gp = line[n];
          var gx1 = gp[0] * cyaw + gp[2] * syaw;
          var gz1 = -gp[0] * syaw + gp[2] * cyaw;
          var gy2 = gp[1] * cpitch - gz1 * spitch;
          var gz2 = gp[1] * spitch + gz1 * cpitch;
          var gpersp = 1 + gz2 * 0.16;
          var px = gx1 * R * gpersp, py = gy2 * R * gpersp;
          if (gz2 < 0) {
            if (!curF) { curF = []; gridRunsF.push(curF); curB = null; }
            curF.push(px, py);
          } else {
            if (!curB) { curB = []; gridRunsB.push(curB); curF = null; }
            curB.push(px, py);
          }
        }
      }
      function strokeRuns(runs) {
        ctx.beginPath();
        for (var i = 0; i < runs.length; i++) {
          var run = runs[i];
          if (run.length < 4) continue;
          ctx.moveTo(run[0], run[1]);
          for (var j = 2; j < run.length; j += 2) ctx.lineTo(run[j], run[j + 1]);
        }
        ctx.stroke();
      }
      ctx.lineWidth = 1.05;
      ctx.strokeStyle = 'rgba(255,200,90,0.12)';
      strokeRuns(gridRunsB);

      // 4 · particle shell — back then front (inline projection, no arrays)
      for (var k = 0; k < 3; k++) {
        var st = DOT_STYLE[k];
        var list = sphereKinds[k];
        for (var side = 0; side < 2; side++) {
          var front = side === 1;
          ctx.beginPath();
          for (var di = 0; di < list.length; di += dotStep) {
            var p = list[di];
            var dx1 = p[0] * cyaw + p[2] * syaw;
            var dz1 = -p[0] * syaw + p[2] * cyaw;
            var dy2 = p[1] * cpitch - dz1 * spitch;
            var dz2 = p[1] * spitch + dz1 * cpitch;
            if (front ? dz2 < 0 : dz2 >= 0) continue;
            var dpersp = 1 + dz2 * 0.16;
            var dpx = dx1 * R * dpersp, dpy = dy2 * R * dpersp;
            var depth = front ? 0.5 - dz2 * 0.5 : 0.32;
            var dotR = st.size * (0.58 + 0.66 * depth) * p[3];
            ctx.moveTo(dpx + dotR, dpy);
            ctx.arc(dpx, dpy, dotR, 0, TAU);
          }
          ctx.fillStyle = st.color;
          ctx.globalAlpha = front ? st.front * 0.92 : st.back;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // 5 · wireframe — front pass
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(255,214,120,0.3)';
      strokeRuns(gridRunsF);

      // 6 · glowing ribbon fins
      ctx.globalCompositeOperation = 'lighter';
      for (var ri = 0; ri < RIBBONS.length; ri++) {
        var rb = RIBBONS[ri];
        var buf = ribBuf[ri];
        var outer = buf.outer, inner = buf.inner, centre = buf.centre;
        for (var u = 0; u <= RIB_N; u++) {
          var uu = u / RIB_N;
          var phase = rb.start + uu * rb.span;
          var lonR = t * rb.speed + rb.phase + phase * TAU;
          var latC = Math.sin(phase * Math.PI * 1.2 + t * 0.55 + rb.phase) * rb.amp + rb.tilt * 0.22;
          var wob = 1.045 + 0.06 * Math.sin(phase * 8.5 + t * 0.9 + rb.phase);
          var w = rb.width * Math.pow(Math.sin(Math.PI * uu), 0.72);
          var latO = clamp(latC + w, -1.52, 1.52), latI = clamp(latC - w, -1.52, 1.52);
          var clO = Math.cos(latO), clI = Math.cos(latI), clC = Math.cos(latC);
          var clon = Math.cos(lonR), slon = Math.sin(lonR);
          var rr = R * wob;
          var ix = u * 2;
          var o3x = clO * clon, o3y = Math.sin(latO), o3z = clO * slon;
          var x1 = o3x * cyaw + o3z * syaw, z1 = -o3x * syaw + o3z * cyaw;
          var y2 = o3y * cpitch - z1 * spitch, z2 = o3y * spitch + z1 * cpitch;
          var pp = 1 + z2 * 0.16;
          outer[ix] = x1 * rr * pp; outer[ix + 1] = y2 * rr * pp;
          var i3x = clI * clon, i3y = Math.sin(latI), i3z = clI * slon;
          x1 = i3x * cyaw + i3z * syaw; z1 = -i3x * syaw + i3z * cyaw;
          y2 = i3y * cpitch - z1 * spitch; z2 = i3y * spitch + z1 * cpitch;
          pp = 1 + z2 * 0.16;
          inner[ix] = x1 * rr * pp; inner[ix + 1] = y2 * rr * pp;
          var c3x = clC * clon, c3y = Math.sin(latC), c3z = clC * slon;
          x1 = c3x * cyaw + c3z * syaw; z1 = -c3x * syaw + c3z * cyaw;
          y2 = c3y * cpitch - z1 * spitch; z2 = c3y * spitch + z1 * cpitch;
          pp = 1 + z2 * 0.16;
          centre[ix] = x1 * rr * pp; centre[ix + 1] = y2 * rr * pp;
        }
        if (!buf.grad) {
          var grad = ctx.createLinearGradient(-R * 1.05, -R * 0.85, R * 1.05, R * 0.85);
          grad.addColorStop(0, 'rgba(' + rb.c1 + ',0)');
          grad.addColorStop(0.2, 'rgba(' + rb.c1 + ',' + (rb.alpha * 0.62) + ')');
          grad.addColorStop(0.46, 'rgba(' + rb.c1 + ',' + rb.alpha + ')');
          grad.addColorStop(0.7, 'rgba(' + rb.c2 + ',' + (rb.alpha * 0.84) + ')');
          grad.addColorStop(1, 'rgba(' + rb.c2 + ',0)');
          buf.grad = grad;
          var hi = ctx.createLinearGradient(-R, 0, R, 0);
          hi.addColorStop(0, 'rgba(255,255,255,0)');
          hi.addColorStop(0.45, 'rgba(255,255,255,0.5)');
          hi.addColorStop(0.72, 'rgba(255,240,200,0.42)');
          hi.addColorStop(1, 'rgba(255,255,255,0)');
          buf.hi = hi;
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = buf.grad;
        ctx.beginPath();
        ctx.moveTo(outer[0], outer[1]);
        for (var a1 = 1; a1 <= RIB_N; a1++) ctx.lineTo(outer[a1 * 2], outer[a1 * 2 + 1]);
        for (var a2 = RIB_N; a2 >= 0; a2--) ctx.lineTo(inner[a2 * 2], inner[a2 * 2 + 1]);
        ctx.closePath();
        ctx.fill();

        // luminous edges
        ctx.strokeStyle = rb.edge;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(outer[0], outer[1]);
        for (var a3 = 1; a3 <= RIB_N; a3++) ctx.lineTo(outer[a3 * 2], outer[a3 * 2 + 1]);
        ctx.stroke();
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(inner[0], inner[1]);
        for (var a4 = 1; a4 <= RIB_N; a4++) ctx.lineTo(inner[a4 * 2], inner[a4 * 2 + 1]);
        ctx.stroke();

        // specular centre thread
        ctx.strokeStyle = buf.hi;
        ctx.lineWidth = rb.width < 0.08 ? 1.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(centre[0], centre[1]);
        for (var a5 = 1; a5 <= RIB_N; a5++) ctx.lineTo(centre[a5 * 2], centre[a5 * 2 + 1]);
        ctx.stroke();

        // sparkle dust riding the ribbon edge
        for (var sp = 3; sp < RIB_N - 2; sp += 4) {
          var tsel = (sp + ri * 3) % 8;
          if (tsel > 2) continue;
          var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.8 + sp * 1.7 + ri * 2.1));
          var pt = tsel === 0 ? outer : (tsel === 1 ? inner : centre);
          glow(ri === 2 ? SPR.gold : SPR.white, pt[sp * 2], pt[sp * 2 + 1], 18 + tw * 14, tw * (ri === 2 ? 0.85 : 0.65));
        }
        ctx.globalAlpha = 1;
      }

      // 7 · halo dust + four-point sparkles (still additive, as before)
      for (var k2 = 0; k2 < stars.length; k2++) {
        var star = stars[k2];
        var ang = star.a + t * 0.045 * (star.rad > 1.3 ? -1 : 1);
        var rad = R * star.rad * (1 + 0.035 * Math.sin(t * 0.7 + star.ph));
        var sx = Math.cos(ang) * rad, sy = Math.sin(ang) * rad * 0.95;
        var sa = 0.22 + 0.66 * (0.5 + 0.5 * Math.sin(t * star.sp + star.ph));
        if (star.size > 1.35) {
          glow(SPR[star.spr], sx, sy, 10 + star.size * 9, sa * 0.85);
        } else {
          ctx.globalAlpha = sa;
          ctx.fillStyle = star.warm ? '#ffd66a' : '#ffedbe';
          ctx.beginPath(); ctx.arc(sx, sy, star.size, 0, TAU); ctx.fill();
        }
        if (star.cross) {
          var cr = star.size * 4.2;
          ctx.globalAlpha = sa * 0.55;
          ctx.strokeStyle = star.warm ? '#ffe9a8' : '#fff3d6';
          ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(sx - cr, sy); ctx.lineTo(sx + cr, sy); ctx.moveTo(sx, sy - cr); ctx.lineTo(sx, sy + cr); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // 9 · instrument ticks around the limb (batched into two paths)
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.rotate(t * 0.05);
      ctx.strokeStyle = 'rgba(255, 214, 96, 1)';
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (var tk = 0; tk < 72; tk++) {
        if (tk % 6 === 0) continue;
        var angM = tk / 72 * TAU;
        var cs = Math.cos(angM), sn = Math.sin(angM);
        ctx.moveTo(cs * R * 1.032, sn * R * 1.032);
        ctx.lineTo(cs * (R * 1.032 + 6), sn * (R * 1.032 + 6));
      }
      ctx.stroke();
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var tm = 0; tm < 72; tm += 6) {
        var angJ = tm / 72 * TAU;
        var csJ = Math.cos(angJ), snJ = Math.sin(angJ);
        ctx.moveTo(csJ * R * 1.032, snJ * R * 1.032);
        ctx.lineTo(csJ * (R * 1.032 + 13), snJ * (R * 1.032 + 13));
      }
      ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 1;

      // 10 · golden orbital arc + orbit rings → baked into the static layer

      // 11 · orbiting comets with trails
      ctx.globalCompositeOperation = 'lighter';
      for (var ci = 0; ci < 3; ci++) {
        var warm = ci === 2;
        var ca = t * (warm ? 0.62 : (ci === 0 ? -0.56 : 0.38)) + ci * 2.15 + 0.6;
        var erx = R * (warm ? 1.3 : 1.34), ery = R * (warm ? 0.46 : 0.42), rotC = -0.42 + ci * 0.58;
        for (var tr = 12; tr >= 0; tr--) {
          var ta = ca - tr * 0.04 * (warm ? 1 : -1);
          var ex = Math.cos(ta) * erx, ey = Math.sin(ta) * ery;
          var rx = ex * Math.cos(rotC) - ey * Math.sin(rotC);
          var ry = ex * Math.sin(rotC) + ey * Math.cos(rotC);
          if (tr === 0) {
            glow(warm ? SPR.gold : (ci === 0 ? SPR.ice : SPR.violet), rx, ry, warm ? 42 : 34, 0.95);
            glow(SPR.white, rx, ry, 12, 0.9);
          } else {
            ctx.globalAlpha = (1 - tr / 13) * (warm ? 0.72 : 0.5);
            ctx.fillStyle = warm ? '#ffd66a' : (ci === 0 ? '#ffe9a8' : '#ffd23c');
            ctx.beginPath(); ctx.arc(rx, ry, 2.5 * (1 - tr / 14), 0, TAU); ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;

      // 12 · fixed diamond glints around the globe
      var glints = [[-1.32, -0.86, 0.9], [1.27, -0.9, 0.65], [1.4, 0.42, 0.55], [-1.36, 0.52, 0.72], [0.15, -1.4, 0.62], [-0.72, 1.35, 0.5]];
      for (var gi = 0; gi < glints.length; gi++) {
        var gg = glints[gi];
        var gx = gg[0] * R, gy = gg[1] * R;
        var tw2 = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.25 + gi * 1.7), 2);
        var gs = (22 + 34 * tw2) * gg[2];
        glow(gi % 2 ? SPR.gold : SPR.white, gx, gy, gs * 1.5, tw2 * 0.75);
        ctx.globalAlpha = tw2 * 0.9;
        ctx.strokeStyle = gi % 2 ? '#ffe7a6' : '#fff3d6';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(gx - gs * 0.5, gy); ctx.lineTo(gx + gs * 0.5, gy);
        ctx.moveTo(gx, gy - gs * 0.5); ctx.lineTo(gx, gy + gs * 0.5);
        ctx.stroke();
      }

      // 13 · slide-change pulse ring
      if (boost > 0.02) {
        var pr = R * (1.08 + (1 - boost) * 0.36);
        ctx.globalAlpha = boost * 0.45;
        ctx.strokeStyle = 'rgba(255,214,110,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.stroke();
        ctx.globalAlpha = boost * 0.28;
        ctx.strokeStyle = 'rgba(255,214,96,0.9)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, pr * 1.06, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // ---- state ----------------------------------------------------------
    var slide = 0, elapsed = 0, last = 0, raf = 0, visible = false, boost = 0;
    var slideYaw = 0, swapTimer = 0;
    var camX = 0, camY = 0, tCamX = 0, tCamY = 0;
    var slowAcc = 0, slowN = 0; // adaptive-quality frame-time sampler
    var hitDirty = true, hitRect = null; // cached canvas rect for pointer hit-tests

    function applyCopy(i) {
      var sl = CONSOLE_SLIDES[i];
      if (els.eyebrow) els.eyebrow.textContent = sl.eyebrow;
      if (els.title) els.title.textContent = sl.title;
      if (els.text) els.text.textContent = sl.text;
      if (els.index) els.index.textContent = '0' + (i + 1);
      if (els.tag) els.tag.textContent = 'Live orbital field · 0' + (i + 1);
    }

    function paintDots(i) {
      for (var d = 0; d < dots.length; d++) {
        var on = d === i;
        dots[d].classList.toggle('is-active', on);
        dots[d].setAttribute('aria-selected', String(on));
        dots[d].tabIndex = on ? 0 : -1;
        dots[d].style.setProperty('--lh-p', on ? '0' : '0');
      }
    }

    function setSlide(i, instant) {
      i = ((i % CONSOLE_SLIDES.length) + CONSOLE_SLIDES.length) % CONSOLE_SLIDES.length;
      if (i === slide && !instant) return;
      slide = i;
      boost = 1;
      paintDots(i);
      if (instant || reduce.matches) {
        window.clearTimeout(swapTimer);
        if (copy) copy.classList.remove('is-swapping');
        applyCopy(i);
        return;
      }
      window.clearTimeout(swapTimer);
      if (copy) copy.classList.add('is-swapping');
      if (sweep) {
        sweep.classList.remove('is-live');
        void sweep.offsetWidth; // restart the sweep even mid-animation
        sweep.classList.add('is-live');
      }
      if (flare) {
        flare.classList.remove('is-live');
        void flare.offsetWidth;
        flare.classList.add('is-live');
      }
      swapTimer = window.setTimeout(function () {
        applyCopy(i);
        if (copy) copy.classList.remove('is-swapping');
      }, 230);
    }

    function draw() { drawGlobe(elapsed, slide, boost, camX, camY); }

    // Backing store is capped at QUALITY_CAP[quality] px on its longest edge
    // (and never exceeds 2× DPR), so fill cost stays bounded on HiDPI and
    // low-end screens alike. Small canvases (phones) keep their full 2×
    // sharpness; giant desktop canvases drop from 3387² to 1280². Repainting
    // the static layer only happens on size change.
    function sizeCanvas() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var edge = Math.max(rect.width, rect.height);
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var scale = Math.min(dpr, QUALITY_CAP[quality] / edge);
      var w = Math.max(2, Math.round(rect.width * scale));
      var h = Math.max(2, Math.round(rect.height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        paintStatic();
      }
      ctx.setTransform(w / 1000, 0, 0, h / 1000, 0, 0);
    }

    function resize() {
      hitDirty = true;
      slowAcc = 0; slowN = 0;
      sizeCanvas();
      draw();
    }

    // Physics step: one place that advances rotation, momentum and grab state.
    function stepSpin(dt) {
      spin.grabMix += ((drag.active ? 1 : 0) - spin.grabMix) * Math.min(1, dt * 9);
      if (drag.active) {
        spin.grabbed = true;
        // Track the pointer's angular velocity for the release. Targets decay
        // to zero when the pointer rests, so pausing before leaving = no kick.
        var k = 1 - Math.exp(-dt * 16);
        drag.yawVel += (drag.targetYawVel - drag.yawVel) * k;
        drag.pitchVel += (drag.targetPitchVel - drag.pitchVel) * k;
        if (performance.now() - drag.lastT > 90) {
          drag.targetYawVel = 0;
          drag.targetPitchVel = 0;
        }
        return; // while held, rotation comes straight from pointer deltas
      }
      spin.grabbed = false;
      // Free flight: momentum glides and eases smoothly back to ambient drift.
      spin.yaw += spin.yawVel * dt;
      spin.yawVel += (SPIN_IDLE - spin.yawVel) * (1 - Math.exp(-dt * SPIN_RECOVER));
      spin.pitch += spin.pitchVel * dt;
      spin.pitchVel *= Math.exp(-dt * 1.7);
      if (spin.pitch > PITCH_MAX) { spin.pitch = PITCH_MAX; spin.pitchVel = 0; }
      else if (spin.pitch < -PITCH_MAX) { spin.pitch = -PITCH_MAX; spin.pitchVel = 0; }
      if (Math.abs(spin.pitchVel) < 0.003) spin.pitchVel = 0;
    }

    function frame(ts) {
      if (!visible || document.hidden || reduce.matches || pageHeld) { raf = 0; return; }
      if (!last) last = ts;
      var rawDt = (ts - last) / 1000;
      var dt = Math.min(0.2, rawDt);
      last = ts;
      elapsed += dt;
      boost *= Math.exp(-dt * 2.6);
      var prevSlideYaw = slideYaw;
      slideYaw += (slide * 1.5 - slideYaw) * Math.min(1, dt * 2.4);
      // A held globe must stay still across carousel slide swaps: slideYaw
      // still tracks its target, but the visible yaw only takes the slide
      // offset while the globe is free.
      if (!drag.active) spin.yaw += slideYaw - prevSlideYaw;
      stepSpin(dt);
      camX += (tCamX - camX) * Math.min(1, dt * 5.5);
      camY += (tCamY - camY) * Math.min(1, dt * 5.5);

      var want = Math.floor(elapsed / (CONSOLE_MS / 1000)) % CONSOLE_SLIDES.length;
      if (want !== slide) setSlide(want, false);
      // active-dot progress ring
      if (dots[slide]) dots[slide].style.setProperty('--lh-p', ((elapsed % (CONSOLE_MS / 1000)) / (CONSOLE_MS / 1000)).toFixed(3));

      // Frame guard: on slow devices step render quality down instead of
      // stuttering (smaller backing store, then a thinned particle shell).
      // Samples in ~0.6s windows once the intro curtain has lifted; never
      // steps back up (avoids oscillation), so a fast device stays at full
      // quality. Sustained below ~36fps (avg > 28ms) triggers a step down.
      if (quality < 2 && elapsed > 2.2) {
        if (rawDt < 0.5) { slowAcc += rawDt; slowN++; } // ignore tab-switch spikes
        if (slowAcc >= 0.6 && slowN > 0) {
          var avgDt = slowAcc / slowN;
          slowAcc = 0; slowN = 0;
          if (avgDt > 0.028) {
            quality++;
            sizeCanvas();
          }
        }
      }

      draw();

      if (card) {
        var tilt = 1 - spin.grabMix;
        var moving = Math.abs(camX) + Math.abs(camY) > 0.002 || Math.abs(tCamX) + Math.abs(tCamY) > 0.002 || spin.grabMix > 0.002;
        if (moving) {
          card.style.transform = 'perspective(1800px) rotateX(' + (-camY * 2.6 * tilt).toFixed(2) + 'deg) rotateY(' + (camX * 3.4 * tilt).toFixed(2) + 'deg)';
        } else if (card.style.transform) {
          card.style.transform = '';
        }
      }
      raf = window.requestAnimationFrame(frame);
    }

    function start() {
      if (raf || !visible || document.hidden || reduce.matches || pageHeld) return;
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }
    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    }

    function goTo(idx) {
      elapsed = idx * (CONSOLE_MS / 1000) + 0.02;
      spin.yaw += idx * 1.5 - slideYaw; // jump the visible yaw like before
      slideYaw = idx * 1.5;
      setSlide(idx, false);
      if (dots[idx]) dots[idx].style.setProperty('--lh-p', '0.01');
      draw();
      if (!raf) start();
    }

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        var idx = parseInt(dot.getAttribute('data-console-dot'), 10);
        if (isNaN(idx)) idx = i;
        goTo(idx);
      });
      dot.addEventListener('keydown', function (ev) {
        var n = slide;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') n = (slide + 1) % dots.length;
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') n = (slide - 1 + dots.length) % dots.length;
        else if (ev.key === 'Home') n = 0;
        else if (ev.key === 'End') n = dots.length - 1;
        else return;
        ev.preventDefault();
        goTo(n);
        dots[n].focus();
      });
    });

    // Pointer parallax + gentle card tilt (fine pointers only).
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (card) {
      card.addEventListener('pointermove', function (ev) {
        if (!fine.matches || reduce.matches) return;
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        tCamX = clamp((ev.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
        tCamY = clamp((ev.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
      });
      card.addEventListener('pointerleave', function () { tCamX = 0; tCamY = 0; });
    }

    // ---- globe grab input ----------------------------------------------
    // Geometry hit-test on the sphere (not the whole canvas square), so the
    // cursor "hits" the globe when it reaches the rim. Listening on the hero
    // keeps the globe interactive even where the copy layer sits above it.
    if (hero) {
      var ptr = { x: 0, y: 0 };
      var HIT_FRAC = 0.342; // sphere radius + limb ticks as a fraction of canvas width
      var CX_FRAC = 0.5, CY_FRAC = 0.506;

      var hitRadius = function (clientX, clientY) {
        // Cached rect: no per-pointermove layout read (refreshed on resize,
        // scroll and pointerenter).
        if (hitDirty || !hitRect) { hitRect = canvas.getBoundingClientRect(); hitDirty = false; }
        var r = hitRect;
        if (!r.width || !r.height) return 0;
        var dx = clientX - (r.left + r.width * CX_FRAC);
        var dy = clientY - (r.top + r.height * CY_FRAC);
        var hr = r.width * HIT_FRAC;
        return (dx * dx + dy * dy <= hr * hr) ? hr : 0;
      };

      var setGlobeCursor = function (hover, grabbing) {
        hero.classList.toggle('is-globe-hover', hover && !grabbing);
        hero.classList.toggle('is-globe-grabbing', hover && grabbing);
      };

      var startDrag = function (ev, hr) {
        if (reduce.matches) return;
        drag.active = true;
        drag.id = ev.pointerId;
        drag.type = ev.pointerType || 'mouse';
        drag.radius = Math.max(80, hr);
        drag.lastX = ev.clientX; drag.lastY = ev.clientY;
        drag.lastT = performance.now();
        drag.yawVel = 0; drag.pitchVel = 0;
        drag.targetYawVel = 0; drag.targetPitchVel = 0;
        // Contact stops any residual spin: the globe is now held, not coasting.
        spin.yawVel = 0; spin.pitchVel = 0;
        setGlobeCursor(true, true);
      };

      var releaseDrag = function (keepMomentum) {
        if (!drag.active) return;
        drag.active = false;
        if (keepMomentum) {
          spin.yawVel = clamp(drag.yawVel, -SPIN_MAX, SPIN_MAX);
          spin.pitchVel = clamp(drag.pitchVel, -3, 3);
        } else {
          spin.yawVel = SPIN_IDLE; spin.pitchVel = 0;
        }
        drag.yawVel = 0; drag.pitchVel = 0;
        drag.targetYawVel = 0; drag.targetPitchVel = 0;
        if (hero) hero.classList.remove('is-globe-grabbing');
      };

      var dragMove = function (ev) {
        var now = performance.now();
        var dtm = Math.max(0.004, Math.min(0.06, (now - drag.lastT) / 1000));
        var dx = ev.clientX - drag.lastX;
        var dy = ev.clientY - drag.lastY;
        drag.lastX = ev.clientX; drag.lastY = ev.clientY; drag.lastT = now;
        if (!dx && !dy) return;
        var k = 1 / drag.radius; // rad per CSS px: the surface tracks the cursor
        spin.yaw -= dx * k;      // cursor moves right → front surface spins right
        spin.pitch = clamp(spin.pitch + dy * k * 0.6, -PITCH_MAX, PITCH_MAX);
        drag.targetYawVel = clamp(-(dx * k) / dtm, -SPIN_MAX, SPIN_MAX);
        drag.targetPitchVel = clamp((dy * k * 0.6) / dtm, -3, 3);
      };

      hero.addEventListener('pointermove', function (ev) {
        if (reduce.matches) {
          if (drag.active) releaseDrag(false);
          setGlobeCursor(false, false);
          return;
        }
        ptr.x = ev.clientX; ptr.y = ev.clientY;
        var type = ev.pointerType || 'mouse';
        if (drag.active) {
          if (ev.pointerId !== drag.id) return;
          dragMove(ev);
          if (type !== 'touch' && !hitRadius(ev.clientX, ev.clientY)) {
            releaseDrag(true); // left the sphere: carry the drag velocity out as momentum
            setGlobeCursor(false, false);
          }
          return;
        }
        var hr = hitRadius(ev.clientX, ev.clientY);
        if (!hr) { setGlobeCursor(false, false); return; }
        if (type === 'touch') return; // touch grabs on pointerdown; no hover state
        startDrag(ev, hr);
      }, { passive: true });

      hero.addEventListener('pointerdown', function (ev) {
        if (reduce.matches || drag.active) return;
        var hr = hitRadius(ev.clientX, ev.clientY);
        if (!hr) return;
        ptr.x = ev.clientX; ptr.y = ev.clientY;
        startDrag(ev, hr);
        if (drag.type === 'touch' && hero.setPointerCapture) {
          try { hero.setPointerCapture(ev.pointerId); } catch (err) { /* capture is best-effort */ }
        }
      });

      window.addEventListener('pointerup', function (ev) {
        // Mouse/pen grab is hover-based; only a lifted touch releases.
        if (!drag.active || drag.type !== 'touch' || ev.pointerId !== drag.id) return;
        releaseDrag(true);
        setGlobeCursor(false, false); // a lifted finger is not hovering
      });
      window.addEventListener('pointercancel', function (ev) {
        if (!drag.active || ev.pointerId !== drag.id) return;
        releaseDrag(false);
        setGlobeCursor(false, false);
      });

      hero.addEventListener('pointerleave', function () {
        if (drag.active && drag.type !== 'touch') releaseDrag(true);
        setGlobeCursor(false, false);
      });
      window.addEventListener('blur', function () {
        if (drag.active) releaseDrag(true);
        setGlobeCursor(false, false);
      });
      document.addEventListener('visibilitychange', function () {
        if (document.hidden && drag.active) releaseDrag(false);
      });
      hero.addEventListener('pointerenter', function () { hitDirty = true; }, { passive: true });
      window.addEventListener('scroll', function () {
        hitDirty = true;
        // The globe scrolled out from under a stationary cursor: let go with momentum.
        if (!drag.active || drag.type === 'touch') return;
        if (!hitRadius(ptr.x, ptr.y)) { releaseDrag(true); setGlobeCursor(false, false); }
      }, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) { resize(); last = 0; start(); } else { stop(); if (card) card.style.transform = ''; }
      }, { threshold: 0.04 }).observe(stage);
    } else {
      visible = true;
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    document.addEventListener('lumina:hold', function (ev) {
      if (ev.detail && ev.detail.open) {
        stop();
        if (card) card.style.transform = '';
      } else if (visible) {
        start();
      }
    });

    function applyReduced() {
      if (reduce.matches) {
        stop();
        // Drop any grab/momentum and settle the globe on its static frame.
        drag.active = false;
        drag.yawVel = 0; drag.pitchVel = 0;
        drag.targetYawVel = 0; drag.targetPitchVel = 0;
        spin.yaw = 0; spin.yawVel = 0; spin.pitch = 0; spin.pitchVel = 0;
        spin.grabbed = false; spin.grabMix = 0;
        if (hero) hero.classList.remove('is-globe-hover', 'is-globe-grabbing');
        tCamX = 0; tCamY = 0; camX = 0; camY = 0;
        slideYaw = 0; elapsed = 0.4; boost = 0;
        setSlide(0, true);
        if (card) card.style.transform = '';
        dots.forEach(function (d) { d.style.setProperty('--lh-p', '0'); });
        draw();
      } else {
        spin.yawVel = SPIN_IDLE;
        start();
      }
    }
    if (reduce.addEventListener) reduce.addEventListener('change', applyReduced);

    var resizeRaf = 0;
    window.addEventListener('resize', function () {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(function () { resizeRaf = 0; resize(); });
    }, { passive: true });

    // Initial paint: copy, hexes, dots and the first static frame are valid in
    // both motion modes even before the rAF loop ticks.
    paintDots(0);
    applyCopy(0);
    resize();
    if (reduce.matches) {
      elapsed = 0.4;
      draw();
    } else {
      start();
      if (sweep) { // one soft sweep on first reveal, then on every swap
        window.setTimeout(function () {
          sweep.classList.add('is-live');
        }, 400);
        if (flare) window.setTimeout(function () {
          flare.classList.add('is-live');
        }, 550);
      }
    }
    document.fonts && document.fonts.ready ? document.fonts.ready.then(function () { resize(); }) : resize();
  }

  /* ======================================================================
     2 · LUMINA REEL — 9.0 second ident
     ====================================================================== */
  var REEL_DURATION = 9.0;

  function initReel() {
    var section = document.querySelector('[data-reel-section]') || document.querySelector('.lx-reel');
    if (!section) return;
    var canvas = section.querySelector('[data-reel-canvas]');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var stage = section.querySelector('[data-reel-stage]');
    var viewport = section.querySelector('[data-reel-view]');
    var assistBtn = section.querySelector('[data-reel-assist]');
    var assistLabel = section.querySelector('[data-reel-assist-label]');
    var chapterEl = section.querySelector('[data-reel-chapter]');
    var progressEl = section.querySelector('[data-reel-progress]');
    var clockEl = section.querySelector('[data-reel-clock]');
    var statusEl = section.querySelector('[data-reel-status]');
    var webglCanvas = section.querySelector('[data-stage-webgl]');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var finePointer = window.matchMedia('(pointer: fine)');

    /* ------------------------------------------------------------------
       Scene data (deterministic, so pause / resume / seek are exact)
    ------------------------------------------------------------------ */
    var rnd = mulberry32(0x5eed2026);
    var STARS = [];
    for (var i = 0; i < 132; i++) STARS.push({ x: rnd() * 1600, y: rnd() * 900, r: 0.5 + rnd() * 1.5, sp: 0.2 + rnd() * 0.85, ph: rnd() * TAU, warm: rnd() < 0.3 });
    var DUST = [];
    for (var d = 0; d < 34; d++) DUST.push({ x: rnd() * 1600, y: rnd() * 900, r: 5 + rnd() * 16, sp: 0.18 + rnd() * 0.42, ph: rnd() * TAU, cool: rnd() < 0.24, a: 0.18 + rnd() * 0.3 });
    var SPARKS = [];
    for (var j = 0; j < 46; j++) SPARKS.push({ a: rnd() * TAU, v: 120 + rnd() * 330, s: 0.9 + rnd() * 2.1, warm: rnd() < 0.6 });
    var ORBIT = [];
    for (var k = 0; k < 170; k++) ORBIT.push({ a0: rnd() * TAU, r: 250 + rnd() * 340, sp: 0.35 + rnd() * 0.95, dir: rnd() < 0.5 ? 1 : -1, size: 0.9 + rnd() * 2.1, warm: rnd() < 0.62, ph: rnd() * TAU, lag: rnd() * 0.6 });
    var SHARDS = [];
    for (var h = 0; h < 7; h++) SHARDS.push({ a: rnd() * TAU, d: 180 + rnd() * 240, s: 7 + rnd() * 12, r0: rnd() * TAU, spin: (rnd() - 0.5) * 3.2, warm: rnd() < 0.55 });
    var CRYSTAL = { outer: [], inner: [] };
    for (var c = 0; c < 8; c++) {
      var ca = -Math.PI / 2 + c / 8 * TAU + (c % 2 ? 0.05 : -0.045);
      var cr = (c % 2 ? 226 : 256);
      CRYSTAL.outer.push([Math.cos(ca) * cr * 0.82, Math.sin(ca) * cr]);
      CRYSTAL.inner.push([Math.cos(ca) * 86, Math.sin(ca) * 104]);
    }

    function makeSprite(rgb) {
      var sprite = document.createElement('canvas');
      sprite.width = sprite.height = 64;
      var sg = sprite.getContext('2d');
      if (!sg) return null;
      var gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(' + rgb + ',0.95)');
      gr.addColorStop(0.35, 'rgba(' + rgb + ',0.48)');
      gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      sg.fillStyle = gr;
      sg.fillRect(0, 0, 64, 64);
      return sprite;
    }
    var SPR_GOLD = makeSprite('255,208,96');
    var SPR_COOL = makeSprite('176,196,255');

    // Blender-rendered 3D gemstone: 30 frames (6 x 5 atlas, 432 x 432 each)
    // loaded lazily when the stage approaches the viewport. Until it arrives
    // (or if it fails) the film falls back to the vector crystal.
    var GEM = { src: 'assets/img/gem-spin.webp', cols: 6, rows: 5, frames: 30, fw: 432, fh: 432, drawW: 584, drawH: 584 };
    var gemSheet = new Image();
    var gemReady = false, gemRequested = false;
    gemSheet.decoding = 'async';
    gemSheet.onload = function () {
      gemReady = true;
      if (state !== ST.PLAYING) drawReel(t);
    };
    gemSheet.onerror = function () { gemReady = false; };
    function ensureGem() {
      if (gemRequested) return;
      gemRequested = true;
      gemSheet.src = GEM.src;
    }

    var cl = function (v, a, b) { return clamp((v - a) / (b - a), 0, 1); };
    var bell = function (v, center, width) {
      var x = Math.abs(v - center) / width;
      return x >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * x);
    };

    function drawSpaced(g, txt, cx, y, spacing, color) {
      g.save();
      g.textAlign = 'left';
      var total = 0, ws = [];
      for (var a = 0; a < txt.length; a++) { var w = g.measureText(txt[a]).width; ws.push(w); total += w + spacing; }
      total -= spacing;
      var x = cx - total / 2;
      g.fillStyle = color;
      for (var b = 0; b < txt.length; b++) { g.fillText(txt[b], x, y); x += ws[b] + spacing; }
      g.restore();
    }

    function drawFloor(g, gridA) {
      g.save();
      g.strokeStyle = 'rgba(255,214,90,0.09)';
      g.lineWidth = 1;
      g.globalAlpha = gridA;
      for (var i = 1; i <= 10; i++) {
        var yy = 600 + i * i * 3.1;
        if (yy > 905) break;
        g.beginPath(); g.moveTo(0, yy); g.lineTo(1600, yy); g.stroke();
      }
      for (var v = -10; v <= 10; v++) {
        var xt = 800 + v * 38;
        g.beginPath(); g.moveTo(xt, 600); g.lineTo(800 + (xt - 800) * 4.4, 900); g.stroke();
      }
      g.restore();
    }

    function radialFlash(g, alpha) {
      if (alpha <= 0.002) return;
      var fl = g.createRadialGradient(800, 450, 30, 800, 450, 880);
      fl.addColorStop(0, 'rgba(255,228,158,' + (alpha * 0.3).toFixed(3) + ')');
      fl.addColorStop(0.55, 'rgba(255,212,104,' + (alpha * 0.14).toFixed(3) + ')');
      fl.addColorStop(1, 'rgba(255,200,80,0)');
      g.fillStyle = fl;
      g.fillRect(0, 0, 1600, 900);
    }

    /* ------------------------------------------------------------------
       Canvas film — drawn on a transparent buffer with a soft elliptical
       vignette and feathered edges, so no rectangular video boundary can
       ever appear at any stage aspect ratio.
    ------------------------------------------------------------------ */
    var VIEW = { s: 1, ox: 0, oy: 0, w: 0, h: 0 };

    // Vector fallback used only until the Blender sprite sheet has decoded
    // (or if it cannot load). Same silhouette and timings as the old crystal.
    function drawFallbackCrystal(g, t, built, outP) {
      var N = 8, alive = built * (1 - outP);
      g.save();
      for (var fi = 0; fi < N; fi++) {
        var fp = easeOut(cl(t, 6.3 + fi * 0.03, 6.85 + fi * 0.03)) * (1 - outP);
        if (fp <= 0.01) continue;
        var oA = CRYSTAL.outer[fi], oB = CRYSTAL.outer[(fi + 1) % N], iA = CRYSTAL.inner[fi], iB = CRYSTAL.inner[(fi + 1) % N];
        var fg = g.createLinearGradient(iA[0], iA[1], (oA[0] + oB[0]) / 2, (oA[1] + oB[1]) / 2);
        var bright = fi % 2 === 0;
        fg.addColorStop(0, bright ? 'rgba(255,244,205,' + (0.62 * fp) + ')' : 'rgba(255,210,60,' + (0.5 * fp) + ')');
        fg.addColorStop(1, bright ? 'rgba(240,162,42,' + (0.42 * fp) + ')' : 'rgba(150,86,16,' + (0.5 * fp) + ')');
        g.fillStyle = fg;
        g.beginPath(); g.moveTo(oA[0], oA[1]); g.lineTo(oB[0], oB[1]); g.lineTo(iB[0], iB[1]); g.lineTo(iA[0], iA[1]); g.closePath(); g.fill();
      }
      var tp = easeOut(cl(t, 6.38, 6.92)) * (1 - outP);
      if (tp > 0.01) {
        var tg2 = g.createLinearGradient(-80, -90, 80, 90);
        tg2.addColorStop(0, 'rgba(255,247,214,' + (0.75 * tp) + ')');
        tg2.addColorStop(0.55, 'rgba(255,214,92,' + (0.62 * tp) + ')');
        tg2.addColorStop(1, 'rgba(214,132,28,' + (0.6 * tp) + ')');
        g.fillStyle = tg2;
        g.beginPath();
        for (var ti = 0; ti < N; ti++) { if (ti === 0) g.moveTo(CRYSTAL.inner[ti][0], CRYSTAL.inner[ti][1]); else g.lineTo(CRYSTAL.inner[ti][0], CRYSTAL.inner[ti][1]); }
        g.closePath(); g.fill();
      }
      var wire = function (idx) { return easeOutExpo(cl(t, 5.76 + idx * 0.035, 6.42 + idx * 0.035)); };
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(255,236,168,' + (0.82 * alive) + ')';
      g.lineWidth = 2.2;
      g.globalAlpha = 1;
      var drawEdge = function (pA, pB, p) { if (p <= 0) return; g.beginPath(); g.moveTo(pA[0], pA[1]); g.lineTo(pA[0] + (pB[0] - pA[0]) * p, pA[1] + (pB[1] - pA[1]) * p); g.stroke(); };
      for (var w1 = 0; w1 < N; w1++) drawEdge(CRYSTAL.outer[w1], CRYSTAL.outer[(w1 + 1) % N], wire(w1));
      for (var w2 = 0; w2 < N; w2++) drawEdge(CRYSTAL.inner[w2], CRYSTAL.outer[w2], wire(w2 + 2));
      for (var w3 = 0; w3 < N; w3++) drawEdge(CRYSTAL.inner[w3], CRYSTAL.inner[(w3 + 1) % N], wire(w3 + 4));
      g.restore();
    }

    function drawFilm(g, t) {
      // ---- soft dark film vignette (no hard rect) ---------------------
      g.save();
      g.translate(800, 450);
      g.scale(1, 0.68);
      var vg = g.createRadialGradient(0, 0, 40, 0, 0, 900);
      vg.addColorStop(0, 'rgba(7,6,12,0.97)');
      vg.addColorStop(0.55, 'rgba(7,6,12,0.9)');
      vg.addColorStop(0.82, 'rgba(7,6,12,0.58)');
      vg.addColorStop(1, 'rgba(7,6,12,0)');
      g.fillStyle = vg;
      g.beginPath(); g.arc(0, 0, 880, 0, TAU); g.fill();
      g.restore();

      // ---- chapter-coloured light field (depth wash) ------------------
      var wIgnite = bell(t, 0.95, 1.35), wType = bell(t, 2.75, 1.55), wRings = bell(t, 4.9, 1.55), wBuild = bell(t, 6.85, 1.5), wMark = bell(t, 8.4, 1.3);
      g.save();
      g.globalCompositeOperation = 'lighter';
      var rg = g.createRadialGradient(1240, 500, 20, 1240, 500, 660);
      rg.addColorStop(0, 'rgba(255,160,44,' + (0.05 + 0.12 * wRings + 0.09 * wBuild + 0.06 * wIgnite).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(255,140,30,0)');
      g.fillStyle = rg; g.fillRect(420, 0, 1180, 900);
      var lg = g.createRadialGradient(360, 470, 20, 360, 470, 620);
      lg.addColorStop(0, 'rgba(123,108,255,' + (0.045 + 0.12 * wRings + 0.09 * wBuild + 0.08 * wType + 0.04 * wMark).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(123,108,255,0)');
      g.fillStyle = lg; g.fillRect(0, 0, 1000, 900);
      var tgA = 0.025 + 0.06 * wType + 0.055 * wMark + 0.035 * wBuild;
      var tg = g.createRadialGradient(800, 180, 30, 800, 180, 740);
      tg.addColorStop(0, 'rgba(255,244,214,' + tgA.toFixed(3) + ')');
      tg.addColorStop(1, 'rgba(255,224,150,0)');
      g.fillStyle = tg; g.fillRect(0, 0, 1600, 800);

      // ---- slow volumetric fan from above -----------------------------
      var fanA = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.66));
      for (var r = 0; r < 7; r++) {
        var ang = -Math.PI / 2 + (r - 3) * 0.2 + Math.sin(t * 0.23 + r * 1.7) * 0.05;
        var len = 800 + (r % 3) * 70;
        var spread = 0.042 + (r % 2) * 0.022;
        var x1 = 800 + Math.cos(ang) * 46, y1 = -52 + Math.sin(ang) * 46;
        var x2 = 800 + Math.cos(ang - spread) * len, y2 = -52 + Math.sin(ang - spread) * len;
        var x3 = 800 + Math.cos(ang + spread) * len, y3 = -52 + Math.sin(ang + spread) * len;
        var rg2 = g.createLinearGradient(800, -20, 800, 760);
        var ra = (0.018 + 0.028 * (0.5 + 0.5 * Math.sin(t * 0.8 + r * 2.1))) * fanA;
        rg2.addColorStop(0, 'rgba(255,238,180,' + ra.toFixed(3) + ')');
        rg2.addColorStop(0.55, 'rgba(255,206,86,' + (ra * 0.5).toFixed(3) + ')');
        rg2.addColorStop(1, 'rgba(255,190,60,0)');
        g.fillStyle = rg2;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); g.fill();
      }
      g.restore();

      // ---- far stars ---------------------------------------------------
      for (var si = 0; si < STARS.length; si++) {
        var s = STARS[si];
        var sx = ((s.x + t * s.sp * 20) % 1640) - 20;
        var sy = s.y + Math.sin(t * s.sp + s.ph) * 6;
        g.globalAlpha = 0.1 + 0.38 * (0.5 + 0.5 * Math.sin(t * s.sp * 2 + s.ph));
        g.fillStyle = s.warm ? '#ffd23c' : '#c7d6ff';
        g.beginPath(); g.arc(sx, sy, s.r, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;

      // ---- near bokeh dust (parallax depth) ----------------------------
      if (SPR_GOLD && SPR_COOL) {
        g.globalCompositeOperation = 'lighter';
        for (var di = 0; di < DUST.length; di++) {
          var du = DUST[di];
          var dx = ((du.x + t * du.sp * 34) % 1760) - 80;
          var dy = du.y + Math.sin(t * du.sp * 0.8 + du.ph) * 26;
          var da = du.a * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * du.sp * 1.6 + du.ph)));
          g.globalAlpha = da;
          var sz = du.r * 3.2;
          g.drawImage(du.cool ? SPR_COOL : SPR_GOLD, dx - sz / 2, dy - sz / 2, sz, sz);
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      }

      // ---- (1) IGNITE 0.0 – 1.85 --------------------------------------
      if (t < 1.95) {
        var grow = easeOutExpo(cl(t, 0.05, 1.02));
        var shrink = 1 - easeIn(cl(t, 1.12, 1.72));
        var half = Math.max(0.01, 700 * grow * shrink);
        g.globalCompositeOperation = 'lighter';
        var beam = g.createLinearGradient(800 - half, 0, 800 + half, 0);
        beam.addColorStop(0, 'rgba(255,210,60,0)');
        beam.addColorStop(0.3, 'rgba(255,210,60,0.55)');
        beam.addColorStop(0.5, 'rgba(255,247,224,1)');
        beam.addColorStop(0.7, 'rgba(255,210,60,0.55)');
        beam.addColorStop(1, 'rgba(255,210,60,0)');
        g.fillStyle = beam;
        g.fillRect(800 - half, 438, half * 2, 3);
        g.globalAlpha = 0.32; g.fillRect(800 - half, 431, half * 2, 17);
        g.globalAlpha = 0.2; g.fillRect(800 - half, 414, half * 2, 52);
        g.globalAlpha = 1;
        if (t > 0.72) {
          var bp = cl(t, 0.72, 1.45);
          for (var sp = 0; sp < SPARKS.length; sp++) {
            var sk = SPARKS[sp];
            var dd = easeOutExpo(bp) * sk.v;
            g.globalAlpha = (1 - bp) * 0.85;
            g.fillStyle = sk.warm ? '#ffd23c' : '#fff3d0';
            g.beginPath(); g.arc(800 + Math.cos(sk.a) * dd * 1.5, 450 + Math.sin(sk.a) * dd * 0.6, sk.s, 0, TAU); g.fill();
          }
          g.globalAlpha = 1;
        }
        var coreA = cl(t, 0.5, 1.15) * (1 - cl(t, 1.25, 1.8));
        if (coreA > 0) {
          var crr = 160 + 170 * cl(t, 1.0, 1.78);
          var cg = g.createRadialGradient(800, 450, 0, 800, 450, crr);
          cg.addColorStop(0, 'rgba(255,255,250,' + (0.95 * coreA) + ')');
          cg.addColorStop(0.26, 'rgba(255,236,170,' + (0.8 * coreA) + ')');
          cg.addColorStop(0.6, 'rgba(255,196,58,' + (0.32 * coreA) + ')');
          cg.addColorStop(1, 'rgba(255,180,40,0)');
          g.fillStyle = cg;
          g.beginPath(); g.arc(800, 450, crr, 0, TAU); g.fill();
        }
        for (var pr = 0; pr < 3; pr++) {
          var pp = cl(t, 0.82 + pr * 0.16, 1.95 + pr * 0.16);
          if (pp > 0 && pp < 1) {
            g.globalAlpha = (1 - pp) * 0.5;
            g.strokeStyle = '#ffd23c';
            g.lineWidth = 2.2 - 1.2 * pp;
            g.beginPath();
            g.save(); g.translate(800, 450); g.scale(1, 0.68);
            g.arc(0, 0, 40 + easeOut(pp) * 560, 0, TAU);
            g.restore();
            g.stroke();
          }
        }
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      }

      // ---- (2) TYPE 1.42 – 3.98 ---------------------------------------
      if (t > 1.42 && t < 3.98) {
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        // LIGHT
        var e1 = easeOutExpo(cl(t, 1.5, 2.18)), o1 = cl(t, 3.0, 3.42);
        if (e1 > 0 && o1 < 1) {
          var a1 = e1 * (1 - o1);
          g.save();
          g.translate(800 + (1 - e1) * 220, 330 - o1 * 70);
          g.transform(1, 0, (1 - e1) * -0.16 + o1 * -0.12, 1, 0, 0);
          g.font = '700 172px Space Grotesk, system-ui, sans-serif';
          var smear1 = (1 - e1) * 140 + o1 * 120;
          for (var r1 = 4; r1 >= 0; r1--) {
            g.globalAlpha = a1 * (r1 === 0 ? 1 : 0.14 * (1 - r1 / 5));
            g.fillStyle = '#f7f3e8';
            g.fillText('LIGHT', r1 === 0 ? 0 : -smear1 * (r1 / 4), 0);
          }
          g.restore();
          g.globalAlpha = 1;
        }
        // IN
        var e2 = easeOutExpo(cl(t, 2.02, 2.5)), o2 = cl(t, 2.98, 3.38);
        if (e2 > 0 && o2 < 1) {
          g.font = '500 38px "JetBrains Mono", monospace';
          drawSpaced(g, 'IN', 800, 418, 18 + (1 - e2) * 54, 'rgba(255,210,60,' + (e2 * (1 - o2)) + ')');
        }
        // MOTION.
        var e3 = easeOutExpo(cl(t, 2.3, 3.0)), o3 = cl(t, 3.48, 3.94);
        if (e3 > 0 && o3 < 1) {
          var a3 = e3 * (1 - o3);
          var sc = 1.22 - 0.22 * e3 + o3 * 0.08;
          // soft floor reflection under the big word (depth cue)
          g.save();
          g.globalAlpha = 0.085 * a3;
          g.translate(800, 700);
          g.scale(sc, -sc * 0.34);
          g.font = '700 196px Space Grotesk, system-ui, sans-serif';
          g.fillStyle = '#ffd23c';
          g.fillText('MOTION.', 0, 0);
          g.restore();
          g.save();
          g.translate(800, 632 + o3 * 46);
          g.scale(sc, sc);
          g.font = '700 196px Space Grotesk, system-ui, sans-serif';
          var grad3 = g.createLinearGradient(0, -170, 0, 20);
          grad3.addColorStop(0, '#fff7d6');
          grad3.addColorStop(0.5, '#ffd23c');
          grad3.addColorStop(1, '#f0a22a');
          var smear3 = (1 - e3) * 120 + o3 * 140;
          for (var r3 = 4; r3 >= 0; r3--) {
            g.globalAlpha = a3 * (r3 === 0 ? 1 : 0.13 * (1 - r3 / 5));
            g.fillStyle = r3 === 0 ? grad3 : '#ffd23c';
            g.fillText('MOTION.', r3 === 0 ? 0 : -smear3 * (r3 / 4), 0);
          }
          g.restore();
          g.globalAlpha = 1;
          var ul = easeOutExpo(cl(t, 2.86, 3.4)) * (1 - o3);
          if (ul > 0) { g.fillStyle = 'rgba(255,210,60,' + (a3 * 0.9) + ')'; g.fillRect(800 - 260 * ul, 666, 520 * ul, 3); }
        }
        // captions
        var capA = cl(t, 1.9, 2.3) * (1 - cl(t, 3.3, 3.7));
        if (capA > 0) {
          g.font = '500 19px "JetBrains Mono", monospace';
          g.fillStyle = 'rgba(255,246,224,' + (capA * 0.55) + ')';
          g.textAlign = 'left'; g.fillText('01 — IGNITE', 92, 808);
          g.textAlign = 'right'; g.fillText('02 — TYPE', 1508, 808);
        }
        g.textAlign = 'center';
      }

      // ---- (3) RINGS 3.68 – 6.1 ---------------------------------------
      if (t > 3.68 && t < 6.12) {
        var flash = cl(t, 3.68, 3.78) * (1 - cl(t, 3.78, 4.15));
        if (flash > 0) radialFlash(g, flash);
        g.save();
        g.translate(800, 450);
        var exitA = 1 - cl(t, 5.72, 6.08);
        // core orb
        var coreP = easeOutExpo(cl(t, 3.78, 4.5));
        var orbR = (36 + 26 * coreP + 5 * Math.sin(t * 9) * coreP) * 2.6;
        var og = g.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, orbR));
        og.addColorStop(0, 'rgba(255,252,240,' + (0.95 * exitA * coreP) + ')');
        og.addColorStop(0.3, 'rgba(255,214,92,' + (0.8 * exitA * coreP) + ')');
        og.addColorStop(0.7, 'rgba(255,176,46,' + (0.26 * exitA * coreP) + ')');
        og.addColorStop(1, 'rgba(255,160,40,0)');
        g.fillStyle = og;
        g.beginPath(); g.arc(0, 0, Math.max(1, orbR), 0, TAU); g.fill();
        // rings
        var radii = [92, 150, 222, 304, 398, 500, 612], widths = [10, 7, 5, 3.6, 2.6, 2, 1.6];
        g.lineCap = 'round';
        for (var ri = 0; ri < radii.length; ri++) {
          var rp = easeInOut(cl(t, 3.82 + ri * 0.06, 4.75 + ri * 0.06));
          if (rp <= 0) continue;
          var R = radii[ri] * (0.86 + 0.14 * easeOut(rp));
          var dir = ri % 2 ? -1 : 1;
          var base = ri * 0.9 + t * 0.22 * dir;
          var spanA = TAU * (0.34 + 0.3 * ((ri * 3) % 5) / 5);
          g.globalAlpha = exitA * (0.85 - ri * 0.06);
          g.strokeStyle = ri % 3 === 1 ? 'rgba(143,182,255,0.9)' : '#ffd23c';
          g.lineWidth = widths[ri];
          g.shadowColor = 'rgba(255,200,60,0.75)';
          g.shadowBlur = ri < 3 ? 22 : 0;
          g.beginPath(); g.arc(0, 0, R, base, base + spanA * easeOut(rp)); g.stroke();
          g.beginPath(); g.arc(0, 0, R * 0.995, base + Math.PI * 0.9, base + Math.PI * 0.9 + spanA * 0.42 * easeOut(rp)); g.stroke();
        }
        g.shadowBlur = 0;
        g.lineCap = 'butt';
        // tick marks
        var tickA = cl(t, 4.2, 4.8) * exitA;
        if (tickA > 0) {
          g.globalAlpha = tickA;
          g.strokeStyle = 'rgba(255,214,90,0.5)';
          g.lineWidth = 1.6;
          for (var tk = 0; tk < 60; tk++) {
            var ta = tk / 60 * TAU + t * 0.08;
            var tr0 = 624, tr1 = tk % 5 === 0 ? 646 : 636;
            g.beginPath(); g.moveTo(Math.cos(ta) * tr0, Math.sin(ta) * tr0); g.lineTo(Math.cos(ta) * tr1, Math.sin(ta) * tr1); g.stroke();
          }
        }
        // orbiting particles
        g.globalCompositeOperation = 'lighter';
        var orbP = cl(t, 3.95, 4.9);
        var conv = 1 - 0.5 * easeIn(cl(t, 5.45, 6.0));
        for (var oi = 0; oi < ORBIT.length; oi++) {
          var o = ORBIT[oi];
          var orr = (o.r * easeOut(orbP) + 14 * Math.sin(t * 1.4 + o.ph)) * conv;
          var oa = o.a0 + o.dir * (t * 0.55 + o.lag) * o.sp;
          var ox = Math.cos(oa) * orr * 1.16, oy = Math.sin(oa) * orr * 0.72;
          g.globalAlpha = exitA * orbP * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.1 + o.ph)));
          g.fillStyle = o.warm ? '#ffd23c' : '#c7d6ff';
          g.beginPath(); g.arc(ox, oy, o.size, 0, TAU); g.fill();
        }
        g.restore();
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      }

      // ---- (4) BUILD 5.72 – 8.04: Blender 3D golden gemstone ----------
      if (t > 5.7 && t < 8.04) {
        var built = cl(t, 5.72, 6.45), outP = cl(t, 7.52, 7.98);
        var scaleC = (0.62 + 0.38 * easeOut(built)) * (1 - outP * 0.38);
        var blurOut = easeIn(outP);
        var alive = built * (1 - outP);
        // soft grounding pool under the gem
        g.save();
        g.globalCompositeOperation = 'lighter';
        var poolA = alive;
        if (poolA > 0.01) {
          var pg = g.createRadialGradient(800, 690, 10, 800, 690, 330);
          pg.addColorStop(0, 'rgba(255,196,70,' + (0.2 * poolA).toFixed(3) + ')');
          pg.addColorStop(1, 'rgba(255,170,40,0)');
          g.fillStyle = pg;
          g.save(); g.translate(800, 690); g.scale(1, 0.28); g.translate(-800, -690);
          g.fillRect(420, 340, 760, 700);
          g.restore();
        }
        g.restore();
        // ambient particles orbiting the gem
        g.save();
        g.globalCompositeOperation = 'lighter';
        for (var ai = 0; ai < 46; ai++) {
          var ap = ORBIT[(ai * 3) % ORBIT.length];
          var ar = 250 + (ai / 46) * 190 + 12 * Math.sin(t * 1.3 + ap.ph);
          var aa = ap.a0 + (t - 5.7) * 0.3 * ap.dir + ap.lag;
          g.globalAlpha = alive * (0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.4 + ap.ph)));
          g.fillStyle = ap.warm ? '#ffd23c' : '#c7d6ff';
          g.beginPath(); g.arc(800 + Math.cos(aa) * ar * 1.1, 454 + Math.sin(aa) * ar * 0.78, ap.size * 0.8, 0, TAU); g.fill();
        }
        // warm aura breathing behind the stone
        var aura = (0.6 + 0.4 * Math.sin(t * 2.2)) * alive;
        if (aura > 0.01) {
          var ag = g.createRadialGradient(800, 454, 20, 800, 454, 370);
          ag.addColorStop(0, 'rgba(255,214,96,' + (0.3 * aura).toFixed(3) + ')');
          ag.addColorStop(0.45, 'rgba(255,170,50,' + (0.13 * aura).toFixed(3) + ')');
          ag.addColorStop(1, 'rgba(255,150,40,0)');
          g.fillStyle = ag;
          g.fillRect(410, 50, 780, 810);
        }
        g.restore();

        // The 3D gemstone (Blender-rendered sprite sequence) turns as it
        // materialises, catches a light sweep, then dissolves into shards.
        g.save();
        g.translate(800, 454 - blurOut * 6);
        g.rotate((1 - easeOut(built)) * -0.22 + outP * 0.42);
        g.scale(scaleC, scaleC);
        if (gemReady) {
          var gf = Math.floor(((t - 5.70) / 2.40) * GEM.frames) % GEM.frames;
          if (gf < 0) gf += GEM.frames;
          var gsx = (gf % GEM.cols) * GEM.fw;
          var gsy = Math.floor(gf / GEM.cols) * GEM.fh;
          g.globalAlpha = cl(t, 5.74, 6.22) * (1 - outP);
          g.drawImage(gemSheet, gsx, gsy, GEM.fw, GEM.fh,
            -0.5 * GEM.drawW, -0.5 * GEM.drawH, GEM.drawW, GEM.drawH);
          g.globalAlpha = 1;
          var sweep = cl(t, 6.02, 6.88) * (1 - cl(t, 6.88, 7.14));
          if (sweep > 0) {
            g.save();
            g.globalCompositeOperation = 'lighter';
            g.beginPath(); g.ellipse(0, 0, 252, 268, 0, 0, TAU); g.clip();
            var sx0 = lerp(-270, 270, easeInOut(sweep));
            var sg = g.createLinearGradient(sx0 - 82, 0, sx0 + 82, 0);
            sg.addColorStop(0, 'rgba(255,244,210,0)');
            sg.addColorStop(0.5, 'rgba(255,246,214,' + (0.55 * Math.sin(Math.PI * sweep)).toFixed(3) + ')');
            sg.addColorStop(1, 'rgba(255,244,210,0)');
            g.fillStyle = sg;
            g.fillRect(sx0 - 82, -280, 164, 560);
            g.restore();
          }
        } else {
          drawFallbackCrystal(g, t, built, outP);
        }
        // core glint
        var glint = cl(t, 6.5, 6.95) * (1 - outP);
        if (glint > 0) {
          g.save();
          g.globalCompositeOperation = 'lighter';
          var gg = g.createRadialGradient(0, 0, 0, 0, 0, 150);
          gg.addColorStop(0, 'rgba(255,255,250,' + (0.75 * glint) + ')');
          gg.addColorStop(0.3, 'rgba(255,232,160,' + (0.45 * glint) + ')');
          gg.addColorStop(1, 'rgba(255,200,70,0)');
          g.fillStyle = gg;
          g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.fill();
          g.restore();
        }
        g.restore();

        // shards drifting off as the gem resolves into the wordmark
        var shP = cl(t, 7.5, 8.02);
        if (shP > 0 && shP < 1) {
          for (var sdi = 0; sdi < SHARDS.length; sdi++) {
            var sh = SHARDS[sdi];
            var sd = easeOut(shP) * sh.d;
            g.save();
            g.translate(800 + Math.cos(sh.a) * sd * 1.2, 454 + Math.sin(sh.a) * sd * 0.8 - shP * 46);
            g.rotate(sh.r0 + shP * sh.spin);
            g.globalAlpha = (1 - shP) * 0.85;
            g.fillStyle = sh.warm ? '#ffd23c' : '#fff1c2';
            g.beginPath(); g.moveTo(-sh.s, 0); g.lineTo(0, -sh.s * 0.8); g.lineTo(sh.s, 0); g.lineTo(0, sh.s * 0.6); g.closePath(); g.fill();
            g.restore();
          }
          g.globalAlpha = 1;
        }
        // build flash
        var bfl = cl(t, 5.74, 5.86) * (1 - cl(t, 5.86, 6.3));
        if (bfl > 0) radialFlash(g, bfl * 0.8);
      }

      // ---- (5) MARK 7.5 – 9.0 (final frame fully composes at 9.0) -----
      if (t > 7.5) {
        // warm bloom behind the wordmark
        var bloomA = easeOut(cl(t, 7.8, 8.6));
        if (bloomA > 0) {
          g.save();
          g.globalCompositeOperation = 'lighter';
          var wb = g.createRadialGradient(800, 446, 20, 800, 446, 470);
          wb.addColorStop(0, 'rgba(255,204,84,' + (0.17 * bloomA).toFixed(3) + ')');
          wb.addColorStop(0.55, 'rgba(255,170,50,' + (0.07 * bloomA).toFixed(3) + ')');
          wb.addColorStop(1, 'rgba(255,160,40,0)');
          g.fillStyle = wb;
          g.fillRect(280, 0, 1040, 900);
          g.restore();
        }
        var mm = easeOutBack(cl(t, 7.54, 8.02));
        g.font = '700 122px Space Grotesk, system-ui, sans-serif';
        g.textBaseline = 'alphabetic';
        var word = 'LUMINA', track = 9, tw = 0, cw = [];
        for (var ci = 0; ci < word.length; ci++) { var wch = g.measureText(word[ci]).width; cw.push(wch); tw += wch + track; }
        tw -= track;
        var gap = 40, markW = 58, total = markW + gap + tw;
        var startX = 800 - total / 2, markX = startX + markW / 2, baseY = 478;
        // underline rule
        var rule = easeOutExpo(cl(t, 7.92, 8.46));
        if (rule > 0) { g.fillStyle = 'rgba(255,210,60,0.55)'; g.fillRect(800 - 290 * rule, 602, 580 * rule, 1.5); }
        // gemstone mark (Blender still from the spin sheet; vector diamond fallback)
        if (mm > 0) {
          g.save();
          g.translate(markX, baseY - 46);
          g.scale(mm, mm);
          g.rotate((1 - cl(t, 7.54, 8.02)) * 0.6);
          if (gemReady) {
            var mh = 104, mw = mh * GEM.fw / GEM.fh;
            g.drawImage(gemSheet, 0, 0, GEM.fw, GEM.fh, -0.5 * mw, -0.5 * mh, mw, mh);
            var gl = cl(t, 8.1, 8.35) * (1 - cl(t, 8.35, 8.7));
            if (gl > 0) {
              g.globalCompositeOperation = 'lighter';
              var mg2 = g.createRadialGradient(-8, -12, 0, -8, -12, 30 + 24 * gl);
              mg2.addColorStop(0, 'rgba(255,255,250,' + (gl * 0.95) + ')');
              mg2.addColorStop(1, 'rgba(255,220,120,0)');
              g.fillStyle = mg2; g.beginPath(); g.arc(-8, -12, 30 + 24 * gl, 0, TAU); g.fill();
            }
          } else {
            var mg = g.createLinearGradient(-34, -46, 34, 46);
            mg.addColorStop(0, '#fff3c4'); mg.addColorStop(0.5, '#ffd23c'); mg.addColorStop(1, '#e08f1c');
            g.fillStyle = mg;
            g.beginPath(); g.moveTo(0, -46); g.lineTo(34, 0); g.lineTo(0, 46); g.lineTo(-34, 0); g.closePath(); g.fill();
            g.strokeStyle = 'rgba(255,250,230,0.65)'; g.lineWidth = 1.6;
            g.beginPath(); g.moveTo(0, -46); g.lineTo(0, 46); g.moveTo(-34, 0); g.lineTo(0, -12); g.lineTo(34, 0); g.stroke();
            var glf = cl(t, 8.1, 8.35) * (1 - cl(t, 8.35, 8.7));
            if (glf > 0) { g.fillStyle = 'rgba(255,255,255,' + (glf * 0.9) + ')'; g.beginPath(); g.arc(-8, -14, 6 + 10 * glf, 0, TAU); g.fill(); }
          }
          g.restore();
        }
        // letters
        g.font = '700 122px Space Grotesk, system-ui, sans-serif';
        g.textAlign = 'left';
        g.fillStyle = '#f7f3e8';
        var lx = startX + markW + gap;
        for (var li = 0; li < word.length; li++) {
          var le = easeOutExpo(cl(t, 7.62 + li * 0.045, 8.14 + li * 0.045));
          if (le > 0) { g.globalAlpha = le; g.fillText(word[li], lx, baseY + (1 - le) * 58); }
          lx += cw[li] + track;
        }
        g.globalAlpha = 1;
        // glint sweep across the wordmark
        var sw = cl(t, 8.2, 8.62);
        if (sw > 0 && sw < 1) {
          var sxm = lerp(startX + markW + gap - 80, startX + total + 80, easeInOut(sw));
          var sg = g.createLinearGradient(sxm - 70, 0, sxm + 70, 0);
          sg.addColorStop(0, 'rgba(255,247,224,0)'); sg.addColorStop(0.5, 'rgba(255,247,224,' + (0.55 * Math.sin(Math.PI * sw)) + ')'); sg.addColorStop(1, 'rgba(255,247,224,0)');
          g.fillStyle = sg;
          g.fillRect(sxm - 70, baseY - 118, 140, 140);
        }
        // tagline
        var tg3 = easeOutExpo(cl(t, 8.02, 8.52));
        if (tg3 > 0) {
          g.font = '500 22px "JetBrains Mono", monospace';
          drawSpaced(g, 'MOTION-FIRST DESIGN STUDIO', 800, 566, 14 - (1 - tg3) * 10, 'rgba(255,246,224,' + (0.72 * tg3) + ')');
        }
        // corner captions
        var co = cl(t, 7.9, 8.3);
        if (co > 0) {
          g.font = '500 18px "JetBrains Mono", monospace';
          g.fillStyle = 'rgba(255,246,224,' + (0.45 * co) + ')';
          g.textAlign = 'left'; g.fillText('EST. 2026', 92, 808);
          g.textAlign = 'right'; g.fillText('LISBON — 38.72°N', 1508, 808);
          g.textAlign = 'center';
        }
      }
    }

    function featherFilm(g) {
      g.save();
      g.globalCompositeOperation = 'destination-out';
      // top & bottom dissolve into the stage atmosphere / dawn
      var ft = g.createLinearGradient(0, 0, 0, 120);
      ft.addColorStop(0, 'rgba(0,0,0,1)');
      ft.addColorStop(0.4, 'rgba(0,0,0,0.55)');
      ft.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = ft; g.fillRect(0, 0, 1600, 120);
      var fb = g.createLinearGradient(0, 830, 0, 900);
      fb.addColorStop(0, 'rgba(0,0,0,0)');
      fb.addColorStop(0.45, 'rgba(0,0,0,0.3)');
      fb.addColorStop(0.8, 'rgba(0,0,0,0.8)');
      fb.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = fb; g.fillRect(0, 830, 1600, 70);
      // sides, softly feathered
      var fl = g.createLinearGradient(0, 0, 90, 0);
      fl.addColorStop(0, 'rgba(0,0,0,0.9)'); fl.addColorStop(0.45, 'rgba(0,0,0,0.32)'); fl.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = fl; g.fillRect(0, 0, 90, 900);
      var fr = g.createLinearGradient(1510, 0, 1600, 0);
      fr.addColorStop(0, 'rgba(0,0,0,0)'); fr.addColorStop(0.55, 'rgba(0,0,0,0.32)'); fr.addColorStop(1, 'rgba(0,0,0,0.9)');
      g.fillStyle = fr; g.fillRect(1510, 0, 90, 900);
      g.restore();
    }

    function drawReel(t) {
      var cw = canvas.width, ch = canvas.height;
      if (!cw || !ch || VIEW.w < 2) return;
      var g = ctx;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      g.shadowBlur = 0;
      g.clearRect(0, 0, cw, ch);
      g.setTransform(VIEW.s, 0, 0, VIEW.s, VIEW.ox, VIEW.oy);
      drawFilm(g, t);
      featherFilm(g);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      g.shadowBlur = 0;
    }

    /* ------------------------------------------------------------------
       Optional WebGL light field — low-res volumetric shafts + fog.
       Layer 0 of the stage (behind the reel canvas). Any failure (no
       WebGL, shader error, context loss) quietly falls back to CSS rays.
    ------------------------------------------------------------------ */
    var webgl = null;
    var glFailed = false;

    function initWebGL() {
      if (reduce.matches || !webglCanvas || !stage || glFailed) return;
      try {
        var opts = { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' };
        var gl = webglCanvas.getContext('webgl', opts) || webglCanvas.getContext('experimental-webgl', opts);
        if (!gl) throw new Error('webgl unavailable');
        var vsSrc = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
        var fsSrc = [
          'precision mediump float;',
          'uniform vec2 uRes; uniform float uTime; uniform float uLight; uniform float uWarm;',
          'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }',
          'float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }',
          'void main(){',
          '  vec2 uv = gl_FragCoord.xy / uRes;',
          '  float aspect = uRes.x / uRes.y;',
          '  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5) * 2.0;',
          '  vec2 d = p - vec2(0.0, 0.44);',
          '  float dist = length(d);',
          '  float ang = atan(d.x, -d.y);',
          '  float rays = 0.55 * sin(ang * 9.0 + uTime * 0.2 + sin(uTime * 0.11) * 1.4);',
          '  rays += 0.30 * sin(ang * 17.0 - uTime * 0.15 + 1.7);',
          '  rays += 0.15 * sin(ang * 31.0 + uTime * 0.27);',
          '  rays = smoothstep(-0.25, 0.9, rays * 0.5 + 0.5);',
          '  float fall = smoothstep(0.02, 0.34, dist) * (1.0 - smoothstep(0.42, 1.4, dist));',
          '  float shaft = rays * fall;',
          '  float fog = noise(p * 1.5 + vec2(uTime * 0.03, -uTime * 0.045)) * noise(p * 3.1 - vec2(uTime * 0.035, uTime * 0.02));',
          '  fog = smoothstep(0.06, 0.62, fog) * (1.0 - smoothstep(0.4, 1.25, dist));',
          '  float breathe = 0.82 + 0.18 * sin(uTime * 0.7);',
          '  float light = shaft * 0.42 + fog * 0.09;',
          '  vec3 gold = vec3(1.0, 0.78, 0.3);',
          '  vec3 honey = vec3(1.0, 0.56, 0.16);',
          '  vec3 ivory = vec3(1.0, 0.93, 0.76);',
          '  vec3 col = mix(honey, gold, rays) * light * breathe;',
          '  col = mix(col, ivory, uWarm * 0.35);',
          '  vec3 rgb = col * uLight;',
          '  float m = max(rgb.r, max(rgb.g, rgb.b));',
          '  float a = clamp(m, 0.0, 0.34);',
          '  if (m > a && m > 0.0001) rgb *= a / m;',
          '  gl_FragColor = vec4(rgb, a);',
          '}'
        ].join('\n');
        var compile = function (type, src) {
          var sh = gl.createShader(type);
          gl.shaderSource(sh, src); gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { var info = gl.getShaderInfoLog(sh); gl.deleteShader(sh); throw new Error('shader: ' + info); }
          return sh;
        };
        var vs = compile(gl.VERTEX_SHADER, vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsSrc);
        var prog = gl.createProgram();
        gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(prog));
        gl.deleteShader(vs); gl.deleteShader(fs);
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        gl.useProgram(prog);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        webgl = {
          gl: gl, prog: prog, buf: buf, w: 0, h: 0, lost: false,
          uRes: gl.getUniformLocation(prog, 'uRes'),
          uTime: gl.getUniformLocation(prog, 'uTime'),
          uLight: gl.getUniformLocation(prog, 'uLight'),
          uWarm: gl.getUniformLocation(prog, 'uWarm')
        };
        webglCanvas.addEventListener('webglcontextlost', function (ev) {
          ev.preventDefault();
          if (webgl) webgl.lost = true;
          if (stage) { stage.classList.add('is-no-webgl'); stage.classList.remove('has-webgl'); }
        }, false);
        stage.classList.remove('is-no-webgl');
        stage.classList.add('has-webgl');
        resizeWebGL();
      } catch (err) {
        glFailed = true;
        webgl = null;
        if (stage) { stage.classList.add('is-no-webgl'); stage.classList.remove('has-webgl'); }
      }
    }

    function resizeWebGL() {
      if (!webgl || webgl.lost) return;
      var rect = webglCanvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      var scale = (quality >= 2 ? 0.5 : 0.38) * Math.min(window.devicePixelRatio || 1, 1.25);
      var w = Math.max(64, Math.round(rect.width * scale));
      var h = Math.max(36, Math.round(rect.height * scale));
      if (webgl.w !== w || webgl.h !== h) {
        webglCanvas.width = w; webglCanvas.height = h; webgl.w = w; webgl.h = h;
        webgl.gl.viewport(0, 0, w, h);
      }
    }

    function drawWebGL(time) {
      if (!webgl || webgl.lost || reduced || glFailed || !webgl.w) return;
      var gl = webgl.gl;
      gl.useProgram(webgl.prog);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(webgl.uRes, webgl.w, webgl.h);
      gl.uniform1f(webgl.uTime, time);
      gl.uniform1f(webgl.uLight, 0.35 + 0.65 * cl(time, 0.1, 1.5));
      gl.uniform1f(webgl.uWarm, Math.min(1, bell(time, 2.7, 1.5) * 0.7 + bell(time, 8.3, 1.2) * 0.8));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function destroyWebGL() {
      if (!webgl) return;
      try {
        var ext = webgl.gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
      } catch (err) {}
      webgl = null;
      if (stage) stage.classList.remove('has-webgl');
    }

    function ensureWebGL() {
      if (reduced || webgl || glFailed) return;
      initWebGL();
    }

    /* ------------------------------------------------------------------
       Playback state machine
       idle → playing ⇄ paused → completed → resetting → playing
    ------------------------------------------------------------------ */
    var ST = { IDLE: 'idle', PLAYING: 'playing', PAUSED: 'paused', COMPLETED: 'completed', RESETTING: 'resetting' };
    var state = ST.IDLE;
    var t = 0;
    var reduced = reduce.matches;
    var destroyed = false;
    var config = {
      duration: REEL_DURATION,
      restTime: REEL_DURATION,
      playThreshold: 0.6,
      pauseThreshold: 0.2,
      absenceResetMs: 45000,
      restRevisitMs: 1500,
      autoRestartMs: 4000,
      resetFadeMs: 300,
      blockAutoplay: false
    };
    var quality = 2;
    var ratio = -1;
    var hasLeft = false;
    var leftAt = 0;
    var hiddenAt = 0;
    var tabHidden = !!document.hidden;
    var autoPaused = false;
    var autoPausedAt = 0;
    var pausedByUser = false;
    var autoplayBlocked = false;
    var resetTimer = 0;
    var restartTimer = 0;
    var announcedComplete = false;
    var rafId = 0;
    var lastTs = 0;
    var attemptSeq = 0;
    var stateHistory = [{ state: ST.IDLE, reason: 'init', t: 0, at: 0 }];
    var frameAcc = 0, frameCount = 0, slowStreak = 0;
    var now = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };

    var CH_NAMES = ['Ignite', 'Type', 'Rings', 'Build', 'Mark'];
    var CH_UNTIL = [1.85, 3.98, 6.1, 7.97, 10];
    function chapterAt(v) {
      for (var i = 0; i < CH_UNTIL.length; i++) if (v < CH_UNTIL[i]) return CH_NAMES[i];
      return 'Mark';
    }
    function fmt(v) {
      var tenths = Math.floor(Math.max(0, v) * 10 + 1e-6);
      var s = Math.floor(tenths / 10), d = tenths % 10;
      return '00:0' + s + '.' + d;
    }
    function announce(msg) {
      if (statusEl) statusEl.textContent = msg;
    }

    var lastUI = { clock: '', chapter: '', mode: '', label: '', disabled: null, aria: '' };
    function chapterLabel() {
      var ch = chapterAt(t);
      if (reduced) return 'Static · ' + ch;
      if (state === ST.COMPLETED) return 'Resting · ' + ch;
      if (state === ST.PAUSED) return (autoplayBlocked ? 'Ready · ' : 'Paused · ') + ch;
      if (state === ST.RESETTING) return 'Rewinding';
      if (state === ST.IDLE) return 'Standing by';
      return ch;
    }
    function assistSpec() {
      if (reduced) return { mode: 'static', text: 'Static', aria: 'Reel held static (reduced motion)', disabled: true };
      if (state === ST.COMPLETED) return { mode: 'pause', text: 'Pause', aria: 'Pause reel', disabled: false };
      if (state === ST.PLAYING || state === ST.RESETTING) return { mode: 'pause', text: 'Pause', aria: 'Pause reel', disabled: false };
      if (autoplayBlocked) return { mode: 'play', text: 'Play', aria: 'Play reel (autoplay blocked)', disabled: false };
      return { mode: 'play', text: 'Play', aria: 'Play reel', disabled: false };
    }
    function updateUI(force) {
      var progress = state === ST.COMPLETED ? 1 : clamp(t / config.duration, 0, 1);
      if (progressEl) progressEl.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
      var clockTxt = fmt(state === ST.COMPLETED ? config.restTime : t);
      if (clockEl && (force || clockTxt !== lastUI.clock)) { clockEl.textContent = clockTxt; lastUI.clock = clockTxt; }
      var chTxt = chapterLabel();
      if (chapterEl && (force || chTxt !== lastUI.chapter)) { chapterEl.textContent = chTxt; lastUI.chapter = chTxt; }
      var spec = assistSpec();
      if (assistBtn) {
        if (force || spec.mode !== lastUI.mode) { assistBtn.dataset.mode = spec.mode; lastUI.mode = spec.mode; }
        if (assistLabel && (force || spec.text !== lastUI.label)) { assistLabel.textContent = spec.text; lastUI.label = spec.text; }
        if (force || spec.disabled !== lastUI.disabled) { assistBtn.disabled = spec.disabled; lastUI.disabled = spec.disabled; }
        if (force || spec.aria !== lastUI.aria) { assistBtn.setAttribute('aria-label', spec.aria); lastUI.aria = spec.aria; }
      }
    }
    function syncClasses() {
      var cls = section.classList;
      cls.remove('is-idle', 'is-playing', 'is-paused', 'is-completed', 'is-resetting');
      cls.add('is-' + state);
      cls.toggle('is-reduced', reduced);
      section.setAttribute('data-reel-state', state);
    }
    function setState(next, reason) {
      if (state === next) { syncClasses(); updateUI(true); return; }
      var prev = state;
      state = next;
      stateHistory.push({ state: next, reason: reason || '', from: prev, t: +t.toFixed(3), at: +now().toFixed(1) });
      if (stateHistory.length > 80) stateHistory.shift();
      syncClasses();
      updateUI(true);
      try {
        section.dispatchEvent(new CustomEvent('lumina:reelstate', { bubbles: true, detail: { state: next, prev: prev, reason: reason || '', t: t, reduced: reduced } }));
      } catch (err) {}
    }

    function cancelLoop() {
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      lastTs = 0;
    }
    function canAutoPlay() {
      return !destroyed && !reduced && !tabHidden && ratio + 1e-3 >= config.playThreshold;
    }
    function trackQuality(dt) {
      if (dt <= 0 || dt > 0.25) return;
      frameAcc += dt; frameCount++;
      if (frameCount < 40) return;
      var avg = frameAcc / frameCount;
      frameAcc = 0; frameCount = 0;
      slowStreak = avg > 0.028 ? slowStreak + 1 : Math.max(0, slowStreak - 1);
      if (slowStreak >= 2 && quality > 0) {
        slowStreak = 0;
        quality--;
        if (quality === 0) {
          destroyWebGL();
          if (stage) { stage.classList.add('is-no-webgl'); stage.classList.remove('has-webgl'); }
        } else {
          resizeWebGL();
        }
        resizeCanvas();
      }
    }
    var holdPausedLoop = false;
    function frame(ts) {
      rafId = 0;
      if (destroyed || state !== ST.PLAYING || reduced || tabHidden || pageHeld) return;
      if (!lastTs) lastTs = ts;
      var raw = (ts - lastTs) / 1000;
      lastTs = ts;
      var dt = Math.min(0.25, Math.max(0, raw));
      trackQuality(raw);
      if (state !== ST.PLAYING) return;
      t += dt;
      if (t >= config.restTime) { finish(); return; }
      drawReel(t);
      drawWebGL(t);
      updateUI(false);
      rafId = window.requestAnimationFrame(frame);
    }
    function startLoop() {
      if (rafId || destroyed || state !== ST.PLAYING || reduced || tabHidden || pageHeld) return;
      lastTs = 0; frameAcc = 0; frameCount = 0;
      rafId = window.requestAnimationFrame(frame);
    }
    document.addEventListener('lumina:hold', function (ev) {
      if (destroyed) return;
      if (ev.detail && ev.detail.open) {
        if (state === ST.PLAYING) { holdPausedLoop = true; cancelLoop(); }
        else if (state === ST.COMPLETED) clearRestartTimer();
      } else if (holdPausedLoop) {
        holdPausedLoop = false;
        if (state === ST.PLAYING && !reduced && !tabHidden) startLoop();
      } else if (state === ST.COMPLETED) {
        scheduleAutoRestart();
      }
    });
    function finish() {
      cancelLoop();
      t = config.restTime;
      autoPaused = false; autoPausedAt = 0; pausedByUser = false;
      drawReel(t);
      drawWebGL(t);
      setState(ST.COMPLETED, 'completed');
      scheduleAutoRestart();
      if (!announcedComplete) {
        announcedComplete = true;
        announce('Reel complete. It will replay automatically after a short rest.');
      }
    }

    function rejectOrResolve(manual) {
      if (manual) return Promise.resolve(true);
      if (config.blockAutoplay) return Promise.reject(new Error('autoplay-blocked'));
      if (!canAutoPlay()) return Promise.reject(new Error('not-eligible'));
      return Promise.resolve(true);
    }
    function attemptPlay(reason, manual) {
      if (destroyed || reduced) return Promise.resolve(false);
      var seq = ++attemptSeq;
      return rejectOrResolve(manual).then(function () {
        if (destroyed || reduced || seq !== attemptSeq) return false;
        if (!manual && !canAutoPlay()) return false;
        if (state === ST.COMPLETED) return false;
        autoPaused = false; autoPausedAt = 0; pausedByUser = false;
        if (autoplayBlocked) { autoplayBlocked = false; section.classList.remove('is-autoplay-blocked'); }
        setState(ST.PLAYING, reason);
        startLoop();
        if (manual) announce('Reel playing.');
        return true;
      }).catch(function () {
        if (destroyed || reduced || seq !== attemptSeq) return false;
        cancelLoop();
        autoPaused = false; autoPausedAt = 0; pausedByUser = false; autoplayBlocked = true;
        section.classList.add('is-autoplay-blocked');
        setState(ST.PAUSED, 'autoplay-blocked');
        announce('Autoplay is blocked. Use the Play button to start the reel.');
        return false;
      });
    }
    function pauseAuto(reason) {
      if (state !== ST.PLAYING) return;
      cancelLoop();
      autoPaused = true; autoPausedAt = now(); pausedByUser = false;
      setState(ST.PAUSED, reason);
    }
    function pauseByUser() {
      if (state === ST.IDLE) return;
      attemptSeq++;
      cancelLoop();
      clearRestartTimer();
      if (state === ST.RESETTING) { clearResetTimer(); t = 0; drawReel(0); }
      autoPaused = false; autoPausedAt = 0; pausedByUser = true;
      if (autoplayBlocked) { autoplayBlocked = false; section.classList.remove('is-autoplay-blocked'); }
      setState(ST.PAUSED, 'manual');
      updateUI(true);
      announce('Reel paused.');
    }
    function clearResetTimer() {
      if (resetTimer) { window.clearTimeout(resetTimer); resetTimer = 0; }
    }
    function clearRestartTimer() {
      if (restartTimer) { window.clearTimeout(restartTimer); restartTimer = 0; }
    }
    function scheduleAutoRestart() {
      clearRestartTimer();
      if (destroyed || reduced || tabHidden || pausedByUser || pageHeld) return;
      if (state !== ST.COMPLETED) return;
      restartTimer = window.setTimeout(function () {
        restartTimer = 0;
        if (destroyed || reduced || tabHidden || pausedByUser || pageHeld) return;
        if (state !== ST.COMPLETED || !canAutoPlay()) return;
        resetAndPlay('auto-loop');
      }, Math.max(0, config.autoRestartMs));
    }
    function finishReset(reason) {
      resetTimer = 0;
      if (destroyed || state !== ST.RESETTING || reduced) return;
      t = 0;
      drawReel(0);
      updateUI(true);
      if (canAutoPlay()) { attemptPlay(reason, false); return; }
      autoPaused = true; autoPausedAt = now(); pausedByUser = false;
      setState(ST.PAUSED, 'reset-held');
    }
    function resetAndPlay(reason) {
      if (destroyed || reduced) return;
      attemptSeq++;
      clearResetTimer();
      clearRestartTimer();
      cancelLoop();
      autoPaused = false; autoPausedAt = 0; pausedByUser = false;
      if (autoplayBlocked) { autoplayBlocked = false; section.classList.remove('is-autoplay-blocked'); }
      t = 0;
      setState(ST.RESETTING, reason);
      resetTimer = window.setTimeout(function () { finishReset(reason); }, Math.max(40, config.resetFadeMs));
    }
    function onAssist() {
      if (destroyed || reduced) return;
      if (state === ST.COMPLETED) { pauseByUser(); return; }
      if (state === ST.PLAYING || state === ST.RESETTING) { pauseByUser(); return; }
      autoPaused = false; autoPausedAt = 0; pausedByUser = false;
      // Paused on the final frame: Play replays from the start.
      if (t >= config.restTime - 1e-3) { t = 0; drawReel(0); }
      attemptPlay('manual-play', true);
    }

    function onSufficientReturn(awayMs) {
      if (destroyed || reduced || tabHidden) return;
      if (state === ST.COMPLETED) {
        // Returning after a real absence replays at once; otherwise let the
        // automatic loop timer finish its rest.
        if (awayMs != null && awayMs >= config.restRevisitMs) resetAndPlay('revisit');
        else scheduleAutoRestart();
        return;
      }
      if (state === ST.PLAYING || state === ST.RESETTING) return;
      if (state === ST.PAUSED && pausedByUser) {
        if (awayMs != null && awayMs > config.absenceResetMs) {
          t = 0; cancelLoop(); drawReel(0); updateUI(true);
          announce('Reel reset to the start. Press Play to watch.');
        }
        return;
      }
      if (state === ST.PAUSED && autoplayBlocked) {
        if (awayMs != null && awayMs > config.absenceResetMs) {
          t = 0; drawReel(0); updateUI(true);
          attemptPlay('retry-after-absence', false);
        }
        return;
      }
      if (state === ST.PAUSED && autoPaused) {
        var absent = awayMs != null ? awayMs : 0;
        if (autoPausedAt) absent = Math.max(absent, now() - autoPausedAt);
        if (absent > config.absenceResetMs) { resetAndPlay('absence'); return; }
        autoPaused = false; autoPausedAt = 0;
        attemptPlay(awayMs != null ? 'return' : 'visible', false);
        return;
      }
      if (awayMs != null && awayMs > config.absenceResetMs) { resetAndPlay('absence'); return; }
      if (state === ST.IDLE) { t = 0; drawReel(0); attemptPlay('arrival', false); return; }
      autoPaused = false; autoPausedAt = 0;
      attemptPlay(awayMs != null ? 'return' : 'visible', false);
    }
    function onInsufficient() {
      if (destroyed || reduced) return;
      if (state === ST.PLAYING) pauseAuto('offscreen');
      else if (state === ST.COMPLETED) clearRestartTimer();
    }
    function onIntersect(entries) {
      if (destroyed) return;
      var entry = entries[entries.length - 1];
      var prev = ratio;
      var nr = entry.isIntersecting ? entry.intersectionRatio : 0;
      if (!isFinite(nr)) nr = 0;
      ratio = clamp(nr, 0, 1);
      var visibleNow = entry.isIntersecting && ratio > 0.01;
      if (visibleNow) {
        ensureGem();
        if (!section.classList.contains('is-visible')) {
          section.classList.add('is-visible');
          if (!reduced) section.classList.add('is-entered');
        }
      } else {
        section.classList.remove('is-visible');
      }
      if (reduced) return;
      if (ratio + 1e-3 >= config.playThreshold) {
        if (hasLeft) {
          var away = now() - leftAt;
          hasLeft = false; leftAt = 0;
          onSufficientReturn(away);
        } else if (prev + 1e-3 < config.playThreshold) {
          onSufficientReturn(null);
        }
      } else if (ratio + 1e-3 < config.pauseThreshold) {
        if (!hasLeft) { hasLeft = true; leftAt = now(); }
        onInsufficient();
      }
      // between pauseThreshold and playThreshold: hysteresis, hold state
    }
    function measureFallback() {
      var target = viewport || section;
      var r = target.getBoundingClientRect();
      var vh = window.innerHeight || 1;
      var visH = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      onIntersect([{ isIntersecting: visH > 0, intersectionRatio: r.height > 0 ? visH / r.height : 0 }]);
    }
    function onFallbackScroll() { measureFallback(); }
    function onVisibilityChange() {
      if (destroyed) return;
      tabHidden = !!document.hidden;
      section.classList.toggle('is-tab-hidden', tabHidden);
      if (tabHidden) {
        hiddenAt = now();
        if (state === ST.PLAYING) pauseAuto('hidden');
        else if (state === ST.COMPLETED) clearRestartTimer();
        return;
      }
      var away = hiddenAt ? now() - hiddenAt : 0;
      hiddenAt = 0;
      if (reduced || tabHidden) return;
      if (ratio + 1e-3 < config.playThreshold) return; // resume only if sufficiently visible
      if (state === ST.PAUSED && autoPaused && !pausedByUser && !autoplayBlocked) {
        if (away > config.absenceResetMs) resetAndPlay('absence-tab');
        else { autoPaused = false; autoPausedAt = 0; attemptPlay('tab-visible', false); }
      } else if (state === ST.IDLE) {
        attemptPlay('tab-visible', false);
      } else if (state === ST.COMPLETED) {
        scheduleAutoRestart();
      }
    }
    function onPageHide() {
      cancelLoop();
      if (state === ST.COMPLETED) clearRestartTimer();
    }
    function onPageShow() {
      if (state === ST.PLAYING && canAutoPlay()) startLoop();
      else if (state === ST.COMPLETED) scheduleAutoRestart();
    }

    /* ---- resize / DPR / contain fit ---------------------------------- */
    function resizeCanvas() {
      var rect = canvas.getBoundingClientRect();
      var vw = rect.width, vh = rect.height;
      if (vw < 2 || vh < 2) return false;
      var dprCap = quality >= 2 ? 1.5 : (quality === 1 ? 1 : 0.8);
      var dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      var w = Math.max(2, Math.round(vw * dpr)), h = Math.max(2, Math.round(vh * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      var s = Math.min(vw / 1600, vh / 900) * dpr;
      VIEW.w = vw; VIEW.h = vh; VIEW.s = s;
      VIEW.ox = (w - 1600 * s) / 2;
      VIEW.oy = (h - 900 * s) / 2;
      return true;
    }
    function resizeAll() {
      if (!resizeCanvas()) return;
      resizeWebGL();
      drawReel(t);
      if (!reduced) drawWebGL(t);
    }
    var resizeRaf = 0;
    function scheduleResize() {
      if (resizeRaf || destroyed) return;
      resizeRaf = window.requestAnimationFrame(function () { resizeRaf = 0; if (!destroyed) resizeAll(); });
    }

    /* ---- reduced motion ---------------------------------------------- */
    function enterReduced() {
      ensureGem();
      attemptSeq++; clearResetTimer(); clearRestartTimer(); cancelLoop(); destroyWebGL();
      autoPaused = false; autoPausedAt = 0; pausedByUser = false; autoplayBlocked = false;
      section.classList.remove('is-autoplay-blocked');
      t = config.restTime;
      var prev = state;
      reduced = true;
      state = ST.COMPLETED;
      stateHistory.push({ state: ST.COMPLETED, reason: 'reduced-motion', from: prev, t: t, at: +now().toFixed(1) });
      syncClasses();
      updateUI(true);
      announce('Reduced motion: reel shown as a static final frame.');
      resizeAll();
    }
    function leaveReduced() {
      reduced = false;
      attemptSeq++;
      t = 0;
      autoPaused = false; autoPausedAt = 0; pausedByUser = false; autoplayBlocked = false;
      section.classList.remove('is-autoplay-blocked');
      var prev = state;
      state = ST.IDLE;
      stateHistory.push({ state: ST.IDLE, reason: 'motion-allowed', from: prev, t: 0, at: +now().toFixed(1) });
      syncClasses();
      ensureWebGL();
      resizeAll();
      updateUI(true);
      if (!tabHidden && ratio + 1e-3 >= config.playThreshold) onSufficientReturn(null);
    }
    function applyReduced() {
      if (destroyed) return;
      if (reduce.matches) enterReduced();
      else if (reduced) leaveReduced();
      scheduleParallax();
    }

    /* ---- scroll / pointer parallax (drives --px / --py on the section) - */
    var parRaf = 0, ptrX = 0, ptrY = 0;
    function updateParallax() {
      parRaf = 0;
      if (destroyed) return;
      if (reduced) { section.style.setProperty('--px', '0px'); section.style.setProperty('--py', '0px'); return; }
      var rect = section.getBoundingClientRect();
      var vh = window.innerHeight || 1;
      var mid = rect.top + rect.height / 2;
      var depth = clamp((mid - vh / 2) / (vh / 2 + rect.height / 2), -1, 1);
      var py = -depth * 22;
      var px = 0;
      if (finePointer.matches) { px = ptrX * 14; py += ptrY * 8; }
      section.style.setProperty('--px', px.toFixed(1) + 'px');
      section.style.setProperty('--py', py.toFixed(1) + 'px');
    }
    function scheduleParallax() {
      if (parRaf || destroyed) return;
      parRaf = window.requestAnimationFrame(updateParallax);
    }
    function onPointerMove(ev) {
      if (reduced || !finePointer.matches) return;
      var vw = window.innerWidth || 1, vh = window.innerHeight || 1;
      ptrX = clamp((ev.clientX / vw - 0.5) * 2, -1, 1);
      ptrY = clamp((ev.clientY / vh - 0.5) * 2, -1, 1);
      scheduleParallax();
    }
    function onPointerLeave() { ptrX = 0; ptrY = 0; scheduleParallax(); }

    /* ---- init / wiring ------------------------------------------------ */
    var io = null, ro = null;
    section.classList.toggle('is-tab-hidden', tabHidden);
    syncClasses();
    updateUI(true);
    ensureWebGL();
    resizeCanvas();
    drawReel(0);
    if (!reduced) drawWebGL(0);
    if (reduced) enterReduced();

    if (assistBtn) assistBtn.addEventListener('click', onAssist);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', scheduleResize, { passive: true });
    window.addEventListener('scroll', scheduleParallax, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    section.addEventListener('pointerleave', onPointerLeave);
    if (reduce.addEventListener) reduce.addEventListener('change', applyReduced);
    else if (reduce.addListener) reduce.addListener(applyReduced);
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(scheduleResize);
      ro.observe(viewport || canvas);
    }
    if ('IntersectionObserver' in window) {
      var THRESH = [];
      for (var th = 0; th <= 20; th++) THRESH.push(th / 20);
      io = new IntersectionObserver(onIntersect, { root: null, rootMargin: '0px', threshold: THRESH });
      io.observe(viewport || section);
    } else {
      window.addEventListener('scroll', onFallbackScroll, { passive: true });
      measureFallback();
    }
    scheduleParallax();

    /* ---- QA / host API + cleanup -------------------------------------- */
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      attemptSeq++;
      clearResetTimer();
      clearRestartTimer();
      cancelLoop();
      if (resizeRaf) { window.cancelAnimationFrame(resizeRaf); resizeRaf = 0; }
      if (parRaf) { window.cancelAnimationFrame(parRaf); parRaf = 0; }
      if (io) { io.disconnect(); io = null; }
      if (ro) { ro.disconnect(); ro = null; }
      if (assistBtn) assistBtn.removeEventListener('click', onAssist);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('scroll', scheduleParallax);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('scroll', onFallbackScroll);
      section.removeEventListener('pointerleave', onPointerLeave);
      if (reduce.removeEventListener) reduce.removeEventListener('change', applyReduced);
      else if (reduce.removeListener) reduce.removeListener(applyReduced);
      destroyWebGL();
      section.style.removeProperty('--px');
      section.style.removeProperty('--py');
      if (window.__luminaReel === api) window.__luminaReel = null;
    }

    var api = {
      get state() { return state; },
      get t() { return t; },
      get duration() { return config.duration; },
      get config() { return config; },
      get quality() { return quality; },
      get webgl() { return !!webgl && !webgl.lost; },
      get reducedMotion() { return reduced; },
      get ratio() { return ratio; },
      get history() { return stateHistory.slice(); },
      get autoplayBlocked() { return autoplayBlocked; },
      get pausedByUser() { return pausedByUser; },
      get autoPaused() { return autoPaused; },
      get running() { return !!rafId; },
      configure: function (partial) {
        if (!partial || typeof partial !== 'object') return Object.assign({}, config);
        var keys = Object.keys(partial);
        for (var i = 0; i < keys.length; i++) {
          var key = keys[i];
          if (!(key in config)) continue;
          var v = partial[key];
          if (typeof config[key] === 'number') { v = Number(v); if (!isFinite(v) || v < 0) continue; }
          else if (typeof config[key] === 'boolean') v = !!v;
          config[key] = v;
        }
        return Object.assign({}, config);
      },
      seek: function (v) {
        if (destroyed || reduced) return;
        ensureGem();
        attemptSeq++;
        cancelLoop();
        clearRestartTimer();
        t = clamp(Number(v) || 0, 0, config.duration);
        if (state === ST.COMPLETED) {
          state = ST.PAUSED; autoPaused = false; pausedByUser = true;
          syncClasses();
        } else if (state === ST.PLAYING) {
          setState(ST.PAUSED, 'seek');
          pausedByUser = true; autoPaused = false;
        }
        drawReel(t); updateUI(true);
      },
      destroy: destroy,
      get gemReady() { return gemReady; }
    };
    window.__luminaReel = api;
  }

  /* ======================================================================
     3 · BRILLIANT BY THE NUMBERS
     ====================================================================== */
  function initBigNumbers() {
    var root = document.querySelector('[data-stats]');
    if (!root) return;
    var items = Array.prototype.slice.call(root.querySelectorAll('.lx-stat')).map(function (li) {
      var num = li.querySelector('.lx-stat__num');
      return {
        li: li, num: num, unit: li.querySelector('.lx-stat__unit'), bar: li.querySelector('.lx-stat__bar'),
        to: num ? parseFloat(num.getAttribute('data-count-to')) : 0,
        dec: num ? parseInt(num.getAttribute('data-decimals') || '0', 10) : 0
      };
    }).filter(function (it) { return it.num; });
    if (!items.length) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var STAGGER = 110, DUR = 1700;
    var raf = 0, running = false, done = false;

    function fmtVal(to, dec, v) { return (dec > 0 ? v.toFixed(dec) : String(Math.round(v))); }
    function finish() {
      items.forEach(function (it) {
        it.num.textContent = fmtVal(it.to, it.dec, it.to);
        it.li.classList.add('is-done');
        if (it.unit) it.unit.classList.add('is-in');
        if (it.bar) it.bar.style.transform = 'scaleX(1)';
      });
    }
    function reset() {
      items.forEach(function (it) {
        it.num.textContent = fmtVal(it.to, it.dec, 0);
        it.li.classList.remove('is-done');
        it.li.classList.add('is-armed');
        if (it.unit) it.unit.classList.remove('is-in');
        if (it.bar) it.bar.style.transform = 'scaleX(0)';
      });
    }
    function frame(ts) {
      var el = ts - t0;
      var allDone = true;
      items.forEach(function (it, i) {
        var p = clamp((el - i * STAGGER) / DUR, 0, 1);
        var eased = easeOutQuart(p);
        it.num.textContent = fmtVal(it.to, it.dec, it.to * eased);
        if (it.bar) it.bar.style.transform = 'scaleX(' + easeOut(p).toFixed(4) + ')';
        if (p > 0.8 && it.unit) it.unit.classList.add('is-in');
        if (p >= 1) it.li.classList.add('is-done'); else allDone = false;
      });
      if (allDone) { running = false; done = true; raf = 0; return; }
      raf = window.requestAnimationFrame(frame);
    }
    var t0 = 0;
    function play() {
      if (running || done || reduce.matches) return;
      running = true;
      reset();
      t0 = 0;
      raf = window.requestAnimationFrame(function (ts) { t0 = ts; frame(ts); });
    }
    function stopRun() { if (raf) window.cancelAnimationFrame(raf); raf = 0; running = false; }

    function applyReduced() {
      if (reduce.matches) {
        stopRun();
        items.forEach(function (it) {
          it.num.textContent = fmtVal(it.to, it.dec, it.to);
          it.li.classList.remove('is-armed');
          it.li.classList.add('is-done');
          if (it.unit) it.unit.classList.add('is-in');
          if (it.bar) it.bar.style.transform = 'scaleX(1)';
        });
        done = true;
      } else {
        done = false;
        reset();
        if (inView) play();
      }
    }

    var inView = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var en = entries[0];
        inView = en.isIntersecting;
        if (reduce.matches) return;
        if (en.isIntersecting) {
          if (!done) play();
        } else if (en.intersectionRatio === 0) {
          // fully left the viewport: re-arm so the count replays on the way back
          stopRun();
          done = false;
          reset();
        }
      }, { threshold: [0, 0.3] }).observe(root);
    } else {
      inView = true;
      play();
    }
    if (reduce.addEventListener) reduce.addEventListener('change', applyReduced);
    applyReduced();
  }

  /* ======================================================================
     4 · NEWSLETTER FORM
     ====================================================================== */
  function initNewsletter() {
    var form = document.querySelector('[data-newsletter]');
    if (!form) return;
    var input = form.querySelector('input[type="email"]');
    var note = form.querySelector('[data-newsletter-note]');
    var label = form.querySelector('[data-newsletter-label]');
    if (!input) return;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var value = input.value.trim();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      form.classList.toggle('is-invalid', !ok);
      if (!note) return;
      note.classList.remove('is-ok', 'is-err');
      if (!ok) {
        note.textContent = 'Please enter a valid email address.';
        note.classList.add('is-err');
        input.focus();
        return;
      }
      note.textContent = 'You’re on the list — the next field note lands in your inbox.';
      note.classList.add('is-ok');
      if (label) label.textContent = 'Subscribed';
      input.value = '';
    });
    input.addEventListener('input', function () {
      form.classList.remove('is-invalid');
      if (note && note.classList.contains('is-err')) { note.textContent = ''; note.classList.remove('is-err'); }
    });
  }

  function init() {
    initConsole();
    initReel();
    initBigNumbers();
    initNewsletter();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
