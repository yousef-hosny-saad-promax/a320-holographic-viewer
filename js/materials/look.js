// Global look control: applies HUD changes to every fill / line material.
import { U } from '../core/uniforms.js';
import { settings } from '../config/settings.js';
import { fillMats } from './fillMaterial.js';
import { lineMats, applyLineColor } from './lineMaterial.js';
import { syncGlass } from './glassMaterial.js';

export function refreshLook() {
  syncGlass();
  for (const m of lineMats) {
    m.linewidth = settings.lineWidth * (m.userData.tier === 'deep' ? 0.7 : 1);
    applyLineColor(m);
  }
  for (const m of fillMats) {
    if (m.userData.skin) m.uniforms.uEdge.value = settings.wireDensity;
  }
  U.uGlow.value = settings.glow;
  U.uLineW.value = 1.2 + settings.lineWidth * 0.3;
}

export function setPartHighlight(part) {
  for (const m of fillMats) m.uniforms.uHi.value = part && m.userData.part === part ? 0.55 : 0;
  for (const m of lineMats) {
    m.userData.hi = part && m.userData.part === part ? 0.75 : 0;
    applyLineColor(m);
  }
}

export function setLineResolution(w, h) {
  for (const m of lineMats) m.resolution.set(w, h);
}

export function tickLook(t) {
  U.uTime.value = t;
  const f = settings.flicker ? 0.94 + 0.06 * Math.sin(t * 31.0) * Math.sin(t * 7.3) : 1;
  for (const m of lineMats) m.opacity = (m.userData.tier === 'deep' ? 0.75 : 1) * f;
}
