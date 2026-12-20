// Studio environment: glossy black floor, nothing else — the aircraft is lit by the studio IBL.
import * as THREE from 'three';
import { DIM } from '../aircraft/dims.js';

export function buildStudio() {
  const g = new THREE.Group();
  g.name = 'studio';
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(120, 40),
    new THREE.MeshStandardMaterial({ color: 0x030507, metalness: 0.85, roughness: 0.28 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = DIM.groundY - 0.35;
  floor.receiveShadow = true;
  g.add(floor);
  g.userData.floor = floor;
  g.userData.env = 'studio';
  return g;
}
