// Thick anti-aliased line material (Line2) for holo feature edges and structural lines.
import * as THREE from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { U } from '../core/uniforms.js';
import { settings } from '../config/settings.js';

export const lineMats = [];
const cache = new Map();
const _c = new THREE.Color();

export function holoLine(part, cat, tier = 'core', color) {
  const key = `${part}|${cat}|${tier}|${color}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const m = new LineMaterial({
    color: 0xffffff,
    linewidth: settings.lineWidth,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    worldUnits: false,
    alphaToCoverage: false,
  });
  m.userData = { part, cat, tier, color, hi: 0 };
  cache.set(key, m);
  lineMats.push(m);
  applyLineColor(m);
  return m;
}

export function applyLineColor(m) {
  const d = m.userData;
  if (d.color) _c.set(d.color);
  else _c.copy(d.tier === 'core' ? U.uCore.value : d.tier === 'glow' ? U.uGlowC.value : U.uDeep.value.clone().lerp(U.uGlowC.value, 0.55));
  const k = (d.tier === 'deep' ? 0.8 : 1.05) * settings.glow;
  _c.multiplyScalar(k);
  if (d.hi > 0) _c.lerp(new THREE.Color(1.6, 1.4, 0.9), d.hi);
  m.color.copy(_c);
  m.opacity = d.tier === 'deep' ? 0.75 : 1;
}
