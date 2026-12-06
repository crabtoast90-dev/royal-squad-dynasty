// The "next up" board: a drawer at the bottom of the screen with one row per child, filling in
// as the sim reveals their genes: two stat grades at 4, the gift (and its color) at 8, the other
// stats and the gift's strength at 12, everything at 16. Unrevealed cells show "?".
// hide = { id, level }: the card on screen is about to reveal this level for this child (its beat
// has not played), so the board keeps it hidden too.
import { esc, chip, grade } from './shared.js';

const LEVELS = ['first', 'gift', 'second', 'all'];

export function renderBoard(root, { data, s, open, hide, onToggle }) {
  const C = data.content;
  const kids = s.people.filter((p) => p.role === 'child').sort((a, b) => b.age - a.age || (a.id < b.id ? -1 : 1));
  const knows = (p, level) => p.revealed[level] && !(hide && hide.id === p.id && LEVELS.indexOf(level) >= LEVELS.indexOf(hide.level));
  const nextCard = (p) => {
    const m = Object.entries(C.MILESTONES).find(([, x]) => typeof x.age === 'number' && x.age > p.age);
    return m ? `${m[1].name} at ${m[1].age}` : '';
  };
  const row = (p) => {
    const stats = C.STATS.map((k) => {
      const i = p.revealOrder.indexOf(k);
      const shown = i < 2 ? knows(p, 'first') : knows(p, 'second');
      return `<span class="nu-cell${shown ? '' : ' unknown'}"><b>${esc(C.STAT_NAMES[k])}</b>${shown ? esc(grade(C, p.genes.stats[k])) : '?'}</span>`;
    }).join('');
    const g = knows(p, 'gift') ? p.genes.expressed : [];
    const gift = g.length ? g.map((x) => `<span class="nu-gift" style="--gift:${C.DOMAINS[x].hairColor}">${esc(C.DOMAINS[x].name)}</span>`).join(' ') : '?';
    const strength = knows(p, 'second') ? esc(grade(C, p.genes.giftStrength)) : '?';
    const traits = knows(p, 'all') ? (p.traits.map((t) => C.TRAITS[t]?.name).filter(Boolean).join(', ') || 'none') : '?';
    return `<li class="nu-row" data-id="${p.id}">
      ${chip(C, p, { hide: !g.length })}
      <span class="nu-body">
        <span class="nu-head"><b>${esc(p.name)}</b> ${p.age} · ${esc(C.HOUSES[p.house]?.name ?? '')}<span class="nu-next">${esc(nextCard(p))}</span></span>
        <span class="nu-grid">${stats}<span class="nu-cell${g.length ? '' : ' unknown'}"><b>The gift</b>${gift}</span><span class="nu-cell${strength === '?' ? ' unknown' : ''}"><b>Gift strength</b>${strength}</span><span class="nu-cell wide${traits === '?' ? ' unknown' : ''}"><b>Traits</b>${esc(traits)}</span></span>
      </span>
    </li>`;
  };
  root.innerHTML = `
    <button class="nu-bar" type="button" aria-expanded="${open}" id="nextup-toggle">
      <span class="nu-title">Next up</span>
      <span class="nu-chips">${kids.map((p) => chip(C, p, { hide: !knows(p, 'gift') })).join('')}</span>
      <span class="nu-arrow" aria-hidden="true">${open ? '▾' : '▴'}</span>
    </button>
    <div class="nu-drawer"${open ? '' : ' hidden'}>
      ${kids.length ? `<ol class="nu-rows">${kids.map(row).join('')}</ol>` : '<p class="nu-empty">No children on the roster.</p>'}
    </div>`;
  root.dataset.open = open;
  root.querySelector('#nextup-toggle').addEventListener('click', onToggle);
}
