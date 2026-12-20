// Internal systems shown in X-ray / holo modes: hydraulic and wiring runs, wing + centre fuel tanks,
// avionics racks and the APU.
import * as THREE from 'three';
import { reg, pickables } from '../core/registry.js';
import { loft } from '../geometry/loft.js';
import { WING } from './dims.js';
import { buildCenterTank } from './centerTank.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function tube(parent, pts, color, radius = 0.035, glow = 2.2, part = 'systems') {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  const g = new THREE.TubeGeometry(curve, pts.length * 8, radius, 6, false);
  const m = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(glow),
    transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.userData.part = part;
  mesh.renderOrder = 5;
  reg('cables', mesh);
  parent.add(mesh);
}

export function buildInternals(root, q) {
  const sys = new THREE.Group();
  sys.name = 'systems';
  root.add(sys);

  for (const s of [1, -1]) {
    const mx = (p) => p.map((v) => V(v.x * s, v.y, v.z));
    tube(sys, mx([V(0.18, -1.55, 15.6), V(0.22, -1.88, 11), V(0.3, -1.92, 5), V(1.8, -1.45, 1.8), V(3.6, -1.35, 2.2), V(5.75, -1.8, 2.6)]), '#22ff66');
    tube(sys, mx([V(1.8, -1.4, 1.6), V(6, -0.95, 0.4), V(11, -0.62, -1.6), V(17.2, -0.28, -4.1)]), '#22ff66', 0.03);
    tube(sys, mx([V(0.4, -1.6, 15.4), V(0.45, -1.94, 10), V(0.5, -1.96, 4.5), V(1.9, -1.5, 2.2), V(4.2, -1.3, 2.0), V(5.6, -1.7, 2.1)]), '#ff2a2a');
    tube(sys, mx([V(1.9, -1.35, 0.9), V(6.5, -0.9, -0.7), V(12, -0.55, -2.4), V(17.3, -0.26, -4.4)]), '#ff2a2a', 0.03);
    tube(sys, mx([V(0.7, -1.95, 15), V(0.85, -1.98, 6), V(0.9, -1.9, -4), V(0.6, -1.1, -12), V(0.3, 0.2, -17.6)]), '#ff3ec8', 0.025);
  }

  // orange hydraulic bundle at the nose gear bay
  for (let i = 0; i < 6; i++) {
    const a = i * 0.9;
    const pts = [V(-0.5 + 0.1 * i, -1.6, 14.8), V(0.3 * Math.sin(a), -2.0 + 0.2 * Math.cos(a), 13.8 - 0.25 * i), V(-0.4 + 0.2 * i, -1.7, 12.5), V(0.5 * Math.cos(a), -1.5, 11)];
    tube(sys, pts, '#ff8a1a', 0.05, 1.8);
  }

  // wing fuel tanks (solid, X-ray only)
  const tank = new THREE.MeshStandardMaterial({
    color: 0x0f5c8a, emissive: 0x08324e, emissiveIntensity: 1.0,
    metalness: 0.2, roughness: 0.4, transparent: true, opacity: 0.85,
  });
  const st = [];
  const N = 7;
  for (let i = 0; i < N; i++) {
    const x = THREE.MathUtils.lerp(2.1, 13.2, i / (N - 1));
    const ch = WING.chord(x);
    st.push({
      o: V(x, WING.y(x) - 0.01, WING.le(x) - ch * 0.17),
      c: V(0, 0, -1), u: V(0, 1, 0),
      chord: ch * 0.45,
      t: 0.12 * (ch * 0.17 + 0.2) / (ch * 0.45) * 0.9,
      m: 0.02,
    });
  }
  const wingTank = loft(st, Math.min(q.loftN, 20), [true, true]);
  for (const s of [1, -1]) {
    const g = new THREE.Group();
    g.scale.x = s;
    root.add(g);
    const mesh = new THREE.Mesh(wingTank, s < 0 ? tank.clone() : tank);
    mesh.userData.part = 'wingTank';
    reg('coreSolid', mesh);
    pickables.push(mesh);
    g.add(mesh);
  }

  buildCenterTank(sys, tank);

  const rackMat = new THREE.MeshStandardMaterial({ color: 0x0b2a3a, emissive: 0xffb02e, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.4 });
  for (let i = 0; i < 3; i++) {
    for (const s of [1, -1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.6), rackMat);
      b.position.set(s * 0.45, -1.3, 15.7 - i * 0.7);
      b.userData.part = 'avionics';
      reg('coreSolid', b);
      sys.add(b);
    }
  }

  // the APU itself is modelled in detail by ./apu.js
}
