// A320 fuel system for the glass view, built from the "Airframe Fuel System" training PDF
// (a320-fuel-system). Every item sits at the location the PDF gives, referenced to wing ribs:
//   Centre tank: L rib 1 -> R rib 1 | Inner cell: rib 1-15 | Outer cell: rib 15-22 | Vent surge tank: rib 22-26
//   Collector box: rib 1-2 (both booster pumps, suction valve)   Engine LP valve: fwd of front spar, rib 8-9
//   Refuel coupling: RH only, fwd face of front spar, rib 14-15   Refuel valves: front spar inboard of rib 15
//   CT refuel valve, crossfeed valve, defuel/transfer valve, APU pump + APU LP valve: CWB rear spar
//   Inter-cell transfer valves: 2 per wing on rib 15 (front + rear spar)   Jet pumps: 6 (outer cell rib 15-16)
//   IDG recirculation: FRV -> return line enters wing bottom rib 7/8 -> holes either side of rib 16 -> pressure holding valve, rib 17
//   Vent system, over-pressure protectors, NACA intake, drain valves (8)
// Rib stations are interpolated through the known anchors (rib 1 root, rib 8.5 pylon, rib 15, 22, 26 tip).
import * as THREE from 'three';
import { U } from '../core/uniforms.js';
import { reg } from '../core/registry.js';
import { WING } from './dims.js';
import { CT } from './centerTank.js';
import { laserVertex, laserFragment } from '../shaders/laserWire.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const deg = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;

/* ---------- colour families ---------- */
const FAMILY = {
  feed:   { edge: 0xff7a4d, core: 0xb42810, line: 0xff9068 },  // engine / APU feed + crossfeed
  refuel: { edge: 0x6dffa0, core: 0x12904a, line: 0x86ffb4 },  // refuel / defuel line + float
  vent:   { edge: 0xcfeaff, core: 0x4a7aa8, line: 0xbfe0ff },  // vent pipes, vent surge tank
  recirc: { edge: 0xffc060, core: 0xb06a10, line: 0xffd080 },  // IDG recirculation
  scav:   { edge: 0xc79bff, core: 0x5a2aa8, line: 0xd2b0ff },  // jet pump scavenge
  pump:   { edge: 0x7ce9ff, core: 0x1f6fd0, line: 0x7ee6ff },  // pumps
  valve:  { edge: 0xfff0b0, core: 0xc08a10, line: 0xffe58a },  // valves
  burst:  { edge: 0xff7ad8, core: 0x9a1e7a, line: 0xff9ae6 },  // over-pressure protectors / burst discs
  tank:   { edge: 0x7ce9ff, core: 0x1f6fd0, line: 0x5fb8d8 },  // tank boundaries
};
const matCache = {};
function mats(kind) {
  if (matCache[kind]) return matCache[kind];
  const f = FAMILY[kind];
  const fill = new THREE.ShaderMaterial({
    vertexShader: laserVertex, fragmentShader: laserFragment,
    uniforms: {
      uTime: U.uTime,
      uEdge: { value: new THREE.Color(f.edge) },
      uCore: { value: new THREE.Color(f.core) },
      uGain: { value: kind === 'tank' ? 0.55 : 1.0 },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, clipping: true,
  });
  const line = new THREE.LineBasicMaterial({
    color: f.line, transparent: true, opacity: kind === 'tank' ? 0.6 : 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  return (matCache[kind] = { fill, line });
}
function addWire(parent, geo, kind, part = 'fuel') {
  const m = mats(kind);
  const mesh = new THREE.Mesh(geo, m.fill);
  mesh.userData.part = part; reg('fuelSys', mesh); parent.add(mesh);
  const lines = new THREE.LineSegments(new THREE.WireframeGeometry(geo), m.line);
  lines.userData.part = part; lines.renderOrder = 3; reg('fuelSys', lines); parent.add(lines);
}
function addLines(parent, pts, kind = 'tank') {
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mats(kind).line);
  l.userData.part = 'fuel'; l.renderOrder = 3; reg('fuelSys', l); parent.add(l);
}

/* ---------- rib stations (PDF anchors) ---------- */
const RIB_ANCHORS = [[1, WING.rootX], [8.5, 5.75], [15, 10.4], [22, 14.9], [26, WING.tipX]];
function ribX(n) {
  for (let i = 0; i < RIB_ANCHORS.length - 1; i++) {
    const [r0, x0] = RIB_ANCHORS[i], [r1, x1] = RIB_ANCHORS[i + 1];
    if (n <= r1) return lerp(x0, x1, (n - r0) / (r1 - r0));
  }
  return WING.tipX;
}
const C_FS = 0.17, C_RS = 0.60;      // front / rear spar chord fractions

/* ---------- point inside the wing box (uses the real wing loft maths) ---------- */
const prof = (c) => 0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4;
function wing(xIn, c, f = 0, inset = 0.82) {
  const x = Math.max(Math.abs(xIn), WING.rootX);
  const k = Math.min(1, (x - WING.rootX) / (WING.tipX - WING.rootX));
  const ch = WING.chord(x), t = lerp(0.13, 0.095, k), tw = deg(lerp(1.5, -3.0, k));
  const half = 5 * t * prof(c);
  const yy = (0.1 * c * (1 - c) + f * half * inset) * ch;
  const p = V(x, WING.y(x), WING.le(x))
    .addScaledVector(V(0, Math.sin(tw), -Math.cos(tw)), c * ch)
    .addScaledVector(V(0, Math.cos(tw), Math.sin(tw)), yy);
  return [Math.sign(xIn || 1) * Math.abs(xIn) || p.x, p.y, p.z, half * ch * inset];
}
const WP = (x, c, f) => wing(x, c, f).slice(0, 3);

/* ---------- primitives ---------- */
function pump(parent, x, y, z, sign, s = 1, tiltDeg = 5, kind = 'pump') {
  const R = 0.155, tilt = sign * deg(tiltDeg);
  const parts = [
    new THREE.CylinderGeometry(R, R - 0.005, 0.44, 12, 3),
    new THREE.SphereGeometry(R, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.20, 0),
    new THREE.CylinderGeometry(0.185, 0.185, 0.05, 12).translate(0, -0.22, 0),
    new THREE.CylinderGeometry(0.042, 0.042, 0.16, 8).translate(0.10, 0.24, 0),
  ];
  const m = new THREE.Matrix4().makeRotationZ(tilt).setPosition(x, y, z);
  for (const g of parts) addWire(parent, g.scale(s, s, s).applyMatrix4(m), kind);
}
function pipe(parent, pts, kind, sign = 1, radius = 0.05) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(x * sign, y, z)));
  addWire(parent, new THREE.TubeGeometry(curve, Math.max(16, pts.length * 12), radius, 7, false), kind);
  return curve;
}
function onCurve(curve, target) {
  let best = 0, bd = Infinity;
  for (let i = 0; i <= 800; i++) {
    const d = curve.getPointAt(i / 800).distanceToSquared(target);
    if (d < bd) { bd = d; best = i / 800; }
  }
  return { p: curve.getPointAt(best), tan: curve.getTangentAt(best) };
}
function valve(parent, p, tan, r = 0.11, kind = 'valve') {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), tan.clone().normalize());
  const m = new THREE.Matrix4().compose(p, q, V(1, 1, 1));
  const parts = [
    new THREE.SphereGeometry(r, 14, 10),
    new THREE.CylinderGeometry(r * 0.78, r * 0.78, r * 0.35, 14).translate(0, r * 1.05, 0),
    new THREE.CylinderGeometry(r * 0.78, r * 0.78, r * 0.35, 14).translate(0, -r * 1.05, 0),
    new THREE.CylinderGeometry(r * 0.16, r * 0.16, r * 1.2, 8).rotateZ(Math.PI / 2).translate(r * 1.4, 0, 0),
    new THREE.BoxGeometry(r * 0.8, r * 0.9, r * 0.9).translate(r * 2.1, 0, 0),
  ];
  for (const g of parts) addWire(parent, g.applyMatrix4(m), kind);
}
const valveOn = (parent, curve, target, r, kind) => {
  const { p, tan } = onCurve(curve, V(...target));
  valve(parent, p, tan, r, kind);
};
/** Check valve: cone + bar in the flow direction. */
function checkValve(parent, p, tan, r = 0.07) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), tan.clone().normalize());
  const m = new THREE.Matrix4().compose(p, q, V(1, 1, 1));
  addWire(parent, new THREE.ConeGeometry(r, r * 1.6, 10).applyMatrix4(m), 'valve');
  addWire(parent, new THREE.CylinderGeometry(r * 1.15, r * 1.15, r * 0.3, 10).translate(0, r * 1.0, 0).applyMatrix4(m), 'valve');
}
/** Burst disc / over-pressure protector: flanged body with a disc face. */
function burstDisc(parent, p, axis, r = 0.11) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.clone().normalize());
  const m = new THREE.Matrix4().compose(p, q, V(1, 1, 1));
  addWire(parent, new THREE.CylinderGeometry(r, r, r * 0.9, 14).applyMatrix4(m), 'burst');
  addWire(parent, new THREE.TorusGeometry(r * 1.05, r * 0.14, 5, 16).rotateX(Math.PI / 2).translate(0, r * 0.5, 0).applyMatrix4(m), 'burst');
}
/** Refuel valve canister with its diffuser outlet: valve body on the line + float chamber. */
function refuelValve(parent, curve, target, dropY = 0.24) {
  const { p, tan } = onCurve(curve, V(...target));
  valve(parent, p, tan, 0.10, 'valve');
  addWire(parent, new THREE.CylinderGeometry(0.075, 0.075, 0.2, 10, 2).translate(p.x, p.y - dropY, p.z), 'refuel');
  addWire(parent, new THREE.CylinderGeometry(0.018, 0.018, dropY - 0.1, 6).translate(p.x, p.y - (dropY - 0.1) / 2 - 0.1, p.z), 'refuel');
}
function diffuser(parent, x, y, z, sign) {
  addWire(parent, new THREE.ConeGeometry(0.11, 0.26, 10).rotateZ(-sign * Math.PI / 2).translate(x * sign, y, z), 'refuel');
}
function smallDrain(parent, x, y, z) {
  addWire(parent, new THREE.CylinderGeometry(0.045, 0.045, 0.16, 8).translate(x, y - 0.08, z), 'valve');
  addWire(parent, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10).translate(x, y - 0.17, z), 'valve');
}

/* ---------- tank outlines ---------- */
function rect(x, c0 = C_FS, c1 = C_RS) {
  const s = Math.sign(x) || 1;
  const pt = (c, f) => { const w = wing(x, c, f, 1); return V(s * Math.abs(x), w[1], w[2]); };
  return [pt(c0, 1), pt(c1, 1), pt(c1, -1), pt(c0, -1)];
}
function tankOutline(g, xa, xb, c0 = C_FS, c1 = C_RS) {
  const A = rect(xa, c0, c1), B = rect(xb, c0, c1), pts = [];
  for (let i = 0; i < 4; i++) {
    pts.push(A[i], A[(i + 1) % 4], B[i], B[(i + 1) % 4], A[i], B[i]);
  }
  addLines(g, pts);
}
function ribPlane(g, x, c0 = C_FS, c1 = C_RS) {
  const A = rect(x, c0, c1), pts = [];
  for (let i = 0; i < 4; i++) pts.push(A[i], A[(i + 1) % 4]);
  addLines(g, pts);
}
function prismFill(g, xa, xb, c0, c1, kind) {
  const A = rect(xa, c0, c1), B = rect(xb, c0, c1);
  const geo = new THREE.BufferGeometry().setFromPoints([...A, ...B]);
  const idx = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    idx.push(i, j, 4 + i, j, 4 + j, 4 + i);
  }
  idx.push(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6);
  geo.setIndex(idx);
  geo.computeVertexNormals();
  addWire(g, geo, kind);
}

/* ---------- builder ---------- */
export function buildFuelSystem(root) {
  const g = new THREE.Group();
  g.name = 'fuelSystem';
  root.add(g);

  const R1 = ribX(1), R2 = ribX(2), R7_5 = ribX(7.5), R8_5 = ribX(8.5), R15 = ribX(15), R16 = ribX(16),
        R17 = ribX(17), R22 = ribX(22), R23 = ribX(23), R26 = ribX(26);

  // common-line stations at the CWB rear spar (centre tank)
  const GAL_Y = CT.yBot + 0.37, GAL_Z = 0.0;   // feed gallery, just inside the CT rear spar
  const REF_Y = GAL_Y - 0.22, REF_Z = -0.15;   // refuel/defuel line along the CT rear spar

  /* ===== tanks: centre | inner cells | outer cells | vent surge tanks ===== */
  // centre tank outline is drawn by centerTank.js (flat-walled swept trapezoid prism)
  for (const s of [1, -1]) {
    tankOutline(g, s * R1, s * R15);
    tankOutline(g, s * R15, s * R22);
    tankOutline(g, s * R22, s * R26, C_FS, C_RS - 0.08);
    prismFill(g, s * R22, s * R26, C_FS + 0.02, C_RS - 0.1, 'vent');   // vent surge tank (50 USG)
    ribPlane(g, s * R2);                                             // rib 2: collector box limit
    ribPlane(g, s * R16);                                            // rib 16
    ribPlane(g, s * R17);                                            // rib 17
    ribPlane(g, s * R23);                                            // rib 23
  }

  for (const sign of [1, -1]) {
    /* ===== engine feed line: LP valve -> inner cell -> collector box -> centre ===== */
    const feedPts = [
      [5.74, -2.55, 2.52], [5.70, -2.05, 2.30],
      WP(R8_5, 0.07, -0.30),                         // LP valve: wing leading edge, fwd of front spar, rib 8-9
      WP(R8_5 - 0.4, C_FS + 0.06, -0.15),
      WP(5.0, C_FS + 0.06, -0.15), WP(4.0, C_FS + 0.06, -0.15), WP(3.1, C_FS + 0.06, -0.15),
      WP(2.55, C_FS + 0.06, -0.15), WP(2.18, C_FS + 0.06, -0.15), WP(1.92, C_FS + 0.06, -0.15),
      WP(R1, 0.30, -0.45), [1.30, GAL_Y + 0.02, GAL_Z + 1.1], [0.90, GAL_Y, GAL_Z],
    ];
    const feed = pipe(g, feedPts, 'feed', sign, 0.05);
    const lp = wing(R8_5, 0.07, -0.30);
    valveOn(g, feed, [lp[0] * sign, lp[1], lp[2]], 0.085, 'valve');                            // engine LP fire shut-off valve
    const av = wing(4.0, C_FS + 0.06, 0.55);
    pipe(g, [WP(4.0, C_FS + 0.06, -0.15), [4.0, av[1], av[2]]], 'feed', sign, 0.03);
    addWire(g, new THREE.SphereGeometry(0.075, 10, 8).translate(av[0] * sign, av[1] + 0.06, av[2]), 'valve');   // air release valve (highest point)
    const sv = WP(2.55, C_FS + 0.06, -0.15);
    valve(g, V(sv[0] * sign, sv[1], sv[2]), V(1, 0, 0), 0.075, 'valve');                      // suction valve (collector box)

    /* ===== two booster pumps in the collector box (rib 1-2) with sequence valve + check valve ===== */
    [[0.30, 1.92, 1.92], [0.45, 1.92, 2.18]].forEach(([c, px, jx]) => {
      const w = wing(px, c, -1);
      const s = Math.min(1, (w[3] * 2 - 0.1) / 0.62);
      const py = w[1] + 0.27 * s;
      pump(g, px * sign, py, w[2], sign, s);
      const f = WP(jx, C_FS + 0.06, -0.15);
      const br = pipe(g, [
        [px + 0.10 * s, py + 0.30 * s, w[2]],
        [px + 0.06 * s + (jx - px) * 0.5, py + 0.38 * s, (w[2] + f[2]) / 2],
        [jx, f[1], f[2]],
      ], 'feed', sign, 0.04);
      const m = br.getPointAt(0.5);
      valve(g, m, br.getTangentAt(0.5), 0.065, 'valve');                                      // sequence valve (part of the canister)
      checkValve(g, br.getPointAt(0.25), br.getTangentAt(0.25), 0.05);                        // integral check valve
    });

    /* ===== centre tank booster pump + jet pump (CT: one LHS, one RHS) ===== */
    const cp = wing(0.95, 0.46, -1);
    pump(g, 0.95 * sign, cp[1] + 0.27, cp[2], sign, 0.95, 0);
    pipe(g, [[0.95, cp[1] + 0.52, cp[2]], [0.95, GAL_Y + 0.05, (cp[2] + GAL_Z) / 2], [0.95, GAL_Y, GAL_Z]], 'feed', sign, 0.04);
    const jp = wing(1.35, 0.46, -1);
    addWire(g, new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8).rotateX(Math.PI / 2).translate(jp[0] * sign, jp[1] + 0.06, jp[2]), 'scav');    // CT jet pump
    pipe(g, [[1.35, jp[1] + 0.06, jp[2] - 0.11], [1.15, jp[1] + 0.05, jp[2] - 0.12], [0.95 + 0.12, cp[1] + 0.06, cp[2] - 0.02]], 'scav', sign, 0.02);

    /* ===== jet pumps in the outer cell (rib 15-16, rear spar): one for outer cell, one for the VST ===== */
    const jx = (R15 + R16) / 2;
    const jo = wing(jx, C_RS - 0.04, -0.85), jv = wing(jx + 0.22, C_RS - 0.04, -0.85);
    addWire(g, new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8).rotateZ(Math.PI / 2).translate(jo[0] * sign, jo[1], jo[2]), 'scav');
    addWire(g, new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8).rotateZ(Math.PI / 2).translate(jv[0] * sign, jv[1], jv[2]), 'scav');
    const tvR = WP(R15, C_RS - 0.05, -0.9);
    pipe(g, [[jo[0] - 0.12, jo[1], jo[2]], [R15 + 0.05, tvR[1], tvR[2]]], 'scav', sign, 0.022);           // discharge at rear transfer-valve aperture
    pipe(g, [[jv[0] + 0.12, jv[1], jv[2]], WP(R22 - 0.4, C_RS - 0.06, -0.9), WP(ribX(24), C_RS - 0.14, -0.9)], 'scav', sign, 0.022);   // VST suction (to the lowest point)

    /* ===== inter-cell transfer valves: 2 per wing on rib 15, front + rear spar side ===== */
    for (const c of [C_FS + 0.05, C_RS - 0.05]) {
      const a = WP(R15 - 0.38, c, -0.85), m = WP(R15, c, -0.85), b = WP(R15 + 0.38, c, -0.85);
      const tv = pipe(g, [a, m, b], 'feed', sign, 0.04);
      valve(g, tv.getPointAt(0.5), tv.getTangentAt(0.5), 0.085, 'valve');
    }

    /* ===== refuel / defuel line: front spar, through all three tanks ===== */
    const RC = C_FS + 0.04, RF = -0.88;
    const half = [
      WP(R15 - 0.35, RC, RF), WP(8.5, RC, RF), WP(6.5, RC, RF), WP(4.6, RC, RF), WP(3.2, RC, RF),
      WP(R1 + 0.2, RC, RF), [1.45, REF_Y + 0.05, lerp(WP(R1, RC, RF)[2], REF_Z, 0.55)], [1.0, REF_Y, REF_Z], [0.55, REF_Y, REF_Z],
    ];
    const ref = pipe(g, [...half, [0, REF_Y, REF_Z]], 'refuel', sign, 0.04);
    // drain valve at lowest point of the refuel pipe, outboard face of rib 1
    const dv = WP(R1 + 0.1, RC, RF);
    pipe(g, [[dv[0], dv[1], dv[2]], [dv[0], dv[1] - 0.12, dv[2]]], 'refuel', sign, 0.025);
    valve(g, V(dv[0] * sign, dv[1] - 0.2, dv[2]), V(0, 1, 0), 0.055, 'valve');

    // wing refuel valve: front spar, inboard of rib 15; branch passes rib 15 -> diffuser in outer cell
    const rv = WP(R15 - 0.85, RC, RF);
    refuelValve(g, ref, [rv[0] * sign, rv[1], rv[2]]);
    const br = pipe(g, [rv, WP(R15 - 0.2, RC + 0.02, RF), WP(R15 + 0.4, RC + 0.05, RF), WP(R15 + 0.95, RC + 0.07, RF)], 'refuel', sign, 0.035);
    const dfp = WP(R15 + 1.05, RC + 0.07, RF);
    diffuser(g, dfp[0], dfp[1], dfp[2], sign);                                                        // outlet diffuser (outer cell)
    // air inlet valve: refuel line, inboard face of rib 16
    const aiv = WP(R16 - 0.12, RC + 0.06, RF);
    pipe(g, [WP(R16 - 0.12, RC + 0.06, RF), [aiv[0], aiv[1] + 0.2, aiv[2]]], 'refuel', sign, 0.025);
    valve(g, V(aiv[0] * sign, aiv[1] + 0.3, aiv[2]), V(0, 1, 0), 0.06, 'valve');

    /* ===== vent system ===== */
    // wing vent pipe 2.5": rib 2 -> rib 22 -> VST (open up-turned end), vent holes on top of rib 2
    const ventPts = [WP(R2 + 0.1, 0.40, 0.88), WP(4.5, 0.42, 0.88), WP(7.5, 0.44, 0.88), WP(R15, 0.46, 0.88),
      WP(R22 - 0.3, 0.46, 0.85), WP(R22 + 0.5, 0.40, 0.55), WP(R26 - 0.6, 0.34, 0.1)];
    pipe(g, ventPts, 'vent', sign, 0.055);
    const upTurn = WP(R2 + 0.1, 0.40, 0.88);
    pipe(g, [upTurn, [upTurn[0], upTurn[1] - 0.12, upTurn[2]]], 'vent', sign, 0.04);
    // float vent valve inboard of rib 15 (outer cell vents into inner cell, no pipe)
    const fv = WP(R15 - 0.25, 0.40, 0.8);
    addWire(g, new THREE.SphereGeometry(0.1, 12, 8).translate(fv[0] * sign, fv[1], fv[2]), 'vent');
    addWire(g, new THREE.CylinderGeometry(0.045, 0.045, 0.25, 8).rotateZ(Math.PI / 2).translate((fv[0] + 0.2) * sign, fv[1], fv[2]), 'vent');
    // NACA ram-air intake: between ribs 22 and 23, bottom of VST, then vent protector
    const naca = wing((R22 + R23) / 2, 0.36, -1, 1.15);
    addWire(g, new THREE.BoxGeometry(0.28, 0.05, 0.2).translate(naca[0] * sign, naca[1] - 0.02, naca[2]), 'vent');
    pipe(g, [[naca[0], naca[1], naca[2]], [naca[0], naca[1] + 0.2, naca[2] - 0.02], WP(naca[0], 0.36, -0.55)], 'vent', sign, 0.04);
    valve(g, V(naca[0] * sign, naca[1] + 0.12, naca[2] - 0.01), V(0, 1, 0), 0.05, 'burst');               // flame arrestor / ice protector
    // VST over-pressure protector (burst disc)
    const vo = WP(R23 + 0.2, 0.30, 0.0);
    burstDisc(g, V(vo[0] * sign, vo[1], vo[2]), V(0, 0, 1), 0.1);
    // outer -> inner over-pressure protector on outer face of rib 15
    const oo = WP(R15 + 0.08, 0.46, -0.1);
    burstDisc(g, V(oo[0] * sign, oo[1], oo[2]), V(1, 0, 0), 0.1);

    /* ===== IDG recirculation: tap after LP valve -> FRV -> return through wing bottom (rib 7/8) -> holes either side of rib 16 -> PHV rib 17 ===== */
    const rx = (ribX(7) + ribX(8)) / 2, ret = wing(rx, 0.30, -0.9);
    const frv = [5.30, -2.05, 2.62];
    pipe(g, [[5.66, -2.0, 2.28], [5.48, -2.05, 2.42], frv], 'recirc', sign, 0.03);                            // tap to IDG cooler
    const rc = pipe(g, [frv, [5.30, -1.45, 2.55], [rx, ret[1] - 0.18, WP(rx, 0.12, -1)[2]],
      [rx, ret[1] - 0.04, ret[2]], WP(rx + 1.2, 0.34, -0.9), WP(R15, 0.36, -0.9),
      WP(R16 - 0.15, 0.36, -0.9), WP(R16 + 0.15, 0.36, -0.9), WP(R17 - 0.05, 0.36, -0.9)], 'recirc', sign, 0.03);
    valve(g, V(frv[0] * sign, frv[1], frv[2]), V(0, 0, 1), 0.075, 'valve');                                   // fuel return valve (FRV)
    checkValve(g, V(rx * sign, ret[1] - 0.12, WP(rx, 0.16, -1)[2]), V(0, 1, 0), 0.05);                         // check valve at wing entry
    const ph = WP(R17 - 0.05, 0.36, -0.9);
    valve(g, V(ph[0] * sign, ph[1], ph[2]), V(1, 0, 0), 0.07, 'valve');                                      // pressure holding valve (15.5 PSI)

    /* ===== drain valves (8 total): CT x2, inner cell, outer cell, VST (per side) ===== */
    const di = WP(4.6, 0.38, -1.0), dout = WP(ribX(18.5), 0.40, -1.0), dvs = WP(ribX(24.5), 0.38, -1.0);
    for (const d of [di, dout, dvs]) smallDrain(g, d[0] * sign, d[1] - 0.02, d[2]);
    const dc = WP(0.55, 0.45, -1.0);
    smallDrain(g, dc[0] * sign, dc[1] - 0.02, dc[2]);

    /* ===== over-pressure / pressure relief on rib 1 ===== */
    const r1 = WP(R1 + 0.02, 0.36, 0.2);
    if (sign === 1) valve(g, V(r1[0], r1[1], r1[2]), V(1, 0, 0), 0.075, 'valve');                              // CT pressure relief valve -> RH inner cell
    else burstDisc(g, V(-r1[0], r1[1], r1[2]), V(1, 0, 0), 0.1);                                              // CT over-pressure protector on LH rib 1

    /* ===== refuel / defuel coupling: RH wing only, fwd face of front spar, rib 14-15 ===== */
    if (sign === 1) {
      const xc = (ribX(14) + R15) / 2;
      const a = WP(xc, RC, RF), b = WP(xc, C_FS - 0.04, RF - 0.05), cap = WP(xc, C_FS - 0.12, RF - 0.1);
      pipe(g, [a, b, cap], 'refuel', 1, 0.045);
      addWire(g, new THREE.CylinderGeometry(0.085, 0.085, 0.14, 12).rotateX(Math.PI / 2).translate(cap[0], cap[1], cap[2] + 0.05), 'valve');
      addWire(g, new THREE.TorusGeometry(0.085, 0.016, 5, 14).translate(cap[0], cap[1], cap[2] + 0.13), 'valve');
    }
  }

  /* ===== common feed line across CWB rear spar: crossfeed valve at centre ===== */
  pipe(g, [[-0.9, GAL_Y, GAL_Z], [-0.45, GAL_Y, GAL_Z], [0, GAL_Y, GAL_Z], [0.45, GAL_Y, GAL_Z], [0.9, GAL_Y, GAL_Z]], 'feed', 1, 0.05);
  valve(g, V(0, GAL_Y, GAL_Z), V(1, 0, 0), 0.13, 'valve');                                                   // crossfeed valve (spherical plug)

  /* ===== defuel / transfer valve: RHS of crossfeed valve, links feed line and refuel/defuel line ===== */
  const dt = pipe(g, [[0.55, GAL_Y, GAL_Z], [0.55, (GAL_Y + REF_Y) / 2, (GAL_Z + REF_Z) / 2], [0.55, REF_Y, REF_Z]], 'refuel', 1, 0.04);
  valve(g, dt.getPointAt(0.5), dt.getTangentAt(0.5), 0.095, 'valve');

  /* ===== centre-tank refuel valve: CWB rear spar RHS ===== */
  refuelValve(g, new THREE.CatmullRomCurve3([V(0.75, REF_Y, REF_Z), V(1.25, REF_Y, REF_Z)]), [1.0, REF_Y, REF_Z], 0.22);
  const ctd = wing(0.8, 0.30, -0.4);
  pipe(g, [[1.0, REF_Y, REF_Z], [1.0, (REF_Y + ctd[1]) / 2, (REF_Z + ctd[2]) / 2], [ctd[0], ctd[1] + 0.05, ctd[2]]], 'refuel', 1, 0.03);
  diffuser(g, 0.8, ctd[1], ctd[2], 1);

  /* ===== APU feed: tapped LEFT of the crossfeed valve -> APU pump (CWB rear spar) -> APU LP valve -> tail ===== */
  const apuP = [-0.50, GAL_Y - 0.30, GAL_Z - 0.40];
  pipe(g, [[-0.50, GAL_Y, GAL_Z], [-0.50, GAL_Y - 0.12, GAL_Z - 0.18], [-0.50, GAL_Y - 0.2, apuP[2]]], 'feed', 1, 0.035);
  pump(g, apuP[0], apuP[1], apuP[2], 1, 0.55, 0);
  const apu = pipe(g, [
    [-0.46, GAL_Y - 0.42, apuP[2] - 0.05], [-0.30, GAL_Y - 0.55, GAL_Z - 1.0], [-0.12, -1.75, -1.8],
    [0, -1.78, -4.5], [0, -1.75, -8.0], [0, -1.62, -11.5], [0, -1.25, -13.6],
    [0, -0.60, -14.8], [0, 0.00, -15.7], [0, 0.26, -16.45],
  ], 'feed', 1, 0.04);
  valveOn(g, apu, [-0.30, GAL_Y - 0.55, GAL_Z - 1.0], 0.085, 'valve');                                        // APU LP fire shut-off valve (CWB rear spar, downstream of pump)

  return g;
}
