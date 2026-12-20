// Passenger windows (instanced panes + thick outlines), door/exit outlines and cockpit glass patches.
import * as THREE from 'three';
import { DIM, HH, fusPoint, zToS } from './dims.js';
import { roundedRect } from '../geometry/shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function makeWindows() {
  const mats = [];
  const lines = [];
  const outline = roundedRect(0.25, 0.34, 0.07).getPoints(8);
  const skip = (z) => DIM.exits.some((e) => Math.abs(z - e.z) < 0.45);

  for (let i = 0; i < DIM.windowsPerSide; i++) {
    const z = DIM.windowZ0 - i * DIM.windowPitch;
    if (skip(z)) continue;
    for (const side of [1, -1]) {
      const a = Math.acos(0.4 / HH);
      const p = fusPoint(zToS(z), a);
      const pos = V(side * p.x, p.y, p.z);
      const nrm = V(side * Math.sin(a), Math.cos(a) * 0.9, 0).normalize();
      const m = new THREE.Matrix4().lookAt(nrm, V(0, 0, 0), V(0, 1, 0));
      m.setPosition(pos.clone().addScaledVector(nrm, 0.004));
      mats.push(m);
      const q = new THREE.Quaternion().setFromRotationMatrix(m);
      const w = outline.map((o) => V(o.x, o.y, 0.004).applyQuaternion(q).add(pos));
      for (let k = 0; k < w.length - 1; k++) {
        lines.push(w[k].x, w[k].y, w[k].z, w[k + 1].x, w[k + 1].y, w[k + 1].z);
      }
    }
  }
  return { windowMatrices: mats, windowLines: new Float32Array(lines) };
}

export function makeDoorLines() {
  const out = [];
  const rect = (z, w, h, yTop, side) => {
    const n = 8;
    const pts = [];
    const edge = (za, ya, zb, yb) => {
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const zz = za + (zb - za) * t;
        const y = ya + (yb - ya) * t;
        const a = Math.acos(y / HH);
        const p = fusPoint(zToS(zz), a);
        pts.push(V(side * p.x * 1.002, p.y, p.z));
      }
    };
    edge(z + w / 2, yTop, z - w / 2, yTop);
    edge(z - w / 2, yTop, z - w / 2, yTop - h);
    edge(z - w / 2, yTop - h, z + w / 2, yTop - h);
    edge(z + w / 2, yTop - h, z + w / 2, yTop);
    pts.push(pts[0]);
    for (let i = 0; i < pts.length - 1; i++) {
      out.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
    }
  };
  for (const side of [1, -1]) {
    for (const d of DIM.doors) rect(d.z, d.w, d.h, 0.65, side);
    for (const e of DIM.exits) rect(e.z, e.w, e.h, 0.55, side);
  }
  return new Float32Array(out);
}

export function makeCockpitGlass() {
  const pos = [], idx = [];
  let base = 0;
  const patch = (s0, s1, a0, a1, side) => {
    const n = 5;
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        const p = fusPoint(s0 + (s1 - s0) * i / n, a0 + (a1 - a0) * j / n);
        pos.push(side * p.x * 1.003, p.y * 1.003, p.z);
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const a = base + i * (n + 1) + j;
        idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    }
    base += (n + 1) * (n + 1);
  };
  for (const side of [1, -1]) {
    patch(0.953, 0.968, 0.30, 1.0, side);
    patch(0.940, 0.953, 0.9, 1.15, side);
  }
  patch(0.955, 0.972, -0.3, 0.3, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
