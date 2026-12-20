// APU (APS 3200 style) for the glass view: inlet plenum, centrifugal compressor, combustor,
// turbine, exhaust duct into the tail cone tip, gearbox with generator and its mounting struts.
// Registered as "coreMach" so it reads as solid machinery inside the transparent tail cone.
import * as THREE from 'three';
import { reg } from '../core/registry.js';
import { blade, ringMatrices } from '../geometry/blade.js';
import { MACH } from './engineInternals.js';

const AXIS_Y = 0.55;

function latheZ(profile, segs, mat) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 0.001), z)), segs);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}

function tubeZ(r, len, z, mat, segs = 20, open = false) {
  const g = new THREE.CylinderGeometry(r, r, len, segs, 1, open);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, z);
  return new THREE.Mesh(g, mat);
}

function bladeRing(count, z, rIn, rOut, chordIn, chordOut, aIn, aOut, mat, thick = 0.02) {
  const geo = blade(rIn, rOut, chordIn, chordOut, aIn, aOut, thick, 3, 5);
  const im = new THREE.InstancedMesh(geo, mat, count);
  ringMatrices(count, z).forEach((m, i) => im.setMatrixAt(i, m));
  im.instanceMatrix.needsUpdate = true;
  im.frustumCulled = false;
  return im;
}

function box(w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

function pipe(points, r, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 4, r, 5, false), mat);
}

export function buildAPU(root) {
  const g = new THREE.Group();
  g.name = 'apu';
  g.position.y = AXIS_Y;
  root.add(g);
  const put = (o) => { o.userData.part = 'apu'; reg('coreMach', o); g.add(o); return o; };

  // inlet plenum + duct
  put(latheZ([[0.44, -15.86], [0.40, -15.98], [0.32, -16.22], [0.31, -16.30]], 26, MACH.titanium));
  put(tubeZ(0.30, 0.10, -16.34, MACH.dark, 24, true));

  // centrifugal compressor section
  put(latheZ([[0.31, -16.30], [0.35, -16.40], [0.35, -16.74], [0.30, -16.82]], 26, MACH.steel));
  put(bladeRing(24, -16.48, 0.10, 0.28, 0.05, 0.045, 46, 38, MACH.steel, 0.018));
  put(bladeRing(26, -16.66, 0.10, 0.29, 0.045, 0.04, 44, 36, MACH.steel, 0.016));
  put(tubeZ(0.09, 0.55, -16.55, MACH.dark, 14));

  // combustor
  put(latheZ([[0.30, -16.82], [0.36, -16.90], [0.36, -17.16], [0.30, -17.24]], 24, MACH.hot));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const n = tubeZ(0.022, 0.09, 0, MACH.steel, 8);
    n.position.set(Math.sin(a) * 0.33, Math.cos(a) * 0.33, -16.92);
    n.rotation.z = -a;
    n.rotation.x = Math.PI / 2;
    put(n);
  }

  // turbine + exhaust duct to the tail cone tip
  put(bladeRing(26, -17.30, 0.10, 0.27, 0.05, 0.045, 40, 32, MACH.hot, 0.018));
  put(tubeZ(0.28, 0.04, -17.38, MACH.dark, 22, true));
  put(bladeRing(28, -17.48, 0.10, 0.28, 0.05, 0.048, 38, 30, MACH.hot, 0.018));
  put(latheZ([[0.30, -17.56], [0.26, -17.86], [0.19, -18.12], [0.11, -18.30], [0.07, -18.36]], 22, MACH.hot));
  put(tubeZ(0.055, 1.90, -16.60, MACH.steel, 12)); // rotor shaft

  // gearbox, generator, oil cooler
  put(box(0.30, 0.22, 0.40, 0, -0.34, -16.52, MACH.dark));
  put(tubeZ(0.105, 0.34, -16.16, MACH.steel, 14)); // generator
  put(box(0.16, 0.14, 0.22, 0.26, -0.28, -16.68, MACH.titanium)); // oil cooler
  put(pipe([[0.10, -0.30, -16.60], [0.22, -0.24, -16.74], [0.30, -0.16, -16.86]], 0.016, MACH.fuel));
  put(pipe([[-0.10, -0.30, -16.60], [-0.22, -0.24, -16.74], [-0.30, -0.16, -16.86]], 0.016, MACH.fuel));

  // mounting struts into the tail cone frames
  put(pipe([[0.24, 0.16, -16.34], [0.52, 0.34, -16.30], [0.72, 0.52, -16.26]], 0.028, MACH.titanium));
  put(pipe([[-0.24, 0.16, -16.34], [-0.52, 0.34, -16.30], [-0.72, 0.52, -16.26]], 0.028, MACH.titanium));
  put(pipe([[0.22, -0.10, -17.10], [0.50, 0.16, -17.14], [0.66, 0.44, -17.18]], 0.026, MACH.titanium));
  put(pipe([[-0.22, -0.10, -17.10], [-0.50, 0.16, -17.14], [-0.66, 0.44, -17.18]], 0.026, MACH.titanium));

  // fire suppression bottle alongside the APU
  const bottle = tubeZ(0.10, 0.52, 0, MACH.steel, 14);
  bottle.position.set(0.40, 0.16, -15.86);
  put(bottle);

  return g;
}
