// Landing gear: nose leg and two main legs with instanced wheels, rims, drag braces.
import * as THREE from 'three';
import { DIM } from './dims.js';
import { addSkin, addLines } from './skin.js';
import { circlePoints, mergeLines } from '../geometry/shapes.js';

export function buildGearPart(group, name, x, z, wr, { tyre, darkMetal }) {
  const isNose = name === 'noseGear';
  const top = isNose ? -1.95 : -1.55;
  const wy = DIM.groundY + wr;
  const gName = isNose ? 'noseGear' : 'mainGear';

  const strut = new THREE.CylinderGeometry(0.1, 0.13, top - wy, 10);
  strut.translate(x, (top + wy) / 2, z);
  const strutMat = new THREE.MeshStandardMaterial({ color: 0xaab0b8, metalness: 0.9, roughness: 0.3 });
  addSkin(group, strut, { part: gName, real: strutMat, lines: 'edges', fillEdge: 1 });

  const wheel = new THREE.CylinderGeometry(wr, wr, 0.38, 20);
  wheel.rotateZ(Math.PI / 2);
  const mats = [
    new THREE.Matrix4().makeTranslation(x - 0.3, wy, z),
    new THREE.Matrix4().makeTranslation(x + 0.3, wy, z),
  ];
  addSkin(group, wheel, { part: gName, real: tyre, matrices: mats, fillEdge: 1, lines: null });

  const rings = mats.flatMap((m) => [-0.19, 0.19].map((o) => circlePoints(m.elements[12] + o, wy, z, wr * 0.98, 24, 'x')));
  addLines(group, mergeLines(...rings), gName, 'holo', 'core');

  const brace = new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6);
  brace.rotateZ(0.9);
  brace.translate(x, (top + wy) / 2 + 0.2, z + 0.12);
  addSkin(group, brace, { part: gName, real: darkMetal, lines: 'edges', fillEdge: 1, pick: false });
}
