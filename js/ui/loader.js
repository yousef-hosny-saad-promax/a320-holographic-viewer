// Loading overlay with a simple progress line.
export class Loader {
  constructor(root) {
    this.root = root;
    this.bar = root.querySelector('.lbar i');
    this.txt = root.querySelector('.ltxt');
  }

  set(p, msg) {
    if (this.bar) this.bar.style.width = `${Math.round(p * 100)}%`;
    if (msg && this.txt) this.txt.textContent = msg;
  }

  done() {
    this.set(1, 'READY');
    this.root.classList.add('hide');
    setTimeout(() => { this.root.style.display = 'none'; }, 900);
  }

  error(msg) {
    this.txt.textContent = msg;
    this.root.classList.add('err');
  }
}
