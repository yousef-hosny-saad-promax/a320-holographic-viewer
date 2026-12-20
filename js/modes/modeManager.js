// Mode manager: each mode is a set of visible registry categories. Switching animates a scan-plane
// wipe along the fuselage axis using per-material clipping planes (no shader recompiles).
import * as THREE from 'three';
import { cats } from '../core/registry.js';
import { wipeMaterial } from '../materials/wipeMaterial.js';
import { catsFor } from './modeConfig.js';

const KEEP = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e6);
const IN = new THREE.Plane();
const OUT = new THREE.Plane();

export class ModeManager {
  constructor(scene) {
    this.mode = 1;
    this.heat = false;
    this.active = new Set();
    this.incoming = [];
    this.outgoing = [];
    this.t = 1;
    this.duration = 1.4;

    this.wipe = new THREE.Mesh(new THREE.PlaneGeometry(34, 18), wipeMaterial());
    this.wipe.visible = false;
    this.wipe.position.y = -0.5;
    this.wipe.renderOrder = 10;
    scene.add(this.wipe);
  }

  initClipping() {
    for (const list of cats.values()) {
      for (const o of list) this.setPlane(o, KEEP);
    }
  }

  setPlane(o, p) {
    const m = o.material;
    if (!m) return;
    (Array.isArray(m) ? m : [m]).forEach((mm) => { mm.clippingPlanes = [p]; });
  }

  /** Apply a mode immediately (startup). */
  snap(mode, heat = this.heat) {
    this.mode = mode;
    this.heat = heat;
    this.finish();
    this.active = catsFor(mode, heat);
    for (const [c, list] of cats) {
      if (c === 'env') continue;
      for (const o of list) {
        o.visible = this.active.has(c);
        this.setPlane(o, KEEP);
      }
    }
  }

  go(mode, heat = this.heat) {
    if (this.t < 1) this.finish();
    const next = catsFor(mode, heat);
    this.mode = mode;
    this.heat = heat;
    this.incoming = [...next].filter((c) => !this.active.has(c));
    this.outgoing = [...this.active].filter((c) => !next.has(c));
    this.active = next;
    if (!this.incoming.length && !this.outgoing.length) return;

    for (const c of this.incoming) {
      for (const o of cats.get(c) ?? []) { o.visible = true; this.setPlane(o, IN); }
    }
    for (const c of this.outgoing) {
      for (const o of cats.get(c) ?? []) this.setPlane(o, OUT);
    }
    this.t = 0;
    this.wipe.visible = true;
    this.update(0);
  }

  finish() {
    for (const c of this.outgoing) {
      for (const o of cats.get(c) ?? []) { o.visible = false; this.setPlane(o, KEEP); }
    }
    for (const c of this.incoming) {
      for (const o of cats.get(c) ?? []) this.setPlane(o, KEEP);
    }
    this.incoming = [];
    this.outgoing = [];
    this.t = 1;
    this.wipe.visible = false;
  }

  get busy() {
    return this.t < 1;
  }

  update(dt) {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.duration);
    const e = this.t * this.t * (3 - 2 * this.t);
    const w = THREE.MathUtils.lerp(-21, 21, e);
    IN.set(new THREE.Vector3(0, 0, -1), w);
    OUT.set(new THREE.Vector3(0, 0, 1), -w);
    this.wipe.position.z = w;
    if (this.t >= 1) this.finish();
  }
}
