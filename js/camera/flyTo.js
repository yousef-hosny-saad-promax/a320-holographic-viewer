// Camera tween: eased interpolation of position, target and fov, with an optional pause and settle.
import * as THREE from 'three';

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class CameraTween {
  constructor(camera) {
    this.camera = camera;
    this.running = false;
    this.t = 0;
    this.dur = 1;
    this.fromP = new THREE.Vector3();
    this.toP = new THREE.Vector3();
    this.fromT = new THREE.Vector3();
    this.toT = new THREE.Vector3();
    this.fromF = 45;
    this.toF = 45;
    this.mid = null;
    this.onDone = null;
  }

  flyTo({ position, target, fov, duration = 1.8, mid = null }) {
    this.fromP.copy(this.camera.position);
    this.toP.copy(position);
    this.fromT.copy(this._currentTarget());
    this.toT.copy(target);
    this.fromF = this.camera.fov;
    this.toF = fov ?? this.camera.fov;
    this.mid = mid ? new THREE.Vector3().copy(mid) : null;
    this.dur = Math.max(0.2, duration);
    this.t = 0;
    this.running = true;
  }

  _currentTarget() {
    const v = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    return v.multiplyScalar(20).add(this.camera.position);
  }

  update(dt) {
    if (!this.running) return false;
    this.t = Math.min(1, this.t + dt / this.dur);
    const e = easeInOut(this.t);
    const p = new THREE.Vector3().lerpVectors(this.fromP, this.toP, e);
    if (this.mid) {
      const bulge = Math.sin(e * Math.PI) * 0.5;
      p.lerp(this.mid, bulge);
    }
    this.camera.position.copy(p);
    const tgt = new THREE.Vector3().lerpVectors(this.fromT, this.toT, e);
    this.camera.lookAt(tgt);
    const f = THREE.MathUtils.lerp(this.fromF, this.toF, e);
    if (Math.abs(f - this.camera.fov) > 0.01) {
      this.camera.fov = f;
      this.camera.updateProjectionMatrix();
    }
    if (this.t >= 1) {
      this.running = false;
      this.onDone?.();
    }
    return true;
  }
}
