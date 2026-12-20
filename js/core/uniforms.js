// Shared uniforms: one object per value so every holo material animates together.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  uCore: { value: new THREE.Color('#00E5FF') },
  uGlowC: { value: new THREE.Color('#1E90FF') },
  uDeep: { value: new THREE.Color('#003B73') },
  uGlow: { value: 1.0 },
  uFill: { value: 0.04 },
  uScan: { value: 1.0 },
  uLineW: { value: 1.4 },
  uFade: { value: new THREE.Vector2(90, 320) },
};
