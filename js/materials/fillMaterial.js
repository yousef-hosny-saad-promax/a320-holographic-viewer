// Barycentric holographic fill material, cached per (part, category, options).
import * as THREE from 'three';
import { U } from '../core/uniforms.js';
import { holoWireVertex, holoWireFragment } from '../shaders/holoWire.js';

export const fillMats = [];
const cache = new Map();

export function holoFill(part, cat, opts = {}) {
  const key = `${part}|${cat}|${opts.edge}|${opts.skin}|${opts.tint}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const m = new THREE.ShaderMaterial({
    vertexShader: holoWireVertex,
    fragmentShader: holoWireFragment,
    uniforms: {
      uTime: U.uTime, uCore: U.uCore, uGlowC: U.uGlowC, uDeep: U.uDeep,
      uGlow: U.uGlow, uFill: U.uFill, uScan: U.uScan, uLineW: U.uLineW, uFade: U.uFade,
      uEdge: { value: opts.edge ?? 1 },
      uHi: { value: 0 },
      uTint: { value: new THREE.Color(opts.tint ?? '#ffffff') },
      uTintMix: { value: opts.tintMix ?? (opts.tint ? 1 : 0) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    clipping: true,
  });
  m.userData = { part, cat, skin: !!opts.skin };
  cache.set(key, m);
  fillMats.push(m);
  return m;
}
