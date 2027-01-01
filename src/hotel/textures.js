import * as THREE from 'three';

/* Procedural canvas textures keep the resort self-contained: no external
   texture CDN, no paid assets, and every surface can be swapped later for a
   scanned PBR set without touching the scene code. */

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, { srgb = true, repeat = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

function speckle(ctx, w, h, rand, count, colors, min = 1, max = 8, alpha = 0.08) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.35 + rand() * 0.65);
    ctx.fillStyle = colors[(rand() * colors.length) | 0];
    const r = min + rand() * (max - min);
    const x = rand() * w;
    const y = rand() * h;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.35 + rand() * 0.65), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTravertine() {
  const [c, ctx] = canvas(512, 512);
  const rand = rng(11);
  ctx.fillStyle = '#d8c5a6';
  ctx.fillRect(0, 0, 512, 512);
  const tones = ['#e5d5ba', '#cdb794', '#decbb0', '#c6ae88', '#eadcc4'];
  for (let row = 0; row < 4; row++) {
    const off = row % 2 ? 128 : 0;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + off;
      const y = row * 128;
      ctx.fillStyle = tones[(rand() * tones.length) | 0];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x + 2, y + 2, 252, 124);
      ctx.globalAlpha = 1;
    }
  }
  speckle(ctx, 512, 512, rand, 420, ['#b49b76', '#f4e9d5', '#a78c65', '#fff5e3'], 2, 18, 0.09);
  // Soft horizontal mineral veins.
  for (let i = 0; i < 34; i++) {
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(150,124,90,0.10)' : 'rgba(255,248,235,0.16)';
    ctx.lineWidth = 0.6 + rand() * 1.6;
    ctx.beginPath();
    let y = rand() * 512;
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      y += (rand() - 0.5) * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Grout joints.
  ctx.strokeStyle = 'rgba(103,84,59,0.32)';
  ctx.lineWidth = 2;
  for (let row = 0; row <= 4; row++) {
    ctx.beginPath();
    ctx.moveTo(0, row * 128);
    ctx.lineTo(512, row * 128);
    ctx.stroke();
    const off = row % 2 ? 128 : 0;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + off;
      ctx.beginPath();
      ctx.moveTo(x, row * 128);
      ctx.lineTo(x, (row + 1) * 128);
      ctx.stroke();
    }
  }
  return toTexture(c);
}

function drawLimestone() {
  const [c, ctx] = canvas(512, 512);
  const rand = rng(23);
  ctx.fillStyle = '#cfc0a7';
  ctx.fillRect(0, 0, 512, 512);
  const tones = ['#dccfb8', '#c8b79b', '#d6c8b0', '#c1ae90'];
  for (let row = 0; row < 4; row++) {
    const off = row % 2 ? 96 : 0;
    for (let col = -1; col < 4; col++) {
      ctx.fillStyle = tones[(rand() * tones.length) | 0];
      ctx.globalAlpha = 0.5;
      ctx.fillRect(col * 192 + off + 2, row * 128 + 2, 188, 124);
    }
  }
  ctx.globalAlpha = 1;
  speckle(ctx, 512, 512, rand, 280, ['#a89270', '#eadfca', '#8e7655'], 2, 14, 0.08);
  ctx.strokeStyle = 'rgba(85,68,47,0.35)';
  ctx.lineWidth = 3;
  for (let row = 0; row <= 4; row++) {
    ctx.beginPath();
    ctx.moveTo(0, row * 128);
    ctx.lineTo(512, row * 128);
    ctx.stroke();
    const off = row % 2 ? 96 : 0;
    for (let col = -1; col < 4; col++) {
      const x = col * 192 + off;
      ctx.beginPath();
      ctx.moveTo(x, row * 128);
      ctx.lineTo(x, (row + 1) * 128);
      ctx.stroke();
    }
  }
  return toTexture(c);
}

function drawPlaster() {
  const [c, ctx] = canvas(256, 256);
  const rand = rng(31);
  ctx.fillStyle = '#efe3cf';
  ctx.fillRect(0, 0, 256, 256);
  speckle(ctx, 256, 256, rand, 400, ['#e2d2b9', '#f8f0e1', '#d9c7ab'], 2, 10, 0.10);
  // Trowel sweeps
  for (let i = 0; i < 24; i++) {
    ctx.strokeStyle = `rgba(255,250,238,${0.04 + rand() * 0.06})`;
    ctx.lineWidth = 2 + rand() * 6;
    ctx.beginPath();
    const y = rand() * 256;
    ctx.moveTo(-20, y);
    ctx.quadraticCurveTo(128, y + (rand() - 0.5) * 35, 276, y + (rand() - 0.5) * 20);
    ctx.stroke();
  }
  return toTexture(c);
}

function drawWood(seed, base, dark, light, plankCount = 8) {
  const [c, ctx] = canvas(512, 512);
  const rand = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const pw = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const x = p * pw;
    ctx.fillStyle = rand() > 0.5 ? light : dark;
    ctx.globalAlpha = 0.10 + rand() * 0.14;
    ctx.fillRect(x, 0, pw, 512);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(28,14,7,0.55)';
    ctx.fillRect(x, 0, 1.6, 512);
    ctx.globalAlpha = 1;
    // Fine grain
    for (let g = 0; g < 26; g++) {
      ctx.strokeStyle = rand() > 0.45 ? 'rgba(42,20,9,0.18)' : 'rgba(255,214,154,0.12)';
      ctx.lineWidth = 0.5 + rand() * 1.2;
      const gx = x + 3 + rand() * (pw - 6);
      ctx.beginPath();
      ctx.moveTo(gx, -10);
      ctx.bezierCurveTo(gx + (rand() - 0.5) * 8, 160, gx + (rand() - 0.5) * 9, 340, gx + (rand() - 0.5) * 6, 522);
      ctx.stroke();
    }
  }
  return toTexture(c);
}

function drawSlats() {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#2a1b12';
  ctx.fillRect(0, 0, 256, 256);
  const n = 8;
  const w = 256 / n;
  for (let i = 0; i < n; i++) {
    const g = ctx.createLinearGradient(i * w, 0, i * w + w * 0.72, 0);
    g.addColorStop(0, '#7b4e30');
    g.addColorStop(0.5, '#a06b43');
    g.addColorStop(1, '#603a25');
    ctx.fillStyle = g;
    ctx.fillRect(i * w, 0, w * 0.72, 256);
  }
  return toTexture(c);
}

function drawThatch() {
  const [c, ctx] = canvas(512, 512);
  const rand = rng(71);
  ctx.fillStyle = '#5b4432';
  ctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const grad = ctx.createLinearGradient(0, y, 0, y + 32);
    grad.addColorStop(0, 'rgba(30,20,13,0.55)');
    grad.addColorStop(0.35, 'rgba(138,104,73,0.30)');
    grad.addColorStop(1, 'rgba(63,44,30,0.25)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 512, 32);
    for (let i = 0; i < 120; i++) {
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(185,147,104,0.22)' : 'rgba(25,16,10,0.28)';
      ctx.lineWidth = 0.7 + rand() * 1.6;
      const x = rand() * 512;
      const yy = y + rand() * 32;
      ctx.beginPath();
      ctx.moveTo(x, yy);
      ctx.lineTo(x + (rand() - 0.5) * 14, yy + 12 + rand() * 16);
      ctx.stroke();
    }
  }
  return toTexture(c);
}

function drawWeave() {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#a47646';
  ctx.fillRect(0, 0, 256, 256);
  const cell = 16;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const even = ((x / cell + y / cell) % 2) === 0;
      const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
      g.addColorStop(0, even ? '#d2a56e' : '#7d5634');
      g.addColorStop(1, even ? '#8b603b' : '#c49a65');
      ctx.fillStyle = g;
      ctx.fillRect(x + 0.8, y + 0.8, cell - 1.6, cell - 1.6);
      ctx.strokeStyle = 'rgba(40,24,12,0.45)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(x + 0.8, y + 0.8, cell - 1.6, cell - 1.6);
    }
  }
  return toTexture(c);
}

function drawLinen(seed = 81, base = '#e9dfcd', shade = '#cfc1aa') {
  const [c, ctx] = canvas(128, 128);
  const rand = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) {
    ctx.fillStyle = 'rgba(80,62,44,0.08)';
    ctx.fillRect(0, i, 128, 1);
    ctx.fillRect(i, 0, 1, 128);
    ctx.fillStyle = shade;
    ctx.globalAlpha = 0.13 + rand() * 0.1;
    ctx.fillRect(i + 2, 0, 1, 128);
    ctx.fillRect(0, i + 2, 128, 1);
    ctx.globalAlpha = 1;
  }
  return toTexture(c);
}

function drawJute() {
  const [c, ctx] = canvas(256, 256);
  const rand = rng(97);
  ctx.fillStyle = '#b99a6c';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 10;
  for (let r = 0; r < rows; r++) {
    const y = (r * 256) / rows;
    for (let x = 0; x < 256; x += 32) {
      ctx.strokeStyle = r % 2 ? 'rgba(90,64,36,0.45)' : 'rgba(245,225,190,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 12);
      ctx.quadraticCurveTo(x + 16, y + (r % 2 ? -4 : 28), x + 32, y + 12);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(60,40,20,0.25)';
    ctx.fillRect(0, y, 256, 2);
  }
  speckle(ctx, 256, 256, rand, 80, ['#6e5233', '#ecd7b0'], 1, 4, 0.15);
  return toTexture(c);
}

function drawPoolTile() {
  const [c, ctx] = canvas(256, 256);
  const rand = rng(113);
  ctx.fillStyle = '#2e7778';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#3b9693', '#2a6f74', '#48a6a0', '#328187'];
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = tones[(rand() * tones.length) | 0];
      ctx.globalAlpha = 0.6;
      ctx.fillRect(x + 1, y + 1, 14, 14);
    }
  }
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = '#cfe6dd';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return toTexture(c);
}

function drawWaterNormal() {
  const size = 256;
  const [c, ctx] = canvas(size, size);
  const img = ctx.createImageData(size, size);
  const rand = rng(131);
  const waves = Array.from({ length: 14 }, () => ({
    ax: 1 + ((rand() * 5) | 0), az: 1 + ((rand() * 5) | 0), p: rand() * Math.PI * 2, a: 0.5 + rand(),
  }));
  const h = (x, y) => {
    let v = 0;
    for (const w of waves) v += Math.sin((x * w.ax + y * w.az) * 0.098 + w.p) * w.a;
    return v;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = h(x + 1, y) - h(x - 1, y);
      const dy = h(x, y + 1) - h(x, y - 1);
      const nx = -dx * 0.55;
      const ny = -dy * 0.55;
      const nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const i = (y * size + x) * 4;
      img.data[i] = ((nx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTexture(c, { srgb: false });
}

function drawRadial(inner, outer) {
  const [c, ctx] = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c, { repeat: false });
}

let cache = null;

export function getTextures() {
  if (cache) return cache;
  cache = {
    travertine: drawTravertine(),
    limestone: drawLimestone(),
    plaster: drawPlaster(),
    teak: drawWood(41, '#6f4529', '#4e2d19', '#8a5a36', 7),
    teakFine: drawWood(43, '#8a5c37', '#603c24', '#a6754a', 16),
    woodPale: drawWood(47, '#b58a5d', '#8f6944', '#c9a074', 12),
    slats: drawSlats(),
    thatch: drawThatch(),
    weave: drawWeave(),
    linen: drawLinen(),
    linenWhite: drawLinen(83, '#f4eee2', '#d6cbbb'),
    linenSand: drawLinen(89, '#c7ae8c', '#a78e6c'),
    jute: drawJute(),
    poolTile: drawPoolTile(),
    waterNormal: drawWaterNormal(),
    shadow: drawRadial('rgba(10,7,4,0.62)', 'rgba(10,7,4,0.28)'),
    glow: drawRadial('rgba(255,214,146,0.85)', 'rgba(255,176,86,0.30)'),
    caustic: drawRadial('rgba(225,255,245,0.42)', 'rgba(130,220,210,0.12)'),
  };
  return cache;
}

export { canvas, toTexture, rng };
