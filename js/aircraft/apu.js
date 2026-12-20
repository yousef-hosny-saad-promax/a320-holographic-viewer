// Airbus A320 Auxiliary Power Unit (Honeywell GTCP 131-9A / APS 3200 architecture) for the glass view.
// Aligned cleanly along the real tail-cone centerline (pitched +0.23 rad tail-up so the exhaust tailpipe
// exits centered at the tail-cone tip with zero clipping). Every major sub-assembly has its own unique
// `userData.part`, cloned hoverable material, and registration in `pickables` so hovering or clicking
// highlights that exact sub-assembly and displays deep technical specs in the Info Panel.
import * as THREE from 'three';
import { reg, pickables } from '../core/registry.js';
import { blade, ringMatrices } from '../geometry/blade.js';
import { MACH } from './engineInternals.js';

const CORE_Y = 0.58;
const CORE_Z = -16.05;
const CORE_PITCH = 0.23; // +X rotation pitches -Z tail end upward along fusProfile centerline

/* ---------- per-part hover material cache (isolated from main engines) ---------- */
const apuMatCache = new Map();
const BASE_SPEC = {
  titanium: { color: 0xb9cfd8, emissive: 0x0b2530, ei: 0.35, metalness: 0.85, roughness: 0.30 },
  steel:    { color: 0xd8eef5, emissive: 0x0e2a38, ei: 0.40, metalness: 0.88, roughness: 0.25 },
  dark:     { color: 0x456070, emissive: 0x071822, ei: 0.30, metalness: 0.72, roughness: 0.42 },
  hot:      { color: 0xffa06a, emissive: 0x5c1a04, ei: 0.58, metalness: 0.78, roughness: 0.32 },
  fuel:     { color: 0xff6f45, emissive: 0x4a1408, ei: 0.52, metalness: 0.55, roughness: 0.38 },
  bleed:    { color: 0x7be0ff, emissive: 0x0b3c52, ei: 0.48, metalness: 0.70, roughness: 0.30 },
  elec:     { color: 0xffe484, emissive: 0x4d3404, ei: 0.50, metalness: 0.65, roughness: 0.34 },
  fire:     { color: 0xff5e78, emissive: 0x4a0818, ei: 0.58, metalness: 0.60, roughness: 0.32 },
  oil:      { color: 0x9bffb0, emissive: 0x0b3d1e, ei: 0.45, metalness: 0.65, roughness: 0.34 },
};

function apuMat(tone, part) {
  const key = `${tone}:${part}`;
  if (!apuMatCache.has(key)) {
    const s = BASE_SPEC[tone] ?? BASE_SPEC.steel;
    const base = MACH[tone];
    const m = new THREE.MeshStandardMaterial({
      color: s.color,
      emissive: s.emissive,
      emissiveIntensity: s.ei,
      metalness: s.metalness,
      roughness: s.roughness,
      side: base?.side ?? THREE.DoubleSide,
    });
    m.userData.part = part;
    m.userData.baseEmissive = s.emissive;
    m.userData.baseEI = s.ei;
    apuMatCache.set(key, m);
  }
  return apuMatCache.get(key);
}

export function setApuHighlight(part) {
  for (const m of apuMatCache.values()) {
    const hit = !!(part && m.userData.part === part);
    m.emissive.setHex(hit ? 0x00e5ff : m.userData.baseEmissive);
    m.emissiveIntensity = hit ? 1.85 : m.userData.baseEI;
  }
}

/* ---------- geometry helpers ---------- */
function latheZ(profile, segs, mat) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 0.001), z)),
    segs,
  );
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}

function cylZ(r1, r2, len, z, mat, segs = 20, open = false) {
  const g = new THREE.CylinderGeometry(r1, r2, len, segs, 1, open);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, z);
  return new THREE.Mesh(g, mat);
}

function torusZ(r, tube, z, mat, segs = 24) {
  const g = new THREE.TorusGeometry(r, tube, 6, segs);
  g.translate(0, 0, z);
  return new THREE.Mesh(g, mat);
}

function bladeRing(count, z, rIn, rOut, chordIn, chordOut, aIn, aOut, mat, thick = 0.018) {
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

function pipe(points, r, mat, radial = 6) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, points.length * 5), r, radial, false), mat);
}

export function buildAPU(root) {
  const g = new THREE.Group();
  g.name = 'apu';
  root.add(g);

  // World-space helper for fixed fuselage-mounted items (firewall, ECB, fire bottle, drain mast, feed join)
  const putWorld = (o, part) => {
    o.userData.part = part;
    reg('coreMach', o);
    pickables.push(o);
    g.add(o);
    return o;
  };

  // Rotated core group aligned accurately with the A320 tail-cone centerline
  const core = new THREE.Group();
  core.name = 'apuCore';
  core.position.set(0, CORE_Y, CORE_Z);
  core.rotation.x = CORE_PITCH;
  g.add(core);

  const put = (o, part) => {
    o.userData.part = part;
    reg('coreMach', o);
    pickables.push(o);
    core.add(o);
    return o;
  };

  /* ===== 1. Titanium Firewall Bulkhead (z = -15.56) ===== */
  // Separates unpressurized fire-proof APU compartment from the aft tailcone bay
  {
    const mFw = apuMat('titanium', 'apuFirewall');
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.18, 0.045, 28), mFw);
    fw.rotation.x = Math.PI / 2;
    fw.scale.set(1.0, 1.0, 1.02);
    fw.position.set(0, 0.48, -15.56);
    putWorld(fw, 'apuFirewall');
    const rim = torusZ(1.14, 0.032, -15.56, apuMat('dark', 'apuFirewall'), 28);
    rim.position.y = 0.48;
    putWorld(rim, 'apuFirewall');
  }

  /* ===== 2. Electronic Control Box (ECB) & Harness (fwd wall / RH side of bay) ===== */
  {
    const mEcb = apuMat('elec', 'apuEcb');
    const mDark = apuMat('dark', 'apuEcb');
    putWorld(box(0.24, 0.30, 0.14, -0.56, 0.62, -15.65, mEcb), 'apuEcb');
    putWorld(box(0.26, 0.05, 0.16, -0.56, 0.78, -15.65, mDark), 'apuEcb');
    putWorld(pipe([[-0.44, 0.58, -15.70], [-0.30, 0.52, -15.96], [-0.22, 0.46, -16.22]], 0.015, mEcb, 5), 'apuEcb');
    putWorld(pipe([[-0.44, 0.66, -15.70], [-0.32, 0.72, -16.05], [-0.20, 0.78, -16.36]], 0.013, mEcb, 5), 'apuEcb');
  }

  /* ===== 3. Fire Protection: Extinguisher Bottle & Dual Thermal Detector Loops ===== */
  {
    const mFire = apuMat('fire', 'apuFireBottle');
    const mSt = apuMat('steel', 'apuFireBottle');
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.48, 16), mFire);
    bottle.rotation.x = Math.PI / 2;
    bottle.position.set(0.56, 0.58, -15.86);
    putWorld(bottle, 'apuFireBottle');
    const cap1 = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mSt);
    cap1.rotation.x = Math.PI / 2;
    cap1.position.set(0.56, 0.58, -15.62);
    putWorld(cap1, 'apuFireBottle');
    const cap2 = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mSt);
    cap2.rotation.x = -Math.PI / 2;
    cap2.position.set(0.56, 0.58, -16.10);
    putWorld(cap2, 'apuFireBottle');
    // Discharge spray ring & dual fire detector loops around the core hot section
    put(torusZ(0.39, 0.014, -1.00, mFire, 24), 'apuFireBottle');
    put(torusZ(0.39, 0.011, -1.26, mFire, 24), 'apuFireBottle');
    putWorld(pipe([[0.56, 0.62, -16.10], [0.44, 0.72, -16.50], [0.34, 0.78, -16.95]], 0.014, mFire, 5), 'apuFireBottle');
  }

  /* ===== 4. Air Intake Plenum Duct & Motorized Intake Flap (upper RH tail-cone) ===== */
  {
    const mTi = apuMat('titanium', 'apuIntakeDuct');
    const mDk = apuMat('dark', 'apuIntakeDuct');
    // Curved intake plenum duct sweeping from upper fuselage skin down into load compressor inlet
    putWorld(pipe([[0.42, 1.48, -16.02], [0.36, 1.15, -16.06], [0.16, 0.80, -16.08], [0.0, 0.62, -16.08]], 0.20, mTi, 14), 'apuIntakeDuct');
    // Flush motorized air intake flap hinged open on the upper-right tail-cone skin
    const flap = box(0.46, 0.035, 0.52, 0.44, 1.56, -16.00, mDk);
    flap.rotation.z = -0.38;
    flap.rotation.x = -0.22;
    putWorld(flap, 'apuIntakeDuct');
    // Intake flap actuator rod
    putWorld(pipe([[0.36, 1.32, -15.86], [0.42, 1.50, -15.86]], 0.018, apuMat('steel', 'apuIntakeDuct'), 6), 'apuIntakeDuct');
    // Intake screen / plenum shroud at core front
    put(latheZ([[0.39, 0.06], [0.36, -0.05], [0.32, -0.18], [0.30, -0.24]], 24, mTi), 'apuIntakeDuct');
  }

  /* ===== 5. Load Compressor & 16 Variable Inlet Guide Vanes (IGVs) ===== */
  {
    const mLc = apuMat('steel', 'apuLoadCompressor');
    const mDk = apuMat('dark', 'apuLoadCompressor');
    // IGV actuator ring & 16 adjustable guide vanes
    put(torusZ(0.325, 0.020, -0.23, mDk, 24), 'apuLoadCompressor');
    put(bladeRing(16, -0.24, 0.09, 0.29, 0.048, 0.042, 32, 18, mLc, 0.014), 'apuLoadCompressor');
    // Single-stage centrifugal load compressor impeller + volute scroll
    put(latheZ([[0.30, -0.24], [0.37, -0.34], [0.38, -0.46], [0.31, -0.56]], 26, mLc), 'apuLoadCompressor');
    put(bladeRing(20, -0.40, 0.09, 0.31, 0.062, 0.050, 52, 38, mLc, 0.018), 'apuLoadCompressor');
    // Fuel-operated IGV actuator cylinder on top of scroll
    put(cylZ(0.036, 0.036, 0.18, -0.26, mDk, 10), 'apuLoadCompressor').position.set(0.24, 0.29, 0);
  }

  /* ===== 6. Bleed Air Duct, Load Control Valve (LCV) & Surge Valve ===== */
  {
    const mBl = apuMat('bleed', 'apuBleedValve');
    const mV  = apuMat('elec', 'apuBleedValve');
    // Bleed scroll exit -> LCV body -> insulated forward bleed manifold along upper LH spine
    putWorld(pipe([[-0.28, 0.80, -16.40], [-0.42, 1.02, -16.26], [-0.44, 1.18, -15.88], [-0.40, 1.24, -15.32]], 0.072, mBl, 12), 'apuBleedValve');
    // Load Control Valve (LCV) spherical body + torque motor housing
    const lcv = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), mV);
    lcv.position.set(-0.42, 1.06, -16.18);
    putWorld(lcv, 'apuBleedValve');
    putWorld(box(0.11, 0.11, 0.12, -0.55, 1.08, -16.18, apuMat('dark', 'apuBleedValve')), 'apuBleedValve');
    // Surge control valve branch venting excess flow into exhaust
    put(pipe([[-0.30, 0.16, -0.42], [-0.40, 0.22, -0.92], [-0.28, 0.18, -1.62]], 0.034, mBl, 8), 'apuBleedValve');
    put(box(0.075, 0.075, 0.085, -0.39, 0.22, -0.78, mV), 'apuBleedValve');
  }

  /* ===== 7. Engine Centrifugal Compressor & Diffuser ===== */
  {
    const mC = apuMat('titanium', 'apuCompressor');
    const mS = apuMat('steel', 'apuCompressor');
    put(latheZ([[0.31, -0.56], [0.35, -0.64], [0.36, -0.82], [0.31, -0.90]], 26, mC), 'apuCompressor');
    put(bladeRing(24, -0.68, 0.085, 0.29, 0.055, 0.044, 48, 36, mS, 0.016), 'apuCompressor');
    put(bladeRing(26, -0.82, 0.085, 0.30, 0.046, 0.038, 42, 30, mC, 0.014), 'apuCompressor');
    put(cylZ(0.075, 0.075, 0.42, -0.72, apuMat('dark', 'apuCompressor'), 14), 'apuCompressor'); // central hub
  }

  /* ===== 8. Reverse-Flow Annular Combustor, 10 Fuel Nozzles & Igniters ===== */
  {
    const mHot = apuMat('hot', 'apuCombustor');
    const mFu  = apuMat('fuel', 'apuCombustor');
    const mSt  = apuMat('steel', 'apuCombustor');
    // Annular reverse-flow combustor plenum casing
    put(latheZ([[0.31, -0.90], [0.37, -0.98], [0.37, -1.24], [0.30, -1.34]], 24, mHot), 'apuCombustor');
    // External fuel manifold ring supplying 10 dual-orifice fuel nozzles
    put(torusZ(0.39, 0.016, -1.04, mFu, 24), 'apuCombustor');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.095, 8), mSt);
      n.position.set(Math.sin(a) * 0.355, Math.cos(a) * 0.355, -1.04);
      n.rotation.z = -a;
      put(n, 'apuCombustor');
    }
    // Dual high-energy igniter plugs (bottom/side offset)
    for (const ang of [Math.PI * 0.65, -Math.PI * 0.65]) {
      const ig = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.13, 8), apuMat('elec', 'apuCombustor'));
      ig.position.set(Math.sin(ang) * 0.38, Math.cos(ang) * 0.38, -1.16);
      ig.rotation.z = -ang;
      put(ig, 'apuCombustor');
    }
  }

  /* ===== 9. Two-Stage Axial Turbine & Common Rotor Shaft ===== */
  {
    const mHot = apuMat('hot', 'apuTurbine');
    const mSt  = apuMat('steel', 'apuTurbine');
    const mDk  = apuMat('dark', 'apuTurbine');
    // Stage 1 turbine rotor + nozzle guide vanes + Stage 2 turbine rotor
    put(bladeRing(28, -1.39, 0.09, 0.27, 0.052, 0.044, 42, 32, mHot, 0.016), 'apuTurbine');
    put(cylZ(0.285, 0.285, 0.045, -1.46, mDk, 24, true), 'apuTurbine');
    put(bladeRing(30, -1.55, 0.09, 0.275, 0.052, 0.046, 38, 28, mHot, 0.016), 'apuTurbine');
    // Outer turbine containment shroud ring
    put(latheZ([[0.30, -1.34], [0.295, -1.46], [0.285, -1.62]], 24, mSt), 'apuTurbine');
    // Main high-speed single rotor shaft (48,000–49,300 RPM)
    put(cylZ(0.048, 0.048, 1.56, -0.84, mSt, 12), 'apuTurbine');
  }

  /* ===== 10. Exhaust Diffuser, Center Bullet Cone & Tailpipe ===== */
  {
    const mEx = apuMat('hot', 'apuExhaust');
    const mTi = apuMat('titanium', 'apuExhaust');
    // Tapered acoustic exhaust duct exiting centered inside tail-cone tip (zLocal = -2.68 -> zWorld = -18.67, yWorld = 1.19)
    put(latheZ([[0.285, -1.62], [0.265, -1.90], [0.225, -2.20], [0.165, -2.48], [0.115, -2.68]], 24, mEx), 'apuExhaust');
    // Inner exhaust center bullet fairing cone
    put(latheZ([[0.105, -1.60], [0.095, -1.85], [0.068, -2.18], [0.025, -2.46], [0.002, -2.56]], 16, mTi), 'apuExhaust');
    // Flanged exhaust tailpipe lip ring
    put(torusZ(0.118, 0.014, -2.67, mTi, 22), 'apuExhaust');
  }

  /* ===== 11. Accessory Drive Gearbox (AGB) ===== */
  {
    const mDk = apuMat('dark', 'apuGearbox');
    const mTi = apuMat('titanium', 'apuGearbox');
    put(box(0.32, 0.22, 0.42, 0, -0.36, -0.44, mDk), 'apuGearbox');
    put(box(0.36, 0.045, 0.34, 0, -0.25, -0.44, mTi), 'apuGearbox'); // bevel drive neck
    put(cylZ(0.065, 0.065, 0.24, -0.42, mTi, 12), 'apuGearbox').position.set(0, -0.26, 0);
  }

  /* ===== 12. Electric Starter-Generator (90 kVA, 115V/400Hz) ===== */
  {
    const mSg = apuMat('elec', 'apuStarterGen');
    const mDk = apuMat('dark', 'apuStarterGen');
    const sgBody = cylZ(0.11, 0.105, 0.34, 0, mSg, 16);
    sgBody.position.set(0, -0.36, -0.08);
    put(sgBody, 'apuStarterGen');
    const sgCap = cylZ(0.115, 0.085, 0.07, 0, mDk, 14);
    sgCap.position.set(0, -0.36, 0.12);
    put(sgCap, 'apuStarterGen');
    // 3-phase power feeder cable harness heading forward toward firewall
    putWorld(pipe([[0.08, 0.22, -15.98], [0.22, 0.20, -15.72], [0.30, 0.26, -15.56]], 0.018, mSg, 6), 'apuStarterGen');
  }

  /* ===== 13. Fuel Control Unit (FCU) — connects directly to fuelSystem.js feed line [0, 0.26, -16.45] ===== */
  {
    const mFu = apuMat('fuel', 'apuFcu');
    const mSt = apuMat('steel', 'apuFcu');
    // Mounted on RH/bottom of AGB matching incoming red feed pipe endpoint [0, 0.26, -16.45]
    putWorld(box(0.16, 0.16, 0.20, 0.0, 0.24, -16.52, mFu), 'apuFcu');
    // FCU inlet low-pressure switch (5030QM, 15.8 / 17.25 PSI) right at pipe join
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10), mSt);
    sw.rotation.x = Math.PI / 2;
    sw.position.set(0.0, 0.26, -16.42);
    putWorld(sw, 'apuFcu');
    // Fuel feed lines from FCU up into combustor manifold ring
    put(pipe([[0.08, -0.34, -0.52], [0.26, -0.26, -0.78], [0.36, -0.14, -1.04]], 0.015, mFu, 6), 'apuFcu');
    put(pipe([[-0.08, -0.34, -0.52], [-0.26, -0.26, -0.78], [-0.36, -0.14, -1.04]], 0.015, mFu, 6), 'apuFcu');
  }

  /* ===== 14. Oil Sump, Oil Cooler & Lubrication Lines ===== */
  {
    const mOil = apuMat('oil', 'apuOilSystem');
    const mTi  = apuMat('titanium', 'apuOilSystem');
    // Oil cooler radiator block on RH side of gearbox
    put(box(0.15, 0.16, 0.24, 0.26, -0.30, -0.58, mOil), 'apuOilSystem');
    // Oil sump sight-glass / filler tank on LH side
    put(box(0.12, 0.18, 0.22, -0.24, -0.34, -0.52, mTi), 'apuOilSystem');
    put(pipe([[0.15, -0.34, -0.46], [0.26, -0.30, -0.46]], 0.016, mOil, 6), 'apuOilSystem');
    put(pipe([[-0.15, -0.34, -0.46], [-0.24, -0.34, -0.46]], 0.016, mOil, 6), 'apuOilSystem');
  }

  /* ===== 15. Forged Titanium Mounting Struts & Isolators ===== */
  {
    const mMt = apuMat('titanium', 'apuMounts');
    // Forward upper struts into tail-cone frames
    putWorld(pipe([[0.28, 0.72, -16.22], [0.58, 0.94, -16.18], [0.78, 1.12, -16.16]], 0.026, mMt, 6), 'apuMounts');
    putWorld(pipe([[-0.28, 0.72, -16.22], [-0.58, 0.94, -16.18], [-0.78, 1.12, -16.16]], 0.026, mMt, 6), 'apuMounts');
    // Aft diagonal suspension struts
    putWorld(pipe([[0.24, 0.72, -17.04], [0.46, 0.96, -17.04], [0.58, 1.16, -17.04]], 0.024, mMt, 6), 'apuMounts');
    putWorld(pipe([[-0.24, 0.72, -17.04], [-0.46, 0.96, -17.04], [-0.58, 1.16, -17.04]], 0.024, mMt, 6), 'apuMounts');
    // Lower steady strut
    putWorld(pipe([[0.14, 0.24, -16.70], [0.26, 0.04, -16.58], [0.30, -0.18, -16.46]], 0.020, mMt, 6), 'apuMounts');
  }

  /* ===== 16. Lower Tail-Cone Drain Mast ===== */
  {
    const mDm = apuMat('dark', 'apuDrainMast');
    const mast = box(0.055, 0.24, 0.14, 0.0, -0.44, -16.18, mDm);
    mast.rotation.x = 0.28;
    putWorld(mast, 'apuDrainMast');
    // Internal drain tubes feeding down from AGB / FCU seals
    putWorld(pipe([[0.0, 0.14, -16.46], [0.0, -0.12, -16.34], [0.0, -0.34, -16.20]], 0.014, mDm, 5), 'apuDrainMast');
  }

  return g;
}
