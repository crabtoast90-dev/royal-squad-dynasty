// Royal Squad dynasty sim: pure and deterministic (no DOM, no Math.random, no clock).
// Same data + same seed + same choices = same era, card for card, in Node and the browser.
//
// The year runs on rails: cards (milestones due by age, then events whose triggers hold),
// a lineup, an auto-battle, after-battle cards (Downed, Spoils), then everyone ages.
// The game stops whenever the player must choose: s.pending says what is asked.
//   const s = newEra(data, seed);           // s.pending is the first choice
//   choose(data, s, 1);                     // a card: the option's index
//   choose(data, s, ['p3', 'p5', ...]);     // the lineup: fighter ids
// The eight-year era (era8.js: the data carries a `real` block) changes three things, all in kit.js: adult cards unlock
// actions, the lineup is a plan ([{ id, at, order }]: who, where, and their three Regular Actions), and the battle is the
// combat prototype's own fight (src/combat/sim.js).
// Scheduler: see DECISIONS.md ("Card scheduler").
import { rand, randInt, pick, shuffle } from './rng.js';
import {
  onRoster, hired, fighters, children, elders, byId, pairKey, bond, addBond, stat, bestStat, gifts, isDual, mainStat,
  giftOdds, randomGenes, inheritGenes, revealOrder, newPerson, randomName, related, className, shownStats, statLetter,
} from './people.js';
import { resolveBattle, power } from './battle.js';
import { rollFamily, rollSizes, rollIdentities, rollFoeSigns, giveFace } from './family.js';
import { eraOf, yearIn, isBossYear } from './eras.js';
import { freshFor, familySigns, inheritSigns, signOdds, dealKit, dealGrowth, dealGift, RANK, rarityOf } from './library.js';
import { dealPieces, priceOf, newPiece, gearText, dropGear, carried, dealBoons, boonOn, boonSupplies, canLearn, trainAction, canMaster, trainees, give } from './gear.js';
import { worth, learn, learnClass, learnForAge, extraAt16, isReaction, giftActions, makeFoes, planProblem, realBattle } from './kit.js';

// ---------- setup ----------

export function newEra(data, seed = 1, opts = {}) {
  const s = {
    seed, rng: seed >>> 0 || 1, year: 1, years: opts.years ?? data.era.years,
    phase: 'yearStart', queue: [], pending: null, people: [], bonds: {}, nextId: 1,
    pairs: [], noDeploy: {}, supplies: {}, lastBattle: null, over: false,
    cardsThisYear: 0, cardLog: [], log: [], metrics: newMetrics(),
  };
  const keyToId = {}, start = data.real ? rollFamily(data, seed) : data.start;
  if (data.real) { s.gold = data.real.economy.start; s.stash = []; s.boons = []; }
  if (data.real) { s.sizes = rollSizes(data, seed); s.idents = rollIdentities(data, seed, s.sizes); s.foeSigns = rollFoeSigns(data, seed, s.idents); }
  for (const e of start) {
    const parents = (e.parents ?? []).map((k) => byId(s, keyToId[k]));
    let genes;
    if (parents.length) {
      const other = parents[1]?.genes ?? randomGenes(data, s, pick(s, Object.keys(data.content.DOMAINS)));
      genes = inheritGenes(data, s, parents[0].genes, other, data.content.HOUSES[e.house].gift);
    } else genes = randomGenes(data, s, e.gift);
    const p = newPerson(data, s, { name: e.name, sex: e.sex, age: e.age, house: e.house, genes, role: e.role, parents: parents.map((x) => x.id) });
    keyToId[e.key] = p.id;
    if (data.real) { if (parents.length) { const m = parents.find((x) => x.sex === 'f'), f = parents.find((x) => x.sex === 'm'); p.signs = inheritSigns(data, s, m, f, gifts(p), familySigns(s, p)); } else freshFor(data, s, p); }
    if (e.discipline) { p.discipline = e.discipline; p.startClass = true; } // class (and cards) filled in by backfill, not picked in play
    backfill(data, s, p, e);
    if (data.real) { giveFace(data, s, p); if (e.role === 'elder') p.startElder = true; }
    if (data.real && p.discipline) p.deeds.battles = Math.round((p.age - 16) * data.startBattlesPerYear);
  }
  if (data.real) for (const p of s.people) p.gear = [];
  for (const e of start) if (e.partner) {
    const p = byId(s, keyToId[e.key]);
    p.partner = keyToId[e.partner];
    p.married = true;
  }
  if (data.real) {
    // Ties the starting family has: a brother and sister among the fighters, and who squired under whom. (The parents of the siblings are long gone.)
    for (const e of start) { const p = byId(s, keyToId[e.key]); if (e.sibling) { const o = byId(s, keyToId[e.sibling]); p.parents = ['old-1', 'old-2']; o.parents = ['old-1', 'old-2']; } if (e.under) p.squireUnder = keyToId[e.under]; }
    // Every family has somebody to build around: if no fighter was born with an Epic signature, one is *(my call)*.
    const able = fighters(s).filter((p) => p.age < 36); if (!fighters(s).some((p) => p.signs.some((x) => rarityOf(data, x) === 'epic'))) freshFor(data, s, pick(s, able), 'epic');
  }
  const fs = fighters(s);
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
    const married = fs[i].partner === fs[j].id;
    s.bonds[pairKey(fs[i].id, fs[j].id)] = married ? data.startMarriedBond : data.startBond;
    if (married) s.pairs.push({ a: fs[i].id, b: fs[j].id, status: 'married', birthYear: -99, wedYear: 0 });
  }
  advance(data, s);
  return s;
}

// Cards a starting character would already have had, picked the sensible way. *(my call)*
function backfill(data, s, p, start = {}) {
  const G = data.growth;
  const best = bestStat(data, p);
  const main = p.discipline ? data.content.DISCIPLINES[p.discipline].main : best;
  if (p.age >= 4) p.bonus[best] += 2;
  if (p.age >= 8) p.bonus[best] += 3;
  if (p.age >= 12) p.bonus[main] += G.squireStat;
  if (data.real && p.discipline) { // eight-year era: the growth moments gave actions, not stats; only a card already due this year is still to come
    p.dueNow = p.role === 'fighter' && p.age % 4 === 0;
    learnForAge(data, s, p, start);
    delete p.dueNow;
    if (p.age > 32) { p.mastery = 'paragon'; p.bonus[main] += G.paragon; }
    return;
  }
  for (let a = 20; a <= p.age; a += 4) {
    if (a === 32) { p.mastery = 'paragon'; p.bonus[main] += G.paragon; } else p.bonus[main] += G.training;
  }
}

function newMetrics() {
  return {
    cardsPerYear: [], afterCardsPerYear: [], comingOfAge: [], fightersPerYear: [], childrenPerYear: [],
    stepDowns: [], growingClose: [], eligiblePairYears: [], allDomainsYears: [], births: [],
    coaGen: [], pairAges: [], picks: {}, wins: [], downs: [], squadPower: [], boss: null, deaths: [], hardStops: 0, deferred: 0,
    classes: {}, classesInPlay: {}, deedsEarned: {}, unlocks: {}, gold: [], bought: [], trained: [], rallied: [], fresh: [], reactions: [], turned: [], squads: [], // battle report (Lane B): per class damage share and actives (all fighters; fighters whose class was picked in play); deed traits earned this era
  };
}

// ---------- the loop ----------

// Run automatic steps until a choice is needed (or the era ends).
export function advance(data, s) {
  for (let guard = 0; guard < 500 && !s.pending && !s.over; guard++) {
    if (s.phase === 'yearStart') startYear(data, s);
    else if (s.phase === 'cards' || s.phase === 'after') nextCard(data, s);
    else if (s.phase === 'lineup') askLineup(data, s);
    else if (s.phase === 'endYear') endYear(data, s);
  }
}

// hold: stop when the fight is over and before the year moves on, so a page about it shows the people as they are now; advance() goes on.
export function choose(data, s, choice, { hold = false } = {}) {
  const q = s.pending;
  if (!q) throw new Error('nothing to choose');
  s.pending = null;
  if (q.type === 'lineup') {
    const problem = squadProblem(data, s, q, choice);
    if (problem) throw new Error(`bad lineup ${JSON.stringify(choice)}: ${problem}`);
    if (data.real) for (const u of choice) { const p = byId(s, u.id); p.at = u.at; p.order = [...u.order]; if (u.react) p.react = [...u.react]; }
    if (data.real) handOut(s, choice);
    // places, orders and Reactions are remembered for next year
    if (data.real) s.lastSquad = choice.map((u) => u.id);
    fight(data, s, choice);
  } else {
    const i = choice;
    if (!(i >= 0 && i < q.options.length) || q.options[i].dear) { s.pending = q; throw new Error(`bad option ${i}`); }
    recordPick(s, q, i);
    applyCard(data, s, q, q.options[i]);
    s.cardLog.push({ year: s.year, type: q.type, who: q.subject ?? null, pick: q.options[i].kind });
  }
  if (!hold) advance(data, s);
}

function recordPick(s, card, i) {
  const m = (s.metrics.picks[card.type] ??= {});
  card.options.forEach((o, j) => {
    const r = (m[o.kind] ??= { offered: 0, picked: 0 });
    r.offered++;
    if (j === i) r.picked++;
  });
}

// ---------- year start: the scheduler builds the card queue ----------

function startYear(data, s) {
  const M = s.metrics;
  s.cardsThisYear = 0;
  s.afterCards = 0;
  // Automatic changes, no card: the hard stop at 60, elders leaving.
  for (const p of fighters(s)) if (p.age >= data.roster.hardStop) { retire(data, s, p, 'hard stop'); M.hardStops++; }
  for (const p of elders(s)) if (p.age >= data.roster.elderLeavesAt) { p.role = 'gone'; s.log.push(`${s.year}: ${p.name} leaves the roster`); }

  M.eligiblePairYears.push(eligiblePairs(data, s, 0).length > 0);
  // 1. Due-date cards: results of last year's pairings, then milestones by age (youngest first).
  const q = [];
  for (const pr of s.pairs) if (pr.status === 'courting' && pr.birthYear === s.year) q.push({ type: 'childborn', pair: pr });
  for (const pr of s.pairs) if (pr.status === 'born' && pr.birthYear === s.year - 1) q.push({ type: 'wedorparted', pair: pr });
  const due = s.people.filter((p) => (p.role === 'child' || p.role === 'fighter') && p.age >= 4 && p.age % 4 === 0).sort((a, b) => a.age - b.age || (a.id < b.id ? -1 : 1));
  // Children too young to ever fight in this era: only the waking of their gift gets a card (real.quietAges), and nothing in the boss year. What a skipped card would show is simply known.
  const skip = (p) => data.real && p.age < 16 && s.year + 16 - p.age > s.years && (s.year === s.years || data.real.quietAges.includes(p.age));
  for (const p of due.filter(skip)) p.revealed[{ 4: 'first', 8: 'gift', 12: 'second' }[p.age]] = true;
  for (const p of due) if (!skip(p)) q.push({ type: milestoneFor(p.age), who: p.id, flex: p.age >= 20 });
  for (const d of s.deferred ?? []) q.push({ ...d, flex: false }); // adult cards that waited a year
  s.deferred = [];
  // Children's milestones and due events first; adult cards can wait a year if the year is full.
  // 2. Trigger cards, checked when reached (a card earlier in the year can change them).
  if (!(data.real && s.year === s.years)) q.push({ type: 'growingclose', optional: true }, { type: 'anotherchild', optional: true }); // no new family plans in the last year
  q.push({ type: 'recruiting', optional: true });
  if (data.real) { const E = data.real.economy; if (s.extraPick === s.year) q.push({ type: 'secondchance', free: true }); if (E.trainYears.includes(yearIn(data, s.year))) q.push({ type: 'training', free: true }); if (E.shopYears.includes(yearIn(data, s.year))) q.push({ type: 'shop', stock: dealPieces(data, s, E.shopSize), free: true }); }
  const rank = (x) => (x.free ? 3 : x.optional ? 2 : x.flex ? 1 : 0);
  q.sort((a, b) => rank(a) - rank(b));
  if (data.real && s.year === 1) q.sort((a, b) => (b.flex ? 1 : 0) - (a.flex ? 1 : 0)); // the first card of the game is a fighter learning something
  s.queue = q;
  s.phase = 'cards';
}

const milestoneFor = (age) => (age === 4 ? 'firststeps' : age === 8 ? 'giftwakes' : age === 12 ? 'squire' : age === 16 ? 'comingofage' : age === 32 ? 'mastery' : 'seasoned');

function nextCard(data, s) {
  if (!s.queue.length) {
    if (s.phase === 'cards') { s.metrics.cardsPerYear.push(s.cardsThisYear); s.phase = data.grid && !data.grid.fights(data, s.year) ? 'endYear' : 'lineup'; } // the grid era: a fight every second year
    else { s.metrics.afterCardsPerYear.push(s.afterCards); s.phase = 'endYear'; }
    return;
  }
  const item = s.queue.shift();
  if (item.optional && s.cardsThisYear >= data.cards.maxPerYear) return; // events wait a year rather than overload it
  if (item.flex && s.phase === 'cards' && s.cardsThisYear >= data.cards.maxPerYear) { (s.deferred ??= []).push({ type: item.type, who: item.who }); s.metrics.deferred = (s.metrics.deferred ?? 0) + 1; return; }
  const card = buildCard(data, s, item);
  if (!card) return;
  if (item.free) card.free = true;
  if (item.free) s.freeCards = (s.freeCards ?? 0) + 1; // equipment and training do not push the family's cards out of a full year
  else if (s.phase === 'cards') s.cardsThisYear++;
  else s.afterCards++;
  s.pending = card;
}

// ---------- building cards ----------

function buildCard(data, s, item) {
  const C = data.content;
  const p = item.who ? byId(s, item.who) : null;
  if (p && !onRoster(p)) return null;
  if (data.real && p?.role === 'elder' && (item.type === 'seasoned' || item.type === 'mastery')) return null; // stepped down earlier this year: nothing to grow for
  const card = (type, extra) => ({ type, title: (C.MILESTONES[type] ?? C.EVENTS[type]).name, year: s.year, ...extra });
  switch (item.type) {
    case 'firststeps': {
      p.revealed.first = true;
      const opts = shuffle(s, Object.keys(C.UPBRINGINGS)).slice(0, 3);
      return card('firststeps', { subject: p.id, reveal: { stats: p.revealOrder.slice(0, data.real ? 1 : 2) }, options: opts.map((k) => ({ kind: k, label: C.UPBRINGINGS[k].name, text: C.UPBRINGINGS[k].text })) });
    }
    case 'giftwakes': {
      p.revealed.gift = true;
      const elder = elders(s).find((e) => gifts(e).some((g) => gifts(p).includes(g)));
      const base = shuffle(s, ['sword', 'hunt', 'drill', 'scholar']);
      const opts = elder ? ['elder', ...base.slice(0, 2)] : base.slice(0, 3);
      return card('giftwakes', {
        subject: p.id, reveal: { gift: gifts(p), stats: ['gift'] },
        options: opts.map((k) => ({ kind: k, label: k === 'elder' ? `${C.TUTORS.elder.name}: ${elder.name}` : C.TUTORS[k].name, text: C.TUTORS[k].text, elder: k === 'elder' ? elder.id : undefined })),
      });
    }
    case 'squire': {
      const before = shownStats(data, p);
      p.revealed.second = true;
      const fs = shuffle(s, fighters(s).filter((f) => f.id !== p.id)).slice(0, 3);
      return card('squire', {
        subject: p.id, reveal: { stats: shownStats(data, p).filter((k) => !before.includes(k)) },
        options: fs.map((f) => ({ kind: data.content.DISCIPLINES[f.discipline].main, fighter: f.id, label: `${f.name}, ${className(data, f)}`, text: `+${data.growth.squireStat * (f.mastery === 'teacher' ? data.growth.teacherMult : 1)} ${C.STAT_NAMES[mainStat(data, f)]}, a bond with ${f.name}${data.real && !data.grid ? `, and in a fight together one repeats the other's actions (As I Was Taught)` : ''}${data.real && !f.traits.some((x) => C.TRAITS[x]?.inherited) ? '' : ', and maybe one of their traits'}` })),
      });
    }
    case 'comingofage': {
      const hidden = C.STATS.filter((k) => !shownStats(data, p).includes(k));
      p.revealed.all = true;
      if (data.real) dealGift(data, s, p); // which of their gift's three actions they have: the same whatever class they take
      const mentors = [...elders(s), p.squireUnder ? byId(s, p.squireUnder) : null].filter((m) => m && onRoster(m) && m.discipline);
      const parentDiscs = p.parents.map((id) => byId(s, id)).filter((x) => x?.discipline).map((x) => x.discipline);
      const best = bestStat(data, p);
      const opts = Object.keys(C.DISCIPLINES).map((d) => {
        const tags = [];
        const real = data.real && { learns: [...dealKit(data, s, d, extraAt16(p)), ...giftActions(p)], label: C.DISCIPLINES[d].name, text: C.DISCIPLINES[d].identity };
        if (mentors.some((m) => m.discipline === d)) tags.push('mentor');
        if (parentDiscs.includes(d)) tags.push('parent');
        if (C.DISCIPLINES[d].main === best) tags.push('fit');
        return { kind: d, label: gifts(p).map((g) => C.CLASSES[g][d].name).join(' / '), discipline: C.DISCIPLINES[d].name, text: gifts(p).map((g) => C.CLASSES[g][d].text).join(' '), tags, ...real };
      });
      return card('comingofage', { subject: p.id, reveal: { everything: true, ...(data.real ? { stats: hidden } : {}) }, options: opts });
    }
    case 'seasoned': {
      if (data.real) return card('seasoned', { subject: p.id, reveal: { deeds: { ...p.deeds } }, options: growthOptions(data, s, p) });
      const pools = [];
      if (p.pendingDeeds.length) pools.push('deed');
      const others = shuffle(s, ['training', 'rank', 'general']);
      pools.push(...(pools.length ? others.slice(0, 2) : others));
      const options = pools.map((pool) => {
        if (pool === 'deed') { const t = p.pendingDeeds[0]; return { kind: 'deed', trait: t, label: C.TRAITS[t].name, text: C.TRAITS[t].text }; }
        if (pool === 'training') { const k = pick(s, C.STATS); return { kind: 'training', stat: k, label: `Training: ${C.STAT_NAMES[k]}`, text: `+${data.growth.training} ${C.STAT_NAMES[k]}` }; }
        if (pool === 'rank') { const which = pick(s, ['gift', 'discipline']); const name = which === 'gift' ? C.DOMAINS[gifts(p)[0]].ability.name : C.DISCIPLINES[p.discipline].ability.name; return { kind: 'rank', which, label: `Rank up ${name}`, text: '+25% effect' }; }
        const pool2 = Object.keys(C.TRAITS).filter((t) => C.TRAITS[t].general && !p.traits.includes(t));
        if (!pool2.length) { const k = pick(s, C.STATS); return { kind: 'training', stat: k, label: `Training: ${C.STAT_NAMES[k]}`, text: `+${data.growth.training} ${C.STAT_NAMES[k]}` }; }
        const t = pick(s, pool2);
        return { kind: 'general', trait: t, label: C.TRAITS[t].name, text: C.TRAITS[t].text };
      });
      return card('seasoned', { subject: p.id, reveal: { deeds: { ...p.deeds } }, options });
    }
    case 'mastery': {
      const locked = data.real ? unlockOptions(data, s, p, 1) : []; // still something to learn: it takes one of the three places
      const opts = shuffle(s, Object.keys(C.MASTERIES)).slice(0, 3 - locked.length);
      return card('mastery', { subject: p.id, reveal: { career: { ...p.deeds } }, options: [...locked, ...opts.map((k) => ({ kind: k, label: C.MASTERIES[k].name, text: C.MASTERIES[k].text }))] });
    }
    case 'stepsdown': {
      const oldest = fighters(s).filter((f) => f.id !== item.newcomer).sort((a, b) => b.age - a.age || (a.id < b.id ? -1 : 1)).slice(0, data.roster.stepDownChoices);
      const slot = elders(s).length < data.roster.elderSlots;
      return card('stepsdown', { subject: item.newcomer, options: oldest.map((f) => ({ kind: `oldest${oldest.indexOf(f) + 1}`, fighter: f.id, label: `${f.name}, ${f.age}, ${className(data, f)}`, text: slot ? 'Retires and becomes a mentor' : 'Retires and leaves the roster (mentor slots are full)' })) });
    }
    case 'growingclose': {
      const pairs = eligiblePairs(data, s, threshold(data, s));
      if (!pairs.length) return null;
      const [a, b] = pairs[0];
      return card('growingclose', {
        subject: a.id, subject2: b.id, bond: bond(s, a.id, b.id), marryOdds: marryOdds(data, s, a, b), giftOdds: oddsByHouse(data, a, b), signOdds: signsByHouse(data, a, b),
        options: [{ kind: 'together', label: 'Guide them together', text: data.grid ? 'A child next year, and one of them misses the next fight to raise the child. Then they wed, or part and cannot share a squad for a while.' : data.real && isBossYear(data, s.year + 1) ? 'A child next year. The parent who raises it misses the boss fight.' : data.real ? 'A child next year, and one of them misses that fight to raise the child. Then they wed, or part and cannot share a squad ' + (isBossYear(data, s.year + 2) ? 'against the boss.' : 'for the next few fights.') : 'A child next year; then they wed or part.' }, { kind: 'apart', label: 'Guide them apart', text: 'They will not be offered to each other again.' }],
      });
    }
    case 'childborn': {
      const pr = item.pair;
      const parents = [byId(s, pr.a), byId(s, pr.b)];
      const rear = parents.filter((x) => x.role === 'fighter' || x.role === 'elder');
      if (!rear.length) { birth(data, s, pr, parents.find((x) => x.sex === 'f') ?? parents[0], false); return null; }
      return card('childborn', { subject: pr.a, subject2: pr.b, giftOdds: oddsByHouse(data, parents[0], parents[1]), signOdds: signsByHouse(data, parents[0], parents[1]), options: rear.map((x) => ({ kind: x.sex === 'f' ? 'mother' : 'father', parent: x.id, label: `${x.name} takes the year off`, text: `The child joins ${data.content.HOUSES[x.house]?.name ?? x.house}.` })), pair: pr });
    }
    case 'wedorparted': {
      const pr = item.pair;
      const [a, b] = [byId(s, pr.a), byId(s, pr.b)];
      if (!onRoster(a) || !onRoster(b)) { pr.status = 'ended'; if (data.real) a.partner = b.partner = null; return null; } // one left the roster: the other is free again
      const odds = marryOdds(data, s, a, b);
      const wed = rand(s) < odds;
      settlePair(data, s, pr, wed);
      return card('wedorparted', { subject: a.id, subject2: b.id, result: wed ? 'wed' : 'parted', marryOdds: odds, options: [{ kind: 'continue', label: 'Continue', text: wed ? `${a.name} and ${b.name} marry.` : `${a.name} and ${b.name} part ways.` }] });
    }
    case 'anotherchild': {
      const pr = s.pairs.find((x) => x.status === 'married' && anotherChildReady(data, s, x) && rand(s) < data.pairing.anotherChildChance);
      if (!pr) return null;
      const parents = [byId(s, pr.a), byId(s, pr.b)].filter((x) => x.role === 'fighter' || x.role === 'elder');
      return card('anotherchild', { subject: pr.a, subject2: pr.b, giftOdds: oddsByHouse(data, byId(s, pr.a), byId(s, pr.b)), signOdds: signsByHouse(data, byId(s, pr.a), byId(s, pr.b)), pair: pr, options: [...parents.map((x) => ({ kind: x.sex === 'f' ? 'mother' : 'father', parent: x.id, label: `Yes: ${x.name} takes the year off`, text: 'A child is born this year.' })), { kind: 'notnow', label: 'Not now', text: data.real ? 'No child this year.' : 'Both keep fighting.' }] });
    }
    case 'recruiting': {
      if (item.rescued) return card('recruiting', { title: 'Set free', freed: true, candidates: item.rescued, options: [...item.rescued.map((c) => ({ kind: c.discipline, recruit: c, label: `${c.name}, ${c.age}, ${className(data, c)}`, text: `${data.content.DOMAINS[gifts(c)[0]].name} gift; level ${c.lv}` })), { kind: 'none', label: 'Let them go home', text: 'Nobody joins.' }] });
      const short = data.roster.fighterCap - fighters(s).length;
      if (short <= 0) return null;
      if (rand(s) >= (short >= 2 ? data.recruiting.veryShortChance : data.recruiting.shortChance)) return null;
      const cands = Array.from({ length: data.recruiting.candidates }, () => makeRecruit(data, s));
      return card('recruiting', { candidates: cands, options: cands.map((c) => ({ kind: c.discipline, recruit: c, label: `${c.name}, ${c.age}, ${className(data, c)}`, text: `${data.content.DOMAINS[gifts(c)[0]].name} gift; ${shownStats(data, c).map((k) => `${data.content.STAT_NAMES[k]} ${data.real ? statLetter(data, c, k) : data.content.GRADES[c.genes.stats[k]]}`).join(', ')}; the rest unknown` })) });
    }
    case 'downed': {
      const d = byId(s, item.who);
      const dies = d.downs >= data.roster.deathOnDown;
      return card('downed', { subject: d.id, dies, options: [{ kind: 'continue', label: 'Continue', text: dies ? `${d.name} falls for the third time and dies.` : data.real ? `${d.name} is Scarred and cannot fight next year.` : `${d.name} gains Scarred and sits out next year.` }] });
    }
    case 'spoils': if (data.real) {
      const ids = dealPieces(data, s, 3, item.boss);
      return card('spoils', { gold: item.gold, ...(item.boss ? { boss: true } : {}), options: ids.map((id) => pieceOption(data, id)) });
    } else {
      const opts = shuffle(s, Object.keys(C.SPOILS)).slice(0, 3);
      return card('spoils', { placeholder: true, options: opts.map((k) => ({ kind: k, label: C.SPOILS[k].name, text: C.SPOILS[k].text })) });
    }
  }
  return data.real ? depthCard(data, s, item, p, card) : null;
}

// The cards of the depth pass's second stage: the shop, rally boons and intensive training.
const pieceOption = (data, id) => ({ kind: id, gear: id, label: data.combat.gear[id].name, text: gearText(data, id) });
function depthCard(data, s, item, p, card) {
  const AB = data.combat.abilities, E = data.real.economy, who = (list) => list.sort((a, b) => worth(data, b, s) - worth(data, a, s)).map((f) => ({ kind: 'fighter', fighter: f.id, label: f.name, text: '' }));
  const back = { kind: 'back', label: 'Back', text: '' };
  switch (item.type) {
    case 'rally': return card('rally', { gold: item.gold, options: dealBoons(data, s).map((k) => ({ kind: k, label: data.real.boons[k].name, text: s.year === s.years - 1 && isBossYear(data, s.year + 1) ? data.real.boons[k].last ?? data.real.boons[k].text : data.real.boons[k].text })) });
    case 'eraend': return card('eraend', { era: eraOf(data, s.year), win: item.win, options: [{ kind: 'continue', label: 'Continue', text: '' }] });
    case 'shop': return card('shop', { stock: [...item.stock], bought: item.bought ?? [], options: [...item.stock.map((id) => ({ ...pieceOption(data, id), price: priceOf(data, id), dear: priceOf(data, id) > s.gold })), { kind: 'leave', label: 'Leave the shop', text: '' }] });
    case 'secondchance': return card('secondchance', { options: who(trainees(s)) });
    case 'training': return card('training', { options: who(trainees(s)) });
    case 'drill': {
      const o = [];
      if (canLearn(data, p).length) o.push({ kind: 'learn', label: 'Learn a new action', text: 'One of three from their library, in place of one they know' });
      o.push({ kind: 'stat', label: 'Raise a stat', text: `One stat goes up a letter grade (+${E.trainStat})` });
      if (canMaster(data, p).length) o.push({ kind: 'master', label: data.grid ? 'Master their ability' : 'Master an action', text: data.grid ? `Their ability becomes ${data.combat.rules.honed}% stronger` : `A Regular Action becomes ${data.combat.rules.honed}% stronger; a Reaction fires ${50 + data.combat.rules.honedReact}% of the time, not 50%` });
      return card('drill', { subject: p.id, options: [...o, back] });
    }
    case 'drillpick': {
      const kinds = (k) => (data.grid ? 'Ability' : AB[k].type === 'reaction' ? 'Reaction' : 'Regular Action');
      const o = item.how === 'learn' ? drillDeal(data, s, p).map(({ k, out, place }) => ({ kind: 'learn', action: k, type: kinds(k), forgets: out, place, label: AB[k].name, text: AB[k].text }))
        : item.how === 'master' ? canMaster(data, p).map((k) => ({ kind: 'master', action: k, type: kinds(k), label: AB[k].name, text: AB[k].text }))
          : data.content.STATS.map((k) => ({ kind: 'stat', stat: k, label: data.content.STAT_NAMES[k], text: '' }));
      return card('drillpick', { subject: p.id, how: item.how, options: [...o, back] });
    }
    default: return null;
  }
}
// A plan can also say who carries what (u.gear: piece numbers); the player's own moves have already been made by the time they fight.
export function handOut(s, plan) {
  if (!plan.some((u) => u.gear)) return;
  for (const u of plan) if (u.gear) for (const g of [...byId(s, u.id).gear]) give(s, g.n, null);
  for (const u of plan) for (const n of u.gear ?? []) give(s, n, u.id);
}

// Eight-year era: what a growth moment offers. Three actions of their library they do not know, and any trait earned in battle
// (one more choice); a general trait fills in if fewer than three are left *(my call)*.
// "offer a one of three choice like a normal growth event, not any action" (Brian, 2026-12-24): dealt the same way, and kept for the year, so
// stepping back and in again does not deal new ones.
function drillDeal(data, s, p) {
  if (s.drill?.year !== s.year) s.drill = { year: s.year, deals: {} };
  const deal = (s.drill.deals[p.id] ??= dealGrowth(data, s, p, 3)), can = canLearn(data, p);
  return deal.map((k) => can.find((x) => x.k === k)).filter(Boolean);
}
const unlockOptions = (data, s, p, n = 3) => dealGrowth(data, s, p, n).map((k) => ({ kind: 'unlock', action: k, type: isReaction(data, k) ? 'Reaction' : 'Regular Action', label: data.combat.abilities[k].name, text: data.combat.abilities[k].text }));
function growthOptions(data, s, p) {
  if (data.grid) return data.grid.growth(data, s, p);
  const T = data.content.TRAITS, options = unlockOptions(data, s, p);
  for (const t of p.pendingDeeds) if (options.length < data.real.maxGrowth) options.push({ kind: 'deed', trait: t, label: T[t].name, text: T[t].text });
  const pool = shuffle(s, Object.keys(T).filter((t) => T[t].general && !p.traits.includes(t)));
  while (options.length < 3 && pool.length) { const t = pool.pop(); options.push({ kind: 'general', trait: t, label: T[t].name, text: T[t].text }); }
  return options;
}

// ---------- applying picks ----------

function growthAtCard(data, p) {
  for (const t of p.traits) { const g = data.content.TRAITS[t]?.growth; if (g) { p.bonus[g] += data.growth.traitGrowth; (p.traitGrowth ??= {})[g] = (p.traitGrowth[g] ?? 0) + data.growth.traitGrowth; } } // traitGrowth: kept apart so a child's letters do not give a hidden trait away
}
function addStats(p, add) { for (const [k, v] of Object.entries(add)) p.bonus[k] += v; }

// The era as it would stand after a pick, for showing what the pick does to a Rating. Works on a copy; the era itself is untouched.
export function afterPick(data, s, card, o) { const c = structuredClone(s); applyCard(data, c, card, o); return { s: c, p: byId(c, card.subject) }; }

// Eight-year era: only the deed trait this card offered is used up; any others wait for the next card *(my call)*.
const offered = (card, p) => { const t = card.options.filter((o) => o.kind === 'deed').map((o) => o.trait); p.pendingDeeds = p.pendingDeeds.filter((x) => !t.includes(x)); };

function applyCard(data, s, card, o) {
  const C = data.content;
  const G = data.growth;
  const p = card.subject ? byId(s, card.subject) : null;
  const milestone = ['firststeps', 'giftwakes', 'squire', 'comingofage', 'seasoned', 'mastery'].includes(card.type);
  if (milestone) { growthAtCard(data, p); p.history.push(`${s.year}: ${card.title}: ${o.label}`); }
  if (o.kind === 'unlock') { learn(data, p, o.action); (s.metrics.unlocks[p.id] ??= []).push(o.action); offered(card, p); return; }
  switch (card.type) {
    case 'firststeps': {
      const u = C.UPBRINGINGS[o.kind];
      if (u.add) addStats(p, u.add);
      if (u.randomStats) for (const k of shuffle(s, C.STATS).slice(0, u.randomStats)) p.bonus[k] += u.each;
      if (u.innateTrait) { const pool = Object.keys(C.TRAITS).filter((t) => C.TRAITS[t].innate && !C.TRAITS[t].temperament && !p.traits.includes(t)); if (pool.length) p.traits.push(pick(s, pool)); }
      break;
    }
    case 'giftwakes': {
      const t = C.TUTORS[o.kind];
      addStats(p, t.add);
      if (t.learnTrait) {
        const elder = byId(s, o.elder);
        const pool = elder.traits.filter((x) => C.TRAITS[x].inherited && !p.traits.includes(x));
        if (pool.length && rand(s) < G.elderTraitChance) p.traits.push(pick(s, pool));
      }
      break;
    }
    case 'squire': {
      const f = byId(s, o.fighter);
      const mult = f.mastery === 'teacher' ? G.teacherMult : 1;
      p.bonus[mainStat(data, f)] += G.squireStat * mult;
      addBond(s, p.id, f.id, G.squireBond);
      p.squireUnder = f.id;
      const pool = f.traits.filter((x) => C.TRAITS[x].inherited && !p.traits.includes(x));
      if (pool.length && rand(s) < G.squireTraitChance) p.traits.push(pick(s, pool));
      break;
    }
    case 'comingofage': {
      takeClass(data, p, o);
      if (data.grid) data.grid.begins(data, s, p);
      p.role = 'fighter';
      if (data.real) { (s.metrics.unlocks[p.id] ??= []).push('class'); }
      s.metrics.comingOfAge.push(s.year);
      s.metrics.coaGen.push({ year: s.year, generation: p.generation });
      if (fighters(s).length > data.roster.fighterCap) s.queue.unshift({ type: 'stepsdown', newcomer: p.id });
      break;
    }
    case 'seasoned': {
      if (o.kind === 'deed' || o.kind === 'general') { p.traits.push(o.trait); if (data.real) (p.freshTraits ??= []).push(o.trait); } // new until they next fight
      else if (o.kind === 'training') p.bonus[o.stat] += G.training;
      else if (o.kind === 'rank') p.ranks[o.which]++;
      if (data.real) offered(card, p); else p.pendingDeeds = []; // deeds are offered at the next card only *(my call)*
      break;
    }
    case 'mastery': {
      p.mastery = o.kind;
      if (o.kind === 'signature') { p.unique += G.signature; if (data.real) p.fresh = [...new Set([...(p.fresh ?? []), ...giftActions(p)])]; } // eight-year era: the gift action counts as new again
      if (o.kind === 'paragon') p.bonus[mainStat(data, p)] += G.paragon;
      if (!data.real) p.pendingDeeds = [];
      break;
    }
    case 'shop': {
      if (o.kind === 'leave') break;
      s.gold -= o.price; s.stash.push(newPiece(s, o.gear)); s.metrics.bought.push({ year: s.year, id: o.gear });
      const stock = card.stock.filter((id) => id !== o.gear), bought = [...card.bought, o.gear];
      if (stock.length) s.queue.unshift({ type: 'shop', stock, bought, free: true });
      break;
    }
    case 'secondchance': s.queue.unshift({ type: 'seasoned', who: o.fighter, free: true }); break;
    case 'training': s.queue.unshift({ type: 'drill', who: o.fighter, free: true }); break;
    case 'drill': s.queue.unshift(o.kind === 'back' ? { type: 'training', free: true } : { type: 'drillpick', who: p.id, how: o.kind, free: true }); break;
    case 'drillpick': {
      if (o.kind === 'back') { s.queue.unshift({ type: 'drill', who: p.id, free: true }); break; }
      if (o.kind === 'learn') trainAction(data, p, o.action);
      else if (o.kind === 'master') (p.honed ??= []).push(o.action);
      else p.bonus[o.stat] += data.real.economy.trainStat;
      p.history.push(`${s.year}: Intensive training: ${o.label}`); s.metrics.trained.push({ year: s.year, kind: o.kind, id: p.id, action: o.action });
      break;
    }
    case 'rally': rally(data, s, o.kind); break;
    case 'stepsdown': retire(data, s, byId(s, o.fighter), 'stepped down'); break;
    case 'growingclose': {
      const [a, b] = [byId(s, card.subject), byId(s, card.subject2)];
      s.metrics.growingClose.push(s.year);
      s.metrics.pairAges.push(Math.min(a.age, b.age));
      if (o.kind === 'together') {
        a.partner = b.id; b.partner = a.id;
        s.pairs.push({ a: a.id, b: b.id, status: 'courting', birthYear: s.year + 1, together: s.year });
      } else { a.apart.push(b.id); b.apart.push(a.id); }
      break;
    }
    case 'childborn': birth(data, s, card.pair, byId(s, o.parent), true); break;
    case 'anotherchild': if (o.kind !== 'notnow') birth(data, s, card.pair, byId(s, o.parent), true); break;
    case 'recruiting': {
      const r = o.recruit; if (!r) break;
      r.role = 'fighter';
      if (data.real) r.revealed.all = true; // once they have joined you know them, so they have a Rating like anyone else *(my call)*
      r.bornYear = s.year - r.age;
      s.people.push(r);
      s.log.push(`${s.year}: ${r.name} recruited`);
      if (card.freed && fighters(s).length > data.roster.fighterCap) s.queue.unshift({ type: 'stepsdown', newcomer: r.id });
      break;
    }
    case 'downed': {
      const d = byId(s, card.subject);
      if (card.dies) { d.role = 'dead'; dropGear(s, d); s.metrics.deaths.push({ year: s.year, age: d.age }); if (d.partner) freePartner(s, d); }
      break;
    }
    case 'spoils': if (data.real) { s.stash.push(newPiece(s, o.gear)); break; } s.supplies = { ...C.SPOILS[o.kind].next }; break;
  }
}

// A boon after a loss: for the next two fights, or the one thing it says.
function rally(data, s, k) {
  const B = data.real.boons[k];
  s.metrics.rallied.push(k);
  if (B.fights) s.boons.push({ id: k, left: B.fights });
  if (k === 'medics') for (const p of s.people) if (p.hurtUntil > s.year) { p.sitOutYear = Math.min(p.sitOutYear, s.year); p.hurtUntil = s.year; }
  if (k === 'secondchance') s.extraPick = s.year + 1;
  if (k === 'sword') {
    let best = null; for (let i = 0; i < B.choices; i++) { const r = makeRecruit(data, s); if (!best || worth(data, r, s) > worth(data, best, s)) best = r; }
    best.role = 'hired'; best.sword = true; best.revealed.all = true; best.bornYear = s.year - best.age; best.bonus.vigor += B.better; best.bonus[mainStat(data, best)] += B.better; s.people.push(best); s.log.push(`${s.year}: ${best.name} hired`);
  }
  s.supplies = boonSupplies(data, s);
}

function retire(data, s, p, why) {
  dropGear(s, p);
  s.metrics.stepDowns.push({ year: s.year, age: p.age, why });
  p.role = elders(s).length < data.roster.elderSlots ? 'elder' : 'gone';
  p.history.push(`${s.year}: ${why} at ${p.age}`);
  s.log.push(`${s.year}: ${p.name} ${why} at ${p.age}`);
}

function freePartner(s, p) {
  const o = byId(s, p.partner);
  if (o) { o.partner = null; o.married = false; }
  for (const pr of s.pairs) if ((pr.a === p.id || pr.b === p.id) && pr.status !== 'separated') pr.status = 'ended';
  p.partner = null;
}

function settlePair(data, s, pr, wed) {
  const [a, b] = [byId(s, pr.a), byId(s, pr.b)];
  if (wed) { pr.status = 'married'; a.married = b.married = true; pr.wedYear = s.year; }
  else {
    pr.status = 'separated';
    a.partner = b.partner = null;
    a.apart.push(b.id); b.apart.push(a.id); // *(my call)* a parted pair is not offered to each other again
    s.noDeploy[pairKey(a.id, b.id)] = s.year + data.pairing.separatedApartYears - 1;
  }
}

function birth(data, s, pr, rearer, sitOut) {
  const [a, b] = [byId(s, pr.a), byId(s, pr.b)];
  const genes = inheritGenes(data, s, a.genes, b.genes, data.content.HOUSES[rearer.house]?.gift);
  const sex = rand(s) < 0.5 ? 'm' : 'f';
  const child = newPerson(data, s, { name: randomName(data, s, sex), sex, age: 0, house: rearer.house, genes, role: 'child', parents: [a.id, b.id], generation: Math.max(a.generation, b.generation) + 1 });
  if (data.real) child.gear = [];
  if (data.real) { const m = a.sex === 'f' ? a : b; child.signs = inheritSigns(data, s, m, m === a ? b : a, gifts(child), familySigns(s, child)); giveFace(data, s, child); }
  if (sitOut) rearer.sitOutYear = Math.max(rearer.sitOutYear, s.year + (data.grid ? data.grid.away(data, s) : 0));
  if (pr.status === 'courting') { pr.status = 'born'; pr.birthYear = s.year; }
  pr.lastChild = s.year;
  const founding = data.content.HOUSES[child.house]?.gift;
  s.metrics.births.push({ year: s.year, offHouse: !gifts(child).includes(founding), dual: isDual(child), generation: child.generation, ...(data.real ? { signs: [...child.signs] } : {}) });
  s.log.push(`${s.year}: ${child.name} born to ${a.name} and ${b.name}`);
}

export function makeRecruit(data, s) {
  const R = data.recruiting;
  const gift = pick(s, Object.keys(data.content.DOMAINS));
  const sex = rand(s) < 0.5 ? 'm' : 'f';
  const age = R.ageMin + randInt(s, R.ageMax - R.ageMin + 1);
  const house = Object.keys(data.content.HOUSES).find((h) => data.content.HOUSES[h].gift === gift); // *(my call)* joins the house of their gift
  const id = `p${s.nextId++}`;
  const p = {
    id, name: randomName(data, s, sex), sex, age, house, role: 'recruit', genes: randomGenes(data, s, gift), parents: [], generation: 0,
    bornYear: s.year - age, traits: [], bonus: { might: 0, finesse: 0, vigor: 0, gift: 0 }, discipline: null, ranks: { gift: 0, discipline: 0 }, unique: 0, mastery: null, known: null, order: null, at: null,
    revealOrder: revealOrder(data, s), revealed: { first: true, gift: true, second: false, all: false },
    partner: null, married: false, apart: [], sitOutYear: 0, downs: 0,
    deeds: { battles: 0, kills: 0, downs: 0, bossKills: 0, untouched: 0, saves: 0, avenged: 0, lastStanding: 0 }, pendingDeeds: [], squireUnder: null, history: [],
  };
  p.traits = [...p.genes.innate];
  if (data.real) { freshFor(data, s, p); p.gear = []; }
  const best = bestStat(data, p);
  p.discipline = pick(s, Object.keys(data.content.DISCIPLINES).filter((d) => data.content.DISCIPLINES[d].main === best));
  backfill(data, s, p);
  if (data.real) giveFace(data, s, p);
  return p;
}

// ---------- pairing rules ----------

// The child's gift odds for each house it could be raised in (the parent who rears it decides).
function oddsByHouse(data, a, b) {
  return [...new Set([a.house, b.house])].map((h) => ({ house: h, odds: giftOdds(data, a, b, data.content.HOUSES[h]?.gift) }));
}

const signsByHouse = (data, a, b) => { if (!data.real) return undefined; const [m, f] = a.sex === 'f' ? [a, b] : [b, a]; return [...new Set([a.house, b.house])].map((h) => ({ house: h, ...signOdds(data, m, f, data.content.HOUSES[h]?.gift) })); };

const threshold = (data, s) => (children(s).length < data.pairing.shortChildren ? data.pairing.shortBondThreshold : data.pairing.bondThreshold);

// Opposite-sex fighters, both old enough, both free, unrelated, never guided apart; strongest bond first.
export function eligiblePairs(data, s, minBond) {
  const fs = fighters(s).filter((p) => !p.partner && p.age >= data.pairing.minAge);
  const out = [];
  for (const a of fs) for (const b of fs) {
    if (a.sex !== 'm' || b.sex !== 'f') continue;
    if (a.apart.includes(b.id) || related(s, a, b)) continue;
    if (bond(s, a.id, b.id) >= minBond) out.push([a, b]);
  }
  return out.sort((x, y) => bond(s, y[0].id, y[1].id) - bond(s, x[0].id, x[1].id) || (x[0].id + x[1].id < y[0].id + y[1].id ? -1 : 1));
}

export function marryOdds(data, s, a, b) {
  const P = data.pairing;
  let o = P.marryBase + P.marryPerBond * Math.max(0, bond(s, a.id, b.id) - P.bondThreshold);
  for (const x of [a, b]) { if (x.traits.includes('devoted')) o += P.devoted; if (x.traits.includes('restless')) o += P.restless; }
  return Math.round(Math.min(P.marryMax, Math.max(P.marryMin, o)) * 100) / 100;
}

function anotherChildReady(data, s, pr) {
  const [a, b] = [byId(s, pr.a), byId(s, pr.b)];
  if (![a, b].every((x) => x.role === 'fighter' || x.role === 'elder')) return false;
  const mother = a.sex === 'f' ? a : b;
  if (mother.age > data.pairing.maxMotherAge) return false;
  const last = pr.lastChild ?? Math.max(...s.people.filter((c) => c.parents.includes(a.id) && c.parents.includes(b.id)).map((c) => c.bornYear), -99);
  return s.year - last >= data.pairing.anotherChildGap;
}

// Coming of age: the class picked, with what its tags add.
function takeClass(data, p, o) {
  const G = data.growth;
  p.discipline = o.kind;
  if (o.tags.includes('parent')) p.bonus[data.content.DISCIPLINES[o.kind].main] += G.parentClassStat;
  if (o.tags.includes('mentor')) p.ranks.discipline += G.mentorRank;
  if (o.tags.includes('fit')) p.unique += G.fitUnique;
  if (data.real) learnClass(data, p, o.learns.filter((k) => !giftActions(p).includes(k)));
}
// The same person as they would be with that class: the card shows the Rating each class would give. Changes nobody.
export const asClass = (data, p, o) => { const q = structuredClone(p); growthAtCard(data, q); takeClass(data, q, o); return q; };

// ---------- lineup and battle ----------

// Lineup legality, one place for choose(), the view, the bots and the check.
// How many fighters the lineup needs: the squad size, or fewer when a kept-apart pair costs a place.
export function lineupNeed(q) {
  const valid = new Set(q.available);
  return Math.max(1, Math.min(q.size, q.available.length) - q.apart.filter(([a, b]) => valid.has(a) && valid.has(b)).length);
}
// The last year two fighters are kept apart (they parted), or 0 if they may fight together this year.
export function apartUntil(s, a, b) {
  const y = s.noDeploy[pairKey(a, b)] ?? 0;
  return y >= s.year ? y : 0;
}
// Who among the picked keeps this fighter out, and until when: [{ id, until }].
export function lineupBlockers(s, picked, id) {
  return picked.filter((o) => o !== id && apartUntil(s, o, id)).map((o) => ({ id: o, until: apartUntil(s, o, id) }));
}
// Why a lineup is not allowed (a sentence), or null when it is.
export function lineupProblem(s, q, ids) {
  const valid = new Set(q.available);
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length) return 'not a list of different fighters';
  if (ids.length > q.size) return `more than ${q.size} fighters`;
  if (ids.length < lineupNeed(q)) return `fewer than ${lineupNeed(q)} fighters`;
  if (ids.some((id) => !valid.has(id))) return 'someone who cannot fight this year';
  if (ids.some((id, i) => lineupBlockers(s, ids.slice(0, i), id).length)) return 'a kept-apart pair fielded together';
  return null;
}

function askLineup(data, s) {
  if (data.real) s.foes = makeFoes(data, s);
  const M = s.metrics;
  const fs = fighters(s);
  M.fightersPerYear.push(fs.length);
  M.childrenPerYear.push(children(s).length);
  M.allDomainsYears.push(Object.keys(data.content.DOMAINS).every((d) => fs.some((f) => gifts(f).includes(d))));
  // Nobody left standing: the injured fight rather than nobody (eight-year era) *(my call)*.
  if (data.grid) data.grid.muster(s, fs); // the grid era: there are always four to choose
  if (data.real && fs.length && fs.every((f) => f.sitOutYear >= s.year)) { s.allHurt = s.year; const hurt = fs.filter((f) => f.hurtUntil >= s.year); for (const f of hurt.length ? hurt : fs) { f.sitOutYear = s.year - 1; f.hurtUntil = s.year - 1; } }
  if (data.real) fs.push(...hired(s));
  const available = fs.filter((f) => f.sitOutYear < s.year).map((f) => f.id);
  s.pending = { type: 'lineup', title: 'The lineup', year: s.year, available, size: data.real ? s.sizes[s.year] : data.roster.squadSize, apart: Object.entries(s.noDeploy).filter(([, y]) => y >= s.year).map(([k]) => k.split('|')) };
}

// The same question for either era: the lineup is a list of ids, or a plan (eight-year era).
export function squadProblem(data, s, q, choice) {
  if (!data.real) return lineupProblem(s, q, choice);
  const bad = planProblem(data, s, q, choice);
  if (bad) return bad;
  return choice.some((u, i) => lineupBlockers(s, choice.slice(0, i).map((x) => x.id), u.id).length) ? 'a kept-apart pair fielded together' : null;
}

function fight(data, s, choice) {
  const ids = data.real ? choice.map((u) => u.id) : choice;
  const squad = ids.map((id) => byId(s, id));
  const rep = data.real ? realBattle(data, s, choice, { log: s.watch !== false }) : resolveBattle(data, s, squad, s.year, s.supplies);
  if (s.supplies.bond) for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) addBond(s, ids[i], ids[j], s.supplies.bond);
  s.supplies = {};
  const medics = data.real && boonOn(s, 'medics'); if (medics) rep.medics = true; if (data.real && boonOn(s, 'vengeance')) rep.vengeance = data.real.boons.vengeance.dmg;
  if (data.real) {
    for (const b of s.boons) b.left--;
    s.boons = s.boons.filter((b) => b.left > 0); s.supplies = boonSupplies(data, s);
    rep.gold = s.year === s.years ? 0 : data.real.economy[rep.win ? (rep.boss ? 'boss' : 'win') : 'loss']; s.gold += rep.gold; s.metrics.gold.push(rep.gold);
    rep.gear = Object.fromEntries(squad.map((p) => [p.id, (p.gear ?? []).map((g) => ({ n: g.n, id: g.id, heirloom: !!g.heirloom }))])); // who carried what, for the page after the fight
    if (rep.fighters.some((r) => r.perks?.phoenix)) s.burned = true; // one Phoenix Feather an era
    rep.heirlooms = squad.flatMap((p) => carried(s, p, rep.fighters.find((r) => r.id === p.id).perks));
  }
  s.lastBattle = rep;
  if (rep.real && rep.digest) (s.battles ??= []).push(rep.digest);
  s.metrics.wins.push(rep.win);
  s.metrics.downs.push(rep.fighters.filter((r) => r.downed).length);
  s.metrics.squadPower.push(Math.round(squad.reduce((a, p) => a + worth(data, p, s), 0)));
  if (rep.boss && s.year === (data.real ? s.years : data.era.bossEvery)) s.metrics.boss = rep.win; // the last one decides how it ends
  if (rep.boss) (s.metrics.bosses ??= []).push(rep.win);
  if (data.real && rep.boss && rep.win) { for (const p of squad) p.bosses = (p.bosses ?? 0) + 1; const k = rep.fighters.find((f) => f.bossKill); if (k) (s.bossSlain ??= {})[eraOf(data, s.year)] = k.id; } // for the page that closes the era
  const bondMult = (p) => (p.traits.some((t) => data.content.TRAITS[t]?.bondMult) ? 2 : 1); // Inspiring
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) addBond(s, ids[i], ids[j], data.pairing.bondPerBattle * Math.max(bondMult(squad[i]), bondMult(squad[j])));
  if (rep.real) {
    s.metrics.reactions.push(rep.reactions);
    s.metrics.turned.push(rep.fighters.reduce((a, r) => a + r.turned.length, 0));
    s.metrics.squads.push({ mine: ids.length, theirs: rep.foes.units.length, rounds: rep.rounds, turn: rep.turn, react: rep.bySide, fell: rep.fighters.filter((r) => r.fell).length, acts: rep.acts });
    for (const p of squad) for (const k of (p.fresh ?? []).filter((x) => !p.tried?.includes(x))) s.metrics.fresh.push({ k, fired: !!rep.fighters.find((r) => r.id === p.id).uses[k], first: p.known.length === 3 });
    for (const p of squad) { const used = rep.fighters.find((r) => r.id === p.id).uses; p.tried = [...(p.fresh ?? [])]; p.fresh = p.tried.filter((k) => !used[k]); p.waited = Object.fromEntries(p.fresh.map((k) => [k, (p.waited?.[k] ?? 0) + 1])); p.freshTraits = []; } // an action stays new until it has fired
  }
  const N = data.real?.deeds ?? { veteran: 10, untouched: 3, savior: 3 };
  const last = data.real && s.year === s.years;
  const after = [];
  for (const r of rep.fighters) {
    const p = byId(s, r.id);
    if (rep.fighters.length > 1) for (const book of p.startClass ? [s.metrics.classes] : [s.metrics.classes, s.metrics.classesInPlay]) {
      const c = (book[r.cls] ??= { fights: 0, share: 0, actives: 0, kills: 0 });
      c.fights++; c.share += r.share; c.actives += r.actives; c.kills += r.kills;
    }
    const d = p.deeds;
    d.battles++; d.kills += r.kills; d.saves += r.saves; d.avenged += r.avenged;
    if (r.untouched) d.untouched++;
    if (r.lastStanding) d.lastStanding++;
    if (r.bossKill) d.bossKills++;
    if (r.turned) d.turned = (d.turned ?? 0) + r.turned.length;
    const earn = (t, ok) => { if (ok && !p.traits.includes(t) && !p.pendingDeeds.includes(t)) { p.pendingDeeds.push(t); (r.earned ??= []).push(t); s.metrics.deedsEarned[t] = (s.metrics.deedsEarned[t] ?? 0) + 1; } };
    earn('giantslayer', r.bossKill);
    earn('veteran', d.battles >= N.veteran);
    earn('untouched', d.untouched >= N.untouched);
    earn('savior', d.saves >= N.savior);
    earn('avenger', r.avenged > 0);
    earn('laststanding', r.lastStanding);
    if (r.downed && p.role === 'hired') { p.downs++; d.downs++; continue; } // their year is over anyway
    if (r.downed) {
      p.downs++; d.downs++;
      if (!p.traits.includes('scarred')) p.traits.push('scarred');
      s.metrics.deedsEarned.scarred = (s.metrics.deedsEarned.scarred ?? 0) + 1;
      if (!medics) p.sitOutYear = p.hurtUntil = s.year + (data.grid ? data.grid.rest : 1); // injured, as opposed to raising a child
      if (p.downs >= data.roster.deathOnDown || !(last || data.roster.downedCard === 'deaths')) after.push({ type: 'downed', who: p.id });
    }
  }
  if (rep.win && !last) after.push({ type: 'spoils', gold: rep.gold, ...(data.real && rep.boss ? { boss: true } : {}) });
  if (rep.free?.length && !last) after.push({ type: 'recruiting', rescued: rep.free }); // the grid era: captives set free
  if (data.real && !rep.win && !last) after.push({ type: 'rally', gold: rep.gold });
  if (data.real && rep.boss && !last) after.push({ type: 'eraend', win: rep.win }); // the era turns over: won or lost, the family goes on *(my call)*
  s.queue = after;
  s.phase = 'after';
}

function endYear(data, s) {
  // Children close in age grow up together: their bond builds a little each year *(my call)*.
  const P = data.pairing;
  const kids = children(s).filter((c) => c.age >= P.childBondFromAge);
  for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
    if (Math.abs(kids[i].age - kids[j].age) <= P.childBondAgeGap) addBond(s, kids[i].id, kids[j].id, P.childBondPerYear);
  }
  if (data.real) for (const p of hired(s)) if (p.bornYear + p.age + (data.grid ? 1 : 0) < s.year) { dropGear(s, p); p.role = 'gone'; } // their year is up
  for (const p of s.people) if (onRoster(p)) p.age++;
  if (s.year >= s.years) { s.over = true; s.phase = 'over'; return; }
  s.year++;
  if (data.real && yearIn(data, s.year) === 1) { s.burned = false; for (const p of s.people) p.downs = 0; } // a new era: one Phoenix Feather each, and old falls are forgotten *(my call: three falls was a rule for eight years)*
  s.phase = 'yearStart';
}

// ---------- helpers for the view, the check and the bots ----------

export { worth as power };

// A short fingerprint of an era (for the check: browser and Node must match).
export function eraDigest(s) {
  const text = JSON.stringify([s.cardLog, s.metrics.wins, s.people.map((p) => [p.id, p.role, p.age, p.discipline, ...(p.signs ? [p.signs] : []), ...(p.known ? [p.known, p.gifted, p.order, p.at, p.traits, p.react] : []), ...(p.gear ? [p.gear.map((g) => [g.id, !!g.heirloom]), p.honed ?? []] : [])]), ...(s.stash ? [s.gold, s.stash.map((g) => g.id)] : []), ...(s.battles ?? [])]);
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return `${s.cardLog.length} picks #${(h >>> 0).toString(16)}`;
}

// Play a whole era with a bot (bot(data, s) returns the choice for s.pending).
export function playEra(data, seed, bot, opts) {
  const s = newEra(data, seed, opts);
  if (opts?.quiet) s.watch = false; // no event list: faster, same fights
  while (!s.over) choose(data, s, bot(data, s));
  return s;
}

export { stat, className, gifts };
