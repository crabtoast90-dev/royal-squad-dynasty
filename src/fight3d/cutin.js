// The cut-in: the screen tears open on a slant and the fighter's eyes fill the tear. Everything moves by the fight's own clock.
import { FINALE as N } from './data.js';

const out = (x) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 4;
// a strip with torn edges, as a clip path: big slow tears with small ones on top. deep: how far they reach in, in percent
function rag(seed, deep) {
  const h = (n) => { const x = Math.sin(n * 127.1 + seed) * 43758.5453; return x - Math.floor(x); }, wave = (x) => { const i = Math.floor(x), f = x - i; return h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f); };
  const y = (x, o) => deep * (0.62 * wave(x * 0.13 + o) + 0.26 * wave(x * 0.6 + o * 3) + 0.22 * h(Math.round(x * 4) + o)), up = [], low = []; for (let x = 0; x <= 100; x += 0.35) { up.push(`${x.toFixed(2)}% ${y(x, 9).toFixed(2)}%`); low.unshift(`${x.toFixed(2)}% ${(100 - y(x, 500)).toFixed(2)}%`); }
  return `polygon(${up.join(',')},${low.join(',')})`;
}

export class CutIn {
  constructor(e, base) {
    this.e = e; this.base = base; e.innerHTML = '<div><i class="bone"></i><i class="torn"></i><i class="eyes"><img alt=""></i></div><b class="flash"></b>';
    this.band = e.firstChild; this.img = e.querySelector('img'); this.flash = e.lastChild; this.kept = {};
    e.querySelector('.bone').style.clipPath = rag(77, 7); e.querySelector('.torn').style.clipPath = rag(4711, 12); e.querySelector('.eyes').style.clipPath = rag(90210, 17);
  }
  url(face) { return face?.replace('portraits/', 'fight3d/eyes/'); }
  // fetched while the fight opens; a person without painted eyes shows their portrait instead
  load(face) { if (!face || this.kept[face]) return; const i = (this.kept[face] = new Image()); i.onerror = () => { i.onerror = null; i.className = 'old'; i.src = face; }; i.src = this.url(face); }
  start(face) { this.load(face); const i = this.kept[face]; if (i) { this.img.replaceWith(i); this.img = i; } this.e.classList.add('on'); this.step(0); }
  step(t) {
    const open = out(t / 0.13), shut = Math.max(0, (t - (N.cut - 0.12)) / 0.12), shake = Math.max(0, 1 - t / 0.30) * 9 * Math.sin(t * 95);
    this.band.style.transform = `translate(${(1 - open) * -60 + shut * 40}vw,-50%) translateY(${shake}px) rotate(-11deg) scale(${1 + 0.05 * shut},${Math.max(0.01, open * (1 - shut * shut))})`;
    this.img.style.transform = `translate(calc(-50% + ${(2.6 - 4.2 * (t / N.cut)).toFixed(3)}vw),-50%) scale(${(1.02 + 0.07 * (t / N.cut)).toFixed(4)})`;
    this.flash.style.opacity = Math.max(0, 0.85 - t * 9);
  }
  end() { this.e.classList.remove('on'); }
}
