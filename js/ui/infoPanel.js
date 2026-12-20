// Spec sheet panel for the hovered / selected part.
import { PARTS } from '../data/parts.js';

export class InfoPanel {
  constructor(root) {
    this.root = root;
    this.el = document.createElement('div');
    this.el.className = 'info-inner';
    root.appendChild(this.el);
    this.key = null;
    this.pinned = false;
  }

  show(key, pinned = false) {
    if (!this.key || this.key !== key) {
      const d = PARTS[key] ?? PARTS.custom;
      this.el.innerHTML = `
        <div class="info-kicker">COMPONENT</div>
        <h2>${d.title}</h2>
        <table>${d.rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>
        ${d.note ? `<p class="note">${d.note}</p>` : ''}`;
      this.key = key;
    }
    this.pinned = pinned;
    this.root.classList.add('open');
    this.root.classList.toggle('pinned', pinned);
  }

  hide() {
    if (this.pinned) return;
    this.root.classList.remove('open');
    this.key = null;
  }

  clear() {
    this.pinned = false;
    this.root.classList.remove('open', 'pinned');
    this.key = null;
  }
}
