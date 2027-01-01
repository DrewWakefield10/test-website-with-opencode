import * as THREE from 'three';
import { canvas, toTexture, rng } from './textures.js';

/* Hand-drawn, alpha-cut foliage. Every leaf is a single inexpensive plane
   (double sided) rather than thousands of triangles, which keeps the gardens
   lush on integrated graphics and phones. */

function leafGradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, col]) => g.addColorStop(at, col));
  return g;
}

function drawPalmFrond() {
  const [c, ctx] = canvas(256, 768);
  const rand = rng(201);
  // Leaflets first, rachis over the top.
  for (let y = 770; y > 20; y -= 13) {
    const t = 1 - (y - 20) / 750; // 0 at tip, 1 at base
    const len = 22 + Math.pow(Math.sin(Math.min(1, (y - 20) / 620) * Math.PI), 0.8) * 104 + t * 8;
    for (const side of [-1, 1]) {
      const drop = 25 + rand() * 24;
      const tipX = 128 + side * len;
      const tipY = y + drop - t * 12;
      const grad = leafGradient(ctx, 128, y, tipX, tipY, [
        [0, '#2d5a31'],
        [0.55, '#3e7b3d'],
        [1, '#79a84b'],
      ]);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(128, y - 5);
      ctx.quadraticCurveTo(128 + side * len * 0.46, y - 12, tipX, tipY);
      ctx.quadraticCurveTo(128 + side * len * 0.5, y + 7, 128, y + 7);
      ctx.closePath();
      ctx.fill();
      // Midrib
      ctx.strokeStyle = 'rgba(214,235,166,0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(128, y + 1);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#6d7a3e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 766);
  ctx.quadraticCurveTo(122, 380, 128, 18);
  ctx.stroke();
  ctx.strokeStyle = '#b9bd72';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(128, 760);
  ctx.quadraticCurveTo(123, 380, 128, 22);
  ctx.stroke();
  return toTexture(c, { repeat: false });
}

function drawBananaLeaf() {
  const [c, ctx] = canvas(256, 512);
  const rand = rng(211);
  const grad = leafGradient(ctx, 40, 0, 220, 0, [
    [0, '#2f6d36'],
    [0.45, '#4f9544'],
    [0.72, '#67a84d'],
    [1, '#397d3a'],
  ]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(128, 506);
  ctx.bezierCurveTo(30, 450, 10, 300, 52, 160);
  ctx.bezierCurveTo(78, 74, 110, 35, 128, 8);
  ctx.bezierCurveTo(146, 35, 178, 74, 204, 160);
  ctx.bezierCurveTo(246, 300, 226, 450, 128, 506);
  ctx.closePath();
  ctx.fill();
  // Torn edges
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 10; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    const y = 80 + rand() * 370;
    const x = 128 + side * (95 + rand() * 30);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(128 + side * (35 + rand() * 30), y + 14 + rand() * 8);
    ctx.lineTo(x, y + 11 + rand() * 9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // Midrib + veins
  ctx.strokeStyle = 'rgba(208,230,150,0.72)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(128, 500);
  ctx.lineTo(128, 16);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(205,230,160,0.35)';
  for (let y = 70; y < 470; y += 28) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(128, y + 6);
      ctx.quadraticCurveTo(128 + side * 58, y - 18, 128 + side * (110 - Math.abs(256 - y) * 0.14), y - 46);
      ctx.stroke();
    }
  }
  return toTexture(c, { repeat: false });
}

function drawMonstera() {
  const [c, ctx] = canvas(256, 256);
  const grad = leafGradient(ctx, 30, 30, 226, 226, [
    [0, '#397b3c'],
    [0.5, '#4d9347'],
    [1, '#2c6634'],
  ]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(128, 246);
  ctx.bezierCurveTo(30, 218, 12, 122, 56, 70);
  ctx.bezierCurveTo(88, 32, 118, 46, 128, 18);
  ctx.bezierCurveTo(138, 46, 168, 32, 200, 70);
  ctx.bezierCurveTo(244, 122, 226, 218, 128, 246);
  ctx.closePath();
  ctx.fill();
  // Characteristic splits
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 7; i++) {
    const y = 92 + i * 20;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(128 + side * 130, y - 6);
      ctx.quadraticCurveTo(128 + side * 70, y + 2, 128 + side * (42 + (i % 2) * 10), y + 9);
      ctx.quadraticCurveTo(128 + side * 72, y + 14, 128 + side * 130, y + 9);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Inner holes
  for (let i = 0; i < 4; i++) {
    const y = 112 + i * 28;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(128 + side * 38, y, 10, 5.5, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(194,222,154,0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(128, 242);
  ctx.lineTo(128, 34);
  ctx.stroke();
  return toTexture(c, { repeat: false });
}

function drawFern() {
  const [c, ctx] = canvas(256, 512);
  for (let s = -2; s <= 2; s++) {
    const angle = s * 0.27;
    const stemLen = 420 - Math.abs(s) * 46;
    const sx = 128;
    const sy = 504;
    const ex = 128 + Math.sin(angle) * stemLen;
    const ey = sy - Math.cos(angle) * stemLen;
    ctx.strokeStyle = '#4f7f3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(128 + Math.sin(angle) * stemLen * 0.5, sy - stemLen * 0.55, ex, ey);
    ctx.stroke();
    for (let i = 1; i < 28; i++) {
      const t = i / 28;
      const px = sx + (ex - sx) * t;
      const py = sy + (ey - sy) * t - Math.sin(t * Math.PI) * 24;
      const size = Math.sin(t * Math.PI) * 44 + 6;
      for (const side of [-1, 1]) {
        ctx.fillStyle = side > 0 ? '#4f8f43' : '#3d773a';
        ctx.beginPath();
        ctx.ellipse(px + side * size * 0.45, py - size * 0.12, size * 0.5, size * 0.17, side * -0.55 + angle, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return toTexture(c, { repeat: false });
}

function drawPalmTrunk() {
  const [c, ctx] = canvas(128, 512);
  const rand = rng(223);
  ctx.fillStyle = '#77634b';
  ctx.fillRect(0, 0, 128, 512);
  for (let y = 0; y < 512; y += 22) {
    ctx.fillStyle = 'rgba(46,32,20,0.55)';
    ctx.fillRect(0, y, 128, 3);
    ctx.fillStyle = 'rgba(196,170,130,0.28)';
    ctx.fillRect(0, y + 4, 128, 10);
    ctx.fillStyle = 'rgba(68,48,30,0.3)';
    const x = rand() * 100;
    ctx.fillRect(x, y + 12, 10 + rand() * 18, 8);
  }
  speckle(ctx, 128, 512, rand, 120, ['#4e3b28', '#a28a68'], 1, 5, 0.25);
  return toTexture(c);
}

function speckle(ctx, w, h, rand, count, colors, min, max, alpha) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.4 + rand() * 0.6);
    ctx.fillStyle = colors[(rand() * colors.length) | 0];
    const r = min + rand() * (max - min);
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, r, r * 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFlower() {
  const [c, ctx] = canvas(128, 256);
  ctx.lineCap = 'round';
  // Stem
  ctx.strokeStyle = '#4e7d3e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 254);
  ctx.quadraticCurveTo(50, 160, 66, 64);
  ctx.stroke();
  // Bird-of-paradise bracts
  const colors = ['#e35d2a', '#f08a33', '#d84326', '#f4b044', '#c93f2e'];
  for (let i = 0; i < 6; i++) {
    const a = -0.9 + i * 0.31;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(64, 150 - i * 12);
    ctx.quadraticCurveTo(64 + Math.cos(a) * 44, 150 - i * 12 + Math.sin(a) * 30 - 25, 64 + Math.cos(a) * 58, 150 - i * 12 + Math.sin(a) * 56 - 28);
    ctx.quadraticCurveTo(64 + Math.cos(a) * 24, 150 - i * 12 + Math.sin(a) * 22, 64, 162 - i * 12);
    ctx.fill();
  }
  ctx.strokeStyle = '#f7d67a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(66, 72);
  ctx.lineTo(92, 28);
  ctx.stroke();
  return toTexture(c, { repeat: false });
}

let cache = null;

export function getFoliageTextures() {
  if (cache) return cache;
  cache = {
    palmFrond: drawPalmFrond(),
    banana: drawBananaLeaf(),
    monstera: drawMonstera(),
    fern: drawFern(),
    trunk: drawPalmTrunk(),
    flower: drawFlower(),
  };
  return cache;
}
