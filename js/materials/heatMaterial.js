// Engine heat-core material.
import * as THREE from 'three';
import { U } from '../core/uniforms.js';
import { heatVertex, heatFragment } from '../shaders/heat.js';

export function heatMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: heatVertex,
    fragmentShader: heatFragment,
    uniforms: { uTime: U.uTime, uIntensity: { value: 0.7 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    clipping: true,
  });
}
