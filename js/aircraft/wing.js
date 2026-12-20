// Wing + sharklet: lofted airfoil stations with washout, mirrored for the left side,
// plus flap-track fairings.
import * as THREE from 'three';
import { WING, DIM } from './dims.js';
import { loft } from '../geometry/loft.js';
import { mirrorX } from '../geometry/mirror.js';
import { gridLines } from '../geometry/gridLines.js';
import { addSkin } from './skin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildWingGeometry(q) {
  const rootX = WING.rootX, tipX = WING.tipX;
  const yAt = WING.y, chordAt = WING.chord, leZ = WING.le;
  const N = q.loftN > 30 ? 22 : 18;
  const stations = [];

  for (let i = 0; i < N; i++) {
    const x = THREE.MathUtils.lerp(rootX, tipX, i / (N - 1));
    const tw = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(1.5, -3.0, (x - rootX) / (tipX - rootX)));
    const c = V(0, Math.sin(tw), -Math.cos(tw)).normalize();
    const u = V(0, Math.cos(tw), Math.sin(tw)).normalize();
    stations.push({
      o: V(x, yAt(x), leZ(x)),
      c, u,
      chord: chordAt(x),
      t: THREE.MathUtils.lerp(0.13, 0.095, (x - rootX) / (tipX - rootX)),
      m: 0.025,
    });
  }

  const geo = loft(stations, q.loftN, [false, false]);

  // sharklet: blends the tip airfoil into a near-vertical swept fence
  const tip = stations[stations.length - 1];
  const sh = [];
  const M = 8;
  for (let i = 0; i <= M; i++) {
    const k = i / M;
    const roll = -THREE.MathUtils.degToRad(80) * Math.pow(k, 0.8);
    const curve = Math.pow(k, 1.6);
    const x = tipX + 0.28 * Math.sin(k * Math.PI / 2);
    const y = tip.o.y + DIM.sharkletH * curve + 0.02;
    const chord = THREE.MathUtils.lerp(tip.chord, 0.62, Math.pow(k, 0.9));
    const lez = tip.o.z - 1.35 * Math.pow(k, 1.3);
    sh.push({
      o: V(x, y, lez),
      c: V(0, 0, -1),
      u: V(-Math.sin(roll), Math.cos(roll), 0).normalize(),
      chord,
      t: THREE.MathUtils.lerp(0.095, 0.07, k),
      m: 0.01 * (1 - k),
    });
  }
  const sharklet = loft(sh, q.loftN, [true, true]);
  sharklet.userData.grid = { rows: sh.length, cols: q.loftN + 1 };

  return { geo, sharklet, yAt };
}

export function buildWingPart(group, sign, { wingPaint, q }) {
  const wg = buildWingGeometry(q);
  const geo = sign > 0 ? wg.geo : mirrorX(wg.geo);
  addSkin(group, geo, { part: 'wing', real: wingPaint, glass: true, lines: gridLines(geo, 1, 7, true) });

  const sh = sign > 0 ? wg.sharklet : mirrorX(wg.sharklet);
  addSkin(group, sh, { part: 'sharklet', real: wingPaint, glass: true, lines: gridLines(sh, 1, 7, true) });

  const fairings = [];
  for (const [x, z] of [[4.2, -3.2], [7.0, -3.9], [10.5, -4.7], [13.5, -5.4]]) {
    fairings.push(new THREE.Matrix4().makeTranslation(sign * x, wg.yAt(x) - 0.2, z));
  }
  const fg = new THREE.CapsuleGeometry(0.13, 1.1, 3, 8);
  fg.rotateX(Math.PI / 2);
  addSkin(group, fg, { part: 'wing', real: wingPaint, matrices: fairings, fillEdge: 1, pick: false, cast: true });
}
