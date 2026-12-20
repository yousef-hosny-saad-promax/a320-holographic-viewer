// Docked right-hand deep technical Info Panel for hovered / selected 3D components.
import { PARTS } from '../data/parts.js';

export class InfoPanel {
  constructor(root, { onClear } = {}) {
    this.root = root;
    this.onClear = onClear ?? null;
    this.el = document.createElement('div');
    this.el.className = 'info-inner';
    root.appendChild(this.el);
    this.key = null;
    this.pinned = false;
    this.renderIdle();
  }

  renderIdle() {
    this.el.innerHTML = `
      <div class="info-idle">
        <div class="info-head">
          <div class="info-kicker">TECH INSPECTOR</div>
          <span class="info-badge">LIVE</span>
        </div>
        <h2>Hover a Component</h2>
        <p>Move the cursor over any tank, booster pump, jet pump, valve, burst disc, pipe, or airframe part in the 3D view to inspect ATA references, ratings, power buses, and locations.</p>
        <div class="info-keys">
          <span><b>CLICK</b>Pin component specs</span>
          <span><b>ESC</b>Release pinned part</span>
          <span><b>DRAG</b>Orbit underneath aircraft</span>
        </div>
      </div>`;
  }

  show(key, pinned = false) {
    if (!key) {
      this.hide();
      return;
    }
    const d = PARTS[key] ?? PARTS.custom;
    if (this.key !== key || this.pinned !== pinned) {
      const ata = d.ata ?? 'COMPONENT';
      const badge = pinned ? 'PINNED' : (d.subsystem ?? 'DETAIL');
      const fin = d.fin ? `<span class="info-fin">${d.fin}</span>` : '';
      const unpin = pinned ? `<button class="info-unpin" type="button">UNPIN</button>` : '';
      const meta = (fin || unpin) ? `<div class="info-meta">${fin}${unpin}</div>` : '';
      const summary = d.summary ? `<p class="info-summary">${d.summary}</p>` : '';
      const rows = (d.rows ?? []).map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
      this.el.innerHTML = `
        <div class="info-head">
          <div class="info-kicker">${ata}</div>
          <span class="info-badge">${badge}</span>
        </div>
        ${meta}
        <h2>${d.title}</h2>
        ${summary}
        <table>${rows}</table>
        ${d.note ? `<p class="note">${d.note}</p>` : ''}`;
      if (pinned) {
        const btn = this.el.querySelector('.info-unpin');
        btn?.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.onClear) this.onClear();
          else this.clear();
        });
      }
      this.key = key;
      this.pinned = pinned;
    }
    this.root.classList.add('open');
    this.root.classList.toggle('pinned', pinned);
  }

  hide() {
    if (this.pinned) return;
    this.root.classList.remove('open');
    if (this.key !== null) {
      this.key = null;
      this.renderIdle();
    }
  }

  clear() {
    this.pinned = false;
    this.root.classList.remove('open', 'pinned');
    this.key = null;
    this.renderIdle();
  }
}
