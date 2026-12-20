// Loft airfoil stations into an indexed grid mesh; grid topology is kept in userData.grid.
import * as THREE from 'three';
import { airfoilLoop } from './airfoil.js';

export function loft(stations, n = 40, capEnds = [true, true]) {
  const rows = stations.length;
  const cols = n + 1;
  const pos = [], uv = [], idx = [];
  const tmp = new THREE.Vector3();

  stations.forEach((s, r) => {
    const loop = airfoilLoop(n, s.t, s.m ?? 0);
    loop.forEach((p, c) => {
      tmp.copy(s.o).addScaledVector(s.c, p.x * s.chord).addScaledVector(s.u, p.y * s.chord);
      pos.push(tmp.x, tmp.y, tmp.z);
      uv.push(c / n, r / (rows - 1));
    });
  });

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < n; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, b, d, b, e, d);
    }
  }

  const addCap = (r) => {
    const base = pos.length / 3;
    let cx = 0, cy = 0, cz = 0;
    for (let c = 0; c < n; c++) {
      const i = (r * cols + c) * 3;
      cx += pos[i]; cy += pos[i + 1]; cz += pos[i + 2];
    }
    pos.push(cx / n, cy / n, cz / n);
    uv.push(0.5, r / (rows - 1));
    for (let c = 0; c < n; c++) idx.push(base, r * cols + c + 1, r * cols + c);
  };
  if (capEnds[0]) addCap(0);
  if (capEnds[1]) addCap(rows - 1);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.userData.grid = { rows, cols };
  return ensureOutward(g);
}

/** Flip winding if triangle normals point inward. */
export function ensureOutward(g) {
  g.computeBoundingBox();
  const centre = g.boundingBox.getCenter(new THREE.Vector3());
  const p = g.attributes.position, ix = g.index;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
  let score = 0;
  for (let i = 0; i < ix.count; i += 3) {
    a.fromBufferAttribute(p, ix.getX(i));
    b.fromBufferAttribute(p, ix.getX(i + 1));
    c.fromBufferAttribute(p, ix.getX(i + 2));
    n.subVectors(b, a).cross(m.subVectors(c, a));
    m.copy(a).add(b).add(c).multiplyScalar(1 / 3).sub(centre);
    score += n.dot(m);
  }
  if (score < 0) {
    for (let i = 0; i < ix.count; i += 3) {
      const t1 = ix.getX(i + 1);
      ix.setX(i + 1, ix.getX(i + 2));
      ix.setX(i + 2, t1);
    }
  }
  g.computeVertexNormals();
  return g;
}
