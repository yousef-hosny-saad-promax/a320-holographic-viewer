// Fuel flow overlay material: additive travelling pulses layered over the solid fuel plumbing.
import * as THREE from 'three';
import { U } from '../core/uniforms.js';
import { fuelFlowVertex, fuelFlowFragment } from '../shaders/fuelFlow.js';

/**
 * @param {'ring'|'line'|'branch'} kind flow axis and speed preset
 */
export function fuelFlowMaterial(kind = 'line') {
  const branch = kind === 'branch';
  return new THREE.ShaderMaterial({
    vertexShader: fuelFlowVertex,
    fragmentShader: fuelFlowFragment,
    uniforms: {
      uTime: U.uTime,
      uColor: { value: new THREE.Color(0xff9a1e) },
      uHot: { value: new THREE.Color(0xfff0c4) },
      uAxis: { value: branch ? 1 : 0 },
      uCount: { value: branch ? 2.0 : kind === 'ring' ? 26.0 : 9.0 },
      uSpeed: { value: branch ? 1.4 : kind === 'ring' ? 3.2 : 1.1 },
      uDir: { value: branch ? -1.0 : 1.0 },
      uGain: { value: branch ? 0.75 : 0.9 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    clipping: true,
  });
}
