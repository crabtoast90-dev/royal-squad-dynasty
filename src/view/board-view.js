// The "next up" board: a drawer at the bottom of the screen with one row per child, filling in
// as the sim reveals their genes: two stat grades at 4, the gift (its color and its Gift grade)
// at 8, the rest of the stats at 12, everything at 16. Unrevealed cells show "?".
// hide = { id, level }: the card on screen is about to reveal this level for this child (its beat
// has not played), so the board keeps it hidden too.
import { esc, chip, statGrade, signChips } from './shared.js';
import { shownStats } from '../dynasty/people.js';
import { bossYear } from '../dynasty/eras.js';

const LEVELS = ['first', 'gift', 'second', 'all'];

export function renderBoard(root, { data, s, open, hide, onToggle }) {
  const C = data.content;
  const kids = s.people.filter((p) => p.role === 'child').sort((a, b) => b.age - a.age || (a.id < b.id ? -1 : 1));
  const knows = (p, level) => p.revealed[level] && !(hide && hide.id === p.id && LEVELS.indexOf(level) >= LEVELS.indexOf(hide.level));
  const nextCard = (p) => {
    const m = Object.entries(C.MILESTONES).find(([, x]) => typeof x.age === 'number' && x.age > p.age && (!data.real || (s.year + x.age - p.age < s.years + (x.age === 16 ? 1 : 0) && !(s.year + 16 - p.age > s.years && data.real.quietAges.includes(x.age)))));
    return m ? `${m[1].name} at ${m[1].age}` : '';
  };
  const row = (p) => {
    const known = shownStats(data, p, (level) => knows(p, level));
    const stats = C.STATS.map((k) => {
      const shown = known.includes(k);
      return `<span class="nu-cell${shown ? '' : ' unknown'}"><b>${esc(C.STAT_NAMES[k])}</b>${shown ? esc(statGrade(data, p, k, knows(p, 'all'))) : '?'}</span>`;
    }).join('');
    const g = knows(p, 'gift') ? p.genes.expressed : [];
    const gift = g.length ? g.map((x) => `<span class="nu-gift" style="--gift:${C.DOMAINS[x].hairColor}">${esc(C.DOMAINS[x].name)}</span>`).join(' ') : '?';
    const traits = data.real ? '' : knows(p, 'all') ? (p.traits.map((t) => C.TRAITS[t]?.name).filter(Boolean).join(', ') || 'none') : '?';
    return `<li class="nu-row" data-id="${p.id}">
      <button class="nu-who" type="button" data-person="${esc(p.id)}" aria-label="${esc(p.name)}: character card">${chip(C, { ...p, revealed: { ...p.revealed, all: knows(p, 'all') } }, { hide: !g.length })}</button>
      <span class="nu-body">
        <span class="nu-head"><b>${esc(p.name)}</b> ${p.age} · ${esc(C.HOUSES[p.house]?.name ?? '')}<span class="nu-next">${esc(nextCard(p))}</span></span>
        <span class="nu-grid">${stats}<span class="nu-cell${g.length ? '' : ' unknown'}"><b>${data.real ? 'Domain' : 'The gift'}</b>${gift}</span>${data.real ? `<span class="nu-cell wide"><b>Signature</b>${signChips(data, p)}</span>` : `<span class="nu-cell wide${traits === '?' ? ' unknown' : ''}"><b>Traits</b>${esc(traits)}</span>`}</span>
      </span>
    </li>`;
  };
  // The two nearest moments, in words, beside the hoods (eight-year era).
  const WORDS = { 4: (n) => `${n}'s first steps`, 8: (n) => `${n}'s gift wakes`, 12: (n) => `${n}'s squire year`, 16: (n) => `${n} comes of age` };
  // the grid era: a fight every second year, and what it will be
  const next = data.grid?.nextFight(data, s), away = next ? next.year - s.year : 0, fight = next ? `<b class="nu-size">${!away ? 'This year' : away === 1 ? 'Next year' : `In ${away} years`}: ${esc(next.title)}, ${next.bring} fighters</b>` : '';
  const n = data.grid ? 0 : data.real ? s.sizes[s.year + (s.metrics.wins.length >= s.year ? 1 : 0)] : 0, size = n && s.metrics.wins.length < s.years ? `<b class="nu-size">${s.metrics.wins.length >= s.year ? 'Next year' : 'This year'}: you field ${n}</b>` : '';
  const left = bossYear(data, s.year + (s.metrics.wins.length >= s.year ? 1 : 0)) - s.year, boss = data.grid || !data.real || left > 3 || s.metrics.wins.length >= s.years ? '' : left ? `<b>The boss comes ${left === 1 ? 'next year' : `in ${left} years`}</b>` : '<b>The boss is here</b>';
  const soon = !data.real ? '' : kids.map((p) => { const at = [4, 8, 12, 16].find((a) => a > p.age && !(s.year + 16 - p.age > s.years && data.real.quietAges.includes(a))); return [at - p.age, WORDS[at]?.(p.name)]; }).filter(([n, w]) => w && (w.includes('of age') ? s.year + n <= s.years : s.year + n < s.years)).sort((a, b) => a[0] - b[0]).slice(0, 2).map(([n, w]) => `${esc(w)} ${n === 1 ? 'next year' : `in ${n} years`}`).join(' · ');
  root.innerHTML = `
    <button class="nu-bar" type="button" aria-expanded="${open}" id="nextup-toggle">
      <span class="nu-title">Next up</span>
      <span class="nu-chips">${kids.map((p) => chip(C, { ...p, revealed: { ...p.revealed, all: knows(p, 'all') } }, { hide: !knows(p, 'gift') })).join('')}</span>${soon || boss || size || fight ? `<span class="nu-soon">${[fight, size, boss, soon].filter(Boolean).join(' · ')}</span>` : ''}
      <span class="nu-arrow" aria-hidden="true">${open ? '▾' : '▴'}</span>
    </button>
    <div class="nu-drawer"${open ? '' : ' hidden'}>
      ${kids.length ? `<ol class="nu-rows">${kids.map(row).join('')}</ol>` : '<p class="nu-empty">No children on the roster.</p>'}
    </div>`;
  root.dataset.open = open;
  root.querySelector('#nextup-toggle').addEventListener('click', onToggle);
}
