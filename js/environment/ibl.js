// One-time image-based-lighting bakes via PMREM. Keeps startup cheap: studio and sky are baked lazily.
import * as THREE from 'three';

export class IBLBaker {
  constructor(renderer) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
  }

  bakeHangar() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(90, 34, 90), new THREE.MeshBasicMaterial({ color: 0x07090d, side: THREE.BackSide })));
    const strip = (w, d, x, z, c, k) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
      m.position.set(x, 15, z);
      s.add(m);
    };
    strip(26, 0.5, 0, -9, 0xffffff, 12);
    strip(26, 0.5, 0, 9, 0xffffff, 12);
    strip(0.5, 18, -13, 0, 0xffffff, 8);
    strip(0.5, 18, 13, 0, 0x7fe9ff, 8);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a3a).multiplyScalar(0.35), side: THREE.DoubleSide }));
    glow.position.set(0, 4, -44);
    s.add(glow);
    return this._bake(s);
  }

  bakeStudio() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), new THREE.MeshBasicMaterial({ color: 0x0a0b0e, side: THREE.BackSide })));
    const panel = (w, h, x, y, z, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    panel(16, 8, -14, 8, 6, 3.5);
    panel(12, 6, 15, 6, 4, 2.2);
    panel(20, 4, 0, 12, -10, 1.6);
    return this._bake(s);
  }

  bakeSky(domeMaterial) {
    const s = new THREE.Scene();
    const m = new THREE.Mesh(new THREE.SphereGeometry(50, 20, 12), domeMaterial.clone());
    m.material.side = THREE.BackSide;
    s.add(m);
    return this._bake(s);
  }

  _bake(scene) {
    const rt = this.pmrem.fromScene(scene, 0.04);
    const tex = rt.texture;
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    return tex;
  }

  dispose() {
    this.pmrem.dispose();
  }
}
