// Lightweight settings panel (replaces lil-gui): a handful of sliders, two toggles and a quality select.
import { settings } from '../config/settings.js';
import { QUALITY_NAMES } from '../config/quality.js';

export class Panel {
  constructor(root, handlers) {
    this.h = handlers;
    this.rows = [];
    root.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'phead';
    head.innerHTML = '<span>SETTINGS</span><button class="pmin" title="Collapse">–</button>';
    root.appendChild(head);
    this.body = document.createElement('div');
    this.body.className = 'pbody';
    root.appendChild(this.body);
    head.querySelector('.pmin').addEventListener('click', () => {
      root.classList.toggle('min');
      head.querySelector('.pmin').textContent = root.classList.contains('min') ? '+' : '–';
    });

    this.slider('Wire density', 'wireDensity', 0.02, 0.4, 0.01, (v) => v.toFixed(2), () => this.h.look?.());
    this.slider('Line width', 'lineWidth', 0.5, 4, 0.1, (v) => v.toFixed(1), () => this.h.look?.());
    this.slider('Glow', 'glow', 0.2, 2, 0.05, (v) => v.toFixed(2), () => this.h.look?.());
    this.slider('Glass clarity', 'glassClarity', 0, 1, 0.01, (v) => `${Math.round(v * 100)}%`, () => this.h.look?.());
    this.slider('Glass reflection', 'glassReflect', 0, 2, 0.05, (v) => v.toFixed(2), () => this.h.look?.());
    this.slider('Explode', 'explode', 0, 1, 0.01, (v) => `${Math.round(v * 100)}%`);
    this.slider('Time of day', 'timeOfDay', 5, 21, 0.1, (v) => `${String(Math.floor(v)).padStart(2, '0')}:${String(Math.round((v % 1) * 60)).padStart(2, '0')}`, () => this.h.time?.());

    this.toggle('Engine heat', 'heat', () => this.h.heat?.());
    this.toggle('Line flicker', 'flicker', () => this.h.look?.());

    const q = document.createElement('label');
    q.className = 'prow';
    q.innerHTML = `<span>Quality</span><select>${QUALITY_NAMES.map((n) => `<option ${n === settings.quality ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    q.querySelector('select').addEventListener('change', (e) => this.h.quality?.(e.target.value));
    this.body.appendChild(q);
    this.qualitySelect = q.querySelector('select');

    const btn = document.createElement('button');
    btn.className = 'preset';
    btn.textContent = 'RESET VIEW';
    btn.addEventListener('click', () => this.h.resetView?.());
    this.body.appendChild(btn);
  }

  slider(label, key, min, max, step, fmt, onChange) {
    const row = document.createElement('label');
    row.className = 'prow';
    const val = document.createElement('em');
    val.textContent = fmt(settings[key]);
    const inp = document.createElement('input');
    Object.assign(inp, { type: 'range', min, max, step, value: settings[key] });
    inp.addEventListener('input', () => {
      settings[key] = parseFloat(inp.value);
      val.textContent = fmt(settings[key]);
      onChange?.();
    });
    row.innerHTML = `<span>${label}</span>`;
    row.appendChild(val);
    this.body.appendChild(row);
    this.body.appendChild(inp);
    this.rows.push({ key, inp, val, fmt });
    return inp;
  }

  toggle(label, key, onChange) {
    const row = document.createElement('label');
    row.className = 'prow';
    const inp = document.createElement('input');
    inp.type = 'checkbox';
    inp.checked = !!settings[key];
    inp.addEventListener('change', () => {
      settings[key] = inp.checked;
      onChange?.();
    });
    const span = document.createElement('span');
    span.textContent = label;
    row.append(span, inp);
    this.body.appendChild(row);
  }

  sync() {
    for (const r of this.rows) {
      r.inp.value = settings[r.key];
      r.val.textContent = r.fmt(settings[r.key]);
    }
    this.qualitySelect.value = settings.quality;
  }
}
