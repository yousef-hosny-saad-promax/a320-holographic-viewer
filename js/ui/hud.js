// Bottom HUD: render-mode buttons and camera-tour buttons.
import { MODE_NAMES } from '../modes/modeConfig.js';

const PATHS = [['engine', 'ENGINE'], ['apu', 'APU'], ['wing', 'WING'], ['cabin', 'CABIN'], ['orbit', 'ORBIT']];

export class Hud {
  constructor({ modes, paths, onMode, onPath }) {
    this.legend = document.getElementById('fuelLegend');
    this.modeBtns = new Map();
    for (const [n, name] of Object.entries(MODE_NAMES)) {
      const b = document.createElement('button');
      b.className = 'mbtn';
      b.innerHTML = `<span class="k">${n}</span><span class="t">${name}</span>`;
      b.addEventListener('click', () => onMode(Number(n)));
      modes.appendChild(b);
      this.modeBtns.set(Number(n), b);
    }

    this.pathBtns = new Map();
    for (const [id, name] of PATHS) {
      const b = document.createElement('button');
      b.className = 'pbtn';
      b.textContent = name;
      b.addEventListener('click', () => onPath(id));
      paths.appendChild(b);
      this.pathBtns.set(id, b);
    }
  }

  setMode(n) {
    for (const [k, b] of this.modeBtns) b.classList.toggle('on', k === n);
    // The fuel-flow overlay only exists in the glass view, so the legend follows it.
    if (this.legend) this.legend.classList.toggle('on', n === 6);
  }

  setPath(id) {
    for (const [k, b] of this.pathBtns) b.classList.toggle('on', k === id);
  }
}
