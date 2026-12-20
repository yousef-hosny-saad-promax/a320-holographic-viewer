// CFM56-5B style turbofan: nacelle lathe, instanced fan blades, spinner, compressor/turbine stages,
// core cowl, exhaust plug and the heat core. Built inside a THREE.LOD (full / simplified).
import * as THREE from 'three';
import { reg } from '../core/registry.js';
import { DIM } from './dims.js';
import { addSkin, addLines } from './skin.js';
import { loft } from '../geometry/loft.js';
import { gridLines } from '../geometry/gridLines.js';
import { circlePoints, mergeLines } from '../geometry/shapes.js';
import { blade, ringMatrices } from '../geometry/blade.js';
import { buildEngineInternals } from './engineInternals.js';
import { heatMaterial } from '../materials/heatMaterial.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FAN_BLADES = 36;

function lathe(pts, segs, smooth = 60) {
  const v2 = pts.map(([r, z]) => new THREE.Vector2(r, z));
  const sp = smooth > 0 ? new THREE.SplineCurve(v2).getPoints(smooth) : v2;
  const g = new THREE.LatheGeometry(sp.map((p) => new THREE.Vector2(Math.max(p.x, 0.0001), p.y)), segs);
  g.rotateX(Math.PI / 2);
  g.userData.grid = { rows: segs + 1, cols: sp.length };
  return g;
}

export function buildEngine(partGroup, side, { q, turbineMat }) {
  const lod = new THREE.LOD();
  lod.position.set(side * DIM.engineX, DIM.engineY, DIM.engineZ);
  partGroup.add(lod);
  const hi = new THREE.Group();
  const lo = new THREE.Group();
  lod.addLevel(hi, 0);
  lod.addLevel(lo, 90);

  const nacelleMat = new THREE.MeshStandardMaterial({
    color: 0xc9ced6, metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x20242a, metalness: 0.9, roughness: 0.45, side: THREE.DoubleSide });
  const titanium = turbineMat || new THREE.MeshStandardMaterial({ color: 0x8c8f96, metalness: 0.95, roughness: 0.3, side: THREE.DoubleSide });

  const segsHi = q.lathe * 2;
  const segsLo = q.lathe;

  const nacProfile = [[0.70, -1.5], [0.74, -0.4], [0.80, 0.6], [0.82, 1.4], [0.83, 1.9], [0.88, 2.2], [0.96, 2.15], [1.0, 1.7], [1.02, 0.9], [1.0, 0], [0.93, -0.8], [0.80, -1.45]];
  for (const [grp, segs, smooth] of [[hi, segsHi, 60], [lo, segsLo, 24]]) {
    const nac = lathe(nacProfile, segs, smooth);
    const step = Math.max(1, Math.round(nac.userData.grid.cols / 22));
    const lines = gridLines(nac, Math.max(1, Math.round(segs / 10)), step, false);
    addSkin(grp, nac, { part: 'engine', real: nacelleMat, glass: true, lines, tier: 'core', fillEdge: 0.35 });

    const core = lathe([[0.18, 0.6], [0.38, 0.4], [0.47, -0.2], [0.47, -1.2], [0.42, -2.1], [0.34, -2.7], [0.2, -3.1], [0.04, -3.3]], Math.round(segs * 0.7), 32);
    addSkin(grp, core, { part: 'engine', real: dark, lines: gridLines(core, 0, 4, false), tier: 'glow', fillEdge: 0.6 });
  }

  // spinner
  const spinner = lathe([[0.0, 1.95], [0.09, 1.9], [0.17, 1.72], [0.23, 1.48], [0.25, 1.3], [0.25, 1.1]], 24, 24);
  addSkin(hi, spinner, { part: 'engine', real: titanium, lines: gridLines(spinner, 5, 0, false), fillEdge: 0.8 });

  // fan blades
  const fanGeo = blade(0.24, 0.80, 0.15, 0.24, 58, 28, 0.045);
  addSkin(hi, fanGeo, {
    part: 'engine',
    real: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.95, roughness: 0.3, side: THREE.DoubleSide }),
    matrices: ringMatrices(FAN_BLADES, 1.3),
    fillEdge: 1.0,
  });
  addLines(hi, mergeLines(
    circlePoints(0, 0, 1.3, 0.81, 48, 'z'),
    circlePoints(0, 0, 1.3, 0.25, 24, 'z'),
    circlePoints(0, 0, 0.9, 0.8, 48, 'z'),
  ), 'engine', 'holo', 'core');

  // compressor + turbine stages
  const stages = [
    { z: 0.95, r0: 0.18, r1: 0.52, n: 44 }, { z: 0.65, r0: 0.2, r1: 0.48, n: 48 },
    { z: 0.35, r0: 0.22, r1: 0.44, n: 52 }, { z: 0.05, r0: 0.23, r1: 0.41, n: 56 },
    { z: -0.25, r0: 0.24, r1: 0.38, n: 60 }, { z: -1.4, r0: 0.2, r1: 0.42, n: 64 },
    { z: -1.85, r0: 0.18, r1: 0.4, n: 60 }, { z: -2.3, r0: 0.14, r1: 0.35, n: 54 },
  ];
  const stageLines = [new Float32Array([0, 0, 1.3, 0, 0, -3.3])];
  stages.forEach((s, i) => {
    const bg = blade(s.r0, s.r1, 0.09, 0.07, 50, 35, 0.05, 3, 8);
    addSkin(hi, bg, { part: 'engine', real: null, holoCat: 'coreWire', matrices: ringMatrices(s.n, s.z), fillEdge: 1.0, tint: i < 5 ? undefined : '#ffb38a' });
    stageLines.push(circlePoints(0, 0, s.z, s.r0, 20, 'z'), circlePoints(0, 0, s.z, s.r1, 28, 'z'));
  });
  addLines(hi, mergeLines(...stageLines), 'engine', 'coreWire', 'glow');
  addLines(hi, mergeLines(...[0.2, -0.5, -1.0, -1.4].map((z) => circlePoints(0, 0, z, 0.76, 32, 'z'))), 'engine', 'coreWire', 'deep');

  // detailed solid machinery: fan, compressor, combustor, turbines, gearbox and mounts
  buildEngineInternals(hi);

  // heat core
  const heatGeo = lathe([[0.1, 0.9], [0.4, 0.6], [0.44, -0.2], [0.44, -1.2], [0.4, -2.0], [0.32, -2.7], [0.16, -3.2], [0.02, -3.5]], 32, 32);
  const heat = new THREE.Mesh(heatGeo, heatMaterial());
  heat.renderOrder = 4;
  heat.frustumCulled = false;
  reg('coreHeat', heat);
  hi.add(heat);

  const spriteTex = heatSpriteTexture();
  for (const [z, s] of [[-0.5, 1.6], [-1.5, 1.9], [-2.5, 1.5], [-3.6, 1.1]]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: spriteTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75,
    }));
    sp.position.set(0, 0, z);
    sp.scale.setScalar(s);
    sp.userData.pulse = Math.random() * 6;
    reg('coreHeat', sp);
    hi.add(sp);
  }
}

function heatSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, 'rgba(255,200,90,0.95)');
  gr.addColorStop(0.35, 'rgba(255,80,20,0.5)');
  gr.addColorStop(1, 'rgba(255,20,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 96, 96);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
