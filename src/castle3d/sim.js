// The castle campaign's rules, with fights in 3D. A copy of src/castle/sim.js: only the fight and what it teaches are different. Pure and seeded: no DOM, no Math.random, no clock. The page, the check and the scripted players all play through it.
//   const s = newCampaign(D, seed)      D: { ...ERA, castle: CASTLE } (campaignData below)
//   tick(D, s)                          one day passes. Returns what happened: [{ t, stop, text, to, ... }]; stop: the clock should pause
//   order(D, s, { do: 'send', ... })    one thing the player decides. Returns null, or why not, in words. Orders cost no days
//   s.fight                             a squad has arrived: play it with fightSetup(), then settle(D, s, plan)
import { ERA, unit, raise, odds } from '../grid/year/rules.js';
import { grow, least, worthIt } from '../grid/sim.js';
import { YEAR_BOARD } from '../grid/year/rules.js';
import { G, boardFor, setupFor, spotsFor } from './missions.js';
import { create, replay, amounts, amountText } from '../fight3d/rules.js';
export { amounts, amountText };
import { rand, randInt, pick, shuffle } from '../dynasty/rng.js';
import { byId, addBond, bond } from '../dynasty/people.js';
import { newPiece, give, giveProblem } from '../dynasty/gear.js';
import { CASTLE, FOES } from './data.js';
import { muster, recruit, join } from '../castle/people.js';
import { PIECES, PATTERNS, wear } from './gear.js';

export const campaignData = (over = CASTLE) => ({ ...ERA, ui: { ...ERA.ui, letters: { ...ERA.ui.letters, rating: over.letters } }, combat: { ...ERA.combat, gear: { ...ERA.combat.gear, vial: { ...ERA.combat.gear.vial, text: 'The first time they drop below half Health, heals {vial}%' }, ...PIECES } }, castle: over });
const between = ([a, b], D, day) => a + ((b - a) * Math.min(day, D.castle.calendar.days)) / D.castle.calendar.days;
export const levelOn = (D, day) => Math.round(between(D.castle.foe.level, D, day));
export { G, byId, bond };
export const fighters = (s) => s.people.filter((p) => p.role === 'fighter');
export const rate = (D, s, p) => Math.round(D.grid.strength(D, p, s));
export const works = (D, s, f, k, base) => (s.built[f] ? D.castle.works[f][k] ?? base : base);
export const places = (D, s) => D.castle.training.places + (s.built.barracks ? D.castle.works.barracks.places : 0);
export const beds = (D, s) => D.castle.wounds.beds + (s.built.infirmary ? D.castle.works.infirmary.beds : 0);
export const anvils = (D, s) => D.castle.smith.anvils + (s.built.smith ? D.castle.works.smith.anvils : 0);
export const placeOf = (D, m) => D.castle.places.find((p) => p.id === m.place);
export const journey = (D, s, m) => Math.max(1, Math.round(placeOf(D, m).days * works(D, s, 'table', 'journey', 1)));
export const leaveBy = (D, s, m) => m.until - journey(D, s, m) - s.day;      // days left in which a squad can still set out
const say = (s, t, text, more = {}) => { const e = { t, day: s.day, text, ...more }; s.log.push(e); return e; };
const names = (l) => l.map((p) => p.name).join(', ').replace(/, ([^,]*)$/, ' and $1');

export function dateOf(D, day) { const C = D.castle.calendar, d = day - 1; let n = d % C.year, m = 0; while (n >= C.lengths[m]) n -= C.lengths[m++]; return { year: 1 + Math.floor(d / C.year), month: C.months[m], day: 1 + n }; }
// Where somebody is and until when: home, away, training, hurt.
export function whereIs(D, s, p) {
  const q = s.squads.find((x) => x.ids.includes(p.id)); if (q) return { at: 'away', squad: q, days: q.phase === 'back' ? q.left : (q.phase === 'out' ? q.left : 0) + journey(D, s, s.missions.find((m) => m.n === q.m)), text: q.phase === 'back' ? 'Riding home' : 'On a mission' };
  if (p.hurt > 0) { const bed = s.beds.includes(p.id); return { at: 'hurt', bed, days: healDays(D, s, p), text: bed ? 'In bed' : 'Hurt, no bed' }; }
  const t = s.train.find((x) => x.id === p.id); if (t) return { at: 'training', days: t.left, train: t, text: D.castle.training.drills[t.drill].name };
  return { at: 'home', days: 0, text: 'Free' };
}
export const healDays = (D, s, p) => Math.ceil(p.hurt / (s.beds.includes(p.id) ? works(D, s, 'infirmary', 'heal', 1) : D.castle.wounds.floor));
export const isFree = (D, s, p) => ['home', 'training'].includes(whereIs(D, s, p).at);     // someone training can be called off it
// Why somebody cannot take a drill up at all, or null. Sparring only brings people up to the enemy's level: past it they learn by fighting
// how far sparring can take somebody: `behind` levels short of the enemy (0 now: tried up to 5, it changed nothing) (3D)
export const sparTo = (D, s) => Math.max(3, levelOn(D, s.day) - D.castle.training.behind);
export const drillNo = (D, s, p, k) => (k === 'strike' && mainOf(D, p) === 'vigor' ? `Endurance does both for a ${D.content.DISCIPLINES[p.discipline].name}` : D.castle.training.drills[k].level && (p.lv ?? 1) >= sparTo(D, s) ? `Sparring stops at level ${sparTo(D, s)} for now, and ${p.name} is level ${p.lv}. Fights can take them further` : null);
export const drillDays = (D, p, k) => { const T = D.castle.training; return Math.round(T.drills[k].days * (1 + (T.drills[k].level ? 0 : T.again) * (p.done[k] ?? 0))) - (p.part?.[k] ?? 0); };
export const pieceCost = (D, id) => D.castle.smith.cost[D.combat.gear[id].rarity];
export const pieceDays = (D, id) => D.castle.smith.days[D.combat.gear[id].rarity];

// ---------------------------------------------------------------- a new campaign
export function newCampaign(D, seed = 1) {
  const s = { shape: 3, patterns: [], seed, rng: (Math.imul(seed, 2654435761) >>> 0) || 1, year: 1, day: 1, people: [], bonds: {}, pairs: [], nextId: 1, gold: D.castle.gold.start, stash: [], threat: D.castle.threat.start,
    missions: [], squads: [], train: [], forge: [], beds: [], built: {}, work: null, fight: null, final: null, over: null, log: [], nextN: 1, count: { won: 0, lost: 0, missed: 0 } };
  muster(D, s); plot(D, s); s.stash.push(newPiece(s, 'whetstone'), newPiece(s, 'vial'));
  return s;
}
// Every mission of the two years, laid out at the start. Nothing on screen knows more than the scouts have reported.
function plot(D, s) {
  const K = D.castle, foesLeft = [], jobsLeft = [], n = K.waves.reduce((a, w) => a + w[1], 0);
  while (foesLeft.length < n) foesLeft.push(...shuffle(s, Object.keys(FOES))); while (jobsLeft.length < n) jobsLeft.push(...shuffle(s, Object.keys(K.jobs)));
  let placesLeft = [];
  K.waves.forEach(([from, size], w) => {
    let day = from + (w ? randInt(s, 9) : 0); const hard = w ? shuffle(s, ['heavy', 'even', 'light']).slice(0, size) : ['light'];
    if (size === 2 && !hard.includes('heavy')) hard[0] = 'heavy';
    for (let i = 0; i < size; i++) {
      if (!placesLeft.length) placesLeft = shuffle(s, K.places); const near = w ? placesLeft[0] : K.places[0]; placesLeft = placesLeft.filter((x) => x !== near);
      const job = jobsLeft.shift(), J = K.jobs[job], H = K.hard[hard[i]], piece = !J.people && rand(s) < K.spoils ? pick(s, D_RARE(D, hard[i], day >= K.extra)) : null;
      s.missions.push({ n: s.nextN++, job, place: near.id, enemy: foesLeft.pop(), hard: hard[i], opens: day, until: day + near.days + K.window[0] + randInt(s, K.window[1] - K.window[0] + 1), gold: Math.round(((J.gold - (piece ? 20 : 0)) * H.pay) / 5) * 5, piece, held: [], map: randInt(s, 2), flip: rand(s) < 0.5, state: 'hidden', seed: 1 + randInt(s, 999999) });
      day += K.apart[0] + randInt(s, K.apart[1] - K.apart[0] + 1);
    }
  });
}
const D_RARE = (D, hard, all) => Object.keys(D.combat.gear).filter((k) => (all || !PIECES[k]) && D.combat.gear[k].rarity === (hard === 'heavy' ? 'epic' : 'rare') && !['glove', 'brand', 'scope', 'venom', 'crown'].includes(k));
export const forgeable = (D, s) => [...Object.keys(D.combat.gear).filter((k) => !PIECES[k] && !['glove', 'brand', 'scope', 'venom', 'crown'].includes(k)), ...(s?.patterns ?? [])];
// The pattern a win on this mission teaches the smith: the first of this enemy's that nobody knows and no squad is bringing home already. Or null.
export const patternOf = (s, m) => PATTERNS[m.enemy].find((k) => !s.patterns.includes(k) && !s.squads.some((q) => q.pattern === k)) ?? null;
// How strong the enemy is on a day: { by, hit } in % of the grid's numbers. A harder one mostly hits harder; its Health moves a third as much
export const strengthOf = (D, day, hard = 'even', job = 'camps') => { const F = D.castle.foe, k = D.castle.hard[hard].by * (F[job] ?? D.castle.kind[job] ?? 1); return { by: between(F.by, D, day) * (1 + (k - 1) / 3) * (D.castle.stout[job] ?? 1), hit: between(F.hit, D, day) * k }; };

// ---------------------------------------------------------------- a day
export function tick(D, s) {
  if (s.over || s.fight || s.final) return []; const K = D.castle, out = [], add = (...a) => out.push(say(s, ...a));
  s.day++; s.year = 1 + Math.floor((s.day - 1) / K.calendar.year);
  s.threat = Math.min(100, s.threat + K.threat.daily); if (dateOf(D, s.day).day === 1) { s.gold += K.gold.month; add('rent', `The month's rents: ${K.gold.month} gold.`); }
  const doy = 1 + ((s.day - 1) % K.calendar.year); for (const p of s.people) if (p.born === doy) { p.age++; if (p.role === 'fighter') add('birthday', `${p.name} is ${p.age} today.`, { who: p.id }); }
  // healing: beds go to whoever needs one longest, unless the player says otherwise
  const home = fighters(s).filter((p) => p.hurt > 0 && !s.squads.some((q) => q.ids.includes(p.id)));
  for (const p of home) { p.hurt = Math.max(0, p.hurt - (s.beds.includes(p.id) ? works(D, s, 'infirmary', 'heal', 1) : K.wounds.floor)); if (p.hurt < 0.05) { p.hurt = 0; s.beds = s.beds.filter((x) => x !== p.id); add('healed', `${p.name} is healed and can go again.`, { stop: true, to: 'infirmary', who: p.id }); } }
  fillBeds(D, s);
  for (const t of [...s.train]) if (--t.left <= 0) { const p = byId(s, t.id); const was = measure(D, s, p); s.train = s.train.filter((x) => x !== t); finishDrill(D, s, p, t.drill); add('trained', `${p.name} has finished ${K.training.drills[t.drill].name.toLowerCase()}${K.training.drills[t.drill].level ? ` and is level ${p.lv}` : `: ${drillText(D, s, p, t.drill)}`}.`, { stop: true, to: 'barracks', who: p.id, drill: t.drill, was, now: measure(D, s, p) }); }
  for (const f of [...s.forge]) if (--f.left <= 0) { s.forge = s.forge.filter((x) => x !== f); const g = newPiece(s, f.id); s.stash.push(g); add('forged', `The smith has finished: ${D.combat.gear[f.id].name}. Nobody carries it yet.`, { stop: true, to: 'smith', piece: g.n }); }
  if (s.work && --s.work.left <= 0) { const f = s.work.at; s.built[f] = true; s.work = null; add('built', `The builders have finished. ${K.works[f].name}: ${K.works[f].text.replace(/^./, (c) => c.toLowerCase())}.`, { stop: true, to: f }); }
  for (const m of s.missions) {
    if (m.state === 'hidden' && s.day >= m.opens - K.scouted) { m.state = 'scouted'; if (s.day < m.opens) add('scouted', `The scouts expect trouble at ${placeOf(D, m).name} in about ${m.opens - s.day} days.`, { to: 'table', m: m.n }); }
    if (m.state === 'scouted' && s.day >= m.opens) { m.state = 'open'; for (let i = 0; i < (K.jobs[m.job].people ?? 0); i++) m.held.push(recruit(D, s, levelOn(D, s.day)).id); add('mission', `New mission at ${placeOf(D, m).name}. Mission type: ${K.jobs[m.job].name}. A squad must leave within ${leaveBy(D, s, m)} days.`, { stop: true, to: 'table', m: m.n }); }
    if (m.state === 'open' && !m.warned && leaveBy(D, s, m) <= 5) { m.warned = true; add('expiring', `Last ${Math.max(1, leaveBy(D, s, m))} days to set out for ${placeOf(D, m).name}.`, { stop: true, to: 'table', m: m.n }); }
    if (m.state === 'open' && leaveBy(D, s, m) < 0) { m.state = 'missed'; for (const id of m.held) byId(s, id).role = 'gone'; s.count.missed++; bump(s, K.jobs[m.job].miss); add('missed', `Too late for ${placeOf(D, m).name}. The threat grows by ${K.jobs[m.job].miss}.`, { stop: true, to: 'table', m: m.n, bad: true }); }
  }
  for (const q of [...s.squads]) {
    if (q.phase === 'there') continue; if (--q.left > 0) continue; const m = s.missions.find((x) => x.n === q.m), P = placeOf(D, m);
    if (q.phase === 'out') { q.phase = 'there'; add('arrived', `Your squad has reached ${P.name}.`, { stop: true, to: 'fight', m: m.n }); s.fights = [...(s.fights ?? []), m.n]; }
    else { s.squads = s.squads.filter((x) => x !== q); add('home', homecoming(D, s, q), { stop: true, to: q.piece || q.pattern ? 'smith' : q.ids.some((id) => byId(s, id).hurt > 0) ? 'infirmary' : 'table', m: m.n }); fillBeds(D, s); }
  }
  if (s.fights?.length) s.fight = { kind: 'mission', m: s.fights.shift(), orders: [], plan: null };
  const left = K.calendar.days - s.day; if (K.final.warn.includes(left)) add('march', `The Warlord reaches the castle in ${left} days. The threat stands at ${Math.floor(s.threat)}.`, { stop: true, to: 'table', bad: true });
  if (s.threat >= 100) { s.over = { won: false, why: 'threat' }; add('fallen', 'The threat has filled. The realm falls before the Warlord even arrives.', { stop: true, bad: true }); }
  else if (s.day >= K.calendar.days && !s.fight) { s.final = { stage: 'choose', gate: null }; s.train = []; add('warlord', 'The Warlord is at the gates.', { stop: true, to: 'final', bad: true }); }
  return out;
}
const bump = (s, n) => { s.threat = Math.max(0, Math.min(100, s.threat + n)); };
export function fillBeds(D, s) { const l = fighters(s).filter((p) => p.hurt > 0 && !s.beds.includes(p.id) && !s.squads.some((q) => q.ids.includes(p.id))).sort((a, b) => b.hurt - a.hurt || (a.id < b.id ? -1 : 1)); while (s.beds.length < beds(D, s) && l.length) s.beds.push(l.shift().id); }
export const mainOf = (D, p) => D.content.DISCIPLINES[p.discipline].main;
export const kit = (p) => { const c = G.classes[p.discipline]; return { basic: G.skills[c.basic], first: G.skills[c.first], second: G.skills[c.second], has: (p.lv ?? 1) >= G.second }; };
export function drillText(D, s, p, k) { return D.castle.training.drills[k].text.replace('{main}', D.content.STAT_NAMES[mainOf(D, p)]).replace('{ability}', 'Their abilities').replace('{level}', sparTo(D, s)); }
export function measure(D, s, p) { const u = squadUnit(D, s, p.id, [p.id]), c = G.classes[p.discipline], a = amounts(u, c.first); return { rate: rate(D, s, p), lv: p.lv ?? 1, health: u.max, hit: amounts(u, c.basic).hit, speed: u.speed, crit: u.crit, dodge: u.dodge, ability: a.hit, heal: a.heal, second: (p.lv ?? 1) >= G.second }; }
function finishDrill(D, s, p, k) { const T = D.castle.training.drills[k]; if (T.level) raise(D, s, p, Math.min(sparTo(D, s), p.lv + T.level)); if (T.stat) p.bonus[T.stat === 'main' ? mainOf(D, p) : T.stat] += T.by; if (T.rank) p.ranks.gift = (p.ranks.gift ?? 0) + T.rank; p.done[k] = (p.done[k] ?? 0) + 1; if (p.part) delete p.part[k]; }
function homecoming(D, s, q) {
  const l = q.ids.map((id) => byId(s, id)), got = [], with_ = []; if (q.gold) { s.gold += q.gold; got.push(`${q.gold} gold`); } if (q.piece) { s.stash.push(newPiece(s, q.piece)); got.push(D.combat.gear[q.piece].name); }
  const learned = q.pattern && !s.patterns.includes(q.pattern) ? q.pattern : null; if (learned) s.patterns.push(learned);
  for (const id of q.freed ?? []) { const p = byId(s, id); if (fighters(s).length < D.castle.roster.max) { join(s, p); with_.push(`${p.name} the ${D.content.DISCIPLINES[p.discipline].name}`); } else { p.role = 'gone'; s.gold += 40; got.push(`40 gold of thanks from ${p.name} (your roster is full)`); } }
  return `${l.length ? names(l) : 'What the squad won'} ${l.length > 1 ? 'are' : 'is'} home${got.length ? ` with ${got.join(', ').replace(/, ([^,]*)$/, ' and $1')}` : ''}.${with_.length ? ` ${with_.join(' and ')} ${with_.length > 1 ? 'join' : 'joins'} you.` : ''}${learned ? ` The smith can now make the ${D.combat.gear[learned].name}.` : ''}`;
}

// ---------------------------------------------------------------- what the player decides
export function order(D, s, o) {
  const K = D.castle, p = o.id ? byId(s, o.id) : null; if (s.over) return 'The campaign is over';
  if (s.fight && !['give', 'honour'].includes(o.do)) return 'A squad is waiting to fight';
  switch (o.do) {
    case 'send': {
      const m = s.missions.find((x) => x.n === o.m), no = sendProblem(D, s, m, o.ids); if (no) return no;
      for (const id of o.ids) callOff(D, s, id); const d = journey(D, s, m); m.state = 'taken'; s.squads.push({ n: s.nextN++, m: m.n, ids: [...o.ids], phase: 'out', left: d, trip: d }); return null;
    }
    // straight on to the next mission from wherever they are: no beds, no new equipment. Whoever stays behind rides home with what was won
    case 'onward': {
      const q = s.squads.find((x) => x.n === o.q), m = s.missions.find((x) => x.n === o.m), no = onwardProblem(D, s, q, m, o.ids); if (no) return no; const d = fieldDays(D, s, q, m), from = whereOn(D, s, q), rest = q.ids.filter((id) => !o.ids.includes(id));
      if (rest.length || q.gold || q.piece || q.pattern || q.freed?.length) s.squads.push({ n: s.nextN++, m: q.m, ids: rest, phase: 'back', left: q.left, trip: q.trip, hp: q.hp, gold: q.gold, piece: q.piece, pattern: q.pattern, freed: q.freed });
      Object.assign(q, { m: m.n, ids: [...o.ids], phase: 'out', left: d, trip: d, from, legs: (q.legs ?? 0) + 1 }); for (const k of ['gold', 'piece', 'pattern', 'freed']) delete q[k]; m.state = 'taken'; return null;
    }
    case 'train': {
      if (!K.training.drills[o.drill]) return 'No such training'; if (p && drillNo(D, s, p, o.drill)) return drillNo(D, s, p, o.drill); if (!p || whereIs(D, s, p).at !== 'home') return `${p?.name ?? 'They'} cannot train now`; if (s.train.length >= places(D, s)) return 'Every training place is taken';
      const d = drillDays(D, p, o.drill); s.train.push({ id: p.id, drill: o.drill, left: d, of: d + (p.part?.[o.drill] ?? 0) }); return null;
    }
    case 'calloff': return s.train.some((t) => t.id === o.id) ? (callOff(D, s, o.id), null) : 'They are not training';
    case 'forge': {
      if (!forgeable(D, s).includes(o.piece)) return 'The smith cannot make that yet'; if (s.forge.length >= anvils(D, s)) return 'The anvil is busy'; const c = pieceCost(D, o.piece); if (s.gold < c) return `That costs ${c} gold`;
      s.gold -= c; const d = pieceDays(D, o.piece); s.forge.push({ id: o.piece, left: d, of: d }); return null;
    }
    case 'give': {
      const no = giveNo(D, s, o.n, p); if (no) return no; give(s, o.n, o.id); return null;
    }
    case 'bed': { if (!(p?.hurt > 0) || whereIs(D, s, p).at === 'away') return 'They are not here, or not hurt'; if (s.beds.includes(p.id)) return 'They have a bed'; if (s.beds.length >= beds(D, s)) { if (!s.beds.includes(o.out)) return 'Choose who gives up a bed'; s.beds = s.beds.filter((x) => x !== o.out); } s.beds.push(p.id); return null; }
    case 'honour': { if (!p || !p.due) return 'No honour is due'; const l = honourOf(D, s, p), h = l[o.i]; if (!h) return 'No such honour'; takeHonour(D, p, h); p.due--; p.offer = null; if (p.due) honourOf(D, s, p); return null; }
    case 'build': { const W = K.works[o.at]; if (!W || s.built[o.at]) return 'Nothing to build there'; if (s.work) return 'The builders are busy'; if (s.gold < W.cost) return `That costs ${W.cost} gold`; s.gold -= W.cost; s.work = { at: o.at, left: W.days, of: W.days }; return null; }
    case 'defend': return defend(D, s, o);
    default: return 'What?';
  }
}
// Why a piece cannot go to somebody, or null. What somebody has been given is theirs for good: only the stores give.
export function giveNo(D, s, n, p) { const g = s.stash.find((x) => x.n === n); if (!g) return 'That piece is somebody\'s for good'; if (!p || p.role !== 'fighter') return 'Give it to one of your fighters'; if (whereIs(D, s, p).at === 'away') return 'Away'; if (p.gear.some((x) => x.id === g.id)) return 'Already has one'; if (p.gear.length >= 2) return 'Carries two'; return giveProblem(s, n, p.id); }
export function sendProblem(D, s, m, ids) {
  if (!m || m.state !== 'open') return 'That chance has gone'; if (leaveBy(D, s, m) < 0) return 'Too far to reach in time'; if (!ids?.length) return 'Choose at least one fighter'; if (ids.length > D.castle.squad.max || new Set(ids).size !== ids.length) return `Up to ${D.castle.squad.max} fighters`;
  const no = ids.map((id) => byId(s, id)).find((p) => !p || p.role !== 'fighter' || !isFree(D, s, p)); return no === undefined ? null : `${no?.name ?? 'Somebody'} cannot go`;
}
// ---- a squad in the field. Where it is on the map (riding home, in a straight line), how long from there to another mission, and who can still fight
export function whereOn(D, s, q) { const p = placeOf(D, s.missions.find((x) => x.n === q.m)), h = D.castle.home, a = q.from && q.phase !== 'back' ? q.from : h, at = q.phase === 'back' ? q.left / q.trip : q.phase === 'out' ? 1 - q.left / q.trip : 1; return { x: a.x + (p.x - a.x) * at, y: a.y + (p.y - a.y) * at }; }
export function fieldDays(D, s, q, m) { const a = whereOn(D, s, q), p = placeOf(D, m), F = D.castle.field; return Math.min(q.left + journey(D, s, m), Math.max(F.least, Math.round(Math.hypot(p.x - a.x, p.y - a.y) * F.road * works(D, s, 'table', 'journey', 1)))); }
// How much Health somebody out there has left, 0 to 1. A campaign saved before this counts from how badly they are hurt
export const leftOf = (D, s, q, id) => q.hp?.[id] ?? (byId(s, id).hurt >= D.castle.wounds.down ? 0 : byId(s, id).hurt >= D.castle.wounds.bad.days ? 0.3 : byId(s, id).hurt > 0 ? 0.6 : 1);
export const able = (D, s, q) => q.ids.filter((id) => leftOf(D, s, q, id) > 0);
export function onwardProblem(D, s, q, m, ids) {
  if (!q || q.phase !== 'back') return 'They are not free to go on'; if (!m || m.state !== 'open') return 'That chance has gone'; if (s.day + fieldDays(D, s, q, m) > m.until) return 'Too far to reach in time';
  if (!ids?.length) return 'Choose at least one fighter'; const ok = able(D, s, q); return new Set(ids).size !== ids.length || ids.some((id) => !ok.includes(id)) ? 'Somebody there cannot fight' : null;
}
export const inField = (D, s, m) => s.squads.filter((q) => !onwardProblem(D, s, q, m, able(D, s, q)));
// Off the training ground: the days already done are kept for the next time they take the same drill up.
function callOff(D, s, id) { const t = s.train.find((x) => x.id === id); if (!t) return; const p = byId(s, id); (p.part ??= {})[t.drill] = t.of - t.left; s.train = s.train.filter((x) => x !== t); }
// Three honours to choose from: the grid era's own growth moment. Dealt once and kept until one is taken.
export function honourOf(D, s, p) { if (!p.offer) p.offer = D.grid.growth(D, s, p).filter((h, i, l) => l.findIndex((x) => x.text === h.text) === i).slice(0, 3); return p.offer; }
function takeHonour(D, p, h) { if (h.kind === 'rank') p.ranks.gift = (p.ranks.gift ?? 0) + 1; else if (h.kind === 'training') p.bonus[h.stat] += D.growth.training; else { p.traits.push(h.trait); p.pendingDeeds = p.pendingDeeds.filter((t) => t !== h.trait); } }

// ---------------------------------------------------------------- the fight
export const finalStrength = (D, s, stage) => { const F = D.castle.final, S = strengthOf(D, D.castle.calendar.days), k = (1 + (s.threat - F.par) * F.threat) * (stage === 'gate' ? F.gate.by : F.lord.by * (s.final?.gate === 'lost' ? F.broken : 1)); return { by: S.by * k, hit: S.hit * k * F.hit }; };
// What the fight waiting needs: who goes, the board, the enemy and what they send, who is held there
export function fightSetup(D, s) {
  const f = s.fight; if (!f) return null; const m = f.kind === 'mission' ? s.missions.find((x) => x.n === f.m) : null, F = m ? null : D.castle.final[f.kind], ids = m ? s.squads.find((x) => x.m === f.m).ids : f.ids, by = m ? strengthOf(D, m.opens, m.hard, m.job) : finalStrength(D, s, f.kind);
  const captives = (m?.held ?? []).map((id) => { const p = byId(s, id); return { ref: id, name: p.name, cls: p.discipline }; }), seed = m ? m.seed : s.seed * 31 + (f.kind === 'gate' ? 1 : 2);
  return { ids, enemy: m ? m.enemy : F.enemy, by, captives, ...setupFor({ job: m ? m.job : F.job, side: m ? m.enemy : F.enemy, map: m ? m.map : f.kind === 'gate' ? 2 : 0, flip: m ? m.flip : false, n: ids.length, lv: levelOn(D, m ? m.opens : D.castle.calendar.days), by, seed, captives }), ...(m ? {} : { place: 'siege' }), title: m ? placeOf(D, m).name : f.kind === 'gate' ? 'The gate' : 'The Warlord' };
}
// Somebody as the 3D fight wants them: the person's own numbers, the class's way of moving, and what they can do at their level
export const squadUnit = (D, s, id, ids) => {
  const p = byId(s, id), g = wear(D, p, unit(D, p, s, ids.map((x) => byId(s, x)))), c = G.classes[p.discipline], q = s.squads.find((x) => x.legs && x.phase === 'there' && x.ids.includes(id)), P = g.perks ?? {}, move = g.move - YEAR_BOARD.classes[p.discipline].move, quick = 1 - Math.max(-6, Math.min(16, g.speed - c.speed)) * G.quick;
  const u = { ref: id, name: g.name, cls: p.discipline, lv: p.lv ?? 1, exp: p.exp ?? 0, max: g.max, power: g.power, gift: Math.round((g.ap ?? 1) * 100) / 100, crit: g.crit, dodge: g.dodge, armor: g.armor, speed: g.speed, step: Math.round(100 * c.step * quick * (move > 0 ? 0.8 ** move : 1.2 ** -move)) / 100, reachUp: g.reachUp ?? 0, skills: [c.basic, c.first, ...((p.lv ?? 1) >= G.second ? [c.second] : [])], ...(Object.keys(P).length ? { perks: P } : {}) };
  return q ? { ...u, hp: Math.max(1, Math.round(u.max * leftOf(D, s, q, id))) } : u;
};
export function upgrade(s) { return s; }
// Where everybody starts: the front line in front. plan: [{ id, spot }]
export function spots(D, s, ids, F) { const at = spotsFor(F, ids.map((id) => !!G.classes[byId(s, id).discipline].front)); return ids.map((id, i) => ({ id, spot: at[i] })); }
export function begin(D, s, plan, rec = false) { const F = fightSetup(D, s), ids = plan.map((u) => u.id); return create({ ...F, mine: plan.map((u) => ({ ...squadUnit(D, s, u.id, ids), x: u.spot[0], y: u.spot[1] })) }, rec); }
// What a fight taught somebody: a little for what they did, more for each enemy they brought down, some for being there. Then the levels, rolled like any other
function teach(D, s, p, u, S, won) {
  const X = G.xp, k = S.job === 'boss' ? 1 : worthIt(YEAR_BOARD, p.lv ?? 1, S.foe.lv), n = Math.min(X.most, Math.round(k * (Math.min(12, u.landed ?? 0) * X.hit + (u.taught ?? 0) * X.kill + Math.min(X.aids, u.aids ?? 0) * X.aid + (u.shut ?? 0) * X.camp + (u.freed ?? 0) * X.freed + (won ? X.won : X.lost))));
  p.lv ??= 1; p.exp = (p.exp ?? 0) + n; const by = odds(D, p), got = { health: 0, power: 0, speed: 0, ap: 0 };
  while (p.exp >= 100 && p.lv < YEAR_BOARD.xp.cap) { p.exp -= 100; p.lv++; const up = Object.fromEntries(Object.keys(by).map((q) => [q, Math.floor(by[q] / 100) + (rand(s) * 100 < by[q] % 100 ? 1 : 0)])); least(up); for (const q in got) got[q] += up[q] ?? 0; } p.got = Object.fromEntries(Object.keys(got).map((q) => [q, (p.got?.[q] ?? 0) + got[q]])); return n;
}
// Play the fight from the player's orders and live with what it did. Returns the report the page shows.
export function settle(D, s, plan, orders, done = null) {
  const K = D.castle, F = fightSetup(D, s), kind = s.fight.kind, m = kind === 'mission' ? s.missions.find((x) => x.n === s.fight.m) : null, S = done ?? replay(begin(D, s, plan), orders); if (!S.over) S.over = 'lost';
  const won = S.over === 'won', people = plan.map((u) => byId(s, u.id)), mine = S.units.filter((u) => u.side === 'hero');
  const rows = mine.map((u) => {
    const p = byId(s, u.ref), up = u.hp > 0, from = p.lv ?? 1, left = up ? u.hp / u.max : 0, W = K.wounds, hurt = !up ? W.down : left < W.bad.below ? W.bad.days : left < W.light.below ? W.light.days : 0;
    p.fights++; p.deeds.battles++; p.deeds.kills += u.felled ?? 0; if (!up) p.deeds.downs++; const exp = teach(D, s, p, u, S, won); p.hurt = Math.max(p.hurt ?? 0, hurt);
    if (!u.took) { p.deeds.untouched++; if (p.deeds.untouched === 3 && !p.traits.includes('untouched')) p.pendingDeeds.push('untouched'); } if (won && up && mine.length > 1 && mine.filter((x) => x.hp > 0).length === 1 && !p.traits.includes('laststanding') && !p.pendingDeeds.includes('laststanding')) p.pendingDeeds.push('laststanding');
    if (won && F.job === 'boss' && S.units.some((v) => v.boss && v.by === u.uid) && !p.traits.includes('giantslayer')) p.pendingDeeds.push('giantslayer');
    const honour = K.honours.includes(p.fights); if (honour) p.due++;
    if (p.gear.some((g) => g.id === 'phoenix') && u.risen) p.gear = p.gear.filter((g) => g.id !== 'phoenix'); // it burns up
    for (const g of p.gear) if (!g.past.includes(p.id)) g.past.push(p.id);
    return { id: p.id, damage: Math.round(u.dealt ?? 0), healing: Math.round(u.healed ?? 0), kills: u.felled ?? 0, camps: u.shut ?? 0, freed: u.freed ?? 0, level: [from, p.lv], exp, learnt: from < G.second && p.lv >= G.second ? G.skills[G.classes[p.discipline].second].name : null, down: !up, by: typeof u.by === 'string' ? u.by : null, left: Math.round(u.hp), max: u.max, hurt, honour, uses: u.uses ?? {}, acts: u.turns ?? 0, spree: u.spree ?? 0 };
  });
  people.forEach((a, i) => people.slice(i + 1).forEach((b) => addBond(s, a.id, b.id, K.bondFight * (a.traits.includes('inspiring') || b.traits.includes('inspiring') ? 2 : 1))));
  const freed = S.cages.filter((c) => c.state === 'free').map((c) => c.ref), rep = { kind, won, job: F.job, enemy: F.enemy, name: F.name, freed: won ? freed : [], held: S.cages.length, title: F.title, turns: S.stats.turns, beaten: S.beaten, clock: Math.round(S.clock), rows, standing: S.units.filter((u) => u.side === 'foe' && u.hp > 0).map((u) => ({ name: u.name, hp: Math.round(u.hp), max: u.max })) }; s.fight = null;
  if (m) {
    const J = K.jobs[m.job], q = s.squads.find((x) => x.m === m.n); m.state = won ? 'won' : 'lost'; s.count[won ? 'won' : 'lost']++; const was = s.threat; bump(s, won ? -J.win : J.lost); rep.threat = [was, s.threat];
    q.phase = 'back'; q.left = q.trip = journey(D, s, m); delete q.from; q.hp = Object.fromEntries(rows.map((r) => [r.id, r.down ? 0 : Math.round((1000 * r.left) / r.max) / 1000])); if (won) { q.pattern = rep.pattern = patternOf(s, m); q.gold = m.gold; q.piece = m.piece; q.freed = freed; rep.gold = m.gold; rep.piece = m.piece; } for (const id of m.held) if (!q.freed?.includes(id)) byId(s, id).role = 'gone'; rep.back = q.left; rep.m = m.n;
    say(s, won ? 'won' : 'lost', `${won ? 'Won' : 'Lost'} at ${placeOf(D, m).name}. The threat ${won ? `falls by ${Math.round(was - s.threat)}` : `grows by ${J.lost}`}.`, { m: m.n, bad: !won });
    if (s.threat >= 100) { s.over = { won: false, why: 'threat' }; say(s, 'fallen', 'The threat has filled. The realm falls before the Warlord even arrives.', { bad: true }); }
    else if (s.fights?.length) s.fight = { kind: 'mission', m: s.fights.shift(), orders: [], plan: null };
    else if (s.day >= K.calendar.days) s.final = { stage: 'choose', gate: null };
  } else if (kind === 'gate') { s.final.gate = won ? 'held' : 'lost'; s.final.stage = 'lord'; s.fight = { kind: 'lord', ids: s.final.lordIds, orders: [], plan: null }; say(s, won ? 'won' : 'lost', won ? 'The gate held.' : 'The gate is broken. The Warlord is stronger for it.', { bad: !won }); }
  else { s.final.stage = 'done'; s.over = { won, why: 'warlord' }; say(s, won ? 'won' : 'lost', won ? 'The Warlord is beaten. The realm is safe.' : 'The Warlord has won. The castle falls.', { bad: !won }); }
  return rep;
}
export const defenders = (D, s) => fighters(s).filter((p) => whereIs(D, s, p).at === 'home');
function defend(D, s, o) {
  if (!s.final || s.final.stage !== 'choose') return 'Not yet'; const all = [...(o.gate ?? []), ...(o.lord ?? [])], ok = new Set(defenders(D, s).map((p) => p.id)), n = D.castle.squad.max;
  if (new Set(all).size !== all.length) return 'Nobody can fight in both places'; if (all.some((id) => !ok.has(id))) return 'Somebody there cannot fight'; if (!o.lord?.length) return 'Somebody must face the Warlord'; if (!o.gate?.length) return 'Somebody must hold the gate'; if (o.gate.length > n || o.lord.length > n) return `Up to ${n} in each place`;
  s.final.lordIds = [...o.lord]; s.final.gateIds = [...o.gate]; s.final.stage = 'gate'; s.fight = { kind: 'gate', ids: [...o.gate], orders: [], plan: null }; return null;
}

// ---------------------------------------------------------------- what is worth doing now (the page's hints, and the count of empty days)
export function todo(D, s) {
  if (s.final || s.over) return [];
  const out = [], idle = fighters(s).filter((p) => whereIs(D, s, p).at === 'home'), K = D.castle;
  for (const m of s.missions) if (m.state === 'open') out.push({ k: 'mission', to: 'table', m: m.n });
  if (s.train.length < places(D, s) && idle.length) out.push({ k: 'train', to: 'barracks', n: Math.min(places(D, s) - s.train.length, idle.length) });
  if (s.forge.length < anvils(D, s) && s.gold >= K.smith.cost.common) out.push({ k: 'forge', to: 'smith' });
  if (s.stash.length && idle.some((p) => p.gear.length < 2)) out.push({ k: 'give', to: 'smith', n: s.stash.length });
  const due = fighters(s).filter((p) => p.due > 0 && whereIs(D, s, p).at !== 'away').length; if (due) out.push({ k: 'honour', to: 'hall', n: due });
  if (!s.work) for (const [f, W] of Object.entries(K.works)) if (!s.built[f] && s.gold >= W.cost) { out.push({ k: 'build', to: f }); break; }
  return out;
}
// What is coming, soonest first: [{ day, in, t, text, to }]
export function coming(D, s) {
  const out = [], add = (d, t, text, to, more = {}) => out.push({ in: d, t, text, to, ...more }), K = D.castle;
  for (const q of s.squads) { const m = s.missions.find((x) => x.n === q.m), l = names(q.ids.map((id) => byId(s, id))); if (q.phase === 'out') add(q.left, 'arrive', `${l} ${q.ids.length > 1 ? 'reach' : 'reaches'} ${placeOf(D, m).name}`, 'table', { m: m.n }); if (q.phase === 'back') add(q.left, 'return', `${l || 'What the squad won'} ${q.ids.length > 1 ? 'are' : 'is'} home`, 'table', { m: m.n }); }
  for (const t of s.train) { const p = byId(s, t.id); add(t.left, 'train', `${p.name}: ${K.training.drills[t.drill].name} done`, 'barracks', { who: p.id }); }
  for (const f of s.forge) add(f.left, 'forge', `${D.combat.gear[f.id].name} forged`, 'smith'); if (s.work) add(s.work.left, 'build', `${K.works[s.work.at].name} built`, s.work.at);
  for (const p of fighters(s)) if (p.hurt > 0 && whereIs(D, s, p).at === 'hurt') add(healDays(D, s, p), 'heal', `${p.name} healed`, 'infirmary', { who: p.id });
  for (const m of s.missions) { if (m.state === 'open') add(Math.max(0, leaveBy(D, s, m)), 'leave', `Last day to set out for ${placeOf(D, m).name}`, 'table', { m: m.n, bad: true }); if (m.state === 'scouted') add(m.opens - s.day, 'open', `Trouble expected at ${placeOf(D, m).name}`, 'table', { m: m.n }); }
  add(K.calendar.days - s.day, 'warlord', 'The Warlord reaches the castle', 'table', { bad: true });
  return out.sort((a, b) => a.in - b.in);
}
export const digest = (s) => JSON.stringify([s.day, s.rng, Math.round(s.threat * 1000), s.gold, s.count, s.over, s.squads.map((q) => [q.m, q.ids, q.phase, q.left, q.hp ?? null]), s.train.map((t) => [t.id, t.drill, t.left]), s.forge.map((f) => [f.id, f.left]), s.patterns, s.stash.map((g) => g.n), fighters(s).map((p) => [p.id, p.age, Math.round((p.hurt ?? 0) * 100), p.fights, p.bonus, p.ranks.gift ?? 0, p.lv ?? 1, p.exp ?? 0, p.gear.map((g) => g.id)])]);
