// A320 fuel system for the glass view, built from the "Airframe Fuel System" training PDF
// (a320-fuel-system) and Lufthansa Technical Training Figure 2 Basic Schematic (A319/320, ATA 28-00).
// Every component sits at its referenced rib/frame station:
//   Centre tank: L rib 1 -> R rib 1 (FR36-FR42) | Inner cell: rib 1-15 | Outer cell: rib 15-22 | Vent surge tank: rib 22-26
//   Collector box: rib 1-2 (both booster pumps, suction valve, 7x Rib 2 clack valves) | Engine LP valve: fwd of FS, rib 8-9
//   Refuel coupling: RH standard (LH optional marker), fwd face FS, rib 14-15 | Refuel valves: FS inboard of rib 15
//   CT refuel valve, crossfeed, defuel/transfer, APU pump + 7QC press. sw. + APU LP valve: CWB rear spar (FR42)
//   Inter-cell transfer valves: 2 per wing on rib 15 | Jet pumps: 6 (2 CT FR42, 4 outer cell rib 15-16)
//   IDG recirculation: FRV -> wing bottom rib 7/8 -> holes either side rib 16 -> PHV rib 17
//   Venting, flame arrestor, NACA intake, over-pressure protectors, drain valves (8), gravity caps (2)
//   Complete FQI/FLSS gauging legend: FQI probes, CIC, temp diode probes, cadensicon, L/H/O/U/F/I/T sensors, 11x MLIs.
import * as THREE from 'three';
import { U } from '../core/uniforms.js';
import { reg, pickables } from '../core/registry.js';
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
  probe:  { edge: 0x55dcff, core: 0x0b5c82, line: 0x6ce8ff },  // FQI capacitance probes & CIC
  sensor: { edge: 0xffe169, core: 0x9c6200, line: 0xffee99 },  // discrete FLSS sensors (L/H/O/U/F/I/T)
  mli:    { edge: 0x5efcb8, core: 0x0d6b4d, line: 0x80ffd0 },  // manual magnetic level indicators (MLIs)
  opt:    { edge: 0x60f0b0, core: 0x0e4430, line: 0x6dffa0 },  // optional LH refuel receptacle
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
  const f = FAMILY[kind];
  // Cache material per kind:part so hover highlights ONLY the hovered component type.
  const key = `${kind}:${part}`;
  if (!matCache[key]) {
    const baseGain = kind === 'tank' ? 0.55 : kind === 'opt' ? 0.35 : (kind === 'probe' || kind === 'mli') ? 0.72 : 1.0;
    const baseOpacity = kind === 'tank' ? 0.6 : kind === 'opt' ? 0.38 : (kind === 'probe' || kind === 'mli') ? 0.48 : 0.55;
    matCache[key] = {
      fill: new THREE.ShaderMaterial({
        vertexShader: laserVertex, fragmentShader: laserFragment,
        uniforms: {
          uTime: U.uTime,
          uEdge: { value: new THREE.Color(f.edge) },
          uCore: { value: new THREE.Color(f.core) },
          uGain: { value: baseGain },
        },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide, clipping: true,
      }),
      line: new THREE.LineBasicMaterial({
        color: f.line, transparent: true, opacity: baseOpacity,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    };
    matCache[key].fill.userData.part = part;
    matCache[key].fill.userData.baseGain = baseGain;
    matCache[key].line.userData.part = part;
    matCache[key].line.userData.baseOpacity = baseOpacity;
  }
  const pm = matCache[key];
  const mesh = new THREE.Mesh(geo, pm.fill);
  mesh.userData.part = part;
  mesh.userData.fuelMat = pm;
  reg('fuelSys', mesh);
  pickables.push(mesh);
  parent.add(mesh);
  const lines = new THREE.LineSegments(new THREE.WireframeGeometry(geo), pm.line);
  lines.userData.part = part; lines.renderOrder = 3; reg('fuelSys', lines); parent.add(lines);
  return mesh;
}
export function setFuelHighlight(part) {
  for (const key of Object.keys(matCache)) {
    const pm = matCache[key];
    if (!pm.fill?.userData?.baseGain) continue;
    const hit = part && pm.fill.userData.part === part;
    pm.fill.uniforms.uGain.value = hit ? 2.2 : pm.fill.userData.baseGain;
    pm.line.opacity = hit ? 1.0 : pm.line.userData.baseOpacity;
  }
}
function addLines(parent, pts, kind = 'tank', part = 'fuel') {
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mats(kind).line);
  l.userData.part = part; l.renderOrder = 3; reg('fuelSys', l); parent.add(l);
}

/* ---------- rib stations (official PDF AMM STA in mm outboard of Rib 1 = 1.70 m) ---------- */
const RIB_ANCHORS = [
  [1, WING.rootX],           // Rib 1  (root datum)
  [2, WING.rootX + 0.700],   // Rib 2  STA 700   (p. 73, 207)
  [6, WING.rootX + 3.059],   // Rib 6  STA 3059  (p. 207)
  [8, WING.rootX + 4.067],   // Rib 8  STA 4067  (p. 109) — aligns with engine pylon x = 5.75 m
  [10, WING.rootX + 5.512],  // Rib 10 STA 5512  (p. 207)
  [12, WING.rootX + 6.699],  // Rib 12 STA 6699  (p. 207)
  [14, WING.rootX + 7.792],  // Rib 14 STA 7792  (p. 138, 140)
  [15, WING.rootX + 8.268],  // Rib 15 STA 8268  (p. 35, 53, 138, 140)
  [21, WING.rootX + 11.198], // Rib 21 STA 11198 (p. 207)
  [22, WING.rootX + 11.664], // Rib 22 STA 11664 (p. 40)
  [26, WING.rootX + 14.057], // Rib 26 STA 14057 (p. 40)
];
function ribX(n) {
  for (let i = 0; i < RIB_ANCHORS.length - 1; i++) {
    const [r0, x0] = RIB_ANCHORS[i], [r1, x1] = RIB_ANCHORS[i + 1];
    if (n <= r1) return lerp(x0, x1, (n - r0) / (r1 - r0));
  }
  return RIB_ANCHORS[RIB_ANCHORS.length - 1][1];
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
// Center-tank local coordinates (uses flat CWB hull directly, never clamped to wing root)
const ctY = (fy) => lerp(CT.yBot, CT.yTop, fy);
const ctZ = (fz) => lerp(CT.zRear0, CT.zFront0, fz);
const ctPt = (x, fz, fy) => [x, ctY(fy), ctZ(fz)];

/* ---------- primitives ---------- */
function pump(parent, x, y, z, sign, s = 1, tiltDeg = 5, kind = 'pump', part = 'wingBoosterPump') {
  const R = 0.155, tilt = sign * deg(tiltDeg);
  const parts = [
    new THREE.CylinderGeometry(R, R - 0.005, 0.44, 12, 3),
    new THREE.SphereGeometry(R, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.20, 0),
    new THREE.CylinderGeometry(0.185, 0.185, 0.05, 12).translate(0, -0.22, 0),
    new THREE.CylinderGeometry(0.042, 0.042, 0.16, 8).translate(0.10, 0.24, 0),
  ];
  const m = new THREE.Matrix4().makeRotationZ(tilt).setPosition(x, y, z);
  for (const g of parts) addWire(parent, g.scale(s, s, s).applyMatrix4(m), kind, part);
}
function pipe(parent, pts, kind, sign = 1, radius = 0.05, part = 'fuel') {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(x * sign, y, z)));
  addWire(parent, new THREE.TubeGeometry(curve, Math.max(16, pts.length * 12), radius, 7, false), kind, part);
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
function valve(parent, p, tan, r = 0.11, kind = 'valve', part = 'fuel') {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), tan.clone().normalize());
  const m = new THREE.Matrix4().compose(p, q, V(1, 1, 1));
  const parts = [
    new THREE.SphereGeometry(r, 14, 10),
    new THREE.CylinderGeometry(r * 0.78, r * 0.78, r * 0.35, 14).translate(0, r * 1.05, 0),
    new THREE.CylinderGeometry(r * 0.78, r * 0.78, r * 0.35, 14).translate(0, -r * 1.05, 0),
    new THREE.CylinderGeometry(r * 0.16, r * 0.16, r * 1.2, 8).rotateZ(Math.PI / 2).translate(r * 1.4, 0, 0),
    new THREE.BoxGeometry(r * 0.8, r * 0.9, r * 0.9).translate(r * 2.1, 0, 0),
  ];
  for (const g of parts) addWire(parent, g.applyMatrix4(m), kind, part);
}
const valveOn = (parent, curve, target, r, kind, part = 'fuel') => {
  const { p, tan } = onCurve(curve, V(...target));
  valve(parent, p, tan, r, kind, part);
};
/** Check valve: cone + bar in the flow direction. */
function checkValve(parent, p, tan, r = 0.07, part = 'checkValve') {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), tan.clone().normalize());
  const m = new THREE.Matrix4().compose(p, q, V(1, 1, 1));
  addWire(parent, new THREE.ConeGeometry(r, r * 1.6, 10).applyMatrix4(m), 'valve', part);
  addWire(parent, new THREE.CylinderGeometry(r * 1.15, r * 1.15, r * 0.3, 10).translate(0, r * 1.0, 0).applyMatrix4(m), 'valve', part);
}
/** Pressure switch body mounted on rear spar (PDF p. 72-74). */
function pressureSwitch(parent, x, y, z, part = 'pressureSwitch') {
  addWire(parent, new THREE.CylinderGeometry(0.036, 0.036, 0.10, 8).rotateX(Math.PI / 2).translate(x, y, z), 'valve', part);
}
/** Burst disc / over-pressure protector: flanged body with a disc face. */
function burstDisc(parent, p, axis, r = 0.11, part = 'ctBurstDisc') {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.clone().normalize());
  const m = new THREE.Matrix4().compose(p, q, V(1, 1, 1));
  addWire(parent, new THREE.CylinderGeometry(r, r, r * 0.9, 14).applyMatrix4(m), 'burst', part);
  addWire(parent, new THREE.TorusGeometry(r * 1.05, r * 0.14, 5, 16).rotateX(Math.PI / 2).translate(0, r * 0.5, 0).applyMatrix4(m), 'burst', part);
}
/** Refuel valve canister with its diffuser outlet: valve body on the line + float chamber. */
function refuelValve(parent, curve, target, dropY = 0.24, part = 'wingRefuelValve') {
  const { p, tan } = onCurve(curve, V(...target));
  valve(parent, p, tan, 0.065, 'valve', part);
  addWire(parent, new THREE.CylinderGeometry(0.052, 0.052, 0.11, 10, 2).translate(p.x, p.y - dropY, p.z), 'refuel', part);
  addWire(parent, new THREE.CylinderGeometry(0.015, 0.015, Math.max(0.02, dropY - 0.055), 6).translate(p.x, p.y - Math.max(0.02, dropY - 0.055) / 2 - 0.055, p.z), 'refuel', part);
}
function diffuser(parent, x, y, z, sign, part = 'refuelDiffuser') {
  // Perforated diffuser cone with flow-dispersion bands (Figure 2 schematic).
  addWire(parent, new THREE.ConeGeometry(0.11, 0.26, 10).rotateZ(-sign * Math.PI / 2).translate(x * sign, y, z), 'refuel', part);
  addWire(parent, new THREE.TorusGeometry(0.075, 0.008, 4, 12).rotateY(Math.PI / 2).translate((x - 0.03) * sign, y, z), 'refuel', part);
  addWire(parent, new THREE.TorusGeometry(0.048, 0.007, 4, 12).rotateY(Math.PI / 2).translate((x + 0.05) * sign, y, z), 'refuel', part);
}
function smallDrain(parent, x, y, z, part = 'drainValve') {
  addWire(parent, new THREE.CylinderGeometry(0.045, 0.045, 0.16, 8).translate(x, y - 0.08, z), 'valve', part);
  addWire(parent, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10).translate(x, y - 0.17, z), 'valve', part);
}
/** Vertical capacitance FQI probe spanning y0 -> y1 strictly inside tank skin bounds. */
function fqiProbeMesh(parent, x, yBot, yTop, z, mode = 'std') {
  const h = Math.max(0.10, yTop - yBot);
  const yc = (yBot + yTop) / 2;
  const part = mode === 'cic' ? 'fqiCicProbe' : mode === 'temp' ? 'fqiTempProbe' : 'fqiProbe';
  addWire(parent, new THREE.CylinderGeometry(0.018, 0.018, h, 7).translate(x, yc, z), 'probe', part);
  addWire(parent, new THREE.CylinderGeometry(0.034, 0.034, 0.018, 8).translate(x, yTop - 0.015, z), 'probe', part);
  addWire(parent, new THREE.CylinderGeometry(0.034, 0.034, 0.018, 8).translate(x, yBot + 0.015, z), 'probe', part);
  if (mode === 'cic') {
    // Bottom compensator sleeve (CIC)
    addWire(parent, new THREE.CylinderGeometry(0.038, 0.038, Math.min(0.14, h * 0.32), 8).translate(x, yBot + Math.min(0.09, h * 0.22), z), 'sensor', part);
    addWire(parent, new THREE.TorusGeometry(0.044, 0.008, 4, 10).rotateX(Math.PI / 2).translate(x, yBot + Math.min(0.09, h * 0.22), z), 'probe', part);
  } else if (mode === 'temp') {
    // Bottom temperature diode bulb
    addWire(parent, new THREE.SphereGeometry(0.032, 8, 6).translate(x, yBot + 0.045, z), 'recirc', part);
  }
}
/** Cadensicon fuel density sensor: square cage housing around cylindrical resonant core. */
function cadensiconMesh(parent, x, y, z) {
  addWire(parent, new THREE.BoxGeometry(0.11, 0.11, 0.11).translate(x, y, z), 'probe', 'cadensicon');
  addWire(parent, new THREE.CylinderGeometry(0.034, 0.034, 0.09, 10).translate(x, y, z), 'sensor', 'cadensicon');
}
/** Discrete FLSS level / temperature sensor: slender stalk + distinct glowing head. */
function discreteSensor(parent, x, yBase, yTip, z, kind, part, shape = 'sphere') {
  const h = Math.max(0.05, Math.abs(yTip - yBase));
  const mid = (yBase + yTip) / 2;
  addWire(parent, new THREE.CylinderGeometry(0.010, 0.010, h, 5).translate(x, mid, z), kind, part);
  if (shape === 'oct') {
    addWire(parent, new THREE.OctahedronGeometry(0.038, 0).translate(x, yTip, z), kind, part);
  } else if (shape === 'box') {
    addWire(parent, new THREE.BoxGeometry(0.056, 0.048, 0.056).translate(x, yTip, z), kind, part);
  } else {
    addWire(parent, new THREE.SphereGeometry(0.034, 8, 6).translate(x, yTip, z), kind, part);
  }
}
/** Manual Magnetic Level Indicator (MLI / dripstick) guide tube + flush bottom collar. */
function mliStick(parent, x, yBot, yTop, z) {
  const h = Math.max(0.12, yTop - yBot);
  const yc = (yBot + yTop) / 2;
  addWire(parent, new THREE.CylinderGeometry(0.016, 0.016, h, 7).translate(x, yc, z), 'mli', 'mliIndicator');
  addWire(parent, new THREE.CylinderGeometry(0.048, 0.042, 0.032, 10).translate(x, yBot + 0.01, z), 'mli', 'mliIndicator');
  addWire(parent, new THREE.TorusGeometry(0.036, 0.008, 4, 10).rotateX(Math.PI / 2).translate(x, lerp(yBot, yTop, 0.55), z), 'mli', 'mliIndicator');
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
function prismFill(g, xa, xb, c0, c1, kind, part = 'vst') {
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
  addWire(g, geo, kind, part);
}

/* ---------- builder ---------- */
export function buildFuelSystem(root) {
  const g = new THREE.Group();
  g.name = 'fuelSystem';
  root.add(g);

  const R1 = ribX(1), R2 = ribX(2), R6 = ribX(6), R7_5 = ribX(7.5), R8_5 = ribX(8.5), R10 = ribX(10),
        R12 = ribX(12), R13 = ribX(13), R14 = ribX(14), R15 = ribX(15), R16 = ribX(16), R17 = ribX(17),
        R21 = ribX(21), R22 = ribX(22), R23 = ribX(23), R24 = ribX(24), R26 = ribX(26);

  // common-line stations inside the CWB rear spar (FR42, zRear0 = -0.44)
  const GAL_Y = CT.yBot + 0.42, GAL_Z = CT.zRear0 + 0.24;   // feed gallery, clears APU pump dome below
  const REF_Y = CT.yBot + 0.16, REF_Z = CT.zRear0 + 0.36;   // refuel/defuel line, forward of FR42 APU & CT jet pumps

  /* ===== tanks: centre | inner cells | outer cells | vent surge tanks ===== */
  // centre tank outline is drawn by centerTank.js (rectangular CWB, FR36-FR42, Rib 1 L-R)
  for (const s of [1, -1]) {
    tankOutline(g, s * R1, s * R15);
    tankOutline(g, s * R15, s * R22);
    tankOutline(g, s * R22, s * R26, C_FS, C_RS - 0.08);
    prismFill(g, s * R22, s * R26, C_FS + 0.02, C_RS - 0.1, 'vent', 'vst');   // vent surge tank (50 USG)
    ribPlane(g, s * R2);                                             // rib 2: collector box limit
    ribPlane(g, s * R6);                                             // rib 6: STA 3059
    ribPlane(g, s * R10);                                            // rib 10: STA 5512
    ribPlane(g, s * R12);                                            // rib 12: STA 6699
    ribPlane(g, s * R16);                                            // rib 16
    ribPlane(g, s * R17);                                            // rib 17
    ribPlane(g, s * R21);                                            // rib 21: STA 11198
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
      WP(R1, 0.30, -0.45), [1.45, GAL_Y + 0.02, GAL_Z + 0.70], [1.15, GAL_Y, GAL_Z],
    ];
    const feed = pipe(g, feedPts, 'feed', sign, 0.05, 'feedLine');
    const lp = wing(R8_5, 0.07, -0.30);
    valveOn(g, feed, [lp[0] * sign, lp[1], lp[2]], 0.085, 'valve', 'engineLpValve');           // engine LP fire shut-off valve (Rib 8-9)
    const av = wing(4.0, C_FS + 0.06, 0.55);
    pipe(g, [WP(4.0, C_FS + 0.06, -0.15), [4.0, av[1], av[2]]], 'feed', sign, 0.03, 'airReleaseValve');
    addWire(g, new THREE.SphereGeometry(0.075, 10, 8).translate(av[0] * sign, av[1] + 0.06, av[2]), 'valve', 'airReleaseValve');   // air release valve (highest point)
    const sv = WP(2.15, C_FS + 0.06, -0.15);
    valve(g, V(sv[0] * sign, sv[1], sv[2]), V(1, 0, 0), 0.072, 'valve', 'suctionValve');      // suction valve strictly inside collector box (Rib 1-2, PDF p. 76)

    /* ===== two booster pumps in the collector box (rib 1-2), centered & seated flush on bottom wing skin (PDF p. 69, 73) ===== */
    const wpx = (R1 + R2) / 2;
    [[0.30, 2.05], [0.46, 2.24]].forEach(([c, jx], idx) => {
      const wBot = wing(wpx, c, -1, 1.0), wTop = wing(wpx, c, 1, 1.0);
      const s = Math.min(1, ((wTop[1] - wBot[1]) - 0.12) / 0.60);
      const py = wBot[1] + 0.245 * s;                // canister base flange sits flush on wing bottom skin
      pump(g, wpx * sign, py, wBot[2], sign, s, 5, 'pump', 'wingBoosterPump');
      const f = WP(jx, C_FS + 0.06, -0.15);
      const br = pipe(g, [
        [wpx + 0.10 * s, py + 0.30 * s, wBot[2]],
        [wpx + 0.06 * s + (jx - wpx) * 0.5, py + 0.38 * s, (wBot[2] + f[2]) / 2],
        [jx, f[1], f[2]],
      ], 'feed', sign, 0.04, 'feedLine');
      const m = br.getPointAt(0.5);
      valve(g, m, br.getTangentAt(0.5), 0.065, 'valve', 'sequenceValve');                     // sequence valve (part of the canister)
      checkValve(g, br.getPointAt(0.25), br.getTangentAt(0.25), 0.05, 'checkValve');          // integral check valve
      // wing pump outlet pressure switch on rear spar (23/24/27/28QA, PDF p. 72-73)
      const psX = idx === 0 ? R1 + 0.16 : R2 - 0.16;
      const psW = wing(psX, C_RS, idx === 0 ? 0.45 : -0.35, 1.0);
      pressureSwitch(g, psX * sign, psW[1], psW[2] - 0.05, 'pressureSwitch');
    });

    /* ===== centre tank booster pump + jet pump (89QM/90QM): aft bay near FR42 rear spar, flush on CT.yBot (PDF p. 74, 103, 116-117) ===== */
    const cpS = 0.95;
    const cpX = 1.15;
    const cpY = CT.yBot + 0.245 * cpS;              // canister base flange sits flush on CT bottom skin
    const cpZ = CT.zRear0 + 0.68;                   // aft bay forward of FR42 feed/refuel gallery
    pump(g, cpX * sign, cpY, cpZ, sign, cpS, 0, 'pump', 'ctBoosterPump');
    pipe(g, [[cpX, cpY + 0.24 * cpS, cpZ], [cpX, GAL_Y + 0.04, (cpZ + GAL_Z) / 2], [cpX, GAL_Y, GAL_Z]], 'feed', sign, 0.04, 'feedLine');
    pressureSwitch(g, cpX * sign, GAL_Y - 0.05, CT.zRear0 - 0.05, 'pressureSwitch');          // CT pump pressure switch (39QA/40QA, aft face FR42, PDF p. 74)
    const jpY = CT.yBot + 0.075, jpLen = 0.20, jpZ = CT.zRear0 + jpLen / 2 + 0.01;
    addWire(g, new THREE.CylinderGeometry(0.045, 0.045, jpLen, 8).rotateX(Math.PI / 2).translate(cpX * sign, jpY, jpZ), 'scav', 'ctJetPump');  // CT jet pump on FR42 rear spar pointing fwd
    pipe(g, [[cpX, jpY, jpZ + jpLen / 2], [cpX, jpY, cpZ - 0.16 * cpS]], 'scav', sign, 0.022, 'scavLine');                                    // discharge directly to CT booster pump inlet

    /* ===== jet pumps in the outer cell (rib 15-16, rear spar inner face, pointing fwd): outer cell + VST (PDF p. 114-117) ===== */
    const joX = lerp(R15, R16, 0.30), jvX = lerp(R15, R16, 0.70);
    const jpWLen = 0.20, jpWR = 0.036;
    const makeWingJet = (x) => {
      const rs = wing(x, C_RS, -0.55, 1.0);
      const wBot = wing(x, C_RS - 0.04, -1.0, 1.0), wTop = wing(x, C_RS - 0.04, 1.0, 1.0);
      const y = lerp(wBot[1], wTop[1], 0.38);
      const z = rs[2] + jpWLen / 2 + 0.02;
      addWire(g, new THREE.CylinderGeometry(jpWR, jpWR, jpWLen, 8).rotateX(Math.PI / 2).translate(x * sign, y, z), 'scav', 'wingJetPump');
      return [x, y, z];
    };
    const jo = makeWingJet(joX), jv = makeWingJet(jvX);
    const tvR = WP(R15, C_RS - 0.05, -0.45);
    pipe(g, [[jo[0], jo[1], jo[2] + jpWLen / 2], [jo[0] - 0.06, jo[1], jo[2] + jpWLen / 2 + 0.08], [R15 + 0.05, tvR[1], tvR[2]]], 'scav', sign, 0.022, 'scavLine');
    pipe(g, [[jv[0], jv[1], jv[2] + jpWLen / 2], [jv[0] - 0.14, jv[1], jv[2] + jpWLen / 2 + 0.10], [R15 + 0.05, tvR[1], tvR[2]]], 'scav', sign, 0.022, 'scavLine');
    pipe(g, [[jv[0], jv[1], jv[2] - jpWLen / 2], WP(R22 - 0.4, C_RS - 0.06, -0.65), WP(ribX(24), C_RS - 0.14, -0.65)], 'scav', sign, 0.022, 'scavLine');

    /* ===== inter-cell transfer valves: 2 per wing on rib 15, front + rear spar side (PDF p. 61-65) ===== */
    for (const c of [C_FS + 0.05, C_RS - 0.05]) {
      const a = WP(R15 - 0.38, c, -0.45), m = WP(R15, c, -0.45), b = WP(R15 + 0.38, c, -0.45);
      const tv = pipe(g, [a, m, b], 'feed', sign, 0.036, 'feedLine');
      valve(g, tv.getPointAt(0.5), tv.getTangentAt(0.5), 0.068, 'valve', 'interCellValve');
    }

    /* ===== refuel / defuel line: front spar, through all three tanks ===== */
    const RC = C_FS + 0.04, RF = -0.35;
    const half = [
      WP(R15 - 0.20, RC, RF), WP(8.5, RC, RF), WP(6.5, RC, RF), WP(4.6, RC, RF), WP(3.2, RC, RF),
      WP(R1 + 0.2, RC, RF), [1.35, REF_Y + 0.03, lerp(WP(R1, RC, RF)[2], REF_Z, 0.55)], [1.0, REF_Y, REF_Z], [0.55, REF_Y, REF_Z],
    ];
    const ref = pipe(g, [...half, [0, REF_Y, REF_Z]], 'refuel', sign, 0.04, 'refuelLine');
    // fuel drain valve (31QM/32QM) at lowest point of refuel pipe, outboard face of Rib 1 (drains INTO wing tank, PDF p. 146-147, 169)
    const dv = WP(R1 + 0.12, RC, RF);
    pipe(g, [[dv[0], dv[1], dv[2]], [dv[0], dv[1] - 0.05, dv[2]]], 'refuel', sign, 0.022, 'refuelDrainValve');
    valve(g, V(dv[0] * sign, dv[1] - 0.075, dv[2]), V(0, 1, 0), 0.038, 'valve', 'refuelDrainValve');

    // wing refuel valve (7QU/8QU): front spar, strictly between Rib 14 and Rib 15 (PDF p. 136-138)
    const rvX = lerp(R14, R15, 0.50);
    const rv = WP(rvX, RC, RF);
    refuelValve(g, ref, [rv[0] * sign, rv[1], rv[2]], 0.06, 'wingRefuelValve');
    pipe(g, [rv, WP(R15 - 0.05, RC + 0.02, RF), WP(R15 + 0.4, RC + 0.05, RF), WP(R15 + 0.95, RC + 0.07, RF)], 'refuel', sign, 0.032, 'refuelLine');
    const dfp = WP(R15 + 1.05, RC + 0.07, RF);
    diffuser(g, dfp[0], dfp[1], dfp[2], sign, 'refuelDiffuser');                               // outlet diffuser (outer cell)
    // air inlet valve: refuel line, inboard face of Rib 16 (PDF p. 144-145, 169)
    const aiv = WP(R16 - 0.12, RC + 0.06, RF);
    pipe(g, [WP(R16 - 0.12, RC + 0.06, RF), [aiv[0], aiv[1] + 0.09, aiv[2]]], 'refuel', sign, 0.022, 'airInletValve');
    valve(g, V(aiv[0] * sign, aiv[1] + 0.11, aiv[2]), V(0, 1, 0), 0.042, 'valve', 'airInletValve');

    /* ===== vent system ===== */
    // wing vent pipe 2.5": rib 2 -> rib 22 -> VST (open up-turned end), vent holes on top of rib 2
    const ventPts = [WP(R2 + 0.1, 0.40, 0.80), WP(4.5, 0.42, 0.80), WP(7.5, 0.44, 0.80), WP(R15, 0.46, 0.78),
      WP(R22 - 0.3, 0.46, 0.75), WP(R22 + 0.5, 0.40, 0.50), WP(R26 - 0.6, 0.34, 0.1)];
    pipe(g, ventPts, 'vent', sign, 0.052, 'ventLine');
    const upTurn = WP(R2 + 0.1, 0.40, 0.80);
    pipe(g, [upTurn, [upTurn[0], upTurn[1] - 0.12, upTurn[2]]], 'vent', sign, 0.038, 'ventLine');
    // float vent valve (15/16QM, 17/18QM) inboard of Rib 15, inside upper wing skin (PDF p. 34-36)
    const fv = WP(R15 - 0.25, 0.40, 0.45);
    addWire(g, new THREE.SphereGeometry(0.072, 12, 8).translate(fv[0] * sign, fv[1], fv[2]), 'vent', 'floatVentValve');
    addWire(g, new THREE.CylinderGeometry(0.038, 0.038, 0.22, 8).rotateZ(Math.PI / 2).translate((fv[0] + 0.16) * sign, fv[1], fv[2]), 'vent', 'floatVentValve');
    // NACA ram-air intake & vent protector / flame arrestor (48QM/49QM): between ribs 22 and 23, bottom of VST (PDF p. 38-40)
    const naca = wing((R22 + R23) / 2, 0.36, -1, 1.15);
    addWire(g, new THREE.BoxGeometry(0.28, 0.05, 0.2).translate(naca[0] * sign, naca[1] - 0.02, naca[2]), 'vent', 'nacaIntake');
    pipe(g, [[naca[0], naca[1], naca[2]], [naca[0], naca[1] + 0.16, naca[2] - 0.02], WP(naca[0], 0.36, -0.45)], 'vent', sign, 0.036, 'nacaIntake');
    // Distinct coaxial corrugated flame arrestor & ice protector matrix (48QM/49QM)
    addWire(g, new THREE.CylinderGeometry(0.058, 0.058, 0.095, 12).translate(naca[0] * sign, naca[1] + 0.11, naca[2] - 0.01), 'burst', 'flameArrestor');
    addWire(g, new THREE.TorusGeometry(0.062, 0.010, 4, 12).rotateX(Math.PI / 2).translate(naca[0] * sign, naca[1] + 0.11, naca[2] - 0.01), 'vent', 'flameArrestor');
    // VST over-pressure protector (46QM/47QM): bottom access panel 550CB/650CB near Rib 24 (PDF p. 40, 43, 45)
    const vo = WP(R24, 0.35, -0.78);
    burstDisc(g, V(vo[0] * sign, vo[1], vo[2]), V(0, -1, 0), 0.068, 'vstBurstDisc');
    // Inner cell over-pressure protector (540PB/640PB): bottom access panel near Rib 13 (PDF p. 47-48)
    const io = WP(R13, 0.38, -0.76);
    burstDisc(g, V(io[0] * sign, io[1], io[2]), V(0, -1, 0), 0.072, 'innerBurstDisc');
    // outer -> inner over-pressure protector (102QM/103QM) on outer face of Rib 15 (PDF p. 52-53)
    const oo = WP(R15 + 0.08, 0.46, -0.1);
    burstDisc(g, V(oo[0] * sign, oo[1], oo[2]), V(1, 0, 0), 0.088, 'outerInnerBurstDisc');

    /* ===== IDG recirculation: tap after LP valve -> FRV -> return through wing bottom (rib 7/8) -> holes either side of rib 16 -> PHV rib 17 (PDF p. 119-126) ===== */
    const rx = (ribX(7) + ribX(8)) / 2, ret = wing(rx, 0.30, -0.70);
    const frv = [5.30, -2.05, 2.62];
    pipe(g, [[5.66, -2.0, 2.28], [5.48, -2.05, 2.42], frv], 'recirc', sign, 0.03, 'recircLine');
    pipe(g, [frv, [5.30, -1.45, 2.55], [rx, ret[1] - 0.18, WP(rx, 0.12, -1)[2]],
      [rx, ret[1] - 0.04, ret[2]], WP(rx + 1.2, 0.34, -0.55), WP(R15, 0.36, -0.55),
      WP(R16 - 0.15, 0.36, -0.55), WP(R16 + 0.15, 0.36, -0.55), WP(R17 + 0.06, 0.36, -0.50)], 'recirc', sign, 0.028, 'recircLine');
    valve(g, V(frv[0] * sign, frv[1], frv[2]), V(0, 0, 1), 0.075, 'valve', 'idgFrv');                                      // fuel return valve (FRV)
    checkValve(g, V(rx * sign, ret[1] - 0.12, WP(rx, 0.16, -1)[2]), V(0, 1, 0), 0.048, 'idgCheckValve');                 // check valve 122QM/123QM at wing entry (Rib 7/8)
    const ph = WP(R17 + 0.06, 0.36, -0.50);
    valve(g, V(ph[0] * sign, ph[1], ph[2]), V(1, 0, 0), 0.055, 'valve', 'idgPhv');                                        // pressure holding valve 124QM/125QM (outboard face Rib 17, 15.5 PSI)

    /* ===== drain valves (8 total): lowest (inboard) point of each tank/cell (PDF p. 11-13) ===== */
    const di = WP(R2 + 0.20, 0.38, -1.0), dout = WP(R15 + 0.20, 0.40, -1.0), dvs = WP(R22 + 0.20, 0.38, -1.0);
    for (const d of [di, dout, dvs]) smallDrain(g, d[0] * sign, d[1] - 0.02, d[2], 'drainValve');
    smallDrain(g, 0.55 * sign, CT.yBot, ctZ(0.50), 'drainValve');   // CT direct drain valve at lowest point (PDF p. 11-13)

    /* ===== over-pressure / pressure relief on Rib 1 ===== */
    const r1Pt = ctPt(CT.xHalf - 0.02, 0.48, 0.62);
    if (sign === 1) valve(g, V(r1Pt[0], r1Pt[1], r1Pt[2]), V(1, 0, 0), 0.075, 'valve', 'ctReliefValve');   // CT pressure relief valve 97QM -> RH inner cell (PDF p. 28, 148-149)
    else burstDisc(g, V(-r1Pt[0], r1Pt[1], r1Pt[2]), V(1, 0, 0), 0.1, 'ctBurstDisc');                      // CT over-pressure protector 96QM on LH Rib 1 (PDF p. 29, 49-51)

    /* ===== refuel / defuel coupling (40QM): RH standard, LH optional per Figure 2 schematic ===== */
    {
      const xc = (R14 + R15) / 2;
      const a = WP(xc, RC, RF), b = WP(xc, C_FS - 0.04, RF - 0.05), cap = WP(xc, C_FS - 0.12, RF - 0.1);
      if (sign === 1) {
        pipe(g, [a, b, cap], 'refuel', 1, 0.045, 'refuelCoupling');
        addWire(g, new THREE.CylinderGeometry(0.085, 0.085, 0.14, 12).rotateX(Math.PI / 2).translate(cap[0], cap[1], cap[2] + 0.05), 'valve', 'refuelCoupling');
        addWire(g, new THREE.TorusGeometry(0.085, 0.016, 5, 14).translate(cap[0], cap[1], cap[2] + 0.13), 'valve', 'refuelCoupling');
      } else {
        // Optional LH refuel receptacle (Figure 2 label: "REFUEL RECEPTACLE (L/H SIDE OPTIONAL)")
        addWire(g, new THREE.TorusGeometry(0.082, 0.012, 5, 14).translate(-cap[0], cap[1], cap[2] + 0.08), 'opt', 'refuelCouplingOpt');
        addWire(g, new THREE.CylinderGeometry(0.058, 0.058, 0.06, 10, 1, true).rotateX(Math.PI / 2).translate(-cap[0], cap[1], cap[2] + 0.04), 'opt', 'refuelCouplingOpt');
      }
    }

    /* ===== overwing gravity refuel cap (42QM/43QM, cap 44QM/45QM): top skin outer cell, Rib 19-20 (PDF p. 17, 131, 135) ===== */
    const gcX = (ribX(19) + ribX(20)) / 2;
    const gc = wing(gcX, 0.28, 1.0, 1.0);
    addWire(g, new THREE.CylinderGeometry(0.095, 0.095, 0.04, 14).translate(gc[0] * sign, gc[1] - 0.01, gc[2]), 'refuel', 'gravityRefuelCap');
    addWire(g, new THREE.TorusGeometry(0.095, 0.014, 5, 14).rotateX(Math.PI / 2).translate(gc[0] * sign, gc[1] + 0.01, gc[2]), 'valve', 'gravityRefuelCap');

    /* ===== Rib 2 collector-box clack (flapper) valves: 7 inboard-opening valves at bottom of Rib 2 (PDF p. 9) ===== */
    for (let k = 0; k < 7; k++) {
      const cc = lerp(C_FS + 0.05, C_RS - 0.05, k / 6);
      const cw = wing(R2, cc, -0.78, 0.85);
      addWire(g, new THREE.CylinderGeometry(0.036, 0.036, 0.016, 8).rotateZ(Math.PI / 2).translate(R2 * sign, cw[1], cw[2]), 'valve', 'clackValve');
    }

    /* ===== Figure 2 Schematic Gauging & FLSS Sensors (per wing, strictly inside wing box) ===== */
    // FQI standard probes (10 inner cell) + 1 CIC + 1 temp-diode inner cell
    const innerProbes = [
      [2.8, 0.44, 'std'], [3.6, 0.34, 'std'], [4.3, 0.46, 'std'], [5.1, 0.32, 'cic'],
      [5.9, 0.44, 'std'], [6.6, 0.35, 'std'], [7.4, 0.46, 'std'], [8.1, 0.33, 'std'],
      [8.7, 0.44, 'temp'], [9.15, 0.34, 'std'], [9.45, 0.46, 'std'], [9.75, 0.36, 'std'],
    ];
    for (const [ri, c, mode] of innerProbes) {
      const rxp = ri <= 15 ? ribX(ri) : R15;
      const wb = wing(rxp, c, -1, 0.82), wt = wing(rxp, c, 1, 0.82);
      fqiProbeMesh(g, rxp * sign, wb[1], wt[1], wb[2], mode);
    }
    // Outer cell FQI probes: 2 total (1 standard + 1 with temperature diode)
    for (const [rNum, c, mode] of [[17.5, 0.42, 'temp'], [19.8, 0.44, 'std']]) {
      const rxp = ribX(rNum);
      const wb = wing(rxp, c, -1, 0.80), wt = wing(rxp, c, 1, 0.80);
      fqiProbeMesh(g, rxp * sign, wb[1], wt[1], wb[2], mode);
    }
    // Wing inner-cell Cadensicon density sensor (near bottom skin, Rib 3.5)
    {
      const cx = ribX(3.5), cb = wing(cx, 0.44, -0.62, 0.82);
      cadensiconMesh(g, cx * sign, cb[1], cb[2]);
    }
    // Low Level sensors (L): 3 (2+1) per wing inner cell, Rib 2-3 @ 750 kg
    for (const [rNum, c] of [[2.35, 0.30], [2.62, 0.40], [2.88, 0.32]]) {
      const lx = ribX(rNum), lb = wing(lx, c, -0.82, 0.85), lt = wing(lx, c, -0.35, 0.85);
      discreteSensor(g, lx * sign, lb[1], lt[1], lb[2], 'sensor', 'lowLevelSensor', 'sphere');
    }
    // IDG Shut-Off sensor (I): 1 per wing inner cell (250-280 kg low level)
    {
      const ix = ribX(3.15), ib = wing(ix, 0.48, -0.82, 0.85), it = wing(ix, 0.48, -0.46, 0.85);
      discreteSensor(g, ix * sign, ib[1], it[1], ib[2], 'recirc', 'idgShutoffSensor', 'box');
    }
    // High Level sensor (H): 1 per wing inner cell near top peak (cuts refuel valve)
    {
      const hx = ribX(3.2), ht = wing(hx, 0.34, 0.86, 0.85), hb = wing(hx, 0.34, 0.56, 0.85);
      discreteSensor(g, hx * sign, ht[1], hb[1], ht[2], 'burst', 'highLevelSensor', 'oct');
    }
    // Full Level sensors (F): 2 per wing inner cell near upper root peak
    for (const [rNum, c] of [[2.55, 0.28], [3.65, 0.28]]) {
      const fx = ribX(rNum), ft = wing(fx, c, 0.86, 0.84), fb = wing(fx, c, 0.58, 0.84);
      discreteSensor(g, fx * sign, ft[1], fb[1], ft[2], 'sensor', 'fullLevelSensor', 'sphere');
    }
    // Underfull sensors (U): 3 per wing inner cell stepped along top dihedral slope
    for (const [rNum, c] of [[4.8, 0.30], [6.8, 0.32], [8.8, 0.34]]) {
      const ux = ribX(rNum), ut = wing(ux, c, 0.82, 0.84), ub = wing(ux, c, 0.44, 0.84);
      discreteSensor(g, ux * sign, ut[1], ub[1], ut[2], 'sensor', 'underfullSensor', 'box');
    }
    // Overflow sensor (O): 1 per Vent Surge Tank (Rib 22.8, upper region)
    {
      const ox = ribX(22.8), ob = wing(ox, 0.38, 0.15, 0.80), ot = wing(ox, 0.38, 0.62, 0.80);
      discreteSensor(g, ox * sign, ob[1], ot[1], ob[2], 'burst', 'overflowSensor', 'oct');
    }
    // Discrete Temperature sensors (T): 1 inner cell (52.5 C) + 1 outer cell (55 C)
    for (const [rNum, c] of [[12.6, 0.42], [19.0, 0.38]]) {
      const tx = ribX(rNum), tb = wing(tx, c, -0.82, 0.82), tt = wing(tx, c, -0.38, 0.82);
      discreteSensor(g, tx * sign, tb[1], tt[1], tb[2], 'recirc', 'tempSensor', 'sphere');
    }
    // 5x Magnetic Level Indicators (MLIs) per wing at exact AMM stations (PDF p. 195, 207)
    for (const [rNum, c] of [[2.15, 0.40], [6.0, 0.40], [10.0, 0.40], [12.0, 0.40], [21.0, 0.38]]) {
      const mx = ribX(rNum), wb = wing(mx, c, -1, 0.88), wt = wing(mx, c, 1, 0.84);
      mliStick(g, mx * sign, wb[1], wt[1], wb[2]);
    }
  }

  /* ===== Center Tank Figure 2 Gauging & FLSS Sensors (exact PDF counts) ===== */
  // 4 standard FQI probes + 1 CIC probe
  for (const [cx, fz, mode] of [
    [-1.22, 0.72, 'std'], [-0.62, 0.32, 'std'], [0.62, 0.32, 'std'], [1.22, 0.72, 'std'],
    [-0.18, 0.74, 'cic'],
  ]) {
    fqiProbeMesh(g, cx, CT.yBot + 0.04, CT.yTop - 0.04, ctZ(fz), mode);
  }
  // 1 Cadensicon density sensor in CT
  cadensiconMesh(g, 0.40, CT.yBot + 0.14, ctZ(0.62));
  // 2 Low Level sensors (L) in CT @ 130 kg
  for (const cx of [-0.72, 0.72]) {
    discreteSensor(g, cx, CT.yBot + 0.02, CT.yBot + 0.22, ctZ(0.50), 'sensor', 'lowLevelSensor', 'sphere');
  }
  // 1 High Level sensor (H) in CT near top skin
  discreteSensor(g, 0.0, CT.yTop - 0.02, CT.yTop - 0.18, ctZ(0.32), 'burst', 'highLevelSensor', 'oct');
  // 1 Center Tank MLI (92QM / 91QM / 98QM)
  mliStick(g, -0.32, CT.yBot + 0.01, CT.yTop - 0.04, ctZ(0.46));

  /* ===== common feed line across CWB rear spar: crossfeed valve (10QM) at centre ===== */
  pipe(g, [[-1.15, GAL_Y, GAL_Z], [-0.55, GAL_Y, GAL_Z], [0, GAL_Y, GAL_Z], [0.55, GAL_Y, GAL_Z], [1.15, GAL_Y, GAL_Z]], 'feed', 1, 0.05, 'feedLine');
  valve(g, V(0, GAL_Y, GAL_Z), V(1, 0, 0), 0.13, 'valve', 'crossfeedValve');                                 // crossfeed valve (spherical plug, FR42)

  /* ===== defuel / transfer valve (11QM): RHS of crossfeed valve, links feed line and refuel/defuel line ===== */
  const dt = pipe(g, [[0.55, GAL_Y, GAL_Z], [0.55, (GAL_Y + REF_Y) / 2, (GAL_Z + REF_Z) / 2], [0.55, REF_Y, REF_Z]], 'refuel', 1, 0.04, 'refuelLine');
  valve(g, dt.getPointAt(0.5), dt.getTangentAt(0.5), 0.095, 'valve', 'defuelXfrValve');

  /* ===== centre-tank refuel valve (10QU): CWB rear spar RHS ===== */
  refuelValve(g, new THREE.CatmullRomCurve3([V(0.75, REF_Y, REF_Z), V(1.25, REF_Y, REF_Z)]), [1.0, REF_Y, REF_Z], 0.12, 'ctRefuelValve');
  const ctd = ctPt(1.08, 0.38, 0.55);
  pipe(g, [[1.0, REF_Y, REF_Z], [1.0, (REF_Y + ctd[1]) / 2, (REF_Z + ctd[2]) / 2], [ctd[0], ctd[1], ctd[2]]], 'refuel', 1, 0.03, 'refuelLine');
  diffuser(g, ctd[0], ctd[1], ctd[2], 1, 'refuelDiffuser');

  /* ===== centre-tank 1.5" vent line: middle of CT -> check valve 93QM (LH Rib 1) -> LH Rib 22 VST (PDF p. 26-29) ===== */
  const ctVent = pipe(g, [
    [0.0, CT.yTop - 0.18, ctZ(0.60)],
    [0.0, CT.yTop - 0.08, ctZ(0.55)],
    [-0.95, CT.yTop - 0.08, ctZ(0.55)],
    [-CT.xHalf, CT.yTop - 0.12, ctZ(0.55)],
    [-R2, WP(R2, 0.45, 0.72)[1], WP(R2, 0.45, 0.72)[2]],
    [-R10, WP(R10, 0.46, 0.70)[1], WP(R10, 0.46, 0.70)[2]],
    [-R15, WP(R15, 0.46, 0.68)[1], WP(R15, 0.46, 0.68)[2]],
    [-R22, WP(R22, 0.44, 0.62)[1], WP(R22, 0.44, 0.62)[2]],
  ], 'vent', 1, 0.032, 'ctVentLine');
  const cv93 = onCurve(ctVent, V(-CT.xHalf - 0.05, CT.yTop - 0.12, ctZ(0.55)));
  checkValve(g, cv93.p, cv93.tan, 0.048, 'ctVentCheckValve');                                                // check valve 93QM near LH Rib 1 (PDF p. 27, 29)

  /* ===== APU feed: tapped LEFT of crossfeed -> 7QC press. sw. -> APU pump (4QC/90M) -> APU LP valve (3QF/14QM) -> tail ===== */
  const apuS = 0.55;
  const apuP = [-0.46, CT.yBot + 0.245 * apuS, CT.zRear0 + 0.12];
  pipe(g, [[-0.46, GAL_Y, GAL_Z], [-0.46, GAL_Y - 0.08, (GAL_Z + apuP[2]) / 2], [-0.46, apuP[1] + 0.14, apuP[2]]], 'feed', 1, 0.035, 'feedLine');
  pump(g, apuP[0], apuP[1], apuP[2], 1, apuS, 0, 'pump', 'apuPump');
  // APU pump control pressure switch (7QC) on CWB rear spar upstream of 4QC (22 PSI auto-start, Figure 2 schematic)
  addWire(g, new THREE.CylinderGeometry(0.042, 0.042, 0.11, 10).rotateX(Math.PI / 2).translate(-0.28, GAL_Y - 0.10, CT.zRear0 - 0.05), 'sensor', 'apuPressSwitch');
  pipe(g, [[-0.46, GAL_Y - 0.08, (GAL_Z + apuP[2]) / 2], [-0.28, GAL_Y - 0.10, CT.zRear0 - 0.02]], 'feed', 1, 0.016, 'apuPressSwitch');
  const apuLpZ = CT.zRear0 - 0.11;
  const apu = pipe(g, [
    [-0.46, apuP[1] - 0.04, CT.zRear0], [-0.46, apuP[1] - 0.06, apuLpZ], [-0.30, apuP[1] - 0.18, CT.zRear0 - 0.55], [-0.12, -1.75, -1.8],
    [0, -1.78, -4.5], [0, -1.75, -8.0], [0, -1.62, -11.5], [0, -1.25, -13.6],
    [0, -0.60, -14.8], [0, 0.00, -15.7], [0, 0.26, -16.45],
  ], 'feed', 1, 0.04, 'feedLine');
  valveOn(g, apu, [-0.46, apuP[1] - 0.06, apuLpZ], 0.085, 'valve', 'apuLpValve');                           // APU LP fire shut-off valve (mounted on FR42 rear spar, PDF p. 96, 98)

  return g;
}
