// Shared blade geometry helpers: a lofted twisted aerofoil blade plus the matrix ring that
// instances one blade around an annulus. Used by the fan and by the engine internals.
import * as THREE from 'three';
import { loft } from './loft.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Lofted blade from hub (rIn) to tip (rOut) with per-station chord, stagger and thickness. */
export function blade(rIn, rOut, chordIn, chordOut, bIn, bOut, t, nSt = 5, nPts = 10) {
  const st = [];
  for (let i = 0; i < nSt; i++) {
    const k = i / (nSt - 1);
    const r = THREE.MathUtils.lerp(rIn, rOut, k);
    const b = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(bIn, bOut, k));
    const ch = THREE.MathUtils.lerp(chordIn, chordOut, k);
    const c = V(Math.sin(b), 0, -Math.cos(b));
    const u = V(Math.cos(b), 0, Math.sin(b));
    st.push({ o: V(0, r, 0).addScaledVector(c, -ch / 2), c, u, chord: ch, t, m: 0.05 });
  }
  return loft(st, nPts, [false, true]);
}

/** n matrices that spin one blade evenly around the z axis at depth z. */
export function ringMatrices(n, z, phase = 0) {
  return Array.from({ length: n }, (_, i) =>
    new THREE.Matrix4().makeTranslation(0, 0, z)
      .multiply(new THREE.Matrix4().makeRotationZ(phase + (i / n) * Math.PI * 2)));
}
