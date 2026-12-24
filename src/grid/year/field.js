// The grid fight as the year loop's battle screen (src/view/dynasty.js): placing the squad, then playing the fight. It gives the sim the squad as
// a plan, and the plan grows by one entry with every order the player gives, so a closed page picks the fight up where it was.
import { createGridFight } from '../play.js';
import { portraitFile } from '../../view/portrait.js';
import { lineupBlockers } from '../../dynasty/sim.js';
import { PLACES } from '../../dynasty/kit.js';
import { bond } from '../../dynasty/people.js';
import { fromCompany } from '../../dynasty/kit.js';
import { rating } from '../../view/shared.js';
import { sound } from '../../fight/sound.js';
import { YEAR_BOARD as G, boardOf, unit, pickFour } from './rules.js';
import { renderReport } from './report.js';

const BASE = import.meta.env?.BASE_URL ?? '/';
export function createField({ root, onLeave, openCard }) {
  let now = null; // { data, s }
  const who = (id) => now.s.people.find((p) => p.id === id);
  const game = createGridFight({ root, G, faceOf: (u) => (u.ref ? `${BASE}portraits/${portraitFile(now.data.content, who(u.ref))}.webp` : null) });
  const words = (l) => l.join(', ').replace(/, ([^,]*)$/, ' and $1');
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  // whom of those free to fight this year someone belongs with: their spouse, their close friends, their family
  function ties(p) {
    const { data, s } = now, out = [];
    for (const id of s.pending.available) { const o = who(id); if (id === p.id) continue; const kin = (o.parents ?? []).includes(p.id) ? 'child' : (p.parents ?? []).includes(id) ? 'parent' : (p.parents ?? []).some((x) => x && (o.parents ?? []).includes(x)) ? 'sibling' : null;
      if (p.married && p.partner === id) out.push({ id, k: 'wed', say: o.name }); else if (bond(s, p.id, id) >= data.pairing.bondThreshold) out.push({ id, k: 'bond', say: kin ? `${o.name} (${kin})` : o.name }); else if (kin) out.push({ id, k: 'kin', say: `${kin}: ${o.name}` }); }
    return out.sort((a, b) => 'wbk'.indexOf(a.k[0]) - 'wbk'.indexOf(b.k[0]));
  }
  // the pairs on the board, and what standing together gives each of them
  function together(on) {
    const { data, s } = now, l = on.map(who), pairs = []; l.forEach((a, i) => l.slice(i + 1).forEach((b) => { if (a.married && a.partner === b.id) pairs.push(`<li class="wed">♥ ${esc(a.name)} and ${esc(b.name)}, married</li>`); else if (bond(s, a.id, b.id) >= data.pairing.bondThreshold) pairs.push(`<li>+ ${esc(a.name)} and ${esc(b.name)}, bonded</li>`); }));
    const gain = l.map((p) => [p.name, Math.round(fromCompany(data, p, s, l).all * 100)]).filter((x) => x[1] > 0);
    return `<h3>Fighting together</h3>${pairs.length ? `<ul>${pairs.join('')}</ul>` : '<p>No close pairs in this four.</p>'}${gain.length ? `<p class="g-gain">More damage from it: ${gain.map(([n, v]) => `${esc(n)} ${v}%`).join(', ')}.</p>` : ''}`;
  }
  // someone on the board as they are beside these people
  function squad(id, on) {
    const { data, s } = now, p = who(id), beside = on.filter((x) => x !== id).map(who), u = unit(data, p, s, [p, ...beside]);
    const wed = beside.find((o) => p.partner === o.id && p.married), close = beside.filter((o) => o !== wed && bond(s, o.id, id) >= data.pairing.bondThreshold);
    return { ...u, age: p.age, rate: rating(data, s, p).value ?? '?', ties: ties(p), note: [p.early === s.year ? 'Back early from an injury: too few could fight.' : '', wed ? `Beside ${wed.name}, whom they married.` : '', close.length ? `Bonded with ${words(close.map((o) => o.name))}.` : ''].filter(Boolean).join(' ') };
  }
  const year = (s) => ({ name: `Year ${s.year}`, title: s.foes.name, board: boardOf(s.foes), foes: structuredClone(s.foes.units), seed: s.foes.seed, onLeave });

  function place({ data, s, onGo }) {
    now = { data, s }; const first = pickFour(data, s, s.lastFour ?? []), on = first.map((u) => u.id), rest = s.pending.available.filter((id) => !on.includes(id));
    game.open({ ...year(s), limit: s.pending.size, squad, together, mine: [...on, ...rest].map((id) => ({ ...squad(id, on), spot: first.find((u) => u.id === id)?.spot ?? null })),
      blocked(chosen, id) { const l = lineupBlockers(s, chosen, id); return l.length ? `${who(id).name} will not fight beside ${words(l.map((x) => who(x).name))}.` : ''; },
      onCard: openCard,
      onPlaced(l) { onGo(l.map((u, i) => ({ id: u.ref, at: PLACES[i], order: [G.classes[u.cls].ability], react: [], spot: [...u.spot], ...(i ? {} : { orders: [] }) }))); } });
  }
  function fight({ data, s, plan, onOrder, onDone }) {
    now = { data, s }; plan[0].orders ??= []; 
    const go = { onOrder(o) { plan[0].orders.push(o); onOrder(); }, onDone: () => { result = game.fight.over; onDone(); } };
    if (game.fight && !plan[0].orders.length && !root.hidden && game.placed) { game.attach(go); return; }
    const open = () => game.open({ ...year(s), ...go, mine: plan.map((u) => ({ ...unit(data, who(u.id), s, plan.map((x) => who(x.id))), spot: u.spot })), resume: plan[0].orders });
    try { open(); } catch (e) { console.warn(`this fight starts over: ${e.message}`); plan[0].orders = []; open(); game.say('The game was updated since you left, so this fight starts over.'); } // orders given under older numbers
  }
  let result = null;
  const muteText = () => { const b = document.getElementById('mute'); if (b) { b.setAttribute('aria-label', sound.muted ? 'Sound: off' : 'Sound: on'); b.setAttribute('aria-pressed', String(!sound.muted)); } };
  document.addEventListener('click', (e) => { if (e.target.closest?.('#mute')) { sound.mute(!sound.muted); muteText(); } });
  document.addEventListener('click', (e) => { const b = e.target.closest?.('.vesper button'); if (b && !root.contains(b)) sound.cue(b.matches('.option:not(.continue)') ? 'pick' : 'tap'); }, true);
  addEventListener('keydown', (e) => { if (e.key !== 'm' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('#fb-window:not([hidden])') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; sound.mute(!sound.muted); muteText(); });
  return {
    place, fight, refresh: () => game.refresh(), close: () => game.close(), report: renderReport, muteText, game,
    music: (n) => sound.music(n), cue: (n) => sound.cue(n), air: (n) => sound.air(n), isOpen: () => !root.hidden, canvas: root.querySelector('.g-board'),
    update: (dt) => game.tick(dt * 1000), state: () => (root.hidden ? { result } : { ...game.state(), result }),
  };
}
