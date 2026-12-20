// Optional GLB import: replaces nothing, just adds the model next to the procedural aircraft.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { reg, pickables } from '../core/registry.js';

const loader = new GLTFLoader();

export function loadGLB(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    loader.load(url, (gltf) => {
      URL.revokeObjectURL(url);
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const scale = 36 / Math.max(size.x, size.y, size.z || 1);
      root.scale.setScalar(scale);
      const box2 = new THREE.Box3().setFromObject(root);
      const c = box2.getCenter(new THREE.Vector3());
      root.position.set(-c.x, -c.y, -c.z);
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = false;
        o.receiveShadow = false;
        o.userData.part = 'custom';
        reg('real', o);
        pickables.push(o);
      });
      resolve(root);
    }, undefined, (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    });
  });
}
