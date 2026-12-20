// addSkin(): turns one geometry into the coexisting representations used by the viewer:
//   1. a physically based "real" mesh, 2. a barycentric holo fill mesh, 3. a thick-line edge overlay.
// Hull shells can also get a clear-glass variant (o.glass) for the glass render mode.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { reg, pickables } from '../core/registry.js';
import { holoFill } from '../materials/fillMaterial.js';
import { holoLine } from '../materials/lineMaterial.js';
import { glassMaterial } from '../materials/glassMaterial.js';
import { toBary } from '../geometry/barycentric.js';
import { settings } from '../config/settings.js';

export function addSkin(parent, geo, o) {
  const made = [];
  const holoCat = o.holoCat ?? 'holo';

  const mk = (g, m) => {
    if (o.matrices) {
      const im = new THREE.InstancedMesh(g, m, o.matrices.length);
      o.matrices.forEach((mat, i) => im.setMatrixAt(i, mat));
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      return im;
    }
    return new THREE.Mesh(g, m);
  };

  if (o.real) {
    const mesh = mk(geo, o.real);
    mesh.castShadow = o.cast ?? true;
    mesh.receiveShadow = o.receive ?? true;
    mesh.userData.part = o.part;
    reg(o.realCat ?? 'real', mesh);
    parent.add(mesh);
    made.push(mesh);
    if (o.pick !== false) pickables.push(mesh);
  }

  // Clear-glass representation, used by the glass render mode. Shares the same geometry, so the
  // hull costs no extra memory; it is drawn before internals (renderOrder 1) so they read through it.
  if (o.glass) {
    const shell = mk(geo, glassMaterial(o.part, o.glassTint));
    shell.userData.part = o.part;
    shell.renderOrder = 1;
    shell.castShadow = false;
    shell.receiveShadow = false;
    reg('glass', shell);
    parent.add(shell);
    made.push(shell);
  }

  if (o.fill !== false) {
    const skin = o.fillEdge === undefined;
    const mat = holoFill(o.part, holoCat, {
      edge: skin ? settings.wireDensity : o.fillEdge,
      skin,
      tint: o.tint,
    });
    const fill = mk(toBary(geo, o.hideDiagonals ?? true), mat);
    fill.userData.part = o.part;
    fill.renderOrder = 2;
    reg(holoCat, fill);
    parent.add(fill);
    made.push(fill);
    if (!o.real && o.pick !== false) pickables.push(fill);
  }

  if (o.lines) {
    const lg = new LineSegmentsGeometry();
    if (o.lines === 'edges') lg.fromEdgesGeometry(new THREE.EdgesGeometry(geo, o.edgeAngle ?? 25));
    else lg.setPositions(o.lines);
    if (!o.matrices) {
      const l = new LineSegments2(lg, holoLine(o.part, holoCat, o.tier ?? 'core', o.lineColor));
      l.userData.part = o.part;
      l.renderOrder = 3;
      l.frustumCulled = false;
      reg(holoCat, l);
      parent.add(l);
      made.push(l);
    }
  }
  return made;
}

/** Plain line overlay (no fill / real mesh). */
export function addLines(parent, positions, part, cat, tier = 'core', color) {
  const lg = new LineSegmentsGeometry();
  lg.setPositions(positions);
  const l = new LineSegments2(lg, holoLine(part, cat, tier, color));
  l.userData.part = part;
  l.renderOrder = 3;
  l.frustumCulled = false;
  reg(cat, l);
  parent.add(l);
  return l;
}
