// Point-sprite material for dust and contrails.
import * as THREE from 'three';
import { particlesVertex, particlesFragment } from '../shaders/particles.js';

export function particleMaterial(color, opacity = 0.8) {
  return new THREE.ShaderMaterial({
    vertexShader: particlesVertex,
    fragmentShader: particlesFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uScale: { value: 800 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
  });
}
