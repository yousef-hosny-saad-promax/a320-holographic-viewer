// Hangar wall dashboard drawn to a small CanvasTexture at ~4 fps (cheap: 1024x576, two panels).
import * as THREE from 'three';
import { DIM } from '../aircraft/dims.js';

const STAGES = ['FUSELAGE JOIN', 'WING MATING', 'ENGINE HANG', 'CABIN FIT-OUT', 'SYSTEMS TEST', 'PAINT', 'GROUND TEST', 'FIRST FLIGHT'];
const C = { bg: 'rgba(0,14,26,0.85)', line: '#1fb7ff', core: '#00e5ff', dim: '#0a5e80', warn: '#ff9a2a', ok: '#38ff9a' };

export class Dashboard {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 576;
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.last = -1;
    this.series = Array.from({ length: 48 }, (_, i) => 50 + 20 * Math.sin(i / 6));
    this.prog = STAGES.map((_, i) => Math.max(0, 100 - i * 14));
    this.draw(0);
  }

  build() {
    const grp = new THREE.Group();
    grp.name = 'dashboards';
    const mat = new THREE.MeshBasicMaterial({
      map: this.tex, transparent: true, toneMapped: false, side: THREE.DoubleSide,
      color: new THREE.Color(1.15, 1.15, 1.15),
    });
    const y = DIM.groundY - 0.35 + 9;
    for (const [x, z, ry, w] of [[0, -47.5, 0, 22], [-47.5, 12, Math.PI / 2, 13]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 9 / 16), mat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      grp.add(m);
    }
    return grp;
  }

  update(t) {
    if (t - this.last < 0.25) return;
    this.last = t;
    this.draw(t);
    this.tex.needsUpdate = true;
  }

  panel(x, y, w, h, title) {
    const g = this.g;
    g.fillStyle = 'rgba(0,40,60,0.45)';
    g.fillRect(x, y, w, h);
    g.strokeStyle = C.line;
    g.lineWidth = 1;
    g.strokeRect(x, y, w, h);
    g.fillStyle = C.core;
    g.font = '600 14px Inter, Arial';
    g.textAlign = 'left';
    g.fillText(title, x + 10, y + 22);
  }

  draw(t) {
    const g = this.g, W = 1024, H = 576;
    g.clearRect(0, 0, W, H);
    g.fillStyle = C.bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = C.line;
    g.lineWidth = 2;
    g.strokeRect(8, 8, W - 16, H - 16);

    g.fillStyle = C.core;
    g.font = '700 34px Inter, Arial';
    g.textAlign = 'center';
    g.fillText('A320 PRODUCTION FLOW & STAGES', W / 2, 60);
    g.fillStyle = C.dim;
    g.fillRect(60, 74, W - 120, 2);

    const n = STAGES.length;
    for (let i = 0; i < n; i++) {
      const x = 90 + i * ((W - 180) / (n - 1));
      const y = 130;
      const done = this.prog[i] >= 100;
      g.strokeStyle = done ? C.ok : C.dim;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, 14, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = done ? C.ok : C.warn;
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#bfefff';
      g.font = '500 11px Inter, Arial';
      g.fillText(STAGES[i].split(' ')[0], x, y + 32);
    }

    this.panel(40, 200, 420, 300, 'WEEKLY THROUGHPUT');
    for (let i = 0; i < 9; i++) {
      const v = 0.35 + 0.55 * Math.abs(Math.sin(i * 1.7 + t * 0.7));
      const h = v * 220;
      g.fillStyle = i % 3 === 0 ? C.warn : C.core;
      g.globalAlpha = 0.85;
      g.fillRect(70 + i * 42, 470 - h, 26, h);
      g.globalAlpha = 1;
    }

    this.panel(500, 200, 484, 300, 'ASSEMBLY LINE RATE (LIVE)');
    if (Math.floor(t * 4) % 2 === 0) {
      this.series.push(Math.max(10, Math.min(95, this.series[this.series.length - 1] + (Math.random() - 0.5) * 14)));
      this.series.shift();
    }
    g.strokeStyle = C.core;
    g.lineWidth = 2;
    g.beginPath();
    this.series.forEach((v, i) => {
      const x = 520 + i * (444 / 47);
      const y = 470 - (v / 100) * 210;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    });
    g.stroke();

    for (let i = 0; i < n; i++) {
      this.prog[i] = Math.min(100, Math.max(0, this.prog[i] + (i === Math.floor(t / 4) % n ? 0.2 : 0)));
    }

    g.textAlign = 'left';
    g.font = '600 18px Inter, Arial';
    g.fillStyle = C.core;
    const kpis = [
      `CYCLE ${(36 + Math.sin(t) * 0.4).toFixed(1)} h`,
      `OEE ${(91 + Math.sin(t * 0.5) * 2).toFixed(1)} %`,
      `MSN ${10240 + Math.floor(t / 8)}`,
    ];
    kpis.forEach((s, i) => g.fillText(s, 60 + i * 320, 545));
  }
}
