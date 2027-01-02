import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildShell } from './shell.js';
import { buildExterior } from './exterior.js';
import { buildLobby } from './lobby.js';
import { buildLibrary } from './library.js';
import { buildPassage, buildStairs } from './passage.js';
import { buildCorridor } from './corridor.js';
import { buildRestaurant } from './restaurant.js';
import { buildSpa } from './spa.js';
import { buildGym } from './gym.js';
import { buildRooms } from './rooms.js';
import { buildUpperShell } from './upper-shell.js';
import { ROOMS } from '../data.js';
import { FLOOR_H, buildBaseColliders } from '../layout.js';
import { mat } from '../materials.js';
import { box, cyl } from '../primitives.js';

const GROUND_ZONES = ['arrival', 'lobby', 'library', 'passage', 'restaurant', 'spa', 'gym'];
const ROOM_IDS = new Set(ROOMS.map((r) => r.id));
const SUN_DIR = new THREE.Vector3(38, 54, 30);
const nextFrame = () => new Promise((resolve) => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(resolve, 0));
  else setTimeout(resolve, 0);
});

function makeSky() {
  const geo = new THREE.SphereGeometry(620, 32, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x5d9dd8) },
      midColor: { value: new THREE.Color(0xa9d2ee) },
      horizonColor: { value: new THREE.Color(0xffe6c6) },
      lowerColor: { value: new THREE.Color(0xbfd6d2) },
      sunDir: { value: SUN_DIR.clone().normalize() },
      sunColor: { value: new THREE.Color(0xffd9a0) },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 topColor, midColor, horizonColor, lowerColor, sunDir, sunColor;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
        col = mix(col, topColor, smoothstep(0.18, 0.85, h));
        col = mix(col, lowerColor, smoothstep(0.0, -0.3, h));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * (pow(s, 600.0) * 1.6 + pow(s, 24.0) * 0.28 + pow(s, 4.0) * 0.07);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  mesh.name = 'sky';
  return mesh;
}

/* Build the whole resort in staged chunks so the loader can paint between
   steps. The builders themselves are plain synchronous scene-graph code; this
   module supplies the shared `ctx` they speak to and owns lights, doors,
   visibility, collision and quality. */
export async function buildWorld({ renderer, qualityKey, quality, onProgress }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66, 1, 0.08, 900);
  camera.rotation.order = 'YXZ';

  /* Environment reflections for glass, water, brass and mirror surfaces */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  /* Sky, sun and ambient fill */
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.75);
  sun.position.copy(SUN_DIR);
  sun.target.position.set(0, 0, -6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(quality.shadowSize || 2048, quality.shadowSize || 2048);
  sun.shadow.camera.left = -44;
  sun.shadow.camera.right = 44;
  sun.shadow.camera.top = 44;
  sun.shadow.camera.bottom = -44;
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 190;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd6e9ff, 0x8a7358, 0.8);
  scene.add(hemi);

  /* Zone registry + builder context */
  const zones = new Map();
  function zone(name) {
    if (!zones.has(name)) {
      const group = new THREE.Group();
      group.name = 'zone:' + name;
      scene.add(group);
      zones.set(name, group);
    }
    return { group: zones.get(name) };
  }
  zone('exterior').group.add(makeSky());

  const colliders = buildBaseColliders(ROOMS);
  const lights = [];
  const tickers = [];
  const doorSpecs = [];
  const ctx = {
    zone,
    water: null,
    addCollider(floor, box) {
      const list = colliders[floor];
      if (list) list.push(box);
    },
    light(zoneName, def) {
      const pl = new THREE.PointLight(def.color ?? 0xffd2a0, def.intensity ?? 12, def.distance ?? 10, 2);
      pl.position.set(def.x, def.y, def.z);
      pl.castShadow = false;
      zone(zoneName).group.add(pl);
      lights.push({ zone: zoneName, light: pl, base: pl.intensity });
      return pl;
    },
    tick(fn) { tickers.push(fn); },
    door(spec) { doorSpecs.push(spec); },
  };

  /* Staged build. Each entry is [label, progressFraction, fn]. */
  const stages = [
    ['Raising the pavilions', 0.20, () => buildShell(ctx)],
    ['Planting the gardens', 0.38, () => { buildExterior(ctx); buildUpperShell(ctx); }],
    ['Opening the lobby', 0.48, () => buildLobby(ctx)],
    ['Shelving the reading room', 0.55, () => buildLibrary(ctx)],
    ['Building the lift & staircase', 0.63, () => { buildPassage(ctx); buildStairs(ctx); buildCorridor(ctx); }],
    ['Laying tables at Salt & Palm', 0.71, () => buildRestaurant(ctx)],
    ['Preparing Halia Spa & fitness', 0.79, () => { buildSpa(ctx); buildGym(ctx); }],
    ['Making the beds', 0.93, () => buildRooms(ctx)],
  ];

  for (const [label, pct, fn] of stages) {
    onProgress?.(pct, label);
    await nextFrame();
    fn();
  }

  onProgress?.(0.96, 'Warming the lights');
  await nextFrame();

  /* Slide the water slowly so the pool reads as alive */
  if (ctx.water) {
    const wm = ctx.water.material;
    if (wm.normalMap) {
      wm.normalMap.wrapS = wm.normalMap.wrapT = THREE.RepeatWrapping;
    }
    ctx.water.userData.baseY = ctx.water.position.y;
  }
  const causticMat = mat('caustic');
  if (causticMat.map) {
    causticMat.map.wrapS = causticMat.map.wrapT = THREE.RepeatWrapping;
  }

  /* ---------------------------- Door system ---------------------------- */
  const doors = [];
  const doorGroups = [];

  /* A leaf part is laid out in door space: `width` runs along the opening,
     `height` is vertical, `thick` is across the wall. Door axes swap the
     width/thickness onto world x/z while keeping the same local leaf frame. */
  function leafPart(axis, leaf, width, height, thick, material, uc, yc, vc = 0, opts = {}) {
    if (axis === 'x') return box(width, height, thick, material, uc, yc, vc, { parent: leaf, ...opts });
    return box(thick, height, width, material, vc, yc, uc, { parent: leaf, ...opts });
  }

  function buildLeaf(spec, axis, w, h, hinge, swing, leafIndex = 0) {
    const g = new THREE.Group();
    g.userData.noMerge = true; // hinged leaf: animated every frame
    const leaf = new THREE.Group();
    g.add(leaf);
    const doorMat = mat('teak', Math.max(1, w * 1.4), Math.max(1, h * 0.9));
    const dark = mat('teakDark', 1, 1.6);
    if (spec.kind === 'main') {
      leafPart(axis, leaf, w, h, 0.065, doorMat, w / 2, h / 2);
      // Carved frame + slatted centre panels on both faces
      for (const [side, vOff] of [[1, 0.04], [-1, -0.04]]) {
        leafPart(axis, leaf, w - 0.26, 0.09, 0.035, dark, w / 2, 0.24, vOff, { cast: false });
        leafPart(axis, leaf, w - 0.26, 0.09, 0.035, dark, w / 2, h - 0.24, vOff, { cast: false });
        leafPart(axis, leaf, 0.09, h - 0.5, 0.035, dark, 0.17, h / 2, vOff, { cast: false });
        leafPart(axis, leaf, 0.09, h - 0.5, 0.035, dark, w - 0.17, h / 2, vOff, { cast: false });
        leafPart(axis, leaf, w - 0.5, h * 0.34, 0.03, mat('teakSlat', 1.4, 1.8), w / 2, h * 0.62, vOff, { cast: false });
        leafPart(axis, leaf, w - 0.5, h * 0.2, 0.03, mat('glass'), w / 2, h * 0.29, vOff, { cast: false, receive: false });
      }
      // Long brass pull near the meeting stile (local +u is always the free edge)
      const pullU = w - 0.14;
      for (const vOff of [0.075, -0.075]) {
        if (axis === 'x') cyl(0.022, 0.022, 0.62, mat('brass', 0.2, 1), pullU, 1.2, vOff, { parent: leaf, seg: 10, cast: false });
        else cyl(0.022, 0.022, 0.62, mat('brass', 0.2, 1), vOff, 1.2, pullU, { parent: leaf, seg: 10, cast: false });
      }
    } else {
      leafPart(axis, leaf, w, h, 0.058, doorMat, w / 2, h / 2);
      for (const vOff of [0.038, -0.038]) {
        leafPart(axis, leaf, w - 0.24, h * 0.36, 0.022, dark, w / 2, h * 0.7, vOff, { cast: false });
        leafPart(axis, leaf, w - 0.24, h * 0.26, 0.022, mat('teakSlat', 1.2, 1.6), w / 2, h * 0.28, vOff, { cast: false });
      }
      // Brass lever + back plate
      const hu = w - 0.13;
      for (const vOff of [0.055, -0.055]) {
        leafPart(axis, leaf, 0.055, 0.26, 0.03, mat('brassDark', 1, 1), hu, 1.04, vOff, { cast: false });
        if (axis === 'x') {
          box(0.13, 0.028, 0.028, mat('brass', 1, 1), hu - 0.05, 1.03, vOff + Math.sign(vOff) * 0.05, { parent: leaf, cast: false });
        } else {
          box(0.028, 0.028, 0.13, mat('brass', 1, 1), vOff + Math.sign(vOff) * 0.05, 1.03, hu - 0.05, { parent: leaf, cast: false });
        }
      }
    }
    return { g, leaf };
  }

  function createDoor(spec) {
    const floor = spec.floor ?? 0;
    const yBase = spec.yBase ?? 0;
    const kind = spec.kind || 'room';
    const zoneName = spec.zoneName ?? (kind === 'lift' ? (floor === 1 ? 'corridor' : 'passage')
      : spec.roomId ? 'corridor'
        : spec.id === 'main-entry' ? 'lobby' : spec.id);
    const zg = zone(zoneName).group;
    const d = {
      id: spec.id, kind, floor, x: spec.x, z: spec.z, width: spec.width, height: spec.height,
      axis: spec.axis, hinge: spec.hinge ?? -1, swing: spec.swing ?? 1, open: 0, target: 0, forced: false,
      blocking: true, leafGroups: [], slidePanels: [], spec,
    };
    if (kind === 'lift') {
      d.collider = { ...spec.collider };
      d.cx = spec.axis === 'x' ? (spec.collider.x1 + spec.collider.x2) / 2 : spec.x;
      d.cz = spec.axis === 'x' ? spec.z : (spec.collider.z1 + spec.collider.z2) / 2;
      for (const p of spec.panels) {
        const panel = new THREE.Group();
        panel.userData.noMerge = true; // slides along the opening axis
        const isX = spec.axis === 'x';
        const pm = mat('brassDark', 1, 2.2);
        const w = p.w, h = p.h;
        const py = yBase + 0.02 + h / 2;
        /* Geometry is built around the panel group's origin; sliding is done
           by moving the group itself along the door's opening axis. */
        panel.position.set(isX ? p.closedX : p.x, 0, isX ? p.z : p.closedZ);
        box(isX ? w : 0.055, h, isX ? 0.055 : w, pm, 0, py, 0, { parent: panel });
        // Recessed brushed panel + warm inlay strip
        if (isX) {
          for (const side of [1, -1]) box(w - 0.16, h - 0.2, 0.02, mat('teak', 0.8, 2), 0, py, side * 0.036, { parent: panel, cast: false });
        } else {
          for (const side of [1, -1]) box(0.02, h - 0.2, w - 0.16, mat('teak', 0.8, 2), side * 0.036, py, 0, { parent: panel, cast: false });
        }
        zg.add(panel);
        d.slidePanels.push({ panel, from: isX ? p.closedX : p.closedZ, to: isX ? p.openX : p.openZ, isX });
      }
    } else {
      const w = spec.width, h = spec.height;
      if (spec.axis === 'x') {
        d.collider = { x1: spec.x - w / 2, x2: spec.x + w / 2, z1: spec.z - 0.15, z2: spec.z + 0.15 };
        d.cx = spec.x; d.cz = spec.z;
      } else {
        d.collider = { x1: spec.x - 0.15, x2: spec.x + 0.15, z1: spec.z - w / 2, z2: spec.z + w / 2 };
        d.cx = spec.x; d.cz = spec.z;
      }
      /* Leaves are modelled with the hinge on the local left (u = 0) and the
         free edge at +u. A leaf hinged on the positive side of the opening is
         pre-rotated 180° so its free edge still points into the opening. */
      const leaves = kind === 'main'
        ? [[-1, 1], [1, 1]]
        : [[d.hinge, d.swing]];
      for (let i = 0; i < leaves.length; i++) {
        const [hinge, swing] = leaves[i];
        const lw = kind === 'main' ? w / 2 : w;
        const { g, leaf } = buildLeaf(spec, spec.axis, lw, h, hinge, swing, i);
        leaf.rotation.y = hinge > 0 ? Math.PI : 0;
        if (spec.axis === 'x') {
          g.position.set(spec.x + hinge * w / 2, yBase, spec.z);
        } else {
          g.position.set(spec.x, yBase, spec.z + hinge * w / 2);
        }
        zg.add(g);
        d.leafGroups.push({ g, leaf, hinge, swing });
      }
    }
    doors.push(d);
    return d;
  }
  for (const spec of doorSpecs) createDoor(spec);

  /* --------------------------- View management --------------------------- */
  const viewState = { mode: null, rooms: null, onStairs: null };
  function setView({ mode = 'ground', rooms = [], onStairs = false }) {
    const groundOn = mode === 'ground' || onStairs;
    const upperOn = mode === 'upper' || onStairs;
    const roomKey = rooms.slice().sort().join(',');
    if (viewState.mode === mode && viewState.roomKey === roomKey && viewState.onStairs === onStairs) return;
    viewState.mode = mode; viewState.roomKey = roomKey; viewState.onStairs = onStairs;
    const showRooms = new Set(upperOn ? rooms : []);
    for (const [name, group] of zones) {
      let v;
      if (name === 'exterior' || name === 'stair') v = true;
      else if (GROUND_ZONES.includes(name)) v = groundOn;
      else if (name === 'corridor') v = upperOn;
      else if (ROOM_IDS.has(name)) v = upperOn && showRooms.has(name);
      else v = false;
      group.visible = v;
    }
  }

  /* ------------------------------ Collision ------------------------------ */
  function circleHitsBox(x, z, r, b) {
    const cx = Math.max(b.x1, Math.min(x, b.x2));
    const cz = Math.max(b.z1, Math.min(z, b.z2));
    const dx = x - cx, dz = z - cz;
    return dx * dx + dz * dz < r * r;
  }
  function collides(layer, x, z, r) {
    const list = colliders[layer];
    if (list) {
      for (let i = 0; i < list.length; i++) if (circleHitsBox(x, z, r, list[i])) return true;
    }
    if (layer === 0 || layer === 1) {
      for (let i = 0; i < doors.length; i++) {
        const d = doors[i];
        if (d.floor !== layer || !d.blocking) continue;
        if (circleHitsBox(x, z, r, d.collider)) return true;
      }
    }
    return false;
  }

  /* ------------------------------- Quality ------------------------------- */
  /* Fast (low) quality also strips the cost that matters most on integrated
     GPUs: local point lights, blended contact-shadow decals, clearcoat
     physical shaders and far backdrop palms. High/medium get them all back. */
  const qualityState = { fast: false };
  const contactShadowMeshes = [];
  const physicalSwaps = [];
  const lowPhysical = new Map();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.contactShadow) contactShadowMeshes.push(o);
    if (!Array.isArray(o.material) && o.material && o.material.isMeshPhysicalMaterial) {
      physicalSwaps.push({ mesh: o, original: o.material });
    }
  });
  function fastPhysical(m) {
    let out = lowPhysical.get(m.uuid);
    if (!out) {
      out = new THREE.MeshStandardMaterial({
        name: m.name,
        color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
        roughness: m.roughness,
        metalness: m.metalness,
        map: m.map,
        normalMap: m.normalMap,
        normalScale: m.normalScale ? m.normalScale.clone() : undefined,
        transparent: m.transparent,
        opacity: m.opacity,
        side: m.side,
        depthWrite: m.depthWrite,
        envMapIntensity: m.envMapIntensity,
        alphaTest: m.alphaTest,
      });
      lowPhysical.set(m.uuid, out);
    }
    return out;
  }
  function applyQuality(key, q) {
    const isAuto = key === 'auto';
    const fast = key === 'low' || q.fast === true;
    qualityState.fast = fast;
    let ratio = 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (isAuto) ratio = Math.min(dpr, 1.5);
    else if (q.pixelRatio === 'auto') ratio = Math.min(dpr, 1.5);
    else ratio = Math.min(dpr, 1) * q.pixelRatio;
    renderer.setPixelRatio(Math.max(fast ? 0.5 : 0.65, ratio));
    renderer.toneMappingExposure = q.exposure ?? 1;
    const wantShadows = q.shadows === 'auto' ? true : !!q.shadows;
    if (renderer.shadowMap.enabled !== wantShadows) {
      renderer.shadowMap.enabled = wantShadows;
      renderer.shadowMap.needsUpdate = true;
    }
    sun.castShadow = wantShadows;
    const size = q.shadowSize || 2048;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    /* Point lights are warm accents in every room; 24 of them force every
       lit pixel through a long light loop. Fast mode replaces them with a
       slightly stronger sky fill and lets emissive shades carry the glow. */
    for (let i = 0; i < lights.length; i++) lights[i].light.visible = !fast;
    hemi.intensity = fast ? 1.08 : 0.8;
    /* Blended ground-contact decals are ~120 extra draw calls; skip on fast. */
    for (let i = 0; i < contactShadowMeshes.length; i++) contactShadowMeshes[i].visible = !fast;
    /* Swap clearcoat glass/water to plain standard materials on fast. */
    for (let i = 0; i < physicalSwaps.length; i++) {
      const rec = physicalSwaps[i];
      rec.mesh.material = fast ? fastPhysical(rec.original) : rec.original;
    }
    // Low detail drops far background palms (the non-LOD backdrop instances).
    const lowDetail = q.detail === 'low';
    const backdrop = zones.get('exterior');
    if (backdrop && backdrop.userData.bgGroup) backdrop.userData.bgGroup.visible = !lowDetail;
    applySize();
  }
  function applySize() {
    const w = renderer.domElement.clientWidth || window.innerWidth;
    const h = renderer.domElement.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /* Mark far backdrop palms as a group so low detail can hide them. */
  {
    const ext = zones.get('exterior');
    if (ext && ctx.backdropPalms) {
      const bg = new THREE.Group();
      bg.userData.noMerge = true; // toggled by the low-detail quality preset
      for (const p of ctx.backdropPalms) bg.add(p);
      ext.add(bg);
      ext.userData.bgGroup = bg;
    }
  }

  /* --------------------------- Static batching --------------------------- */
  /* Thousands of small units (boxes, cylinders, planes) make up the resort.
     Baking every static, opaque standard-material mesh into one mesh per
     zone + material + shadow-flags collapses the frame to a few hundred draw
     calls. Animated things (door leaves, lift panels, fan hubs), LOD palms,
     instanced planting, the backdrop-palm toggle group and transparent
     overlays (glass, water, glow, contact shadows) are left untouched. */
  function mergeStaticZones() {
    scene.updateMatrixWorld(true);
    let before = 0, after = 0;
    for (const [, zoneGroup] of zones) {
      const buckets = new Map();
      zoneGroup.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
        if (Array.isArray(o.material)) return;
        const m = o.material;
        if (!m || !m.isMeshStandardMaterial || m.transparent) return;
        if (o.userData.noMerge) return;
        let skip = false;
        for (let p = o; p && p !== zoneGroup; p = p.parent) {
          if (p.userData.noMerge || p.isLOD) { skip = true; break; }
        }
        if (skip) return;
        const geo = o.geometry;
        if (!geo || !geo.attributes || !geo.attributes.position || !geo.attributes.normal) return;
        if (geo.morphAttributes && Object.keys(geo.morphAttributes).length) return;
        const attrs = Object.keys(geo.attributes).sort().join(',');
        const key = `${m.uuid}|${o.castShadow ? 1 : 0}|${o.receiveShadow ? 1 : 0}|${attrs}|${geo.index ? 'i' : 'n'}`;
        let b = buckets.get(key);
        if (!b) { b = { material: m, cast: o.castShadow, receive: o.receiveShadow, list: [] }; buckets.set(key, b); }
        b.list.push(o);
      });
      for (const b of buckets.values()) {
        if (b.list.length < 2) continue;
        const geos = [];
        for (const mesh of b.list) {
          const g = mesh.geometry.clone();
          g.applyMatrix4(mesh.matrixWorld);
          geos.push(g);
        }
        let merged = null;
        try { merged = mergeGeometries(geos, false); } catch { merged = null; }
        for (const g of geos) g.dispose();
        if (!merged) continue;
        const out = new THREE.Mesh(merged, b.material);
        out.castShadow = b.cast;
        out.receiveShadow = b.receive;
        out.name = 'static-batch';
        zoneGroup.add(out);
        for (const mesh of b.list) { if (mesh.parent) mesh.parent.remove(mesh); }
        before += b.list.length;
        after += 1;
      }
    }
    return { before, after };
  }
  const batchStats = mergeStaticZones();
  if (batchStats.before) {
    ctx.batchInfo = { mergedFrom: batchStats.before, mergedInto: batchStats.after };
  }

  /* -------------------------------- Update ------------------------------- */
  function update(dt, t, player) {
    // Doors: auto-open when the guest approaches on the matching floor.
    for (const d of doors) {
      let target = 0;
      if (d.forced) target = 1;
      else if (player && player.layer === d.floor) {
        const dx = player.x - d.cx, dz = player.z - d.cz;
        const reach = d.kind === 'bath' ? 1.55 : 2.45;
        target = (dx * dx + dz * dz) < reach * reach ? 1 : 0;
      }
      d.target = target;
      if (d.open !== target) {
        const speed = d.kind === 'lift' ? 2.6 : 3.4;
        d.open = target > d.open ? Math.min(target, d.open + dt * speed) : Math.max(target, d.open - dt * speed);
      }
      d.blocking = d.open < 0.55;
      if (d.kind === 'lift') {
        for (const p of d.slidePanels) {
          const v = p.from + (p.to - p.from) * easeDoor(d.open);
          if (p.isX) p.panel.position.x = v; else p.panel.position.z = v;
        }
      } else {
        for (const lg of d.leafGroups) {
          lg.g.rotation.y = -lg.hinge * lg.swing * d.open * (Math.PI / 2);
        }
      }
    }
    // Water drift and gentle breathing
    if (ctx.water) {
      const wm = ctx.water.material;
      if (wm.normalMap) {
        wm.normalMap.offset.x = (t * 0.016) % 1;
        wm.normalMap.offset.y = (t * 0.011) % 1;
      }
      ctx.water.position.y = ctx.water.userData.baseY + Math.sin(t * 0.6) * 0.008;
    }
    if (causticMat.map) {
      causticMat.map.offset.x = Math.sin(t * 0.17) * 0.06;
      causticMat.map.offset.y = Math.cos(t * 0.13) * 0.06;
    }
    for (let i = 0; i < tickers.length; i++) tickers[i](t, dt);
  }
  const easeDoor = (v) => v * v * (3 - 2 * v);

  setView({ mode: 'ground', rooms: [], onStairs: false });
  applyQuality(qualityKey, quality);

  const world = {
    scene, camera, renderer, zones, colliders, doors, lights, sun, hemi,
    ctx, viewState,
    isFast: () => qualityState.fast,
    setView, collides, update, applyQuality, applySize,
    setQuality(key, q) { applyQuality(key, q); },
    setLiftForced(floor, forced) { for (const d of doors) if (d.kind === 'lift' && d.floor === floor) d.forced = forced; },
    zoneCount: zones.size,
    batchInfo: ctx.batchInfo || null,
    finalize() {
      onProgress?.(1, 'Welcome to Aurelia Cove');
    },
  };
  return world;
}
