import * as THREE from 'three';
import { getTextures } from './textures.js';
import { getFoliageTextures } from './foliage.js';

/* One material library, cloned only where a different texture repeat is
   required. Sharing everything else keeps texture memory and draw state low. */

const DEFS = {
  floorStone: { map: 'travertine', roughness: 0.56, bump: 0.022, env: 0.45 },
  floorDeck: { map: 'travertine', color: 0xf4ead8, roughness: 0.74, bump: 0.022 },
  floorWood: { map: 'teakFine', color: 0xcbb59c, roughness: 0.62, bump: 0.02 },
  floorRug: { map: 'jute', roughness: 0.96 },
  stoneWall: { map: 'limestone', roughness: 0.88, bump: 0.035 },
  stoneBase: { map: 'limestone', color: 0xcbbba2, roughness: 0.86, bump: 0.035 },
  plaster: { map: 'plaster', color: 0xfff8eb, roughness: 0.94, bump: 0.014 },
  plasterWarm: { map: 'plaster', color: 0xf3e4cd, roughness: 0.94, bump: 0.014 },
  plasterOchre: { map: 'plaster', color: 0xe3c9a4, roughness: 0.95, bump: 0.014 },
  teak: { map: 'teak', roughness: 0.5, bump: 0.028, env: 0.35 },
  teakDark: { map: 'teak', color: 0xa58b72, roughness: 0.48, bump: 0.028 },
  teakLight: { map: 'woodPale', roughness: 0.55, bump: 0.022 },
  teakSlat: { map: 'slats', roughness: 0.52, bump: 0.025 },
  roof: { map: 'thatch', color: 0xd8c5ab, roughness: 0.93, bump: 0.04 },
  roofDark: { map: 'thatch', color: 0x9e8870, roughness: 0.94, bump: 0.04 },
  rattan: { map: 'weave', roughness: 0.78, bump: 0.03 },
  rattanDark: { map: 'weave', color: 0x9c8167, roughness: 0.8, bump: 0.03 },
  linen: { map: 'linen', roughness: 0.93 },
  linenWhite: { map: 'linenWhite', roughness: 0.93 },
  linenSand: { map: 'linenSand', roughness: 0.92 },
  jute: { map: 'jute', roughness: 0.96 },
  poolTile: { map: 'poolTile', roughness: 0.35, env: 0.6 },
  canvasCream: { color: 0xe8dcc4, roughness: 0.9, side: 'double' },
  soil: { color: 0x3c3022, roughness: 1 },
  hedge: { color: 0x2e5a33, roughness: 0.95 },
  brass: { color: 0xc59a5c, roughness: 0.32, metalness: 0.82, env: 1.1 },
  brassDark: { color: 0x8c6b3e, roughness: 0.42, metalness: 0.78, env: 1.0 },
  iron: { color: 0x1c1916, roughness: 0.55, metalness: 0.55 },
  ceramic: { color: 0xe9e1d3, roughness: 0.34, env: 0.6 },
  ceramicDark: { color: 0x4b3b2d, roughness: 0.42, env: 0.5 },
  ceramicSage: { color: 0x7f8f78, roughness: 0.5 },
  terracotta: { color: 0xb86b4c, roughness: 0.78 },
  mirror: { color: 0xdfe9e6, roughness: 0.06, metalness: 0.96, env: 1.3 },
  chrome: { color: 0xd7d9d6, roughness: 0.18, metalness: 0.95, env: 1.2 },
  white: { color: 0xf3efe6, roughness: 0.5 },
  dark: { color: 0x161715, roughness: 0.7 },
  lampCream: { color: 0xf7ead0, roughness: 0.7, emissive: 0xffc477, emissiveIntensity: 0.7 },
  lampRattan: { map: 'weave', roughness: 0.82, emissive: 0xffa84d, emissiveIntensity: 0.42, side: 'double' },
  poolLight: { color: 0xa8f0e4, roughness: 0.3, emissive: 0x6fe1d0, emissiveIntensity: 1.4 },
};

const FOLIAGE = {
  leafPalm: { tex: 'palmFrond', alphaTest: 0.32, roughness: 0.82, side: 'double' },
  leafBanana: { tex: 'banana', alphaTest: 0.35, roughness: 0.8, side: 'double' },
  leafMonstera: { tex: 'monstera', alphaTest: 0.38, roughness: 0.8, side: 'double' },
  leafFern: { tex: 'fern', alphaTest: 0.35, roughness: 0.82, side: 'double' },
  leafFlower: { tex: 'flower', alphaTest: 0.35, roughness: 0.75, side: 'double' },
  palmTrunk: { tex: 'trunk', roughness: 0.92, side: 'double' },
};

let built = null;
let foliageBuilt = null;
const cache = new Map();

function assignCommon(material, def) {
  material.roughness = def.roughness ?? 0.7;
  material.metalness = def.metalness ?? 0;
  if (def.color !== undefined) material.color.setHex(def.color);
  if (def.emissive !== undefined) {
    material.emissive.setHex(def.emissive);
    material.emissiveIntensity = def.emissiveIntensity ?? 1;
  }
  if (def.env !== undefined) material.envMapIntensity = def.env;
  if (def.side === 'double') material.side = THREE.DoubleSide;
  return material;
}

export function mat(name, rx = 1, ry = 1) {
  const key = `${name}:${rx}:${ry}`;
  if (cache.has(key)) return cache.get(key);
  if (!built) {
    const tex = getTextures();
    built = { tex };
    for (const [n, def] of Object.entries(DEFS)) {
      if (def.map) built[n] = { ...def, mapTex: tex[def.map] };
      else built[n] = def;
    }
    built.tex = tex;
  }
  const SPECIAL = ['glass', 'water', 'glow', 'contactShadow', 'caustic', 'mirror'];
  if (!built[name] && !SPECIAL.includes(name)) throw new Error(`Unknown material: ${name}`);
  const def = built[name];
  let material;
  if (name === 'glass') {
    material = new THREE.MeshPhysicalMaterial({
      color: 0xd7ece8, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22,
      side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.25, clearcoat: 1, clearcoatRoughness: 0.04,
    });
  } else if (name === 'water') {
    const normal = built.tex.waterNormal.clone();
    normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
    normal.repeat.set(rx, ry);
    normal.needsUpdate = true;
    material = new THREE.MeshPhysicalMaterial({
      color: 0x258b8e, roughness: 0.07, metalness: 0.08, transparent: true, opacity: 0.86,
      normalMap: normal, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.6,
      clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, depthWrite: false,
    });
  } else if (name === 'glow' || name === 'contactShadow' || name === 'caustic') {
    const map = name === 'glow' ? built.tex.glow : name === 'contactShadow' ? built.tex.shadow : built.tex.caustic;
    material = new THREE.MeshBasicMaterial({
      map, transparent: true, depthWrite: false, opacity: 1,
      blending: name === 'contactShadow' ? THREE.NormalBlending : THREE.AdditiveBlending,
      color: name === 'contactShadow' ? 0x000000 : 0xffffff,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
  } else if (name === 'mirror') {
    material = new THREE.MeshStandardMaterial({ color: 0xdfe9e6, roughness: 0.05, metalness: 0.96, envMapIntensity: 1.4 });
  } else {
    material = new THREE.MeshStandardMaterial();
    assignCommon(material, def);
    if (def.mapTex) {
      const map = def.mapTex.clone();
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(rx, ry);
      map.needsUpdate = true;
      material.map = map;
      if (def.bump) {
        material.bumpMap = map;
        material.bumpScale = def.bump;
      }
    }
  }
  cache.set(key, material);
  return material;
}

export function foliageMat(name) {
  if (!foliageBuilt) {
    foliageBuilt = {};
    const tex = getFoliageTextures();
    for (const [n, def] of Object.entries(FOLIAGE)) {
      const map = tex[def.tex];
      const material = new THREE.MeshStandardMaterial({
        map, alphaTest: def.alphaTest ?? 0, transparent: false, roughness: def.roughness ?? 0.8,
        metalness: 0, side: def.side === 'double' ? THREE.DoubleSide : THREE.FrontSide,
        color: 0xffffff,
      });
      material.shadowSide = THREE.DoubleSide;
      foliageBuilt[n] = material;
    }
  }
  return foliageBuilt[name];
}

export function createSignMaterial(lines, opts = {}) {
  const {
    width = 1024, height = 256, bg = 'rgba(0,0,0,0)', color = '#f4e7cd',
    accent = '#d9ac6b', serif = true, letterSpacing = 8, align = 'center',
  } = opts;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  const rows = lines.map((l) => (typeof l === 'string' ? { text: l } : l));
  const total = height * 0.72;
  let y = height * 0.5 - total * 0.42;
  for (const row of rows) {
    const size = row.size || height * 0.34;
    ctx.font = `${row.weight || 500} ${size}px ${row.serif === false ? '"Manrope", sans-serif' : serif ? '"Instrument Serif", Georgia, serif' : '"Manrope", sans-serif'}`;
    ctx.fillStyle = row.color || color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${row.spacing ?? letterSpacing}px`;
    const x = align === 'center' ? width / 2 : align === 'left' ? width * 0.06 : width * 0.94;
    ctx.fillText(row.text, x, y + size * 0.5);
    if (row.rule) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      const rw = size * 2.2;
      ctx.beginPath();
      ctx.moveTo(x - rw, y + size * 1.06);
      ctx.lineTo(x + rw, y + size * 1.06);
      ctx.stroke();
    }
    y += size * 1.18;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
}
