// Laser-wire hologram materials for the fuel system: a faint cyan volume plus additive
// wireframe lines, so pumps and pipes read like the glowing hologram pilot.
import * as THREE from 'three';
import { U } from '../core/uniforms.js';
import { laserVertex, laserFragment } from '../shaders/laserWire.js';

let fillMat = null;
let lineMat = null;

export function laserFill() {
  if (fillMat) return fillMat;
  fillMat = new THREE.ShaderMaterial({
    vertexShader: laserVertex,
    fragmentShader: laserFragment,
    uniforms: {
      uTime: U.uTime,
      uEdge: { value: new THREE.Color(0x7ce9ff) },
      uCore: { value: new THREE.Color(0x1f6fd0) },
      uGain: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    clipping: true,
  });
  return fillMat;
}

export function laserLine() {
  if (lineMat) return lineMat;
  lineMat = new THREE.LineBasicMaterial({
    color: 0x7ee6ff,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return lineMat;
}
