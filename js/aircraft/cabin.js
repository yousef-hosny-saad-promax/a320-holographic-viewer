// Cabin interior: instanced seats, overhead bins, galleys, floor grid, ceiling strip and cockpit blocks.
// "cabin" = neon wire version; seats also exist as a solid amber version in "coreSeat" for X-ray mode.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DIM } from './dims.js';
import { addSkin, addLines } from './skin.js';
import { buildDust } from './dust.js';

function box(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

export function buildCabin(root) {
  const cab = new THREE.Group();
  cab.name = 'cabin';
  root.add(cab);

  const seatGeo = mergeGeometries([
    box(0.46, 0.1, 0.46, 0, -0.3, 0),
    box(0.44, 0.66, 0.09, 0, 0.05, -0.2),
    box(0.28, 0.16, 0.08, 0, 0.5, -0.2),
    box(0.04, 0.2, 0.4, -0.22, -0.18, 0.02),
    box(0.04, 0.2, 0.4, 0.22, -0.18, 0.02),
    box(0.06, 0.4, 0.06, -0.18, -0.52, 0),
    box(0.06, 0.4, 0.06, 0.18, -0.52, 0),
  ].map((g) => g.toNonIndexed()), false);

  const seatM = [];
  for (let r = 0; r < DIM.seatRows; r++) {
    const z = DIM.seatZ0 - r * DIM.seatPitch;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        seatM.push(new THREE.Matrix4().makeTranslation(side * (0.48 + 0.46 * i), 0, z));
      }
    }
  }

  const solid = new THREE.MeshStandardMaterial({ color: 0x3a2410, emissive: 0xff8a2a, emissiveIntensity: 0.55, metalness: 0.2, roughness: 0.6 });
  addSkin(cab, seatGeo, {
    part: 'cabin', real: solid, realCat: 'coreSeat', holoCat: 'cabin',
    matrices: seatM, fillEdge: 1, cast: false, receive: false, pick: true,
  });

  const bins = [];
  for (let r = 0; r < DIM.seatRows; r++) {
    for (const s of [-1, 1]) {
      bins.push(new THREE.Matrix4().makeTranslation(s * 1.18, 1.32, DIM.seatZ0 - r * DIM.seatPitch));
    }
  }
  addSkin(cab, box(0.62, 0.38, 0.72, 0, 0, 0), { part: 'cabin', real: null, holoCat: 'cabin', matrices: bins, fillEdge: 1 });

  const galley = [];
  for (const z of [11.9, -10.1]) {
    for (const s of [-1, 1]) galley.push(new THREE.Matrix4().makeTranslation(s * 1.2, -0.1, z));
  }
  addSkin(cab, box(0.7, 1.4, 0.9, 0, 0, 0), { part: 'cabin', real: null, holoCat: 'cabin', matrices: galley, fillEdge: 1 });

  // floor grid + aisle runner + ceiling strip
  const fl = [];
  const fy = -0.72, fx = 1.75, z0 = 12.5, z1 = -11;
  for (let x = -fx; x <= fx + 1e-3; x += 0.35) fl.push(x, fy, z0, x, fy, z1);
  for (let z = z1; z <= z0; z += DIM.seatPitch) fl.push(-fx, fy, z, fx, fy, z);
  addLines(cab, new Float32Array(fl), 'cabin', 'cabin', 'deep');
  addLines(cab, new Float32Array([-0.2, fy + 0.01, z0, -0.2, fy + 0.01, z1, 0.2, fy + 0.01, z0, 0.2, fy + 0.01, z1]), 'cabin', 'cabin', 'core', '#7df9ff');
  addLines(cab, new Float32Array([0, 1.83, z0, 0, 1.83, z1]), 'cabin', 'cabin', 'glow');

  // cockpit blocks
  const cockpit = [
    box(0.5, 0.9, 0.5, -0.55, -0.1, 16.5), box(0.5, 0.9, 0.5, 0.55, -0.1, 16.5),
    box(0.28, 0.3, 1.0, 0, -0.3, 16.9), box(1.7, 0.5, 0.35, 0, 0.35, 17.6),
    box(1.9, 0.12, 0.45, 0, 0.7, 17.5),
  ];
  addSkin(cab, mergeGeometries(cockpit.map((g) => g.toNonIndexed()), false), {
    part: 'cockpit', real: null, holoCat: 'cabin', fillEdge: 1,
  });

  buildDust(cab);
}
