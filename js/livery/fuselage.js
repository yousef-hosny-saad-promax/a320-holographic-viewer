// Procedural fuselage livery: silver/white upper, navy belly with triangular mesh, cheat-line text,
// doors, exits and circumferential panel lines.
import * as THREE from 'three';
import { DIM, HH, L, zToS } from '../aircraft/dims.js';
import { PALETTE } from './palette.js';

function toCanvas(z, y, side, W, H) {
  const a = Math.acos(Math.max(-1, Math.min(1, y / HH)));
  const u = side > 0 ? a / (Math.PI * 2) : 1 - a / (Math.PI * 2);
  return { x: u * W, y: (1 - zToS(z)) * H };
}

export function makeFuselageLivery(W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const scale = W / 1024;

  // base silver/white with soft metallic banding around the circumference
  const grad = g.createLinearGradient(0, 0, W, 0);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const k = 0.5 + 0.5 * Math.cos(t * Math.PI * 2);
    grad.addColorStop(t, k > 0.5 ? PALETTE.white : PALETTE.silver);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // navy lower region; boundary angle closes towards the tail
  const bound = (s) => s > 0.55 ? 118 : s > 0.2 ? 118 - (0.55 - s) / 0.35 * 58 : (s / 0.2) * 60;
  g.fillStyle = PALETTE.navy;
  g.beginPath();
  const rows = 120;
  for (let i = 0; i <= rows; i++) {
    const s = 1 - i / rows;
    const ang = s < 0.12 ? 0 : bound(s);
    g.lineTo((ang / 360) * W, (i / rows) * H);
  }
  for (let i = rows; i >= 0; i--) {
    const s = 1 - i / rows;
    const ang = s < 0.12 ? 0 : bound(s);
    g.lineTo((1 - ang / 360) * W, (i / rows) * H);
  }
  g.closePath();
  g.fill();

  // belly darkening
  const bg = g.createLinearGradient(W * 0.3, 0, W * 0.7, 0);
  bg.addColorStop(0, 'rgba(0,0,0,0)');
  bg.addColorStop(0.5, 'rgba(0,4,20,0.55)');
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = bg;
  g.fillRect(W * 0.3, 0, W * 0.4, H);

  // triangular mesh pattern on the navy area
  g.save();
  g.beginPath();
  for (let i = 0; i <= rows; i++) {
    const s = 1 - i / rows;
    const ang = s < 0.12 ? 0 : bound(s);
    g.lineTo((ang / 360) * W, (i / rows) * H);
  }
  for (let i = rows; i >= 0; i--) {
    const s = 1 - i / rows;
    const ang = s < 0.12 ? 0 : bound(s);
    g.lineTo((1 - ang / 360) * W, (i / rows) * H);
  }
  g.closePath();
  g.clip();
  g.strokeStyle = 'rgba(127,166,255,0.22)';
  g.lineWidth = Math.max(1, scale);
  const step = W / 14;
  for (let k = -H / step; k < W / step + H / step; k++) {
    g.beginPath(); g.moveTo(k * step, 0); g.lineTo(k * step + H * 0.6, H); g.stroke();
    g.beginPath(); g.moveTo(k * step, 0); g.lineTo(k * step - H * 0.6, H); g.stroke();
  }
  g.restore();

  // panel lines
  g.strokeStyle = 'rgba(40,50,70,0.35)';
  g.lineWidth = Math.max(1, W / 1400);
  for (let z = -L / 2 + 3; z < L / 2 - 3; z += 2.4) {
    const y = (1 - zToS(z)) * H;
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
  }

  // doors / overwing exits
  for (const side of [1, -1]) {
    g.strokeStyle = 'rgba(25,30,45,0.85)';
    g.lineWidth = Math.max(2, W / 700);
    const rect = (z, w, h, yTop) => {
      const p0 = toCanvas(z + w / 2, yTop, side, W, H);
      const p1 = toCanvas(z - w / 2, yTop - h, side, W, H);
      g.strokeRect(Math.min(p0.x, p1.x), Math.min(p0.y, p1.y), Math.abs(p1.x - p0.x), Math.abs(p1.y - p0.y));
    };
    for (const d of DIM.doors) rect(d.z, d.w, d.h, 0.65);
    for (const e of DIM.exits) rect(e.z, e.w, e.h, 0.55);
  }

  // wordmarks, rotated so the nose is at the top of the canvas
  const text = (str, z, y, side, size, color, weight = '600') => {
    const p = toCanvas(z, y, side, W, H);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(side > 0 ? -Math.PI / 2 : Math.PI / 2);
    if (side > 0) g.scale(-1, 1);
    g.scale(side > 0 ? 1 : -1, 1);
    g.fillStyle = color;
    g.font = `${weight} ${size}px Inter, Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(str, 0, 0);
    g.restore();
  };
  // Airbus wordmark decal: the current logo is the flat "AIRBUS" logotype only.
  const logo = (z, y, side, size, color) => {
    const p = toCanvas(z, y, side, W, H);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(side > 0 ? -Math.PI / 2 : Math.PI / 2);
    if (side > 0) g.scale(-1, 1);
    g.scale(side > 0 ? 1 : -1, 1);

    const word = 'AIRBUS';
    const track = size * 0.09;
    g.font = `800 ${size}px Inter, Arial, sans-serif`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    let tw = 0;
    for (const ch of word) tw += g.measureText(ch).width + track;
    tw -= track;

    g.fillStyle = color;
    let tx = -tw / 2;
    for (const ch of word) {
      g.fillText(ch, tx, size * 0.04);
      tx += g.measureText(ch).width + track;
    }
    g.restore();
  };
  for (const side of [1, -1]) {
    logo(14.4, 0.9, side, W / 34, PALETTE.airbus);
    text('AIRBUS A320', -12.5, -0.2, side, W / 70, '#c9d6ee', '600');
    text('AIRBUS', -9.0, -0.6, side, W / 90, '#c9d6ee', '600');
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.ClampToEdgeWrapping;
  return t;
}
