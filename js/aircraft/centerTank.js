// Centre wing-box integral fuel tank (SYS-01): flat-walled swept-trapezoid prism between the two
// wing-root ribs (rib 1, x = +/-1.7 m), front spar to rear spar, directly under the cabin floor.
// Plan view is a shallow chevron (spars sweep back toward the wing root, as on the real wing box),
// so every face is planar and every edge is straight.
import * as THREE from 'three';
import { reg } from '../core/registry.js';

export const CT = {
  xHalf: 1.7,                 // rib 1, left and right
  yTop: -0.71, yBot: -1.59,   // 0.88 m deep wing-box section
  zFront0: 2.20, zRear0: -0.25,   // front / rear spar at the aircraft centreline
  zFront1: 2.53, zRear1: -0.58,   // front / rear spar at rib 1
  zFront(x) { return this.zFront0 + (this.zFront1 - this.zFront0) * Math.min(1, Math.abs(x) / this.xHalf); },
  zRear(x)  { return this.zRear0 + (this.zRear1 - this.zRear0) * Math.min(1, Math.abs(x) / this.xHalf); },
  /** Plan-view area (m2) x depth (m) -> volume in litres (about 8 300 L). */
  volumeLitres() {
    const half = this.xHalf * ((this.zFront0 - this.zRear0) + (this.zFront1 - this.zRear1)) / 2;
    return 2 * half * (this.yTop - this.yBot) * 1000;
  },
};

function quad(pos, a, b, c, d) { pos.push(...a, ...b, ...c, ...a, ...c, ...d); }

export function centerTankGeometry() {
  const { xHalf: X, yTop: T, yBot: B } = CT;
  const P = (x, z, y) => [x, y, z];
  const ring = (y) => [
    P(-X, CT.zFront1, y), P(0, CT.zFront0, y), P(X, CT.zFront1, y),
    P(X, CT.zRear1, y), P(0, CT.zRear0, y), P(-X, CT.zRear1, y),
  ];
  const t = ring(T), b = ring(B), pos = [];
  quad(pos, t[0], t[5], t[4], t[1]); quad(pos, t[1], t[4], t[3], t[2]);     // top (cabin floor side)
  quad(pos, b[0], b[1], b[4], b[5]); quad(pos, b[1], b[2], b[3], b[4]);     // bottom skin
  quad(pos, t[0], t[1], b[1], b[0]); quad(pos, t[1], t[2], b[2], b[1]);     // front spar (two flat panels)
  quad(pos, t[3], t[4], b[4], b[3]); quad(pos, t[4], t[5], b[5], b[4]);     // rear spar (two flat panels)
  quad(pos, t[2], t[3], b[3], b[2]);                                        // rib 1, right
  quad(pos, t[5], t[0], b[0], b[5]);                                        // rib 1, left
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();       // non-indexed -> flat shading per face
  return g;
}

/** Straight edge lines: tank hull, rib 1 both sides and three intermediate ribs. */
export function centerTankEdges() {
  const g = centerTankGeometry();
  const e = new THREE.EdgesGeometry(g, 1).attributes.position.array;
  const pts = [];
  for (let i = 0; i < e.length; i += 3) pts.push(new THREE.Vector3(e[i], e[i + 1], e[i + 2]));
  for (const x of [-0.85, 0, 0.85]) {
    const f = CT.zFront(x), r = CT.zRear(x);
    const c = [[x, CT.yTop, f], [x, CT.yTop, r], [x, CT.yBot, r], [x, CT.yBot, f]].map((p) => new THREE.Vector3(...p));
    for (let i = 0; i < 4; i++) pts.push(c[i], c[(i + 1) % 4]);
  }
  g.dispose();
  return new THREE.BufferGeometry().setFromPoints(pts);
}

export function buildCenterTank(parent, tankMat) {
  const mesh = new THREE.Mesh(centerTankGeometry(), tankMat);
  mesh.userData.part = 'fuel';
  reg('coreSolid', mesh);
  parent.add(mesh);
  const edges = new THREE.LineSegments(centerTankEdges(), new THREE.LineBasicMaterial({
    color: 0x7ee6ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  edges.userData.part = 'fuel';
  edges.renderOrder = 3;
  reg('coreSolid', edges);
  parent.add(edges);
  return mesh;
}
