// Sky dome material (camera-locked gradient dome).
import * as THREE from 'three';
import { skyVertex, skyFragment } from '../shaders/sky.js';

export function skyMaterial(sunDir) {
  return new THREE.ShaderMaterial({
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    uniforms: { uSunDir: { value: sunDir }, uTime: { value: 0 } },
    side: THREE.BackSide,
    depthWrite: false,
  });
}
