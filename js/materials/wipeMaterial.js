// Scan-plane material used by the mode transition.
import * as THREE from 'three';
import { U } from '../core/uniforms.js';
import { wipeVertex, wipeFragment } from '../shaders/wipe.js';

export function wipeMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: wipeVertex,
    fragmentShader: wipeFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: U.uTime, uColor: { value: new THREE.Color('#00e5ff') } },
  });
}
