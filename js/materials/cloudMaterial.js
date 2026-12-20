// Instanced cloud material.
import * as THREE from 'three';
import { cloudVertex, cloudFragment } from '../shaders/cloud.js';

export function cloudMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    vertexShader: cloudVertex,
    fragmentShader: cloudFragment,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
}
