// Horizontal stabiliser (mirrored pair).
import * as THREE from 'three';
import { loft } from '../geometry/loft.js';
import { mirrorX } from '../geometry/mirror.js';
import { gridLines } from '../geometry/gridLines.js';
import { addSkin } from './skin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildHStabGeometry(q) {
  const tan = Math.tan(THREE.MathUtils.degToRad(29));
  const dih = Math.tan(THREE.MathUtils.degToRad(6));
  const st = [];
  const N = 9;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1);
    const x = THREE.MathUtils.lerp(0.9, 6.25, k);
    st.push({
      o: V(x, 0.55 + (x - 0.9) * dih, -12.9 - tan * (x - 0.9)),
      c: V(0, 0, -1),
      u: V(0, 1, 0),
      chord: THREE.MathUtils.lerp(4.2, 1.55, k),
      t: 0.09,
    });
  }
  return loft(st, Math.min(q.loftN, 24), [false, true]);
}

export function buildHStabPart(group, sign, { navyPaint, q }) {
  const hg = buildHStabGeometry(q);
  const geo = sign > 0 ? hg : mirrorX(hg);
  addSkin(group, geo, { part: 'hStab', real: navyPaint, glass: true, lines: gridLines(geo, 1, 6, true) });
}
