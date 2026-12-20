// Cabin dust: drifting point sprites that give the cabin tunnel volume.
import * as THREE from 'three';
import { reg } from '../core/registry.js';
import { particleMaterial } from '../materials/particleMaterial.js';

export const dust = { points: null, speeds: new Float32Array(0) };

export function buildDust(parent) {
  const N = 500;
  const pos = new Float32Array(N * 3);
  const size = new Float32Array(N);
  const alpha = new Float32Array(N);
  const sp = new Float32Array(N * 3);

  for (let i = 0; i < N; i++) {
    pos.set([(Math.random() - 0.5) * 3.4, -0.6 + Math.random() * 2.2, -11 + Math.random() * 24], i * 3);
    size[i] = 0.03 + Math.random() * 0.05;
    alpha[i] = 0.3 + Math.random() * 0.7;
    sp.set([(Math.random() - 0.5) * 0.06, 0.02 + Math.random() * 0.05, (Math.random() - 0.5) * 0.1], i * 3);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

  const pts = new THREE.Points(g, particleMaterial('#7fe9ff', 0.9));
  pts.frustumCulled = false;
  reg('cabin', pts);
  parent.add(pts);
  dust.points = pts;
  dust.speeds = sp;
}

export function tickDust(dt, scale) {
  const p = dust.points;
  if (!p) return;
  p.material.uniforms.uScale.value = scale;
  const a = p.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i) + dust.speeds[i * 3] * dt;
    let y = a.getY(i) + dust.speeds[i * 3 + 1] * dt;
    let z = a.getZ(i) + dust.speeds[i * 3 + 2] * dt;
    if (y > 1.7) y = -0.6;
    if (Math.abs(x) > 1.7) x = -Math.sign(x) * 1.6;
    if (z > 13) z = -11;
    if (z < -11) z = 13;
    a.setXYZ(i, x, y, z);
  }
  a.needsUpdate = true;
}
