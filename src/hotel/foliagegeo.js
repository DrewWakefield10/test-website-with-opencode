import * as THREE from 'three';

/* Shared curved leaf/frond strip. The unit blade starts at the origin, grows
   along +Z and width along X, arching up in Y before drooping at the tip.
   Instancing or merging a small number of these keeps foliage cheap while
   giving every leaf a believable arch and a horizontal blade surface. */

const cache = new Map();

export function bladeGeometry({ arch = 0.55, droop = 0.75, fold = 0.16, rows = 4 } = {}) {
  const key = `${arch}:${droop}:${fold}:${rows}`;
  if (cache.has(key)) return cache.get(key);
  const cols = 3;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    const baseY = arch * t - droop * t * t;
    for (let c = 0; c < cols; c++) {
      const x = c === 0 ? -0.5 : c === 1 ? 0 : 0.5;
      const y = baseY - (c === 1 ? 0 : fold * (0.35 + 0.65 * t));
      positions.push(x, y, t);
      uvs.push(x + 0.5, t);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  cache.set(key, g);
  return g;
}
