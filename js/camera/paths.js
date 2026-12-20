// Camera presets per mode plus scripted tours. Tours are plain waypoint lists so they stay cheap.
import * as THREE from 'three';

export const VIEWS = {
  1: { position: [30, 7, 34], target: [0, -1, 0], fov: 45 },
  2: { position: [27, 5, 31], target: [0, -1.2, 0], fov: 40 },
  3: { position: [25, 6, -29], target: [0, -1, 0], fov: 40 },
  4: { position: [0, 0.3, 13.2], target: [0, 0.2, -4], fov: 78 },
  5: { position: [-26, 9, -30], target: [0, -1, 0], fov: 36 },
  6: { position: [30.5, 7.0, 34.5], target: [0.6, -1.3, 0], fov: 42 },
};

const w = (position, target, fov, duration) => ({ position, target, fov, duration });

export const PATHS = {
  orbit: [
    w([0, 6, 42], [0, -1, 0], 40, 18),
    w([-38, 5, 0], [0, -1, 0], 40, 9),
    w([0, 6, -42], [0, -1, 0], 40, 9),
    w([38, 5, 0], [0, -1, 0], 40, 9),
    w([0, 6, 42], [0, -1, 0], 40, 9),
  ],
  engine: [
    w([18, 3, 17], [5.75, -2.55, 2], 38, 3.4),
    w([10, -1.6, 10], [5.75, -2.55, 2.2], 40, 3.0),
    w([7.6, -2.2, 5.6], [5.75, -2.5, 3.2], 44, 3.4),
    w([9.6, -1.2, 5.0], [5.75, -2.55, 1.5], 38, 3.4),
    w([-2, 1.2, 12], [4, -2, 2], 42, 3.0),
  ],
  apu: [
    w([8.5, 2.2, -12.4], [0, 0.6, -17.0], 38, 3.0),
    w([3.6, 0.9, -14.6], [0, 0.55, -16.9], 40, 3.2),
    w([-2.4, 1.6, -13.2], [0, 0.6, -17.2], 42, 3.2),
    w([-1.0, 4.2, -18.6], [0, 0.4, -16.6], 44, 3.2),
    w([6.0, 3.0, -19.8], [0, 0.6, -17.0], 40, 3.2),
  ],
  wing: [
    w([0, 14, 18], [0, -1, 0], 45, 3.0),
    w([16, 9, 12], [9, -1.5, 1], 44, 3.2),
    w([20, 6, -6], [10, -1, -1], 42, 3.2),
    w([12, 2.5, -16], [9, -1.2, -2], 46, 3.2),
    w([2, 6, -18], [2, -1, -2], 45, 3.0),
    w([-18, 12, 6], [0, -1, 0], 42, 3.4),
  ],
  cabin: [
    w([0, 0.35, 15.4], [0, 0.2, 8], 78, 3.0),
    w([0, 0.3, 11.0], [0, 0.15, 3.6], 78, 5.0),
    w([0, 0.3, 6.0], [0, 0.15, -1.5], 78, 5.0),
    w([0, 0.25, 1.0], [0, 0.1, -6.5], 78, 5.0),
    w([0, 0.2, -3.4], [0, 0.1, -9.5], 78, 5.0),
    w([0, 0.15, -8.1], [0, 0.1, -13], 78, 4.0),
  ],
};

export class CameraDirector {
  constructor(camera, tween, orbit) {
    this.camera = camera;
    this.tween = tween;
    this.orbit = orbit;
    this.queue = [];
    this.loop = false;
    this.name = null;
    this.onChange = null;
  }

  get playing() {
    return this.name !== null;
  }

  /** Jump to a mode preset. */
  jumpTo(view) {
    this.stop();
    this.camera.position.set(...view.position);
    this.camera.lookAt(new THREE.Vector3(...view.target));
    this.camera.fov = view.fov;
    this.camera.updateProjectionMatrix();
    this.orbit.setFromCamera(this.camera.position, new THREE.Vector3(...view.target));
  }

  goTo(view, duration = 1.8) {
    this.stop();
    this.tween.flyTo({
      position: new THREE.Vector3(...view.position),
      target: new THREE.Vector3(...view.target),
      fov: view.fov,
      duration,
    });
    this.orbit.enabled = false;
    this.tween.onDone = () => {
      this.orbit.enabled = true;
      this.orbit.setFromCamera(this.camera.position, new THREE.Vector3(...view.target));
    };
  }

  play(name) {
    const path = PATHS[name];
    if (!path) return;
    this.stop();
    this.name = name;
    this.loop = name === 'orbit';
    this.queue = path.map((s) => ({ ...s }));
    this.orbit.enabled = false;
    this.onChange?.(name);
    this._next();
  }

  _next() {
    const s = this.queue.shift();
    if (!s) {
      if (this.loop) {
        this.queue = PATHS[this.name].map((x) => ({ ...x }));
        return this._next();
      }
      this.name = null;
      this.orbit.enabled = true;
      this.orbit.setFromCamera(this.camera.position, this.tween.toT);
      this.onChange?.(null);
      return;
    }
    this.tween.flyTo({
      position: new THREE.Vector3(...s.position),
      target: new THREE.Vector3(...s.target),
      fov: s.fov,
      duration: s.duration,
    });
    this.tween.onDone = () => this._next();
  }

  stop() {
    const was = this.name;
    this.name = null;
    this.loop = false;
    this.queue = [];
    this.tween.running = false;
    this.tween.onDone = null;
    this.orbit.enabled = true;
    if (was) this.onChange?.(null);
  }

  update(dt) {
    if (this.tween.update(dt)) return true;
    return false;
  }
}
