// The lineup: pick 5 of the available fighters (tap to toggle). Kept-apart pairs are blocked with
// the reason shown; the bonds between the picked fighters are drawn as lines with their level.
// Only reads the sim's pending lineup; the squad goes back in through onGo(ids).
import { esc, person, chip } from './shared.js';
import { power, className } from '../dynasty/sim.js';
import { pairKey, bond } from '../dynasty/people.js';

export function renderLineup(root, { data, s, q, sel, onToggle, onGo }) {
  const C = data.content;
  const avail = new Set(q.available);
  const fighters = s.people.filter((x) => x.role === 'fighter');
  const ordered = [...fighters.filter((f) => avail.has(f.id)), ...fighters.filter((f) => !avail.has(f.id))];
  const apartFrom = (id) => sel.filter((o) => o !== id && (s.noDeploy[pairKey(o, id)] ?? 0) >= s.year);
  const need = needed(q);
  const ready = sel.length >= need && sel.length <= q.size;

  const row = (f) => {
    const on = sel.includes(f.id);
    const out = !avail.has(f.id);
    const blockers = out || on ? [] : apartFrom(f.id);
    const full = !on && !out && sel.length >= q.size;
    const bonds = sel.filter((o) => o !== f.id).map((o) => [person(s, o), bond(s, f.id, o)]).sort((a, b) => b[1] - a[1]);
    const why = out ? 'Sits out this year' : blockers.length ? blockers.map((o) => `Kept apart from ${person(s, o).name} until after year ${s.noDeploy[pairKey(o, f.id)]} (they parted)`).join('; ') : '';
    return `<li><button class="fighter${on ? ' on' : ''}${out ? ' out' : ''}${blockers.length ? ' blocked' : ''}${full ? ' full' : ''}" data-id="${f.id}" type="button" aria-pressed="${on}"${out ? ' disabled' : ''}>
      ${chip(C, f)}
      <span class="f-body">
        <span class="f-line"><b class="f-name">${esc(f.name)}</b> <span class="f-age">${f.age}</span> <span class="f-class">${esc(className(data, f) ?? '')}</span></span>
        <span class="f-line f-soft">Strength ${Math.round(power(data, f, s))}${f.partner && f.married ? ` · married to ${esc(person(s, f.partner)?.name ?? '')}` : ''}${f.downs ? ` · downed ${f.downs}x` : ''}</span>
        ${why ? `<span class="f-why">${esc(why)}</span>` : bonds.length ? `<span class="f-line f-bonds">${bonds.map(([o, b]) => `<span class="f-bond">${esc(o.name)} ${fmt(b)}</span>`).join('')}</span>` : ''}
      </span>
      <span class="f-check" aria-hidden="true"></span>
    </button></li>`;
  };

  const pairs = [];
  for (let i = 0; i < sel.length; i++) for (let j = i + 1; j < sel.length; j++) pairs.push([person(s, sel[i]), person(s, sel[j]), bond(s, sel[i], sel[j])]);
  pairs.sort((a, b) => b[2] - a[2]);
  const top = Math.max(8, ...pairs.map((x) => x[2]));

  root.innerHTML = `
  <section class="lineup" data-type="lineup">
    <header class="ribbon card-title"><h2>${esc(q.title)}</h2></header>
    <p class="lineup-hint">Pick ${q.size} of the ${q.available.length} who can fight. Fighting side by side builds bonds.</p>
    <ol class="roster">${ordered.map(row).join('')}</ol>
    <section class="bond-lines reveal">
      <div class="reveal-label">Bonds in this squad</div>
      ${pairs.length ? pairs.map(([a, b, v]) => `<div class="bond-line"><span class="bl-name">${esc(a.name)}</span><span class="bl-rope" style="--w:${Math.max(0.08, v / top)}"><span class="bl-level">${fmt(v)}${a.partner === b.id && a.married ? ' · married' : ''}</span></span><span class="bl-name">${esc(b.name)}</span></div>`).join('') : '<p>Pick fighters to see their bonds.</p>'}
    </section>
    <div class="go-bar"><button id="to-battle" class="btn primary go" type="button"${ready ? '' : ' disabled'}>To battle (${sel.length} of ${q.size})</button></div>
  </section>`;
  root.querySelectorAll('.fighter').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.id;
    if (b.classList.contains('blocked') || b.classList.contains('out')) return; // the reason is already shown on the button
    onToggle(id);
  }));
  root.querySelector('#to-battle').addEventListener('click', () => ready && onGo([...sel]));
}

const fmt = (b) => String(Math.round(b * 10) / 10);

// How many the sim needs (a separated pair can cost a place): the same rule as choose().
export function needed(q) {
  const valid = new Set(q.available);
  return Math.max(1, Math.min(q.size, q.available.length) - q.apart.filter(([a, b]) => valid.has(a) && valid.has(b)).length);
}
