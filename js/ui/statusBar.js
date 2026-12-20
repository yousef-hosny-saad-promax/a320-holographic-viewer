// Status readout in the top-right corner; refreshed a few times per second.
export class StatusBar {
  constructor(el) {
    this.el = el;
    this.acc = 0;
    this.frames = 0;
    this.fps = 0;
  }

  tick(dt) {
    this.frames++;
    this.acc += dt;
    if (this.acc < 0.5) return;
    this.fps = Math.round(this.frames / this.acc);
    this.frames = 0;
    this.acc = 0;
  }

  render({ mode, quality, env, tris }) {
    const t = tris == null ? '—' : tris.toLocaleString('en-US');
    this.el.innerHTML = `<b>${this.fps || '—'}</b> FPS · ${t} TRIS<br>${mode} · ${quality} · ${env.toUpperCase()}`;
  }
}
