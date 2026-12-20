// Assembles the complete procedural A320 from the per-feature builders.
import * as THREE from 'three';
import { partGroups, clearRegistry } from '../core/registry.js';
import { makeFuselageLivery } from '../livery/fuselage.js';
import { makeFinLivery } from '../livery/fin.js';
import { PALETTE } from '../livery/palette.js';
import { buildFuselage } from './fuselage.js';
import { buildWingPart } from './wing.js';
import { buildFinPart } from './fin.js';
import { buildHStabPart } from './hStab.js';
import { buildPylonPart } from './pylon.js';
import { buildGearPart } from './landingGear.js';
import { buildEngine } from './engine.js';
import { buildInternals } from './internals.js';
import { buildCabin } from './cabin.js';
import { buildAPU } from './apu.js';
import { buildFuelSystem } from './fuelSystem.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Standard-material palette: cheaper than physical materials, same read on a metallic airframe. */
function makeMaterials(q) {
  const fusTex = makeFuselageLivery(q.liveryW, q.liveryH);
  const paint = new THREE.MeshStandardMaterial({
    map: fusTex, color: 0xffffff, metalness: 0.55, roughness: 0.3,
  });
  const finPaint = new THREE.MeshStandardMaterial({
    map: makeFinLivery(Math.round(q.liveryW / 2)), metalness: 0.4, roughness: 0.34, side: THREE.DoubleSide,
  });
  const wingPaint = new THREE.MeshStandardMaterial({
    color: 0xc5ccd6, metalness: 0.5, roughness: 0.36, side: THREE.DoubleSide,
  });
  const navyPaint = new THREE.MeshStandardMaterial({
    color: PALETTE.navy, metalness: 0.4, roughness: 0.34, side: THREE.DoubleSide,
  });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.85, roughness: 0.45 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x0b111a, metalness: 0.3, roughness: 0.08,
    transparent: true, opacity: 0.9, side: THREE.DoubleSide,
  });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.9 });
  const turbine = new THREE.MeshStandardMaterial({ color: 0x8c8f96, metalness: 0.9, roughness: 0.32, side: THREE.DoubleSide });
  return { paint, finPaint, wingPaint, navyPaint, darkMetal, glass, tyre, turbine };
}

export function buildAircraft(q) {
  clearRegistry();
  const root = new THREE.Group();
  root.name = 'A320';
  const parts = new Map();

  const part = (name, explode) => {
    const g = new THREE.Group();
    g.name = name;
    g.userData.explode = explode;
    root.add(g);
    parts.set(name, g);
    partGroups.set(name, g);
    return g;
  };

  const m = makeMaterials(q);

  // fuselage
  const fus = part('fuselage', V(0, 0, 0));
  buildFuselage(fus, { paint: m.paint, glass: m.glass, q });

  // wings + sharklets
  for (const s of [1, -1]) {
    const g = part(s > 0 ? 'wingR' : 'wingL', V(s * 6, 0, 0));
    buildWingPart(g, s, { wingPaint: m.wingPaint, q });
  }

  // vertical tail
  const fin = part('verticalTail', V(0, 4, -2));
  buildFinPart(fin, { finPaint: m.finPaint, q });

  // horizontal stabilisers
  for (const s of [1, -1]) {
    const g = part(s > 0 ? 'hStabR' : 'hStabL', V(s * 3, 1, -4));
    buildHStabPart(g, s, { navyPaint: m.navyPaint, q });
  }

  // engines + pylons
  for (const s of [1, -1]) {
    const g = part(s > 0 ? 'engineR' : 'engineL', V(s * 4, -3, 2));
    buildEngine(g, s, { q, turbineMat: m.turbine });
    buildPylonPart(g, s, { darkMetal: m.darkMetal, q });
  }

  // landing gear
  const gear = [
    ['noseGear', 0, 13.9, 0.5],
    ['mainGearR', 3.8, 1.3, 0.58],
    ['mainGearL', -3.8, 1.3, 0.58],
  ];
  for (const [name, x, z, wr] of gear) {
    const g = part(name, V(Math.sign(x || 1) * 1.5, -4, 0));
    buildGearPart(g, name, x, z, wr, { tyre: m.tyre, darkMetal: m.darkMetal });
  }

  // internals + cabin
  buildInternals(root, q);
  buildAPU(root);
  buildFuelSystem(root);
  buildCabin(root);

  root.updateMatrixWorld(true);

  return {
    root,
    parts,
    glass: [m.glass],
    setLivery(qq) {
      m.paint.map?.dispose();
      m.paint.map = makeFuselageLivery(qq.liveryW, qq.liveryH);
      m.paint.needsUpdate = true;
      m.finPaint.map?.dispose();
      m.finPaint.map = makeFinLivery(Math.round(qq.liveryW / 2));
      m.finPaint.needsUpdate = true;
    },
  };
}
