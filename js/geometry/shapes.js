// Small geometry helpers: circle segments, merging, transforms and rounded rectangles.
import * as THREE from 'three';

export function circlePoints(cx, cy, cz, r, n, axis) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const f = (a) => axis === 'z' ? [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz]
      : axis === 'y' ? [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r]
      : [cx, cy + Math.cos(a) * r, cz + Math.sin(a) * r];
    out.push(...f(a0), ...f(a1));
  }
  return new Float32Array(out);
}

export function mergeLines(...arrs) {
  const n = arrs.reduce((s, a) => s + a.length, 0);
  const out = new Float32Array(n);
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
}

export function transformLines(src, m) {
  const out = new Float32Array(src.length), v = new THREE.Vector3();
  for (let i = 0; i < src.length; i += 3) {
    v.set(src[i], src[i + 1], src[i + 2]).applyMatrix4(m);
    out[i] = v.x; out[i + 1] = v.y; out[i + 2] = v.z;
  }
  return out;
}

export function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
