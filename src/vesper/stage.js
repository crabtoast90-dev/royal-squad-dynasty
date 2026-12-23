// The moving parts of the Vesper look (see vesper.css): the world behind, the large living figures, the instrument
// behind them, the cut between screens, and the scene played when someone learns something. Decides nothing.
import { portraitFile, cloaked, cloakSvg } from '../view/portrait.js';

const BASE = import.meta.env?.BASE_URL ?? '/';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const figureSrc = (C, p) => `${BASE}figures/${portraitFile(C, p)}.webp`;

// A large cut-out figure that breathes and shifts its weight; everyone on their own rhythm.
export function figure(C, p, gifts = p.revealed?.gift ? p.genes.expressed : []) {
  let h = 0; for (const ch of String(p.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `<div class="v-fig" style="--d:-${(h % 60) / 10}s">${cloaked(C, p) ? cloakSvg(p, gifts.map((g) => C.DOMAINS[g].hairColor)) : `<img src="${figureSrc(C, p)}" alt="Portrait of ${esc(p.name)}" draggable="false">`}</div>`;
}
export function astro() {
  const tick = (r, n, l) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832, c = Math.cos(a), s = Math.sin(a), m = i % 6 ? l : l * 2.2; return `M${(c * r).toFixed(1)} ${(s * r).toFixed(1)}L${(c * (r - m)).toFixed(1)} ${(s * (r - m)).toFixed(1)}`; }).join('');
  return `<div class="v-astro" aria-hidden="true"><svg viewBox="-200 -200 400 400"><circle class="halo" r="150"/><g><circle r="196" stroke-width="1.4"/><path d="${tick(196, 96, 5)}" stroke-width="1"/><circle r="184" stroke-width=".6"/></g><g><circle r="150" stroke-width=".8" stroke-dasharray="2 5"/><path d="M0-150L130 75H-130ZM0 150L130-75H-130Z" stroke-width=".7" opacity=".55"/><circle cx="150" r="5"/><circle cx="-75" cy="130" r="4"/></g></svg></div>`;
}
// The name as a shape. tags: small facts under it; the first is gold. id: opens their character card.
export function nameplate(p, tags = [], { id = p.id, more = true } = {}) {
  const inner = `<span class="name${p.name.length > 7 ? ' long' : ''}">${esc(p.name)}</span><span class="meta">${tags.filter(Boolean).map((t, i) => `<span class="tag${i ? '' : ' g'}">${esc(t)}</span>`).join('')}${more ? '<span class="plate-more">Card ›</span>' : ''}</span>`;
  return more ? `<button class="v-name plate-v" type="button" data-person="${esc(id)}" aria-label="${esc(p.name)}: open their character card">${inner}</button>` : `<div class="v-name">${inner}</div>`;
}
export const tags = (C, p, hideGift = false) => [p.discipline ? C.DISCIPLINES[p.discipline].name : null, `Age ${p.age}`, p.revealed?.gift && !hideGift ? `${p.genes.expressed.map((g) => C.DOMAINS[g].name).join(' and ')} gift` : null, C.HOUSES[p.house]?.name];
export const tone = (gifts) => { document.body.dataset.tone = gifts?.[0] ?? 'none'; };

export function createStage({ reducedMotion }) {
  const bg = document.createElement('div'); bg.id = 'v-bg'; bg.setAttribute('aria-hidden', 'true'); bg.innerHTML = '<i></i><canvas id="v-motes"></canvas>';
  bg.querySelector('i').style.backgroundImage = `url(${BASE}field/bg-far.webp)`;
  const edge = document.createElement('div'); edge.id = 'v-edge'; edge.setAttribute('aria-hidden', 'true');
  document.body.append(bg, edge);
  let rite = null, last = '', here = 'bg-far';
  // the scenery behind the screens: where this year's fight will be, or the old meadow
  const scene = (name = 'bg-far') => { if (name === here) return; here = name; bg.querySelector('i').style.backgroundImage = `url(${BASE}field/${name}.webp)`; };

  // drifting embers in the screen's own color: few, slow, and only while the page can be seen
  const c = bg.querySelector('canvas'), g = c.getContext('2d');
  const M = Array.from({ length: 34 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, r: 0.8 + (i % 4) * 0.6, v: 0.006 + (i % 5) * 0.003, p: i }));
  let t0 = 0, col = '#fff';
  const motes = (t) => {
    requestAnimationFrame(motes);
    if (!document.body.classList.contains('vesper') || document.body.classList.contains('fighting') || document.hidden || t - t0 < 33) return;
    const dt = Math.min(0.1, (t - t0) / 1000); t0 = t;
    if (c.width !== c.clientWidth || c.height !== c.clientHeight) { c.width = c.clientWidth; c.height = c.clientHeight; }
    g.clearRect(0, 0, c.width, c.height); g.fillStyle = col;
    for (const m of M) { m.y -= m.v * dt * 3; if (m.y < -0.02) m.y = 1.02; g.globalAlpha = 0.25 + 0.35 * Math.sin(t / 900 + m.p); if (g.globalAlpha > 0) { g.beginPath(); g.arc((m.x + Math.sin(t / 4000 + m.p) * 0.01) * c.width, m.y * c.height, m.r, 0, 7); g.fill(); } }
  };
  if (!reducedMotion()) requestAnimationFrame(motes);

  return {
    scene,
    // key: what the screen is about. A new subject or kind sweeps in; the same person only swaps their panel.
    enter(root, key) {
      col = getComputedStyle(document.body).getPropertyValue('--glow').trim() || col;
      const same = key === last; last = key;
      if (reducedMotion()) return;
      const on = root.firstElementChild; if (!on) return;
      on.classList.add('v-swap');
      on.querySelectorAll('.options li, .era-years li').forEach((l, i) => l.style.setProperty('--i', i + 1));
      if (same) return;
      root.classList.remove('v-sweep'); edge.classList.remove('go'); void root.offsetWidth; root.classList.add('v-sweep'); edge.classList.add('go');
      root.addEventListener('animationend', (e) => { if (e.target === root) root.classList.remove('v-sweep'); });
    },
    // Something learned: { who, what, does }, over a figure. dynasty.js times it on the game clock and ends it.
    // extra: more lines, ready-made (a birth's signature); high: how big a moment it is ('rare', 'epic', 'double').
    rite(C, p, { who, what, does, rate, extra = '', high = '' }) {
      this.endRite();
      rite = document.createElement('div'); rite.id = 'v-rite'; if (high) rite.className = `high ${high}`;
      const N = { rare: 44, epic: 80, double: 120 }[high.split(' ').at(-1)] ?? 26;
      const sparks = Array.from({ length: N }, (_, i) => { const a = (i / N) * 6.2832 + (i % 3) * 0.2, d = 24 + (i % 5) * 9; return `<s style="--x:${(Math.cos(a) * d).toFixed(1)}vmax;--y:${(Math.sin(a) * d).toFixed(1)}vmax"></s>`; }).join('');
      rite.innerHTML = `<div class="rays"></div>${astro()}${figure(C, p)}${sparks}<div class="words"><div class="lead">${esc(who)}</div><div class="what">${esc(what)}</div><div class="does">${esc(does)}</div>${extra}${rate ? `<div class="rate">Rating <b>${rate[0]}</b>${rate[0] === rate[1] ? '' : ` → <b class="up">${rate[1]}</b>`}</div>` : ''}</div><div class="flash"></div>`;
      document.body.append(rite); const mine = rite; setTimeout(() => { if (rite === mine) document.body.classList.add('v-riting'); }, 250); // the page behind stops being drawn once it is covered
      return rite;
    },
    // A wedding: the two walk in from either side, two rings join between them, bells and petals. gives: what the marriage does, ready-made.
    wedding(C, a, b, { lead, line, gives }) {
      this.endRite();
      rite = document.createElement('div'); rite.id = 'v-rite'; rite.className = 'wed'; tone(['light']);
      const col = (p) => (p.revealed?.gift ? C.DOMAINS[p.genes.expressed[0]].hairColor : 'transparent');
      rite.style.setProperty('--ga', col(a)); rite.style.setProperty('--gb', col(b));
      const petals = Array.from({ length: 46 }, (_, i) => `<s class="petal" style="--px:${((i * 61.8) % 100).toFixed(1)}vw;--sway:${((i % 7) - 3) * 3}vw;--dl:${(1.5 + (i % 23) * 0.27).toFixed(2)}s;--fall:${(5 + (i % 5) * 0.9).toFixed(1)}s;--sz:${8 + (i % 4) * 3}px"></s>`).join('');
      const sparks = Array.from({ length: 36 }, (_, i) => { const q = (i / 36) * 6.2832, d = 20 + (i % 5) * 9; return `<s style="--x:${(Math.cos(q) * d).toFixed(1)}vmax;--y:${(Math.sin(q) * d).toFixed(1)}vmax"></s>`; }).join('');
      rite.innerHTML = `<div class="sides"></div><div class="rays"></div>${astro()}<div class="w-a">${figure(C, a)}</div><div class="w-b">${figure(C, b)}</div>${petals}${sparks}
        <svg class="rings" viewBox="-100 -60 200 120" aria-hidden="true"><g class="r-a"><circle cx="-24" r="38"/><circle class="in" cx="-24" r="33"/></g><g class="r-b"><circle cx="24" r="38"/><circle class="in" cx="24" r="33"/></g><g class="r-a"><path d="M9.500-18.200A38 38 0 0 1 14 0"/></g></svg>
        <div class="words"><div class="lead">${esc(lead)}</div><div class="what"><span>${esc(a.name)}</span> <em>&amp;</em> <span>${esc(b.name)}</span></div><div class="does">${esc(line)}</div><div class="gives">${gives}</div><div class="born-go">Tap to go on</div></div><div class="flash"></div>`;
      document.body.append(rite); const mine = rite; setTimeout(() => { if (rite === mine) document.body.classList.add('v-riting'); }, 250);
      return rite;
    },
    endRite() { rite?.remove(); rite = null; document.body.classList.remove('v-riting'); },
  };
}
