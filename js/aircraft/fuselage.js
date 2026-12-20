// Fuselage: lofted elliptic sections, structural frame/stringer lines, windows, doors and cockpit glass.
import * as THREE from 'three';
import { fusPoint } from './dims.js';
import { addSkin } from './skin.js';
import { gridLines } from '../geometry/gridLines.js';
import { mergeLines, roundedRect } from '../geometry/shapes.js';
import { ensureOutward } from '../geometry/loft.js';
import { makeWindows, makeDoorLines, makeCockpitGlass } from './windows.js';

export function buildFuselage(group, { paint, glass, q }) {
  const rowsN = q.fusRows;
  const colsN = q.fusCols;
  const pos = [], uv = [], idx = [];
  const pt = { x: 0, y: 0, z: 0 };

  for (let r = 0; r <= rowsN; r++) {
    const s = r / rowsN;
    for (let c = 0; c <= colsN; c++) {
      const a = (c / colsN) * Math.PI * 2;
      fusPoint(s, a, pt);
      pos.push(pt.x, pt.y, pt.z);
      uv.push(c / colsN, s);
    }
  }
  const cols1 = colsN + 1;
  for (let r = 0; r < rowsN; r++) {
    for (let c = 0; c < colsN; c++) {
      const a = r * cols1 + c, b = a + 1, d = a + cols1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }

  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  fg.setIndex(idx);
  fg.userData.grid = { rows: rowsN + 1, cols: cols1 };
  ensureOutward(fg);

  const frameStep = q.fusRows > 110 ? 3 : 4;
  const frames = gridLines(fg, frameStep, 6, true);
  const { windowMatrices, windowLines } = makeWindows();
  const doorLines = makeDoorLines();

  addSkin(group, fg, {
    part: 'fuselage',
    real: paint,
    glass: true,
    lines: mergeLines(frames, windowLines, doorLines),
    tier: 'core',
    cast: true,
  });

  const paneGeo = new THREE.ShapeGeometry(roundedRect(0.25, 0.34, 0.07), 6);
  addSkin(group, paneGeo, {
    part: 'fuselage', real: glass, matrices: windowMatrices,
    fill: false, cast: false, pick: false,
  });
  addSkin(group, makeCockpitGlass(), {
    part: 'fuselage', real: glass, fill: false, cast: false, pick: false,
  });
}
