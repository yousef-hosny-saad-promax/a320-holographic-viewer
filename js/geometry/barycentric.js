// Build a non-indexed geometry with a barycentric attribute; the longest edge of each triangle
// is masked so the shader draws quad outlines without triangle diagonals.
import * as THREE from 'three';

export function toBary(src, hideDiagonals = true) {
  const g = src.index ? src.toNonIndexed() : src.clone();
  const p = g.attributes.position;
  const bary = new Float32Array(p.count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) {
    a.fromBufferAttribute(p, t);
    b.fromBufferAttribute(p, t + 1);
    c.fromBufferAttribute(p, t + 2);
    const lab = a.distanceToSquared(b), lbc = b.distanceToSquared(c), lca = c.distanceToSquared(a);
    let hide = -1;
    if (hideDiagonals) hide = lbc >= lab && lbc >= lca ? 0 : lca >= lab ? 1 : 2;
    for (let v = 0; v < 3; v++) {
      const o = (t + v) * 3;
      bary[o + v] = 1;
      if (hide >= 0) bary[o + hide] += 10;
    }
  }
  g.setAttribute('aBary', new THREE.BufferAttribute(bary, 3));
  return g;
}
