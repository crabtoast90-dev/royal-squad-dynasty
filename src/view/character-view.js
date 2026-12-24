// The character card and the family view (A3, Brian's notes 6, 7, 9, 11): a sheet laid over the
// current screen. Tap anyone (a button with data-person: a card's name plate, the info button by a
// lineup row or an option, a battle report row, a next-up row) to open their card; the family view
// opens from the card or the year bar. Information only: it reads the sim's state and never
// changes it (no sim call here but pure reads). Only what the sim has revealed is shown:
// stats by shownStats(), the gift from revealed.gift, innate traits from 16 (revealed.all).
import { gearHtml, gearTap } from './gear-view.js';
const dying = (s, p) => !!s?.stash && !!s.pending?.dies && s.pending.subject === p.id; // their Fallen page is showing: they have died
import { portraitImg, shieldSvg } from './portrait.js';
import { esc, giftsShown, giftColors, giftNames, statGrade, chip, rating, outWhy, downsNote, nextGrowth, signHtml, reactChance } from './shared.js';
import { shownStats, stat } from '../dynasty/people.js';
import { figure, astro, nameplate, tags } from '../vesper/stage.js';
import { className } from '../dynasty/sim.js';
import { actionHtml } from '../dynasty/action-text.js';
import { giftPool } from '../dynasty/library.js';
import { allActions, isReaction, regulars, reactions, fighterStats } from '../dynasty/kit.js';

const ROLE = { child: 'Child', fighter: 'Fighter', elder: 'Elder (mentor)', gone: 'Left the roster', dead: 'Died', recruit: 'Recruit (not yet joined)', hired: 'Hired for this year' };
const DEEDS = [['battles', 'battles'], ['kills', 'kills'], ['downs', 'times downed'], ['saves', 'allies kept from falling'], ['untouched', 'battles untouched'], ['avenged', 'allies avenged'], ['bossKills', 'boss kills'], ['lastStanding', 'last one standing'], ['turned', 'reactions that turned a fight']];

export function createSheet({ data, getEra, canOpen, canGive = () => false, onGear = () => {} }) {
  const C = data.content;
  const el = document.createElement('div');
  el.id = 'sheet';
  el.className = 'sheet';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Character card');
  if (!data.real) el.dataset.old = '1'; // each mode has its own card; only the one being played is on the page (mount)
  let stack = []; // [{ kind: 'person', id } | { kind: 'family' }]
  // The game behind the sheet: inert while it is open, so Tab cannot reach options, rows or Back.
  const behind = () => ['table', 'nextup', 'back', 'fight'].map((id) => document.getElementById(id)).filter(Boolean);
  let opener = null;

  const find = (s, id) => s.people.find((x) => x.id === id) ?? s.pending?.candidates?.find((x) => x.id === id) ?? null;

  function open(entry, from) {
    const s = getEra();
    if (!s || (entry.kind === 'person' && !find(s, entry.id))) return;
    if (el.hidden) { if (!canOpen()) return; opener = from ?? document.activeElement; stack = []; }
    stack.push(entry);
    draw();
  }
  function back() { if (stack.length > 1) { stack.pop(); draw(); } }
  function close() {
    if (el.hidden) return;
    el.hidden = true;
    el.innerHTML = '';
    stack = [];
    document.body.classList.remove('sheet-open');
    for (const b of behind()) b.inert = false;
    opener?.focus?.({ preventScroll: true });
    opener = null;
  }

  function draw() {
    const s = getEra();
    const top = stack.at(-1);
    const body = top.kind === 'family' ? familyHtml(data, s) : personHtml(data, s, find(s, top.id));
    el.dataset.kind = top.kind;
    el.dataset.id = top.id ?? '';
    el.setAttribute('aria-label', top.kind === 'family' ? 'The families' : 'Character card');
    el.innerHTML = `<div class="sheet-panel">
      <div class="sheet-bar">
        ${stack.length > 1 ? '<button class="btn sheet-btn" id="sheet-back" type="button">‹ Back</button>' : '<span></span>'}
        ${top.kind === 'person' ? '<button class="btn sheet-btn" id="sheet-family" type="button">Family</button>' : ''}
        <button class="btn sheet-btn" id="sheet-close" type="button">Close ✕</button>
      </div>
      <div class="sheet-body">${body}</div>
    </div>`;
    el.hidden = false;
    if (data.real && top.kind === 'person') { const q = find(s, top.id), g = q ? giftsShown(q)[0] : null; el.dataset.tone = g ?? ''; }
    document.body.classList.add('sheet-open');
    for (const b of behind()) b.inert = true;
    el.querySelector('.sheet-panel').scrollTop = 0;
    el.querySelector('#sheet-close').focus({ preventScroll: true });
  }

  const again = () => { const at = el.querySelector('.sheet-panel').scrollTop; draw(); el.querySelector('.sheet-panel').scrollTop = at; };
  el.addEventListener('click', (e) => {
    if (e.target === el) return close(); // a tap on the scrim around the panel
    const b = e.target.closest('button');
    if (!b) return;
    if (gearTap(b, { s: getEra(), redraw: again, moved: () => { onGear(); again(); } })) return;
    if (b.id === 'sheet-close') close();
    else if (b.id === 'sheet-back') back();
    else if (b.id === 'sheet-family') open({ kind: 'family' });
    else if (b.dataset.person) open({ kind: 'person', id: b.dataset.person });
  });
  // Anywhere outside the sheet: a button with data-person opens that person, data-family the family view.
  document.addEventListener('click', (e) => {
    if (!el.hidden) return;
    const b = e.target.closest?.('[data-person], [data-family]');
    if (!b || el.contains(b) || !getEra() || !canOpen()) return; // during a beat the tap acts like any other (skips the beat)
    e.stopPropagation();
    if (b.dataset.family !== undefined) open({ kind: 'family' }, b);
    else open({ kind: 'person', id: b.dataset.person }, b);
  }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) { e.preventDefault(); close(); } });

  return {
    open: (id) => open({ kind: 'person', id }),
    openFamily: () => open({ kind: 'family' }),
    close,
    mount: (on) => { if (on) document.body.append(el); else el.remove(); },
    isOpen: () => !el.hidden,
    info: () => (el.hidden ? null : { kind: stack.at(-1).kind, id: stack.at(-1).id ?? null, depth: stack.length }),
  };

  // ---------- the character card ----------
  function personHtml(data, s, p) {
    const gs = giftsShown(p);
    const house = C.HOUSES[p.house];
    const known = shownStats(data, p);
    const all = !!p.revealed?.all;
    const r = rating(data, s, p);
    const cls = className(data, p);
    const disc = p.discipline ? C.DISCIPLINES[p.discipline] : null;
    const pct = (x) => `${Math.round(x * 100)}%`;

    const stats = C.STATS.map((k) => {
      const on = known.includes(k);
      // The grade shows when the sim reveals the stat; the number (with every card's bonus) only
      // from 16, when hidden traits that feed it are known too *(my call)*.
      const val = on && all && !data.real ? `<span class="cs-val">${Math.round(stat(data, p, k))}</span>` : '';
      return `<div class="cs-stat${on ? '' : ' unknown'}" data-stat="${k}" data-known="${on ? 1 : 0}"><b>${esc(C.STAT_NAMES[k])}</b><span class="cs-grade">${on ? esc(statGrade(data, p, k)) : '?'}</span>${val}</div>`;
    }).join('');

    const gift = gs.length
      ? gs.map((g) => {
        const d = C.DOMAINS[g];
        return `<div class="cs-gift" data-gift="${g}" style="--gift:${d.hairColor}"><div class="cs-gift-name">${esc(d.name)}${C.cloaks ? '' : `<span class="gift-hair">${esc(d.hair)}</span>`}</div>
          ${data.grid ? `<div class="cs-ability">${esc(data.grid.words.gift)}</div>` : data.real ? `<div class="cs-ability">${p.gifted ? `<b>${esc(data.combat.abilities[p.gifted[gs.indexOf(g)] ?? p.gifted[0]].name)}</b> is their gift action.` : `At 16 they get one of these: ${giftPool(data, g, 'start').map((k) => esc(data.combat.abilities[k].name)).join(', ').replace(/, ([^,]*)$/, ' or $1')}.`}${p.ranks.gift ? ` <span class="tag">${Math.round(p.ranks.gift * data.real.rankPower * 100)}% stronger</span>` : ''}</div>` : `<div class="cs-ability"><b>${esc(d.ability.name)}</b>${p.ranks.gift ? ` <span class="tag">Rank +${p.ranks.gift}</span>` : ''} ${esc(d.ability.text)}</div>`}
          ${data.real ? '' : `<div class="gift-id">${esc(d.identity)}</div>`}</div>`;
      }).join('')
      : `<p class="cs-unknown" data-gift="none">? <span>The gift wakes at 8.</span></p>`;

    const actions = data.real && disc ? actionsHtml(s, p) : '';
    const classHtml = disc && data.real
      ? `<div class="cs-class-name">${esc(disc.name)}</div><p class="cs-note">${esc(disc.identity)}. ${esc(C.STAT_NAMES[disc.main])} makes ${data.grid ? 'them hit harder' : 'its actions stronger'}.</p>${p.ranks.discipline ? `<div class="cs-ability"><b>Mentored</b> ${data.grid ? 'Hits' : 'Class actions hit and heal'} ${Math.round(p.ranks.discipline * data.real.rankPower * 100)}% harder</div>` : ''}${p.mastery ? `<div class="cs-ability"><b>Mastery: ${esc(C.MASTERIES[p.mastery].name)}</b> ${esc(C.MASTERIES[p.mastery].text)}</div>` : ''}${fightHtml(s, p)}`
      : disc
      ? `<div class="cs-class-name">${esc(cls)}</div><div class="opt-disc">${esc(disc.name)} · leans on ${esc(disc.leansOn)}</div>
        <div class="cs-ability"><b>${esc(disc.ability.name)}</b>${p.ranks.discipline ? ` <span class="tag">Rank +${p.ranks.discipline}</span>` : ''} ${esc(disc.ability.text)}</div>
        ${gifts(p).map((g) => { const u = C.CLASSES[g][p.discipline]; return `<div class="cs-ability"><b>${esc(u.name)}</b>${p.unique ? ` <span class="tag">+${pct(p.unique)}</span>` : ''} ${esc(u.text)}</div>`; }).join('')}
        ${p.mastery ? `<div class="cs-ability"><b>Mastery: ${esc(C.MASTERIES[p.mastery].name)}</b> ${esc(C.MASTERIES[p.mastery].text)}</div>` : ''}`
      : `<p class="cs-unknown">No class yet <span>Chosen at 16 (Coming of age).</span></p>`;

    // Traits show only once everything is known (16), as on the next-up board: before that some
    // were passed on by a hidden roll (an elder tutor's, a squire's), so none are shown at all.
    const visible = all ? p.traits.filter((t) => C.TRAITS[t]) : [];
    const pending = all ? (p.pendingDeeds ?? []).filter((t) => C.TRAITS[t] && !p.traits.includes(t)) : [];
    const traits = all
      ? `${visible.length ? visible.map((t) => `<div class="trait" data-trait="${t}"><b>${esc(C.TRAITS[t].name)}</b> ${esc(C.TRAITS[t].text)} <i>(${esc(C.TRAITS[t].gained)})</i></div>`).join('') : '<div class="trait">No traits</div>'}
      ${pending.length ? `<div class="trait">${data.real && !nextGrowth(s, p, true) ? 'Earned' : 'Earned, offered at the next Seasoned card'}: ${pending.map((t) => `<span class="tag">${esc(C.TRAITS[t].name)}</span>`).join(' ')}</div>` : ''}`
      : '<p class="cs-unknown" data-traits-hidden="1">? <span>Traits show when everything is known (16).</span></p>';

    const d = p.deeds ?? {};
    const deeds = DEEDS.filter(([k]) => k === 'battles' || d[k]).map(([k, w]) => `<span class="stat"><b>${d[k] ?? 0}</b> ${d[k] === 1 ? w.replace(/^(battle|kill|boss kill|reaction|time|allie)s /, '$1 ').replace(/^(battle|kill|boss kill)s$/, '$1').replace(/^allie /, 'ally ') : w}</span>`).join('');

    // Family: partner(s), parents, children.
    const pairs = s.pairs.filter((x) => x.a === p.id || x.b === p.id);
    const partnerLines = pairs.map((x) => {
      const o = find(s, x.a === p.id ? x.b : x.a);
      return o ? `<li>${whoBtn(o)}<span class="cs-rel">${esc(pairWords(x, o))}</span></li>` : '';
    });
    if (p.partner && !pairs.some((x) => x.a === p.partner || x.b === p.partner)) { const o = find(s, p.partner); if (o) partnerLines.push(`<li>${whoBtn(o)}<span class="cs-rel">${p.married ? 'Married' : 'Together'}</span></li>`); }
    const parents = p.parents.map((id) => find(s, id)).filter(Boolean);
    const kids = s.people.filter((x) => x.parents.includes(p.id)).sort((a, b) => b.age - a.age);
    const otherParent = (k) => { const o = k.parents.find((id) => id !== p.id); return o ? find(s, o)?.name : null; };
    const family = `
      <div class="reveal-label">Partner</div>
      ${partnerLines.length ? `<ul class="cs-people">${partnerLines.join('')}</ul>` : '<p class="cs-none">None</p>'}
      <div class="reveal-label">Parents</div>
      ${parents.length ? `<ul class="cs-people">${parents.map((x) => `<li>${whoBtn(x)}</li>`).join('')}${parents.length < 2 && p.parents.length ? '<li class="cs-none">The other parent is not on the roster</li>' : ''}</ul>` : `<p class="cs-none">Not on the roster</p>`}
      <div class="reveal-label">Children</div>
      ${kids.length ? `<ul class="cs-people">${kids.map((k) => `<li>${whoBtn(k)}${otherParent(k) ? `<span class="cs-rel">with ${esc(otherParent(k))}</span>` : ''}</li>`).join('')}</ul>` : '<p class="cs-none">None</p>'}`;

    const bonds = Object.entries(s.bonds).map(([k, v]) => { const [a, b] = k.split('|'); return a === p.id ? [b, v] : b === p.id ? [a, v] : null; })
      .filter(Boolean).map(([id, v]) => [find(s, id), v]).filter(([o, v]) => o && v > 0 && ['child', 'fighter', 'elder'].includes(o.role))
      .sort((x, y) => y[1] - x[1] || (x[0].id < y[0].id ? -1 : 1)).slice(0, 4);

    const story = (p.history ?? []).map((h) => { const m = h.match(/^(\d+): (.*)$/); return `<li>${m ? `<b>Year ${m[1]}</b> ${esc(m[2])}` : esc(h)}</li>`; });

    const statsHtml = `<section class="reveal cs-sec cs-top"><div class="reveal-label">Stats</div><div class="cs-stats">${stats}</div>${all ? '' : `<p class="cs-note">"?": not revealed yet. ${data.real ? 'One grade shows at 4, the Gift at 8, one more at 12, and everything at 16.' : 'Two grades show at 4, the Gift at 8, the rest at 12.'}</p>`}</section>`;
    return `<article class="cs" data-person-card="${esc(p.id)}" data-role="${esc(p.role)}">
      <div class="cs-left">
        ${data.real ? `<header class="card-title"><h2>${esc(roleOf(p))}</h2></header>${astro()}${figure(C, p)}${nameplate(p, tags(C, p), { more: false })}` : `<header class="ribbon card-title"><h2>${esc(roleOf(p))}</h2></header>
        <figure class="portrait cs-portrait">${portraitImg(C, p, giftColors(C, gs), giftNames(C, gs))}<figcaption>Stand-in portrait</figcaption></figure>
        <div class="plate"><div class="name">${esc(p.name)}</div><div class="meta">Age ${p.age} · ${shieldSvg(house?.color ?? 'var(--color-line)')} ${esc(house?.name ?? '')}</div></div>`}
        <div class="cs-rating" data-rating="${r.value ?? '?'}"><span class="cs-rating-n">${r.value ?? '?'}</span><span class="cs-rating-l">Rating</span>${r.why ? `<span class="cs-rating-why">${esc(r.why)}</span>` : data.real ? '<span class="cs-rating-why">How much they add to a fight</span>' : ''}</div>
      </div>
      <div class="cs-right">
        ${data.real ? `${health(s, p)}<section class="cs-signs">${signHtml(data, p)}${dying(s, p) ? '' : gearHtml(data, s, p, { locked: !canGive() })}</section>${statsHtml}` : ''}
        <section class="reveal cs-sec"><div class="reveal-label">Class</div>${classHtml}</section>
        ${actions}
        ${data.real ? '' : statsHtml}
        <section class="reveal cs-sec"><div class="reveal-label">The gift</div>${gift}</section>
        <section class="reveal cs-sec cs-traits"><div class="reveal-label">Traits</div>${traits}</section>
        ${p.role === 'child' ? '' : `<section class="reveal cs-sec"><div class="reveal-label">Deeds</div><div class="stats">${deeds}</div></section>`}
        <section class="reveal cs-sec cs-family">${family}</section>
        ${bonds.length ? `<section class="reveal cs-sec"><div class="reveal-label">Strongest bonds</div><ul class="cs-people">${bonds.map(([o, v]) => `<li>${whoBtn(o)}<span class="cs-rel">Bond ${Math.round(v * 10) / 10}</span></li>`).join('')}</ul></section>` : ''}
        ${story.length ? `<section class="reveal cs-sec cs-story"><div class="reveal-label">Their story</div><ul>${story.join('')}</ul></section>` : ''}
      </div>
    </article>`;
  }

  // Hurt, away, or one step from death: the first thing on the card.
  function health(s, p) {
    const w = p.role === 'fighter' ? outWhy(s, p) : null, d = p.role === 'fighter' ? downsNote(data, p) : '';
    return w || d || p.sitOutYear > s.year ? `<p class="v-hurt${w?.hurt || !w || p.downs >= data.roster.deathOnDown - 1 ? '' : ' away'}">${esc([p.role === 'fighter' && p.sitOutYear > s.year && p.downs < data.roster.deathOnDown && s.year < s.years ? data.grid ? p.hurtUntil > s.year ? 'Injured: misses the next fight' : 'Raising a child: misses the next fight' : 'Injured: cannot fight next year' : '', w ? `Cannot fight this year: ${w.text}` : '', d].filter(Boolean).join('. '))}.</p>` : '';
  }
  // Eight-year era: every action the class has, and the gift's. The ones not learned yet are shown, locked, with when they can be.
  function actionsHtml(s, p) {
    if (data.grid) return `<section class="reveal cs-sec cs-actions"><div class="reveal-label">Their ability: every third turn</div><ul><li class="cs-act"><b>${esc(data.combat.abilities[p.known[0]].name)}</b>${p.honed?.length ? ' <span class="tag su-honed">Mastered</span>' : ''}<span>${actionHtml(data, p.known[0], fighterStats(data, p, s))}</span></li></ul></section>`;
    const AB = data.combat.abilities, who = p.discipline ? fighterStats(data, p, s) : null, li = (k, on, note = '') => `<li class="cs-act${on ? '' : ' locked'}" data-action="${k}" data-known="${on ? 1 : 0}"><b>${on ? '' : '<span class="cs-lock" aria-hidden="true"></span>'}${esc(AB[k].name)}</b>${note}<span>${actionHtml(data, k, who)}</span></li>`;
    const all = allActions(data, p), nth = (k) => (p.honed?.includes(k) ? ` <span class="tag su-honed">Mastered${isReaction(data, k) ? `: fires ${reactChance(data, p, k)}%` : ''}</span>` : '') + (p.order.includes(k) ? ` <span class="tag">${['1st', '2nd', '3rd'][p.order.indexOf(k)]}</span>` : p.react.includes(k) ? ' <span class="tag">Ready</span>' : '');
    const part = (react) => (react ? reactions : regulars)(data, p).map((k) => li(k, true, `${AB[k].gift ? ' <span class="tag su-gift">Gift</span>' : ''}${nth(k)}`)).join('');
    const left = all.filter((k) => !p.known.includes(k)), next = left.length ? nextGrowth(s, p) : 0, names = (react) => left.filter((k) => isReaction(data, k) === react).map((k) => `<span title="${esc(AB[k].text)}">${esc(AB[k].name)}</span>`).join(', ');
    return `<section class="reveal cs-sec cs-actions"><div class="reveal-label">Regular Actions: three in order, each round</div><ul>${part(false)}</ul>
      <div class="reveal-label">Reactions: ${reactChance(data, p)}% chance when its moment comes, at most once a round</div><ul>${part(true)}</ul>${next ? `<p class="cs-note">Next growth moment ${next === p.age ? 'this year' : `at ${next}`}: they choose one of three from what they do not know yet.</p>` : ''}${left.length ? `<details class="cs-lib"><summary>Everything they could still learn (${left.length})</summary><p><b>Regular Actions</b> ${names(false)}</p><p><b>Reactions</b> ${names(true)}</p></details>` : ''}</section>`;
  }
  // The numbers the fight will use, from stats, age, traits and class (bonds are added by who stands beside them).
  function fightHtml(s, p) {
    if (data.grid) return `<div class="cs-fight">${data.grid.numbers(data, p, s).map(([n, v]) => `<span class="stat"><b>${n}</b> ${v}</span>`).join('')}</div>`;
    const f = fighterStats(data, p, s);
    return `<div class="cs-fight">${[['Health', f.health], ['Class power', `${f.power}%`], ['Gift power', `${f.giftPower}%`], ['Agility', f.agility], ['Crit', `${f.crit}%`], ['Dodge', `${f.dodge}%`], ['Armor', f.armor]].map(([n, v]) => `<span class="stat"><b>${n}</b> ${v}</span>`).join('')}</div>`;
  }

  // A tappable person: small framed portrait, name, age and role.
  function roleOf(o) { return dying(getEra(), o) ? ROLE.dead : ROLE[o.role] ?? o.role; }
  function whoBtn(o) {
    return `<button class="who" type="button" data-person="${esc(o.id)}">${chip(C, o)}<span class="who-body"><b>${esc(o.name)}</b><span>${o.age} · ${esc(roleOf(o))}</span></span></button>`;
  }

  function pairWords(x, o) {
    if (x.status === 'married') return x.wedYear > 0 ? `Married (year ${x.wedYear})` : 'Married';
    if (x.status === 'courting') return 'Guided together: a child is due';
    if (x.status === 'born') return 'A child together; they wed or part next year';
    if (x.status === 'separated') return 'Parted';
    if (x.status === 'ended') return o.role === 'dead' ? 'Together until they died' : 'No longer together';
    return '';
  }

  // ---------- the family view ----------
  function familyHtml(data, s) {
    const people = s.people;
    const groups = new Map();
    const key = (ids) => [...ids].sort().join('|');
    const group = (ids) => { const k = key(ids); if (!groups.has(k)) groups.set(k, { ids: [...ids].sort(), pair: null, kids: [] }); return groups.get(k); };
    for (const x of s.pairs) group([x.a, x.b]).pair = x;
    for (const p of people) if (p.parents.length) group(p.parents).kids.push(p);
    for (const p of people) if (p.partner && p.married) { const g = group([p.id, p.partner]); g.married = true; }
    const rank = (g) => (g.pair?.status === 'married' || g.married ? 0 : g.pair && ['courting', 'born'].includes(g.pair.status) ? 1 : g.kids.length ? 2 : 3);
    const list = [...groups.values()].filter((g) => g.ids.every((id) => people.some((x) => x.id === id))).sort((a, b) => rank(a) - rank(b) || Math.max(...people.filter((x) => b.ids.includes(x.id)).map((x) => x.age)) - Math.max(...people.filter((x) => a.ids.includes(x.id)).map((x) => x.age)));
    const status = (g) => {
      if (g.ids.length === 1) return 'The other parent is not on the roster';
      const [a, b] = g.ids.map((id) => people.find((x) => x.id === id));
      if (g.pair) return pairWords(g.pair, a.role === 'dead' ? a : b);
      return g.married ? 'Married' : 'Parents';
    };
    const couples = list.map((g) => `<li class="fam-couple" data-status="${esc(g.pair?.status ?? (g.married ? 'married' : 'parents'))}">
      <div class="fam-parents">${g.ids.map((id) => whoBtn(people.find((x) => x.id === id))).join('<span class="fam-knot" aria-hidden="true">♥</span>')}</div>
      <div class="fam-status">${esc(status(g))}</div>
      ${g.kids.length ? `<div class="fam-kids"><span class="fam-label">Children</span>${g.kids.sort((a, b) => b.age - a.age).map(whoBtn).join('')}</div>` : '<div class="fam-kids fam-none">No children yet</div>'}
    </li>`).join('');
    const houses = Object.entries(C.HOUSES).map(([h, house]) => {
      const members = people.filter((p) => p.house === h).sort((a, b) => a.generation - b.generation || b.age - a.age);
      if (!members.length) return '';
      return `<section class="reveal fam-house"><div class="fam-house-name">${shieldSvg(house.color)} ${esc(house.name)} <span class="fam-house-gift">founding gift ${esc(C.DOMAINS[house.gift].name)}</span></div>
        <ul class="fam-members">${members.map((p) => {
          const par = p.parents.map((id) => people.find((x) => x.id === id)?.name).filter(Boolean);
          const partner = p.partner ? people.find((x) => x.id === p.partner) : null;
          const bits = [par.length ? `child of ${par.join(' and ')}` : 'founding generation', partner ? `${p.married ? 'married to' : 'with'} ${partner.name}` : ''].filter(Boolean);
          return `<li class="fam-member${['dead', 'gone'].includes(p.role) ? ' past' : ''}">${whoBtn(p)}<span class="cs-rel">${esc(bits.join('; '))}</span></li>`;
        }).join('')}</ul></section>`;
    }).join('');
    return `<article class="fam">
      <header class="ribbon card-title"><h2>The families</h2></header>
      <section class="reveal cs-sec"><div class="reveal-label">Couples and their children</div><ol class="fam-couples">${couples || '<li class="cs-none">No couples yet</li>'}</ol></section>
      <div class="ribbon pick-label"><span>Family lines</span></div>
      <div class="fam-houses">${houses}</div>
    </article>`;
  }
}

const gifts = (p) => p.genes.expressed;
