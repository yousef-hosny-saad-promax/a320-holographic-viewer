// Centre wing-box integral fuel tank (SYS-01 / FRM-09): rectangular flat-walled prism between
// LH & RH wing-root ribs (Rib 1, x = +/-1.70 m), FR36 (front spar) to FR42 (rear spar), aligned
// directly with the wing box at Rib 1 (zFS = 2.527 m, zRS = -0.440 m, yCenter = -1.15 m).
// Volumetric calibration from ATA 28 PDF (a320-fuel-system):
//   Usable capacity: 6 476 kg @ JET A1 SG 0.785 = 8 249.7 L (8.250 m3)
//   + 2% thermal expansion space (p. 5)        = 8 414.7 L (8.415 m3)
//   Gross hull: 3.40 m x 2.97 m x 0.833 m      = 8 411.6 L (-0.04% vs usable + 2% expansion)
import * as THREE from 'three';
import { reg, pickables } from '../core/registry.js';

export const CT = {
  xHalf: 1.70,                  // Rib 1, left and right (3.40 m span)
  yTop: -0.733, yBot: -1.566,   // 0.833 m deep wing-box section (matches Rib 1 FS 0.827 m, center y = -1.150 m)
  zFront0: 2.53, zRear0: -0.44, // FR36 front spar / FR42 rear spar at centerline (rectangular CWB)
  zFront1: 2.53, zRear1: -0.44, // FR36 front spar / FR42 rear spar at Rib 1 (flush with wing root spars)
  zFront() { return this.zFront0; },
  zRear()  { return this.zRear0; },
  ribXs: [-0.85, 0, 0.85],      // internal structural rib / baffle stations between Rib 1 L & R
  stringerCount: 7,             // spanwise T/I-section skin stringers on upper and lower covers (PDF p. 197-198)
  specificGravity: 0.785,       // JET A1 (PDF p. 4-5)
  usableKg: 6476,               // official CT usable mass (PDF p. 2)
  expansionFactor: 1.02,        // 2% additional space for thermal expansion (PDF p. 5)
  usableLitres() { return this.usableKg / this.specificGravity; },
  /** Gross internal hull volume in litres (width x chord x depth x 1000). */
  volumeLitres() {
    return (2 * this.xHalf) * (this.zFront0 - this.zRear0) * (this.yTop - this.yBot) * 1000;
  },
};

// Emit a quad (a, b, c, d) with outward-facing CCW winding.
function quad(pos, a, b, c, d) {
  pos.push(...a, ...b, ...c, ...a, ...c, ...d);
}

/** Closed rectangular prism with verified outward-facing normals (positive signed volume). */
export function centerTankGeometry() {
  const { xHalf: X, yTop: T, yBot: B, zFront0: F, zRear0: R } = CT;
  const tfl = [-X, T, F], tfr = [X, T, F], trr = [X, T, R], trl = [-X, T, R];
  const bfl = [-X, B, F], bfr = [X, B, F], brr = [X, B, R], brl = [-X, B, R];
  const pos = [];
  quad(pos, tfl, tfr, trr, trl); // top skin (+Y)
  quad(pos, bfl, brl, brr, bfr); // bottom skin (-Y)
  quad(pos, tfl, bfl, bfr, tfr); // FR36 front spar (+Z)
  quad(pos, trr, brr, brl, trl); // FR42 rear spar (-Z)
  quad(pos, tfr, bfr, brr, trr); // Rib 1, right (+X)
  quad(pos, trl, brl, bfl, tfl); // Rib 1, left (-X)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Build one thin internal rib web with two rounded lightening / fuel-flow cutouts. */
function ribWebGeometry(x) {
  const F = CT.zFront0, R = CT.zRear0;
  const T = CT.yTop, B = CT.yBot;
  const chord = F - R;
  const depth = T - B;
  // Shape lies in (u = z - R, v = y - B) plane, then mapped to world (x, B + v, R + u)
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(chord, 0);
  shape.lineTo(chord, depth);
  shape.lineTo(0, depth);
  shape.closePath();

  const holeR = depth * 0.23;
  const vMid = depth * 0.50;
  for (const frac of [0.30, 0.70]) {
    const hole = new THREE.Path();
    hole.absellipse(chord * frac, vMid, holeR * 1.15, holeR, 0, Math.PI * 2, false, 0);
    shape.holes.push(hole);
  }

  const g = new THREE.ShapeGeometry(shape, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i);
    p.setXYZ(i, x, B + v, R + u);
  }
  g.computeVertexNormals();
  return g;
}

/** Structural linework: hull, Rib 1 ends, internal ribs, FR40/41 markers, skin stringers, and access panels. */
export function centerTankEdges() {
  const { xHalf: X, yTop: T, yBot: B, zFront0: F, zRear0: R } = CT;
  const g = centerTankGeometry();
  const e = new THREE.EdgesGeometry(g, 1).attributes.position.array;
  const pts = [];
  for (let i = 0; i < e.length; i += 3) pts.push(new THREE.Vector3(e[i], e[i + 1], e[i + 2]));
  g.dispose();

  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // Internal rib perimeter lines + lightening cutouts
  for (const x of CT.ribXs) {
    const c = [V(x, T, F), V(x, T, R), V(x, B, R), V(x, B, F)];
    for (let i = 0; i < 4; i++) pts.push(c[i], c[(i + 1) % 4]);
    const chord = F - R, depth = T - B;
    const rx = depth * 0.23 * 1.15, ry = depth * 0.23, vMid = B + depth * 0.50;
    const segs = 16;
    for (const frac of [0.30, 0.70]) {
      const zc = R + chord * frac;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        pts.push(
          V(x, vMid + Math.sin(a0) * ry, zc + Math.cos(a0) * rx),
          V(x, vMid + Math.sin(a1) * ry, zc + Math.cos(a1) * rx),
        );
      }
    }
  }

  // Spanwise skin stringers (upper + lower covers with inward web stand-off, PDF p. 197-198)
  const flangeH = 0.032;
  for (let i = 1; i <= CT.stringerCount; i++) {
    const z = R + ((F - R) * i) / (CT.stringerCount + 1);
    // Upper cover stringer (skin line + inner flange line)
    pts.push(V(-X, T, z), V(X, T, z));
    pts.push(V(-X, T - flangeH, z), V(X, T - flangeH, z));
    // Lower cover stringer (skin line + inner flange line)
    pts.push(V(-X, B, z), V(X, B, z));
    pts.push(V(-X, B + flangeH, z), V(X, B + flangeH, z));
  }

  // FR40 / FR41 intermediate fuselage frame ties on upper/lower skins (PDF p. 16)
  for (const zFrame of [R + (F - R) * 0.34, R + (F - R) * 0.66]) {
    pts.push(V(-X, T, zFrame), V(X, T, zFrame));
    pts.push(V(-X, B, zFrame), V(X, B, zFrame));
  }

  // Two triangular wheel-well access panel outlines on the FR42 rear spar face (PDF p. 10)
  for (const cx of [-0.62, 0.62]) {
    const wHalf = 0.28, zP = R - 0.005;
    const pTop = V(cx, T - 0.14, zP);
    const pBL = V(cx - wHalf, B + 0.12, zP);
    const pBR = V(cx + wHalf, B + 0.12, zP);
    pts.push(pTop, pBL, pBL, pBR, pBR, pTop);
  }

  return new THREE.BufferGeometry().setFromPoints(pts);
}

export function buildCenterTank(parent, tankMat) {
  const mesh = new THREE.Mesh(centerTankGeometry(), tankMat);
  mesh.userData.part = 'ctHull';
  reg('coreSolid', mesh);
  pickables.push(mesh);
  parent.add(mesh);

  // Translucent internal rib webs (baffles with flow/lightening cutouts)
  const webMat = new THREE.MeshBasicMaterial({
    color: 0x3ec4ff, transparent: true, opacity: 0.14,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (const x of CT.ribXs) {
    const web = new THREE.Mesh(ribWebGeometry(x), webMat);
    web.userData.part = 'ctHull';
    web.renderOrder = 2;
    reg('coreSolid', web);
    pickables.push(web);
    parent.add(web);
  }

  const edges = new THREE.LineSegments(centerTankEdges(), new THREE.LineBasicMaterial({
    color: 0x7ee6ff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  edges.userData.part = 'ctHull';
  edges.renderOrder = 3;
  reg('coreSolid', edges);
  parent.add(edges);
  return mesh;
}
