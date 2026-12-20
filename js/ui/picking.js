// Hover / click picking with a floating label and leader line. Raycasts are throttled to ~12 Hz.
import * as THREE from 'three';
import { pickables } from '../core/registry.js';
import { setPartHighlight } from '../materials/look.js';

export class Picker {
  constructor({ dom, camera, info, label, leader }) {
    this.dom = dom;
    this.camera = camera;
    this.info = info;
    this.label = label;
    this.leader = leader;
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.active = new Set(['real']);
    this.hovered = null;
    this.selected = null;
    this.point = new THREE.Vector3();
    this.hasPoint = false;
    this.acc = 0;
    this.inside = false;
    this.down = null;
    this.isDragging = () => false;

    dom.addEventListener('pointermove', (e) => {
      const r = dom.getBoundingClientRect();
      this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.inside = true;
    });
    dom.addEventListener('pointerleave', () => { this.inside = false; this.clearHover(); });
    dom.addEventListener('pointerdown', (e) => { this.down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    dom.addEventListener('pointerup', (e) => {
      if (!this.down) return;
      const r = dom.getBoundingClientRect();
      this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.cast();
      const moved = Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y);
      const quick = performance.now() - this.down.t < 500;
      this.down = null;
      if (moved > 6 || !quick) return;
      if (this.hovered) this.select(this.hovered);
      else this.deselect();
    });
  }

  setActive(cats) {
    this.active = cats;
    if (this.selected && !this.visible(this.selected)) this.deselect();
  }

  visible(o) {
    if (!o.visible) return false;
    return this.active.has(o.userData.cat);
  }

  clearHover() {
    if (this.hovered) setPartHighlight(null);
    this.hovered = null;
    this.hasPoint = false;
    this.label.classList.remove('on');
    this.leader.classList.remove('on');
    this.dom.style.cursor = '';
    if (!this.selected) this.info.hide();
  }

  select(o) {
    this.selected = o;
    setPartHighlight(o.userData.part);
    this.info.show(o.userData.part, true);
  }

  deselect() {
    this.selected = null;
    setPartHighlight(this.hovered?.userData.part ?? null);
    this.info.clear();
  }

  update(dt) {
    if (!this.inside || this.isDragging()) return;
    this.acc += dt;
    if (this.acc >= 0.08) {
      this.acc = 0;
      this.cast();
    }
    this.place();
  }

  cast() {
    this.ray.setFromCamera(this.ndc, this.camera);
    const list = pickables.filter((o) => this.visible(o));
    const hit = this.ray.intersectObjects(list, false)[0];
    const obj = hit?.object ?? null;
    if (obj !== this.hovered) {
      this.hovered = obj;
      setPartHighlight(obj ? obj.userData.part : this.selected?.userData.part ?? null);
      if (obj) {
        this.label.textContent = (obj.userData.part ?? '').replace(/([A-Z])/g, ' $1').toUpperCase().trim();
        this.label.classList.add('on');
        this.leader.classList.add('on');
        this.dom.style.cursor = 'crosshair';
        if (!this.selected) this.info.show(obj.userData.part, false);
      } else {
        this.clearHover();
      }
    }
    this.hasPoint = !!hit;
    if (hit) this.point.copy(hit.point);
  }

  place() {
    if (!this.hasPoint || !this.hovered) return;
    const p = this.point.clone().project(this.camera);
    const r = this.dom.getBoundingClientRect();
    const x = (p.x * 0.5 + 0.5) * r.width;
    const y = (-p.y * 0.5 + 0.5) * r.height;
    const ox = 26, oy = -40;
    this.label.style.transform = `translate(${x + ox}px, ${y + oy}px)`;
    const len = Math.hypot(ox, oy);
    const ang = Math.atan2(oy, ox);
    this.leader.style.transform = `translate(${x}px, ${y}px) rotate(${ang}rad)`;
    this.leader.style.width = `${len}px`;
  }
}
