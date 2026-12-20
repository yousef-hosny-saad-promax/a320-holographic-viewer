// Vertical stabiliser: lofted fin with the reference sweep, carrying the fin livery.
import * as THREE from 'three';
import { DIM } from './dims.js';
import { loft } from '../geometry/loft.js';
import { gridLines } from '../geometry/gridLines.js';
import { addSkin } from './skin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildFinGeometry(q) {
  const tan = Math.tan(THREE.MathUtils.degToRad(35));
  const y0 = 0.4;
  const y1 = DIM.groundY + DIM.height;
  const st = [];
  const N = 12;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1);
    const y = THREE.MathUtils.lerp(y0, y1, k);
    st.push({
      o: V(0, y, -10.6 - tan * (y - y0) * 0.98),
      c: V(0, 0, -1),
      u: V(1, 0, 0),
      chord: THREE.MathUtils.lerp(7.9, 2.9, k),
      t: THREE.MathUtils.lerp(0.11, 0.09, k),
    });
  }
  return loft(st, q.loftN, [false, true]);
}

export function buildFinPart(group, { finPaint, q }) {
  const finGeo = buildFinGeometry(q);
  addSkin(group, finGeo, { part: 'verticalTail', real: finPaint, glass: true, lines: gridLines(finGeo, 2, 6, true) });
}
