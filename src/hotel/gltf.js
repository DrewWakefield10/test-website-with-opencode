/* Optional GLB / glTF 2.0 prop pipeline.
   Aurelia Cove ships with a fully procedural world, so no model files are
   required. To bring in your own Y-up, metre-scale props, place a .glb under
   assets/hotel/models/, list it in CUSTOM_GLBS (src/hotel/config.js), or call
   window.__aurelia.loadGLB(url, { position: [x, y, z], rotationY, scale }).
   Models are visual only — add matching colliders in src/hotel/layout.js if
   guests should not walk through them. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function createModelLoader(scene) {
  const loader = new GLTFLoader();

  return async function loadGLB(url, options = {}) {
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene || gltf.scenes?.[0];
    if (!root) throw new Error(`No scene found in ${url}`);
    const [x, y, z] = Array.isArray(options.position) ? options.position : [0, 0, 0];
    root.position.set(x || 0, y || 0, z || 0);
    root.rotation.y = options.rotationY || 0;
    root.scale.setScalar(typeof options.scale === 'number' ? options.scale : 1);
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = options.shadows !== false;
      o.receiveShadow = options.shadows !== false;
    });
    const group = new THREE.Group();
    group.name = options.name || `glb:${url.split('/').pop()}`;
    group.add(root);
    scene.add(group);
    return group;
  };
}
