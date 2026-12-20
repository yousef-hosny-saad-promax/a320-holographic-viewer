// Dark industrial hangar: concrete floor, aircraft platform with cyan edge strips, steel columns,
// emissive ceiling strips, BAY signage and the cyan scan-grid lattice.
import * as THREE from 'three';
import { DIM } from '../aircraft/dims.js';
import { canvasTex, floorAlbedo, floorRoughness, hazardTexture, wallTexture, signTexture } from './hangarTextures.js';

const FLOOR_Y = DIM.groundY - 0.35;

export function buildHangar() {
  const root = new THREE.Group();
  root.name = 'hangar';

  // floorGroup holds every opaque floor/platform element so Glass view can hide them completely
  const floorGroup = new THREE.Group();
  floorGroup.name = 'hangarFloor';
  root.add(floorGroup);

  // concrete floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({
      map: floorAlbedo(), roughnessMap: floorRoughness(), roughness: 1, metalness: 0.15,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  floor.receiveShadow = true;
  floorGroup.add(floor);

  // aircraft platform + glowing edge strips
  const plat = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.35, 56),
    new THREE.MeshStandardMaterial({ color: 0x23282f, metalness: 0.7, roughness: 0.5 }),
  );
  plat.position.set(0, DIM.groundY - 0.175, 0);
  plat.receiveShadow = true;
  floorGroup.add(plat);

  const edgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#00c8ff').multiplyScalar(1.6) });
  for (const [w, d, x, z] of [[34.4, 0.25, 0, 28], [34.4, 0.25, 0, -28], [0.25, 56.4, 17, 0], [0.25, 56.4, -17, 0]]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), edgeMat);
    e.position.set(x, DIM.groundY - 0.28, z);
    floorGroup.add(e);
  }

  // hazard-stripe corner brackets
  const hz = hazardTexture();
  const hmat = new THREE.MeshStandardMaterial({ map: hz, roughness: 0.6, metalness: 0.05 });
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), hmat);
    a.rotation.x = -Math.PI / 2;
    a.position.set(-sx * 22 + sx * 4.5, FLOOR_Y + 0.01, -sz * 33);
    floorGroup.add(a);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 9), hmat);
    b.rotation.x = -Math.PI / 2;
    b.position.set(-sx * 22, FLOOR_Y + 0.01, -sz * 33 + sz * 4.5);
    floorGroup.add(b);
  }

  // walls
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.85, metalness: 0.3, color: 0x9a8a7c });
  const W = 96, H = 34;
  for (const [x, z, ry] of [[0, -W / 2, 0], [0, W / 2, Math.PI], [-W / 2, 0, Math.PI / 2], [W / 2, 0, -Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
    w.position.set(x, FLOOR_Y + H / 2, z);
    w.rotation.y = ry;
    w.receiveShadow = true;
    root.add(w);
  }

  // BAY signage
  const signTex = signTexture();
  for (const [x, z, ry] of [[-30, -W / 2 + 0.2, 0], [34, -W / 2 + 0.2, 0]]) {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 6),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true, toneMapped: false, color: new THREE.Color(1.2, 1.2, 1.2) }),
    );
    s.position.set(x, FLOOR_Y + 14, z);
    s.rotation.y = ry;
    root.add(s);
  }

  // steel columns, bracing and roof trusses
  const steel = new THREE.MeshStandardMaterial({ color: 0xb04a1c, roughness: 0.65, metalness: 0.6 });
  const addBox = (w, h, d, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    root.add(m);
    return m;
  };
  for (const x of [-44, 44]) {
    for (let z = -32; z <= 32; z += 16) {
      addBox(1.1, H, 1.1, x, FLOOR_Y + H / 2, z);
      if (z < 32) addBox(0.35, 20, 0.35, x, FLOOR_Y + 12, z + 8, Math.atan2(16, 20));
    }
  }
  for (const z of [-32, -16, 0, 16, 32]) addBox(92, 1.2, 1.0, 0, FLOOR_Y + H - 3, z);
  for (const x of [-44, -22, 0, 22, 44]) addBox(1.0, 1.2, 88, x, FLOOR_Y + H - 1.5, 0);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.9 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = FLOOR_Y + H;
  root.add(ceil);

  // ceiling strips: emissive tubes only (no RectAreaLight cost)
  const lightY = FLOOR_Y + 22;
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(3.2) });
  const cyanMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#58e8ff').multiplyScalar(2.4) });
  for (const [x, z, w, d, cy] of [[0, -9, 28, 0.35, 0], [0, 9, 28, 0.35, 1], [-14, 0, 0.35, 18, 0], [14, 0, 0.35, 18, 1]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), cy ? cyanMat : stripMat);
    m.position.set(x, lightY, z);
    root.add(m);
  }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(31, 0.4, 21), new THREE.MeshStandardMaterial({ color: 0x1a1d22, metalness: 0.7, roughness: 0.55 }));
  frame.position.set(0, lightY + 0.4, 0);
  root.add(frame);

  // cyan scan-grid lattice (floor-plane grid separated into floorGroup so Glass view stays 100% transparent below)
  const floorPts = [];
  const pts = [];
  const gs = 7, ext = 42;
  for (let a = -ext; a <= ext; a += gs) {
    floorPts.push(a, FLOOR_Y + 0.02, -ext, a, FLOOR_Y + 0.02, ext, -ext, FLOOR_Y + 0.02, a, ext, FLOOR_Y + 0.02, a);
    pts.push(a, FLOOR_Y, -ext, a, FLOOR_Y + 22, -ext, -ext, FLOOR_Y, a, -ext, FLOOR_Y + 22, a);
    pts.push(a, FLOOR_Y + 22, -ext, a, FLOOR_Y + 22, ext, -ext, FLOOR_Y + 22, a, ext, FLOOR_Y + 22, a);
  }
  for (let y = 0; y <= 22; y += gs) {
    pts.push(-ext, FLOOR_Y + y, -ext, ext, FLOOR_Y + y, -ext, -ext, FLOOR_Y + y, -ext, -ext, FLOOR_Y + y, ext);
  }
  const latMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#1e90ff').multiplyScalar(1.2),
    transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  root.add(new THREE.LineSegments(gg, latMat));
  const fgg = new THREE.BufferGeometry();
  fgg.setAttribute('position', new THREE.Float32BufferAttribute(floorPts, 3));
  floorGroup.add(new THREE.LineSegments(fgg, latMat));

  root.userData.floor = floorGroup;
  root.userData.env = 'hangar';
  return root;
}
