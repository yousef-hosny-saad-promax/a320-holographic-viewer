// Minimal damped orbit controls (no addons). Disabled while a scripted camera move is running.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Orbit {
  constructor(camera, dom, target = new THREE.Vector3(0, -1, 0)) {
    this.camera = camera;
    this.dom = dom;
    this.target = target.clone();
    this.want = target.clone();
    this.sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(this.target));
    this.wantSph = this.sph.clone();
    this.enabled = true;
    this.dragging = false;
    this.px = 0; this.py = 0;
    this.minR = 6; this.maxR = 120;
    this.onInteract = null;
    this._bind();
    this.snap();
  }

  snap() {
    this.sph.copy(this.wantSph);
    this.target.copy(this.want);
    this.apply();
  }

  setFromCamera(pos, target) {
    this.want.set(target.x, target.y, target.z);
    this.wantSph.setFromVector3(new THREE.Vector3(pos.x, pos.y, pos.z).sub(this.want));
    this.wantSph.phi = clamp(this.wantSph.phi, 0.12, Math.PI - 0.12);
    this.snap();
  }

  _bind() {
    const d = this.dom;
    d.addEventListener('pointerdown', (e) => {
      if (!this.enabled || e.button !== 0) return;
      this.dragging = true;
      this.px = e.clientX; this.py = e.clientY;
      d.setPointerCapture(e.pointerId);
      this.onInteract?.();
    });
    const up = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      try { d.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    };
    d.addEventListener('pointerup', up);
    d.addEventListener('pointercancel', up);
    d.addEventListener('pointermove', (e) => {
      if (!this.dragging || !this.enabled) return;
      const dx = e.clientX - this.px, dy = e.clientY - this.py;
      this.px = e.clientX; this.py = e.clientY;
      this.wantSph.theta -= dx * 0.005;
      this.wantSph.phi = clamp(this.wantSph.phi - dy * 0.005, 0.12, Math.PI - 0.12);
    });
    d.addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.wantSph.radius = clamp(this.wantSph.radius * (1 + Math.sign(e.deltaY) * 0.08), this.minR, this.maxR);
      this.onInteract?.();
    }, { passive: false });
  }

  update(dt) {
    const k = 1 - Math.pow(0.0015, dt);
    this.sph.radius += (this.wantSph.radius - this.sph.radius) * k;
    this.sph.theta += (this.wantSph.theta - this.sph.theta) * k;
    this.sph.phi += (this.wantSph.phi - this.sph.phi) * k;
    this.target.lerp(this.want, k);
    this.apply();
  }

  apply() {
    this.camera.position.setFromSpherical(this.sph).add(this.target);
    this.camera.lookAt(this.target);
  }
}
