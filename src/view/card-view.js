// Draws any card the sim holds (s.pending), in the framed-portrait look (DESIGN.md): the title on
// a ribbon over the subject's framed portrait (two smaller frames for a pair), the name on a
// brass plate, the reveal on a scroll, the options as ribbon banners. Shows only what the sim
// decided; picking an option calls onPick(index). The reveal beat (The gift wakes, Coming of
// age) is timed by the dynasty screen through CSS variables on the card (see dynasty.js).
import { portraitImg, shieldSvg } from './portrait.js';
import { regulars, reactions, pushedOut, waits, fighterStats } from '../dynasty/kit.js';
import { actionHtml, actionText, actionShort } from '../dynasty/action-text.js';
import { giftPool } from '../dynasty/library.js';
import { shownStats, letter, geneStat } from '../dynasty/people.js';
import { figure, astro, nameplate, tags as factTags } from '../vesper/stage.js';
import { asClass, afterPick } from '../dynasty/sim.js';
import { esc, person, pct, rating, ratingBadge, giftsShown, giftColors, giftNames, statGrade, signHtml, signChip, signChips, signsOf, chip, infoBtn, outWhy, downsNote } from './shared.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const NO_PICK = new Set(['wedorparted', 'downed']);
const GROWTH = new Set(['firststeps', 'giftwakes', 'squire', 'comingofage', 'seasoned', 'mastery']); // the cards where someone grows: their Rating stands on them (Brian, 2026-12-23)
export const BEAT_CARDS = new Set(['giftwakes', 'comingofage']);

// What this pick does to their Rating: "D+ → C-" (eight-year era, grown-ups). Brian's note on seeing the rank while choosing growth.
const MOVES = new Set(['seasoned', 'mastery']);
export function rateMove(data, s, card, o) {
  if (!data.real || !MOVES.has(card.type)) return null;
  const from = rating(data, s, person(s, card.subject)).value, n = afterPick(data, s, card, o), to = rating(data, n.s, n.p).value;
  return from && to ? [from, to] : null;
}
const CONDITIONAL = new Set(['tactician', 'inspiring', 'teacher']); // worth something only with others, so a Rating cannot show it
const rateHtml = (m, o) => (m ? `<b class="opt-rate">${CONDITIONAL.has(o?.trait ?? o?.kind) ? 'Not counted in the Rating' : m[0] === m[1] ? `Rating stays ${m[0]}` : `Rating ${m[0]} → ${m[1]}`}</b>` : '');
// When a child can first fight, so what is spent on them is spent knowingly.
export function agesInto(s, p) {
  const y = s.year + 16 - p.age;
  return y > s.years ? 'They come of age after this era ends: too young to fight in it.' : `They come of age in year ${y}.`;
}
const kidLine = (data, s, p) => `${signsOf(data, p).map((g) => `<div class="v-kidsign">${signChip(data, g.id)} ${esc(g.text)}</div>`).join('')}<p class="v-small">${agesInto(s, p)}</p>`; // what they were born with, on every card of childhood
const TITLES = { wed: 'They wed', parted: 'They part' };
const titleOf = (s, card) => (card.type === 'downed' && card.dies ? 'Fallen' : card.type === 'wedorparted' ? TITLES[card.result] : card.type === 'stepsdown' ? `${person(s, card.subject).name} joins the fighters` : card.title);

export function renderCard(root, { data, s, card, onPick }) {
  const C = data.content;
  const p = card.subject ? person(s, card.subject) : null;
  const p2 = card.subject2 ? person(s, card.subject2) : null;
  const meta = C.MILESTONES[card.type] ?? C.EVENTS[card.type] ?? {};
  // The gift wakes shows the gift it reveals; any other card shows only what was revealed before.
  const shown = (x) => (x === p && card.type === 'giftwakes' ? x.genes.expressed : giftsShown(x));
  const gifts = shown(p);
  const colors = giftColors(C, gifts);
  const pair = !!p2;

  const frame = (x, small) => `<figure class="portrait${small ? ' portrait-half' : ''}">${portraitImg(C, x, giftColors(C, shown(x)), giftNames(C, shown(x)))}<figcaption>Stand-in portrait</figcaption></figure>`;
  const plate = (x) => {
    const house = C.HOUSES[x.house];
    return `<button class="plate who-plate" type="button" data-person="${esc(x.id)}" aria-label="${esc(x.name)}: open their character card"><span class="name">${esc(x.name)}</span><span class="meta">Age ${x.age} · ${shieldSvg(house?.color ?? 'var(--color-line)')} ${esc(house?.name ?? '')}<span class="plate-more">Card ›</span></span></button>`;
  };
  const parents = p && !pair ? p.parents.map((id) => person(s, id)).filter(Boolean) : [];

  const reveal = revealHtml(data, s, card, p, p2);
  const opts = card.options.map((o, i) => optionHtml(data, s, card, o, i)).join('');
  const tagsUsed = [...new Set(card.options.flatMap((o) => o.tags ?? []))];
  const pickLabel = NO_PICK.has(card.type) ? '' : meta.pick ?? PICK_LABEL[card.type] ?? 'Choose';

  const kin = parents.length ? `<div class="parents">Child of ${parents.map((x) => `${esc(x.name)}${giftsShown(x).length ? ` (${esc(C.DOMAINS[x.genes.expressed[0]].name)})` : ''}`).join(' and ')}</div>` : '';
  // Eight-year era: the person is the layout (src/vesper). Same card, same parts; the figure and the name take the frame's place.
  const left = data.real ? `<header class="card-title"><h2>${esc(titleOf(s, card))}</h2></header>
      ${p ? `${astro()}${figure(C, p, gifts)}${pair ? figure(C, p2) : ''}${pair ? `<div class="v-pair">${[p, p2].map((x) => nameplate(x, [x.discipline ? C.DISCIPLINES[x.discipline].name : null, `Age ${x.age}`])).join('')}</div>` : nameplate(p, factTags(C, p, card.type === 'giftwakes'))}${kin}` : ''}` : null;

  root.innerHTML = `
  <article class="card${pair ? ' pair' : ''}${p ? '' : ' no-subject'}" data-type="${card.type}"${card.dies ? ' data-dies' : ''}${colors[0] ? ` style="--gift:${colors[0]}"` : ''}>
    <div class="card-left">
      ${left ?? `<header class="ribbon card-title"><h2>${esc(card.title)}</h2></header>
      ${pair ? `<div class="portrait-pair">${frame(p, true)}${frame(p2, true)}</div>` : p ? frame(p) : ''}`}
    </div>
    <div class="card-right">
      ${data.real ? '' : p ? `<section class="subject">
        ${pair ? `<div class="plates">${plate(p)}${plate(p2)}</div>` : plate(p)}
        ${parents.length ? `<div class="parents">Child of ${parents.map((x) => `${esc(x.name)}${giftsShown(x).length ? ` (${esc(C.DOMAINS[x.genes.expressed[0]].name)})` : ''}`).join(' and ')}</div>` : ''}
      </section>` : ''}
      ${reveal ? `<section class="reveal">${data.real && GROWTH.has(card.type) ? ratingBadge(data, s, p) : ''}${reveal}</section>` : ''}
      ${card.placeholder && data.real ? '<p class="placeholder-flag">Placeholder rewards: their form is still open</p>' : card.placeholder ? '<p class="placeholder-flag">Placeholder: the form of rewards is still open</p>' : ''}
      ${pickLabel ? `<div class="ribbon pick-label"><span>${esc(pickLabel)}</span></div>` : ''}
      <ol class="options${NO_PICK.has(card.type) ? ' continue-only' : ''}">${opts}</ol>
      ${tagsUsed.length && !data.real ? `<dl class="tag-legend">${tagsUsed.map((t) => `<div><dt><span class="tag">${esc(C.CLASS_TAGS[t].name)}</span></dt><dd>${esc(C.CLASS_TAGS[t].text)}</dd></div>`).join('')}</dl>` : ''}
    </div>
  </article>`;
  root.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => onPick(Number(b.dataset.i))));
}

// Pick labels for event cards (the pitch names the milestone picks only). *(my call)*
const PICK_LABEL = { stepsdown: 'Who steps down', growingclose: 'Guide them', childborn: 'Who takes the year off', anotherchild: 'Another child?', recruiting: 'Take one recruit', spoils: 'Take one reward' };

function optionHtml(data, s, card, o, i) {
  const C = data.content;
  if (NO_PICK.has(card.type)) {
    return `<li><button class="option continue" data-i="${i}" type="button"><span class="opt-body"><span class="opt-text">${esc(o.text)}</span><span class="opt-label">Continue</span></span></button></li>`;
  }
  const who = o.recruit ?? (o.fighter ? person(s, o.fighter) : o.parent ? person(s, o.parent) : null);
  if (o.learns) return classOption(data, s, card, o, i); // eight-year era: the class card says what they would start with
  if (o.kind === 'unlock') return `<li><button class="option unlock" data-i="${i}" type="button"><span class="opt-num">${ROMAN[i] ?? i + 1}</span><span class="opt-body"><span class="opt-label">${esc(o.label)}</span><span class="opt-disc">Learn a ${esc(o.type)}${rateHtml(rateMove(data, s, card, o), o)}</span><span class="opt-text">${actionHtml(data, o.action, fighterStats(data, person(s, card.subject), s))}${unlockNote(data, o.action, s.year)}${pushedOut(data, person(s, card.subject), o.action) ? ` <i>Replaces ${esc(data.combat.abilities[pushedOut(data, person(s, card.subject), o.action)].name)} in the order, unless you change it.</i>` : ''}</span></span></button></li>`;
  const tags = (o.tags ?? []).map((t) => `<span class="tag" title="${esc(C.CLASS_TAGS[t]?.text ?? '')}">${esc(C.CLASS_TAGS[t]?.name ?? t)}</span>`).join(' ');
  return `<li${who ? ' class="has-who"' : ''}><button class="option" data-i="${i}" type="button">
    <span class="opt-num">${ROMAN[i] ?? i + 1}</span>
    ${who ? chip(C, who) : ''}
    <span class="opt-body"><span class="opt-label">${esc(o.label)}</span>
    ${o.discipline ? `<span class="opt-disc">${esc(o.discipline)}</span>` : ''}
    ${data.real && card.type === 'stepsdown' ? '' : data.real && o.parent ? parentText(data, s, card, who) : `<span class="opt-text">${esc(data.real ? o.text.replace('Placeholder: ', '').replace(/^./, (c) => c.toUpperCase()) : o.text)}</span>`}
    ${MOVES.has(card.type) && data.real ? `<span class="opt-disc">${o.kind === 'deed' ? 'A trait earned in battle' : card.type === 'mastery' ? 'A mastery' : 'A trait'}${rateHtml(rateMove(data, s, card, o), o)}</span>` : ''}
    ${data.real && o.fighter && card.type === 'stepsdown' ? `<span class="opt-big">${rating(data, s, who).value ?? '?'}<i>Rating</i></span>${who.downs ? `<span class="opt-text"><b class="opt-hurt">${esc(downsNote(data, who))}</b></span>` : ''}${outWhy(s, who) ? `<span class="opt-text"><b class="opt-hurt">${esc(outWhy(s, who).text.replace(/^./, (c) => c.toUpperCase()))} this year</b></span>` : ''}${who.married && person(s, who.partner)?.role === 'fighter' ? `<span class="opt-text"><b>Married to ${esc(person(s, who.partner).name)}</b>: +${pct(data.pairing.marriedTogether)} damage together</span>` : ''}<span class="opt-text">${signChips(data, who)}</span><span class="opt-text su-stats">${letters(data, who)}</span><span class="opt-text">Knows ${esc([...regulars(data, who), ...reactions(data, who)].map((k) => data.combat.abilities[k].name).join(', '))}</span>` : ''}
    ${o.recruit && data.real ? `<span class="opt-text">${signsOf(data, who).map((g) => `${signChip(data, g.id)} ${esc(g.text)}`).join('<br>')}</span>` : ''}${tags ? `<span class="opt-tags">${tags}</span>` : ''}</span>
  </button>${who ? infoBtn(who) : ''}</li>`;
}

// What a pick is really worth, said before it is made: reactions have a limit, and the last place in the order is not always reached.
function unlockNote(data, k, year) {
  const A = data.combat.abilities[k];
  if (/^At the start of combat/.test(A.text)) return ` <i>${data.combat.reactions.chance}% chance, once, as the fight starts.</i>`;
  if (A.type === 'reaction') return ` <i>${data.combat.reactions.chance}% chance when its moment comes; at most once a round.</i>`;
  if (waits(k)) return ' <i>Kept in reserve: put it in their order on the squad screen.</i>';
  return A.slot ? ' <i>It waits for the third turn, so it needs someone who lasts that long.</i>' + (year <= 3 ? ' <i>Most fights in the first years end sooner.</i>' : '') : ' <i>Goes first in their order; you can move it.</i>';
}
function classOption(data, s, card, o, i) {
  const C = data.content, AB = data.combat.abilities, who = fighterStats(data, asClass(data, person(s, card.subject), o), s), of = (t) => o.learns.filter((k) => AB[k].type === t && !AB[k].gift).map((k) => { const n = actionShort(data, k, who); return n ? `${AB[k].name} (${n})` : `${AB[k].name}: ${actionText(data, k, who).replace(/\.$/, '')}`; }).join('; ');
  const tags = o.tags.map((t) => `<span class="tag" title="${esc(C.CLASS_TAGS[t].text)}">${esc(C.CLASS_TAGS[t].name)}: ${esc(C.CLASS_TAGS[t].short)}</span>`).join(' ');
  return `<li><button class="option" data-i="${i}" type="button"><span class="opt-num">${ROMAN[i]}</span><span class="opt-body"><span class="opt-label">${esc(o.label)}</span><span class="opt-disc">${C.DISCIPLINES[o.kind].row === 'F' ? 'Front row' : 'Back row'} · leans on ${esc(C.STAT_NAMES[C.DISCIPLINES[o.kind].main])}<b class="opt-rate">Rating ${rating(data, s, asClass(data, person(s, card.subject), o)).value}</b></span>
    <span class="opt-text">${esc(o.text)}.</span><span class="opt-text"><b>Actions</b> ${esc(of('regular'))} · <b>Reaction</b> ${esc(of('reaction'))}</span>${tags ? `<span class="opt-tags">${tags}</span>` : ''}</span></button></li>`;
}
// What someone can already do, on their growth card, so the pick is made against it.
function knowsHtml(data, p, s) {
  const AB = data.combat.abilities, who = fighterStats(data, p, s), name = (k) => `<span class="odd" style="--gift:var(--color-gilt-dark)" title="${esc(actionText(data, k, who))}">${esc(AB[k].name)}</span>`;
  return `<div class="odds"><span class="odds-house">Actions:</span> ${regulars(data, p).map(name).join(' ')}</div><div class="odds"><span class="odds-house">Reactions:</span> ${reactions(data, p).map(name).join(' ')}</div>`;
}

const statLine = (data, p, keys) => keys.map((k) => `<span class="stat"><b>${esc(data.content.STAT_NAMES[k])}</b> ${esc(statGrade(data, p, k))}</span>`).join('');
const letters = (data, p) => shownStats(data, p).map((k) => `${esc(data.content.STAT_NAMES[k])} ${esc(statGrade(data, p, k))}`).join(', ');
const giftSpan = (C, g) => `<span class="odd" style="--gift:${C.DOMAINS[g].hairColor}">${esc(C.DOMAINS[g].name)}</span>`;
// What was known before this card, so the pick is made against all of it (eight-year era).
const knownBefore = (data, p, fresh) => { const old = shownStats(data, p).filter((k) => !fresh.includes(k)); return data.real && old.length ? `<div class="stats v-known"><span class="stat">Known before:</span>${statLine(data, p, old)}</div>` : ''; };

// ---- having a child: what each parent brings (eight-year era)
// An option: whose house, what gift that makes likely, and who is missing from this year's fight.
function parentText(data, s, card, x) {
  const C = data.content, h = card.giftOdds.find((o) => o.house === x.house), odds = oddChips(C, h.odds);
  const cost = x.role === 'fighter' && x.sitOutYear >= s.year ? 'Injured and out this year anyway, so it costs you nothing more' : x.role === 'fighter' ? `<b>Misses this year's fight:</b> ${esc(C.DISCIPLINES[x.discipline].name)}, Rating ${rating(data, s, x).value ?? '?'}` : 'A mentor, so you lose no fighter';
  return `<span class="opt-text">Raised in ${esc(C.HOUSES[x.house]?.name ?? x.house)}: ${odds}</span><span class="opt-text">${cost}</span>`;
}
// Side by side: each parent's gift, the stats they were born with (what a child takes after), and what that makes of the child.
// The child's signature: each parent's, or a fresh roll by rarity. One line for both houses unless they differ by more than a point or two.
function signOddsHtml(data, s, list, a, b) {
  if (!list) return '';
  const same = list.length < 2 || [...new Set(list.flatMap((h) => Object.keys(h.parents)))].every((id) => Math.abs((list[0].parents[id] ?? 0) - (list[1].parents[id] ?? 0)) < 0.025);
  const whose = (id) => [a, b].filter((x) => x.signs?.includes(id)).map((x) => `${esc(x.name)}'s`).join(' and ');
  const line = (h) => { const F = h.fresh; return `<div class="sign-odds"><div class="odds-house">The child's signature${same ? '' : `, raised in ${esc(data.content.HOUSES[h.house].name)}`}</div><ul>${Object.entries(h.parents).sort((x, y) => y[1] - x[1]).map(([id, c]) => `<li><b class="so-n">${pct(c)}</b> <span>${whose(id)} ${signChip(data, id)}: ${esc(data.combat.signs[id].text)}</span></li>`).join('')}<li><b class="so-n">${pct(F.common + F.rare + F.epic)}</b> <span>a new one: <span class="sign-c rare">rare ${pct(F.rare)}</span>, <span class="sign-c epic">epic ${pct(F.epic)}</span></span></li><li><b class="so-n">${pct(h.double)}</b> <span>two signatures at once</span></li></ul></div>`; };
  return (same ? list.slice(0, 1) : list).map(line).join('');
}
function parentsTable(data, s, a, b, born = 0, oddsList = null) { // born: the year the child would be born
  const y = born + 16, card = y > s.years ? 'A child born now comes of age after this era ends: too young to fight in it.' : '';
  const C = data.content, L = (g) => letter(data.ui.letters.stat, geneStat(data, g)), both = [a, b], known = both.map((x) => shownStats(data, x));
  const cell = (x, i, k) => (known[i].includes(k) ? `<td class="${x.genes.stats[k] >= 4 ? 'hi' : ''}">${L(x.genes.stats[k])}</td>` : '<td>?</td>');
  const child = (k) => { if (!known.every((l) => l.includes(k))) return '<td>?</td>'; const m = Math.round((a.genes.stats[k] + b.genes.stats[k]) / 2), to = (g) => L(Math.min(5, Math.max(1, g))); return `<td class="kid"><b>${L(m)}</b> <span>${to(m - 1)} to ${to(m + 1)}</span></td>`; };
  return `<table class="kin-t"><thead><tr><th></th>${both.map((x) => `<th>${esc(x.name)}</th>`).join('')}<th>The child</th></tr></thead><tbody>
    <tr data-row="domain"><th>Gift</th>${both.map((x) => `<td>${x.genes.expressed.map((g) => giftSpan(C, g)).join(' ')}</td>`).join('')}<td class="kid"><span>one of theirs, most likely</span></td></tr>
    ${C.STATS.map((k) => `<tr><th>${esc(C.STAT_NAMES[k])}</th>${both.map((x, i) => cell(x, i, k)).join('')}${child(k)}</tr>`).join('')}</tbody></table>
    ${signOddsHtml(data, s, oddsList, a, b)}
    <p class="v-small">Grades they were born with, before any training. A child takes after these; bold is likeliest.${card ? ` ${card}` : ''}</p>`;
}

// The full reveal at 16: what was hidden until now stands out, then what was known, their signature and the gift action they were dealt.
function comingOfAge(data, s, p, r, label) {
  const fresh = r.stats ?? [], old = data.content.STATS.filter((k) => !fresh.includes(k)), who = fighterStats(data, { ...p, discipline: 'warrior', order: [], react: [] }, s);
  return `${label(fresh.length ? 'Now you know' : 'Everything about them')}${fresh.length ? `<div class="stats full v-new">${statLine(data, p, fresh)}</div>` : ''}<div class="stats full v-old">${statLine(data, p, old)}</div>
    ${signHtml(data, p)}${p.gifted.map((k) => `<div class="gift-ability"><b>${esc(data.combat.abilities[k].name)}</b> (their gift action, any class) ${actionHtml(data, k, who)}</div>`).join('')}
    ${s.people.filter((x) => x.role === 'fighter').length >= data.roster.fighterCap ? `<p class="v-warn">Your ${data.roster.fighterCap} fighter places are full. When ${esc(p.name)} joins, you choose someone to retire.</p>` : ''}`;
}
// The scroll: what the card reveals, in words. Only what the sim put on the card or has revealed.
function revealHtml(data, s, card, p, p2) {
  const C = data.content;
  const label = (t) => `<div class="reveal-label">${esc(t)}</div>`;
  const r = card.reveal ?? {};
  switch (card.type) {
    case 'firststeps': return `${label(C.MILESTONES.firststeps.reveal)}<div class="stats">${statLine(data, p, r.stats)}</div>${data.real ? kidLine(data, s, p) : ''}`;
    // The gift and its Gift grade together (Brian, 2026-12-07); one Gift grade even for a dual.
    case 'giftwakes': return label(C.MILESTONES.giftwakes.reveal) + r.gift.map((g, i) => {
      const d = C.DOMAINS[g];
      return `<div class="gift" style="--gift:${d.hairColor}">
        <div class="gift-name">${esc(d.name)}${C.cloaks ? '' : `<span class="gift-hair">${esc(d.hair)}</span>`}${i === 0 ? statLine(data, p, r.stats).replace('class="stat"', 'class="stat gift-grade"') : ''}</div>
        ${data.real ? `<div class="gift-ability">At 16 they get one of these: ${giftPool(data, g, 'start').map((k) => `<b>${esc(data.combat.abilities[k].name)}</b>`).join(', ').replace(/, ([^,]*)$/, ' or $1')}. More can be learned later.</div>` : `<div class="gift-ability"><b>${esc(d.ability.name)}</b> ${esc(d.ability.text)}</div>`}
        <div class="gift-id">${esc(d.identity)}</div>
      </div>`;
    }).join('') + knownBefore(data, p, r.stats) + (data.real ? kidLine(data, s, p) : '');
    case 'squire': return `${label(C.MILESTONES.squire.reveal)}<div class="stats">${r.stats.length ? statLine(data, p, r.stats) : `All known already: ${statLine(data, p, C.STATS)}`}</div>${r.stats.length ? knownBefore(data, p, r.stats) : ''}${data.real ? kidLine(data, s, p) : ''}${data.real ? p.genes.expressed.map((g) => `<div class="gift-ability" data-domain="${g}"><b>Gift:</b> ${giftSpan(C, g)}</div>`).join('') : ''}`;
    case 'comingofage': {
      const traits = p.traits.map((t) => C.TRAITS[t]).filter(Boolean);
      if (data.real) return comingOfAge(data, s, p, r, label);
      return `${label(C.MILESTONES.comingofage.reveal)}
        <div class="stats full">${statLine(data, p, C.STATS)}</div>
        <div class="traits">${traits.length ? traits.map((t) => `<span class="trait"><b>${esc(t.name)}</b> ${esc(t.text)}</span>`).join('') : '<span class="trait">No innate traits</span>'}</div>`;
    }
    case 'seasoned': case 'mastery': {
      const d = card.type === 'seasoned' ? r.deeds : r.career;
      const parts = [['battles', 'battles'], ['kills', 'kills'], ['downs', 'times downed'], ['saves', 'saves'], ['untouched', 'battles untouched'], ['avenged', 'avenged'], ['bossKills', 'boss kills'], ['lastStanding', 'last standing'], ['turned', 'reactions that turned a fight']].filter(([k]) => d?.[k]).map(([k, w]) => `<span class="stat"><b>${d[k]}</b> ${data.real && d[k] === 1 ? w.replace(/^(battle|kill|time|save|boss kill|reaction)s\b/, '$1') : w}</span>`);
      const cls = p.discipline ? `<div class="reveal-sub">${esc([...new Set(p.genes.expressed.map((g) => C.CLASSES[g][p.discipline].name))].join(' / '))}</div>` : '';
      return `${label(card.type === 'seasoned' ? 'Deeds so far' : C.MILESTONES.mastery.reveal)}${cls}<div class="stats">${parts.join('') || '<span class="stat">No battles yet</span>'}</div>${data.real ? `<div class="stats">${statLine(data, p, shownStats(data, p))}</div>${signHtml(data, p)}${knowsHtml(data, p, s)}` : ''}`;
    }
    case 'stepsdown': return data.real ? `${label('Your fighter places are full')}<p>${esc(p.name)} takes a place, so <b>one of these fighters retires</b>. It can be anyone. You lose their actions, so look at what each can do. ${esc(card.options[0].text.replace(/^Retires and /, 'Whoever goes '))}.${s.year === s.years - 1 ? ' <b>The boss is next year.</b>' : ''}</p>` : `${label('The roster is full')}<p>${esc(p.name)} comes of age. One of the three oldest fighters retires: a mentor if a slot is free.</p>`;
    case 'growingclose': return `${label(C.EVENTS.growingclose.name)}<div class="stats"><span class="stat"><b>Bond</b> ${Math.round(card.bond * 10) / 10}</span><span class="stat"><b>Marriage odds</b> ${pct(card.marryOdds)}</span></div>${data.real ? `<p class="v-small">In the same squad, a married pair hits ${pct(data.pairing.marriedTogether)} harder.</p>` + parentsTable(data, s, p, p2, s.year + 1, card.signOdds) : ''}${oddsHtml(C, card.giftOdds)}`;
    case 'anotherchild': return data.real ? `${label('What each parent passes on')}${parentsTable(data, s, p, p2, s.year, card.signOdds)}` : `${label('A married pair')}${oddsHtml(C, card.giftOdds)}`;
    case 'childborn': return data.real ? `${label('What each parent passes on')}${parentsTable(data, s, p, p2, s.year, card.signOdds)}<p class="v-small">Whoever raises the child gives them their house, and that house\'s gift is likelier to show.</p>` : `${label('A child is born')}<p>To ${esc(p.name)} and ${esc(p2.name)}. The child joins the house of the parent who rears them.</p>`;
    case 'wedorparted': return data.real ? `${label(card.result === 'wed' ? 'Married' : 'Separate ways')}<p>${esc(card.options[0].text)}${![card.subject, card.subject2].every((id) => person(s, id).role === 'fighter') ? '' : card.result === 'wed' ? ` In the same squad, a married pair hits ${pct(data.pairing.marriedTogether)} harder.` : s.year + data.pairing.separatedApartYears - 1 >= s.years ? ' They cannot be in the same squad again this era.' : ` They cannot be in the same squad until year ${s.year + data.pairing.separatedApartYears}.`}</p><div class="stats"><span class="stat">It was ${pct(card.marryOdds)} likely they would marry</span></div>` : `${label(card.result === 'wed' ? 'Wed' : 'Parted')}<p>${esc(card.options[0].text)}</p><div class="stats"><span class="stat"><b>The odds were</b> ${pct(card.marryOdds)} to marry</span></div>`;
    case 'recruiting': { const free = data.roster.fighterCap - s.people.filter((x) => x.role === 'fighter').length; return `${label(C.EVENTS.recruiting.name)}<p>${free} ${data.real && free === 1 ? 'place' : 'places'} free among the fighters. ${data.real ? 'Some stats are hidden.' : 'Genes partly hidden.'}</p>`; }
    case 'downed': if (data.real && card.dies) { const kids = s.people.filter((x) => x.parents.includes(p.id) && x.role !== 'dead'), w = [p.partner && person(s, p.partner)].find((x) => x && x.role !== 'dead'), d = p.deeds, n = (k, one, many) => (k ? `<span class="stat"><b>${k}</b> ${k === 1 ? one : many}</span>` : '');
      return `${label('Remembered')}<p>${esc(p.name)} fell for the third time, and did not get up. They were ${p.age}.</p><div class="stats">${n(d.battles, 'battle', 'battles')}${n(d.kills, 'kill', 'kills')}${n(d.saves, 'life saved', 'lives saved')}</div>${w || kids.length ? `<p>Leaves behind ${[w && esc(w.name), ...kids.map((k) => esc(k.name))].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>` : ''}`; }
      return `${label(card.dies ? 'Fallen' : 'Downed')}<p>${esc(card.options[0].text)}</p><div class="stats"><span class="stat"><b>Times downed</b> ${p.downs}</span></div>`;
    case 'spoils': return `${label('After a won battle')}<p>One reward for next year's battle.</p>`;
    default: return '';
  }
}

const oddChips = (C, odds) => odds.map((o) => `<span class="odd" style="--gift:${C.DOMAINS[o.gift.split('+')[0]].hairColor}">${esc(o.gift.split('+').map((x) => C.DOMAINS[x].name).join(' + '))} ${pct(o.chance)}</span>`).join(' ');
function oddsHtml(C, byHouse) {
  return byHouse.map((h) => `<div class="odds"><span class="odds-house">Raised in ${esc(C.HOUSES[h.house]?.name ?? h.house)}:</span> ${oddChips(C, h.odds)}</div>`).join('');
}
