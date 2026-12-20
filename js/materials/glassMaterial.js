// Clear-glass skin material, cached per part. Shares one uniform set so the HUD sliders
// (clarity / reflection) retune every panel of the airframe at once.
import * as THREE from 'three';
import { U } from '../core/uniforms.js';
import { settings } from '../config/settings.js';
import { glassVertex, glassFragment } from '../shaders/glass.js';

export const glassMats = [];
const cache = new Map();

// Glass look state, mirrored from settings by refreshLook().
export const glassState = {
  uBody: { value: 0.05 },
  uRim: { value: 0.6 },
  uRefl: { value: 1.0 },
  uFrost: { value: 0.05 },
  uTint: { value: new THREE.Color('#cfe6ff') },
  uSkyLow: { value: new THREE.Color('#5d86b8') },
  uSkyHigh: { value: new THREE.Color('#eaf4ff') },
};

export function syncGlass() {
  const clarity = settings.glassClarity; // 0 = frosted, 1 = crystal clear
  glassState.uBody.value = THREE.MathUtils.lerp(0.22, 0.02, clarity);
  glassState.uFrost.value = THREE.MathUtils.lerp(0.16, 0.015, clarity);
  glassState.uRim.value = THREE.MathUtils.lerp(0.42, 0.68, clarity);
  glassState.uRefl.value = settings.glassReflect;
}

export function glassMaterial(part, tint) {
  const key = `${part}|${tint ?? ''}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const m = new THREE.ShaderMaterial({
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
    uniforms: {
      uTime: U.uTime,
      uBody: glassState.uBody,
      uRim: glassState.uRim,
      uRefl: glassState.uRefl,
      uFrost: glassState.uFrost,
      uTint: tint ? { value: new THREE.Color(tint) } : glassState.uTint,
      uSkyLow: glassState.uSkyLow,
      uSkyHigh: glassState.uSkyHigh,
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    clipping: true,
  });
  m.userData = { part, glass: true };
  cache.set(key, m);
  glassMats.push(m);
  return m;
}
