// Layer side menu — one dropdown per category listing every part, with a detail readout
// and a focus action. Selecting a part draws its envelope so a single layer can be inspected.
import { PART_CATEGORIES, partsByCat } from '../data/partsDb.js';

export class LayerPanel {
  constructor(root, { layers, onFocus }) {
    this.root = root;
    this.layers = layers;
    this.onFocus = onFocus;
    this.selects = new Map();
    this.rows = new Map();

    root.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'lhead';
    head.innerHTML = `<span>LAYERS</span><em>${layers.total}</em><button class="pmin" title="Collapse">–</button>`;
    root.appendChild(head);
    head.querySelector('.pmin').addEventListener('click', () => {
      root.classList.toggle('min');
      head.querySelector('.pmin').textContent = root.classList.contains('min') ? '+' : '–';
    });

    const body = document.createElement('div');
    body.className = 'lbody';
    root.appendChild(body);
    this.body = body;

    const sub = document.createElement('div');
    sub.className = 'lsub';
    sub.textContent = 'PHASE 2 · STRUCTURAL BREAKDOWN';
    body.appendChild(sub);

    const cats = document.createElement('div');
    cats.className = 'lcats';
    body.appendChild(cats);

    for (const cat of PART_CATEGORIES) {
      const parts = partsByCat(cat.id);
      const lay = parts.reduce((n, p) => n + p.sides.length, 0);

      const block = document.createElement('div');
      block.className = 'lcat';

      const row = document.createElement('label');
      row.className = 'lrow';
      row.innerHTML = `<span>${cat.name}</span><em>${lay}</em>`;
      const eye = document.createElement('input');
      eye.type = 'checkbox';
      eye.checked = true;
      eye.title = `Show ${cat.name.toLowerCase()}`;
      eye.addEventListener('change', () => this.layers.setCategory(cat.id, eye.checked));
      row.appendChild(eye);
      block.appendChild(row);

      const sel = document.createElement('select');
      sel.className = 'lsel';
      const opts = parts.flatMap((p) => p.sides.map((side) => {
        const tag = p.sides.length > 1 ? ` · ${side}` : '';
        return `<option value="${p.id}:${side}">${p.code} · ${p.name}${tag}</option>`;
      }));
      sel.innerHTML = `<option value="">ALL ${lay} LAYERS</option>` + opts.join('');
      sel.addEventListener('change', () => this.pick(cat.id, sel.value));
      block.appendChild(sel);

      cats.appendChild(block);
      this.selects.set(cat.id, sel);
      this.rows.set(cat.id, eye);
    }

    this.detail = document.createElement('div');
    this.detail.className = 'ldetail';
    this.detail.innerHTML = '<div class="lempty">SELECT A LAYER TO INSPECT ITS DATA</div>';
    body.appendChild(this.detail);

    const reset = document.createElement('button');
    reset.className = 'lreset';
    reset.textContent = 'SHOW ALL LAYERS';
    reset.addEventListener('click', () => this.reset());
    body.appendChild(reset);
  }

  pick(cat, key) {
    if (!key) {
      this.layers.clearProxy();
      this.detail.innerHTML = '<div class="lempty">SELECT A LAYER TO INSPECT ITS DATA</div>';
      this.layers.setCategory(cat, true);
      const eye = this.rows.get(cat);
      if (eye) eye.checked = true;
      return;
    }
    const part = this.layers.select(key);
    if (!part) return;
    this.layers.setCategory(cat, true);
    const eye = this.rows.get(cat);
    if (eye) eye.checked = true;
    const side = key.split(':')[1];
    this.render(part, side);
    this.layers.build(key);
  }

  render(p, side) {
    const e = this.layers.entry(`${p.id}:${side}`);
    const built = e?.status === 'built';
    const dims = [
      ['W', p.size[0]], ['H', p.size[1]], ['L', p.size[2]],
    ].map(([k, v]) => `<span><i>${k}</i><b>${v.toFixed(2)} m</b></span>`).join('');
    this.detail.innerHTML = `
      <div class="ldtop"><span>${p.code}</span><em>${p.structure.toUpperCase()}</em></div>
      <div class="ldname">${p.name}${side === 'C' ? '' : ` · ${side}`}</div>
      <div class="ldgrid">${dims}</div>
      <div class="ldmat">${p.material}</div>
      <div class="ldnote">${p.note}</div>
      <div class="ldstat${built ? ' on' : ''}"><i></i>${built ? 'GEOMETRY READY' : 'GEOMETRY PENDING'}</div>
      <button class="lfocus">FOCUS LAYER</button>`;
    this.detail.querySelector('.lfocus').addEventListener('click', () => this.onFocus?.(p, side));
  }

  reset() {
    this.layers.clearProxy();
    this.layers.showAll();
    for (const [cat, sel] of this.selects) {
      sel.value = '';
      const eye = this.rows.get(cat);
      if (eye) eye.checked = true;
    }
    this.detail.innerHTML = '<div class="lempty">SELECT A LAYER TO INSPECT ITS DATA</div>';
  }

  toggle() {
    this.root.classList.toggle('min');
    const b = this.root.querySelector('.pmin');
    if (b) b.textContent = this.root.classList.contains('min') ? '+' : '–';
  }
}
