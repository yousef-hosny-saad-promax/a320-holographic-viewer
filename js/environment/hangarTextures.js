// Procedural hangar textures (canvas): concrete floor, hazard stripes, wall panels, BAY signage.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** Cheap concrete noise: coarse speckles rather than tens of thousands of rects. */
function noiseFill(g, w, h, base, amp, count = 2500) {
  g.fillStyle = `rgb(${base},${base},${base})`;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    const v = base + (Math.random() - 0.5) * amp;
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    const s = 4 + Math.random() * 22;
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}

export function floorAlbedo() {
  return canvasTex(512, 512, (g) => noiseFill(g, 512, 512, 52, 40), true, [12, 12]);
}

export function floorRoughness() {
  return canvasTex(512, 512, (g) => {
    noiseFill(g, 512, 512, 150, 110, 1800);
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 90;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(40,40,40,0.8)');
      gr.addColorStop(1, 'rgba(40,40,40,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, false, [12, 12]);
}

export function hazardTexture() {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#e9e9ec';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#c4161c';
    for (let i = -2; i < 4; i++) {
      g.beginPath();
      g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16 + 128, 128); g.lineTo(i * 32 + 128, 128);
      g.closePath();
      g.fill();
    }
  }, true, [1, 1]);
}

export function wallTexture() {
  return canvasTex(512, 256, (g) => {
    noiseFill(g, 512, 256, 38, 24, 1200);
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 2;
    for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    for (let y = 0; y < 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.fillStyle = 'rgba(120,60,20,0.18)';
    g.fillRect(0, 0, 512, 256);
  }, true, [3, 1]);
}

export function signTexture() {
  return canvasTex(512, 256, (g) => {
    g.clearRect(0, 0, 512, 256);
    g.font = '700 128px Inter, Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#d9eef7';
    g.fillText('BAY', 150, 132);
    g.fillStyle = '#5ec8ff';
    g.fillText('01', 375, 132);
  });
}
