// Fin livery: navy with mesh lines and the yellow chevron mark on both faces.
import * as THREE from 'three';
import { PALETTE } from './palette.js';

export function makeFinLivery(S = 512) {
  const c = document.createElement('canvas');
  c.width = S * 2; c.height = S;
  const g = c.getContext('2d');

  g.fillStyle = PALETTE.navy;
  g.fillRect(0, 0, c.width, c.height);
  const gr = g.createLinearGradient(0, 0, 0, S);
  gr.addColorStop(0, 'rgba(30,60,140,0.5)');
  gr.addColorStop(1, 'rgba(0,0,20,0.6)');
  g.fillStyle = gr;
  g.fillRect(0, 0, c.width, S);

  g.strokeStyle = 'rgba(127,166,255,0.22)';
  g.lineWidth = 2;
  for (let k = -20; k < 60; k++) {
    g.beginPath(); g.moveTo(k * 70, 0); g.lineTo(k * 70 + 500, S); g.stroke();
    g.beginPath(); g.moveTo(k * 70, 0); g.lineTo(k * 70 - 500, S); g.stroke();
  }

  const poly = [[0.30, 0.50], [0.92, 0.84], [0.92, 0.70], [0.55, 0.50], [0.92, 0.30], [0.92, 0.16]];
  const toXY = (p, q, side) => ({
    x: (side === 0 ? 0.5 * (1 - p) : 0.5 + 0.5 * p) * c.width,
    y: (1 - q) * S,
  });
  for (const side of [0, 1]) {
    g.fillStyle = PALETTE.yellow;
    g.beginPath();
    poly.forEach(([p, q], i) => {
      const pt = toXY(p, q, side);
      i ? g.lineTo(pt.x, pt.y) : g.moveTo(pt.x, pt.y);
    });
    g.closePath();
    g.fill();
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
