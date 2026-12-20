// Solid turbofan internals for the glass view: fan, booster, HP compressor, annular combustor,
// HP/LP turbines, shafts, accessory gearbox and mounts. Registered as "coreMach" so the glass
// mode can show real machinery inside the transparent nacelle instead of an empty shell.
import * as THREE from 'three';
import { reg } from '../core/registry.js';
import { blade, ringMatrices } from '../geometry/blade.js';
import { fuelFlowMaterial } from '../materials/fuelFlow.js';

export const MACH = {
  // Low metalness on purpose: the hangar env map is dim, so a fully metallic PBR surface
  // reads as near-black. Keeping some diffuse lets the hangar lights model the machinery.
  steel: new THREE.MeshStandardMaterial({ color: 0xd2d8e0, metalness: 0.55, roughness: 0.38 }),
  titanium: new THREE.MeshStandardMaterial({ color: 0xa8b0ba, metalness: 0.5, roughness: 0.45 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x4b525b, metalness: 0.5, roughness: 0.55 }),
  hot: new THREE.MeshStandardMaterial({
    color: 0x9c7357, metalness: 0.5, roughness: 0.48, emissive: 0x3a1200, emissiveIntensity: 0.9,
  }),
  fuel: new THREE.MeshStandardMaterial({ color: 0xd0a24a, metalness: 0.45, roughness: 0.45 }),
};

/** Lathe a [radius, z] profile around the z axis. Optional phi arc for cutaway openings. */
function latheZ(profile, segs, mat, phiStart = 0, phiLength = Math.PI * 2) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 0.001), z)), segs, phiStart, phiLength,
  );
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}

// Cutaway window: the core casing is opened on the outboard-up side so the combustor,
// its nozzle stems and the fuel manifold are visible from the engine camera pass.
// In lathe space phi 90deg points to +x after the rotateX, so the wedge is centred there.
const CUT_GAP = THREE.MathUtils.degToRad(104);
const CUT_START = Math.PI / 2 + CUT_GAP / 2;
const CUT_LEN = Math.PI * 2 - CUT_GAP;

/** Solid or open cylinder along z. */
function tubeZ(r, len, z, mat, segs = 28, open = false) {
  const g = new THREE.CylinderGeometry(r, r, len, segs, 1, open);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, z);
  return new THREE.Mesh(g, mat);
}

/** Instanced blade ring at one stage. */
function bladeRing(count, z, rIn, rOut, chordIn, chordOut, staggerIn, staggerOut, mat, thick = 0.035) {
  const geo = blade(rIn, rOut, chordIn, chordOut, staggerIn, staggerOut, thick, 3, 6);
  const im = new THREE.InstancedMesh(geo, mat, count);
  ringMatrices(count, z).forEach((m, i) => im.setMatrixAt(i, m));
  im.instanceMatrix.needsUpdate = true;
  im.frustumCulled = false;
  return im;
}

function pipe(points, r, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 5, r, 6, false), mat);
}

function box(w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

export function buildEngineInternals(parent) {
  const g = new THREE.Group();
  g.name = 'engine-core';
  parent.add(g);
  const put = (o) => { o.userData.part = 'engine'; reg('coreMach', o); g.add(o); return o; };

  // Solid fuel plumbing plus an additive flow overlay so the lines read as carrying fuel.
  const putFuel = (mesh, kind = 'line') => {
    put(mesh);
    const o = new THREE.Mesh(mesh.geometry, fuelFlowMaterial(kind));
    o.position.copy(mesh.position);
    o.rotation.copy(mesh.rotation);
    o.scale.copy(mesh.scale).multiplyScalar(1.07);
    o.renderOrder = 6;
    put(o);
    return mesh;
  };

  // ---- fan ----
  put(latheZ([[0.001, 2.04], [0.10, 1.97], [0.18, 1.79], [0.24, 1.53], [0.265, 1.30]], 24, MACH.titanium));
  put(tubeZ(0.27, 0.36, 1.26, MACH.steel, 28));
  put(tubeZ(0.82, 0.03, 1.28, MACH.titanium, 40, true)); // fan containment ring
  const fan = bladeRing(36, 1.30, 0.26, 0.80, 0.16, 0.26, 58, 26, MACH.titanium, 0.05);
  fan.name = 'fan-blades';
  put(fan);

  // ---- LP booster (3 stages) ----
  [0.96, 0.80, 0.64].forEach((z, i) => {
    put(bladeRing(30, z, 0.25, 0.455 - i * 0.006, 0.09, 0.08, 52, 40, MACH.steel, 0.03));
    put(tubeZ(0.46 - i * 0.006, 0.05, z - 0.065, MACH.dark, 26, true)); // stator sleeve
  });

  // ---- HP compressor (9 stages, radius falls aft) ----
  for (let i = 0; i < 9; i++) {
    const z = 0.38 - i * 0.112;
    const rOut = 0.42 - i * 0.0135;
    put(bladeRing(26, z, 0.205 + i * 0.004, rOut, 0.075, 0.062, 48, 38, MACH.steel, 0.026));
    put(tubeZ(rOut + 0.008, 0.04, z - 0.05, MACH.dark, 24, true));
  }
  put(latheZ([[0.30, 0.44], [0.44, 0.40], [0.44, -0.60], [0.30, -0.64]], 26, MACH.titanium, CUT_START, CUT_LEN)); // compressor case, cut away outboard

  // ---- annular combustor ----
  put(latheZ([[0.36, -0.64], [0.44, -0.72], [0.45, -1.02], [0.37, -1.14]], 28, MACH.hot, CUT_START, CUT_LEN)); // combustor case, cut away
  put(latheZ([[0.20, -0.64], [0.26, -0.74], [0.26, -1.02], [0.20, -1.12]], 26, MACH.hot));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const n = tubeZ(0.028, 0.11, 0, MACH.steel, 8);
    n.rotation.x = 0;
    n.position.set(Math.sin(a) * 0.40, Math.cos(a) * 0.40, -0.68);
    n.rotation.z = -a;
    n.rotation.x = Math.PI / 2;
    put(n);
  }
  put(box(0.10, 0.06, 0.12, 0.30, 0.30, -0.70, MACH.dark)); // igniter boss
  put(box(0.10, 0.06, 0.12, -0.30, 0.30, -0.70, MACH.dark));

  // ---- fuel manifold: ring around the case with a branch to every nozzle ----
  const manZ = -0.66;
  const manR = 0.485;
  putFuel(new THREE.Mesh(new THREE.TorusGeometry(manR, 0.023, 10, 48), MACH.fuel), 'ring');
  const branch = new THREE.CylinderGeometry(0.016, 0.016, 0.105, 7);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const b = new THREE.Mesh(branch, MACH.fuel);
    b.position.set(Math.sin(a) * 0.442, Math.cos(a) * 0.442, manZ);
    b.rotation.z = Math.PI + a;
    putFuel(b, 'branch');
  }
  // supply line from the fuel pump up to the manifold
  putFuel(pipe([[0.075, -0.40, -0.58], [0.30, -0.30, -0.60], [0.46, -0.12, -0.63], [0.48, 0.02, -0.655]], 0.021, MACH.fuel));
  putFuel(pipe([[-0.075, -0.40, -0.60], [-0.28, -0.24, -0.64], [-0.44, -0.10, -0.66], [-0.47, 0.03, -0.66]], 0.019, MACH.fuel));
  // manifold support clamps onto the case
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.075, 6), MACH.titanium);
    cl.position.set(Math.sin(a) * 0.475, Math.cos(a) * 0.475, manZ);
    cl.rotation.z = Math.PI + a;
    put(cl);
  }

  // ---- HP turbine (2 stages) + LP turbine (4 stages) ----
  put(tubeZ(0.37, 0.05, -1.16, MACH.hot, 28, true)); // NGV ring
  [0, 1].forEach((i) => {
    const z = -1.22 - i * 0.20;
    put(bladeRing(34, z, 0.19, 0.355 - i * 0.005, 0.08, 0.07, 44, 34, MACH.hot, 0.032));
    put(tubeZ(0.36 - i * 0.005, 0.045, z - 0.10, MACH.dark, 26, true));
  });
  [0, 1, 2, 3].forEach((i) => {
    const z = -1.66 - i * 0.22;
    put(bladeRing(38, z, 0.19, 0.385 + i * 0.012, 0.085, 0.078, 42, 32, MACH.hot, 0.03));
    put(tubeZ(0.39 + i * 0.012, 0.045, z - 0.11, MACH.dark, 26, true));
  });
  put(latheZ([[0.38, -1.20], [0.44, -1.35], [0.45, -2.35], [0.30, -2.55]], 28, MACH.titanium)); // turbine case

  // ---- exhaust ----
  put(latheZ([[0.28, -2.52], [0.22, -2.90], [0.14, -3.20], [0.06, -3.42], [0.001, -3.55]], 24, MACH.hot));

  // ---- shafts ----
  put(tubeZ(0.062, 4.05, -1.05, MACH.steel, 14));
  put(tubeZ(0.115, 1.75, -0.55, MACH.titanium, 16, true));
  put(latheZ([[0.12, 0.30], [0.20, 0.22], [0.22, 0.10]], 20, MACH.steel)); // HP spool front cone

  // ---- accessory gearbox, pumps and plumbing ----
  put(box(0.34, 0.24, 0.44, 0, -0.42, -0.34, MACH.dark));
  put(tubeZ(0.115, 0.30, -0.06, MACH.steel, 16)); // starter/generator
  put(tubeZ(0.075, 0.20, -0.62, MACH.titanium, 12)); // fuel pump
  putFuel(pipe([[0.10, -0.36, -0.52], [0.16, -0.30, -0.66], [0.22, -0.12, -0.70], [0.28, 0.18, -0.72]], 0.022, MACH.fuel));
  putFuel(pipe([[-0.10, -0.36, -0.52], [-0.18, -0.26, -0.64], [-0.24, -0.10, -0.70], [-0.30, 0.18, -0.72]], 0.022, MACH.fuel));
  put(pipe([[0.08, -0.44, -0.10], [0.20, -0.36, -0.24], [0.26, -0.20, -0.44]], 0.018, MACH.steel));
  put(tubeZ(0.05, 0.26, -0.84, MACH.steel, 12)); // oil scavenge line

  // ---- mounts to the pylon ----
  put(box(0.07, 0.30, 0.16, 0.16, 0.44, -0.30, MACH.titanium));
  put(box(0.07, 0.30, 0.16, -0.16, 0.44, -0.30, MACH.titanium));
  put(box(0.30, 0.06, 0.18, 0, 0.48, 0.26, MACH.titanium));
  put(tubeZ(0.47, 0.06, -1.90, MACH.titanium, 28, true)); // aft mount ring

  return g;
}
