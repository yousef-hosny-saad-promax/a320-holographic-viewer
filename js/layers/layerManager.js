// Layer manager — one THREE.Group per part side, geometry imported lazily from the part module.
// Every part in js/data/partsDb.js gets its own group so any single layer can be rendered,
// hidden or isolated without touching the rest of the airframe.
import * as THREE from 'three';
import { PARTS } from '../data/partsDb.js';

const PROXY_COLOR = 0x00e5ff;

export class LayerManager {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'parts';
    this.scene.add(this.root);
    this.proxyRoot = new THREE.Group();
    this.proxyRoot.name = 'part-proxies';
    this.scene.add(this.proxyRoot);

    this.entries = new Map();
    this.imports = new Map();
    this.proxy = null;
    this.selected = null;

    for (const part of PARTS) {
      for (const side of part.sides) {
        const key = `${part.id}:${side}`;
        const group = new THREE.Group();
        group.name = key;
        group.userData.part = part.id;
        group.userData.side = side;
        group.visible = true;
        this.root.add(group);
        this.entries.set(key, { key, part, side, group, status: 'stub' });
      }
    }
    this.total = this.entries.size;
  }

  entry(key) {
    return this.entries.get(key);
  }

  /** Part record for a layer key. */
  spec(key) {
    return this.entries.get(key)?.part ?? null;
  }

  /**
   * Load a part's module and build its geometry. Stays a no-op for parts whose geometry is
   * still to be modelled, so the layer bookkeeping is identical either way.
   */
  async build(key) {
    const e = this.entries.get(key);
    if (!e) return null;
    if (e.status === 'built') return e.group;
    if (!this.imports.has(e.part.id)) {
      const url = new URL(`../parts/${e.part.cat}/${e.part.file}.js`, import.meta.url);
      this.imports.set(e.part.id, import(url.href).catch(() => null));
    }
    const mod = await this.imports.get(e.part.id);
    if (!mod?.build) {
      e.status = 'stub';
      return null;
    }
    let obj = null;
    try {
      obj = mod.build({ side: e.side, spec: e.part });
    } catch {
      obj = null;
    }
    if (obj) {
      obj.name = key;
      e.group.add(obj);
      e.status = 'built';
      return e.group;
    }
    e.status = 'stub';
    return null;
  }

  setVisible(key, on) {
    const e = this.entries.get(key);
    if (e) e.group.visible = !!on;
  }

  setCategory(cat, on) {
    for (const e of this.entries.values()) {
      if (e.part.cat === cat) e.group.visible = !!on;
    }
  }

  /** Show every layer, or only the layers of one category. */
  showAll() {
    for (const e of this.entries.values()) e.group.visible = true;
  }

  setOnly(cat) {
    for (const e of this.entries.values()) e.group.visible = e.part.cat === cat;
  }

  isVisible(key) {
    return this.entries.get(key)?.group.visible ?? false;
  }

  /** World-space centre of a layer, mirroring side 'L' across x = 0. */
  centre(part, side) {
    const x = side === 'L' ? -part.pos[0] : part.pos[0];
    return [x, part.pos[1], part.pos[2]];
  }

  /** Show a wireframe envelope for the selected part. Returns the part record. */
  select(key) {
    const e = this.entries.get(key);
    if (!e) return null;
    this.clearProxy();
    const p = e.part;
    const [x, y, z] = this.centre(p, e.side);
    const [w, h, d] = p.size;
    const box = new THREE.BoxGeometry(w, h, d);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    const mat = new THREE.LineBasicMaterial({
      color: PROXY_COLOR, transparent: true, opacity: 0.85, depthTest: false,
    });
    const line = new THREE.LineSegments(edges, mat);
    line.position.set(x, y, z);
    line.renderOrder = 999;
    this.proxyRoot.add(line);
    this.proxy = { line, edges, mat, key };
    this.selected = key;
    return p;
  }

  clearProxy() {
    if (!this.proxy) return;
    this.proxyRoot.remove(this.proxy.line);
    this.proxy.edges.dispose();
    this.proxy.mat.dispose();
    this.proxy = null;
    this.selected = null;
  }

  /** Camera target and position for looking at one layer. */
  focusTarget(part, side) {
    const c = this.centre(part, side);
    const r = Math.max(part.size[0], part.size[1], part.size[2]) || 1;
    const dist = r * 1.5 + 4.5;
    const dir = new THREE.Vector3(0.72, 0.5, 0.62).normalize().multiplyScalar(dist);
    return {
      target: c,
      position: [c[0] + dir.x, c[1] + dir.y, c[2] + dir.z],
      radius: r,
    };
  }

  dispose() {
    this.clearProxy();
    this.scene.remove(this.root);
    this.scene.remove(this.proxyRoot);
    this.entries.clear();
  }
}
