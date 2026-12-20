// Engine pylon fairing.
import * as THREE from 'three';
import { DIM } from './dims.js';
import { loft } from '../geometry/loft.js';
import { mirrorX } from '../geometry/mirror.js';
import { gridLines } from '../geometry/gridLines.js';
import { addSkin } from './skin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildPylonGeometry(q) {
  const st = [];
  const N = 6;
  const ex = DIM.engineX;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1);
    const y = THREE.MathUtils.lerp(DIM.engineY + 0.85, -1.05, k);
    st.push({
      o: V(ex, y, THREE.MathUtils.lerp(3.2, 1.9, k)),
      c: V(0, 0, -1),
      u: V(1, 0, 0),
      chord: THREE.MathUtils.lerp(4.2, 4.6, k),
      t: 0.07,
    });
  }
  return loft(st, Math.min(q.loftN, 20), [true, true]);
}

export function buildPylonPart(group, sign, { darkMetal, q }) {
  const py = buildPylonGeometry(q);
  const geo = sign > 0 ? py : mirrorX(py);
  addSkin(group, geo, { part: 'engine', real: darkMetal, glass: true, lines: gridLines(geo, 1, 6, true) });
}
