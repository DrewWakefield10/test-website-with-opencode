#!/usr/bin/env node
/* Build the Aurelia Cove walkthrough bundle.
   Everything is served as static files: js/hotel.js is a self-contained IIFE
   with three.js and GSAP inlined, css/hotel.css is hand-written and loaded
   directly by hotel.html. No network dependencies at runtime. */

import { build } from 'esbuild';
import { cp, mkdir, rm, stat, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outfile = path.join(root, 'js', 'hotel.js');

const kb = (n) => (n / 1024).toFixed(1) + ' kB';

const result = await build({
  entryPoints: [path.join(root, 'src/hotel/app.js')],
  outfile,
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  legalComments: 'none',
  charset: 'utf8',
  banner: {
    js: '/*! Aurelia Cove — 3D hotel walkthrough for Lumina. Built locally from src/hotel/ (three.js + GSAP inlined). */',
  },
  logLevel: 'warning',
  metafile: true,
});

const js = await readFile(outfile);
const cssPath = path.join(root, 'css', 'hotel.css');
const css = await readFile(cssPath, 'utf8');

const inputs = Object.keys(result.metafile?.inputs || {});
const external = inputs.filter((f) => f.includes('node_modules'));
console.log(`built js/hotel.js      ${kb(js.length)}  (gzip ${kb(gzipSync(js).length)})`);
console.log(`css/hotel.css          ${kb(Buffer.byteLength(css))}  (gzip ${kb(gzipSync(css).length)})`);
console.log(`modules bundled        ${inputs.length} (${external.length} from node_modules)`);
const hotelHtml = await readFile(path.join(root, 'hotel.html'), 'utf8');
if (!hotelHtml.includes('css/hotel.css')) throw new Error('hotel.html no longer links css/hotel.css');
const entryCss = await stat(path.join(root, 'css', 'hotel-entry.css')).then((s) => s.size).catch(() => 0);
console.log(`css/hotel-entry.css    ${entryCss ? kb(entryCss) : 'not found yet'}`);

/* Keep the built artefact deterministic apart from content hashes. */
await writeFile(path.join(root, 'js', '.hotel-build.json'), JSON.stringify({ bytes: js.length, modules: inputs.length }) + '\n');

/* Assemble the deployable static site in public/ (Vercel's output directory).
   Rebuilt from scratch each run so stale files never linger. */
const publicDir = path.join(root, 'public');
await rm(publicDir, { recursive: true, force: true });
await mkdir(publicDir, { recursive: true });

for (const file of ['index.html', 'hotel.html']) {
  await cp(path.join(root, file), path.join(publicDir, file));
}
for (const dir of ['css', 'js', 'assets']) {
  await cp(path.join(root, dir), path.join(publicDir, dir), {
    recursive: true,
    filter: (src) => !src.endsWith('.hotel-build.json'),
  });
}

const publicFiles = await stat(path.join(publicDir, 'index.html'));
console.log(`public/                 assembled (${publicFiles.size} B index.html)`);
