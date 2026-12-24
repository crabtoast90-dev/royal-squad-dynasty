// The eight-year era's part of npm run check (scripts/check.mjs calls it).
//   node8: the fight rules are still the combat prototype's; nobody uses an action they have not learned; both bots repeat.
//   era8:  all 32 years through the real buttons, in lockstep with Node. The first era's fights and every boss are watched on the test clock.
import { ERA8 } from '../src/dynasty/era8.js';
import { COMBAT } from '../src/combat/data.js';
import { runFight, fightDigest, makeRng } from '../src/combat/sim.js';
import { randomSquad } from '../src/combat/squads.js';
import { playEra, eraDigest, newEra, choose, squadProblem, afterPick, handOut } from '../src/dynasty/sim.js';
import { BOTS } from '../src/dynasty/bots.js';
import { fromCompany, bondsIn, realBattle, allActions, isReaction, giftActions, worth, firstFall } from '../src/dynasty/kit.js';
import { give, allPieces, SLOTS, canCarry } from '../src/dynasty/gear.js';
import { applyTune } from '../src/tune.js';
import { eraOf, yearIn, isBossYear, eraCount } from '../src/dynasty/eras.js';
import { existsSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { pack, unpack } from '../src/save.js';
import { actionNumbers, actionText } from '../src/dynasty/action-text.js';
import { portraitFile } from '../src/view/portrait.js';
import { bond } from '../src/dynasty/people.js';
import { rating } from '../src/view/shared.js';
import { letter, statLetter } from '../src/dynasty/people.js';

const ORIGINAL = 'df0bbdbd'; // 200 plain fights in the untouched royal-squad-combat, with the era's changes undone
export const LOSES = firstSeed(false), WINS = firstSeed(true);
function firstSeed(win) { for (let i = 1; ; i++) if (!!playEra(ERA8, i, BOTS.sensible, { quiet: true }).metrics.boss === win) return i; }

export function node8({ failures, summaries }) {
  const D = applyTune(COMBAT, 'reactions.markPrey:0,reactions.iceblockTurns:3,reactions.vengeanceTurns:3,reactions.mendingCharges:2,damage.area:45,rules.areaBurn:10'), r = makeRng(99);
  D.abilities.nova.hits = 'all'; // the era's own changes (area damage, Holy Nova, Prayer of Mending, one-turn saves) put back for the comparison
  let h = '', x = 2166136261;
  for (let i = 0; i < 200; i++) { const n = i % 2 ? 3 : 6; h += `${fightDigest(runFight(D, [randomSquad(D, r, n), randomSquad(D, r, n)], i + 1).events)};`; }
  for (const c of h) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  const got = (x >>> 0).toString(16);
  if (got !== ORIGINAL) failures.push(`[node8] the fight rules no longer match the combat prototype's (200 fights: ${got}, expected ${ORIGINAL})`);
  else summaries.push('[node8] 200 plain fights play out exactly as in the combat prototype (with what the era changed undone for the comparison)');

  { // every signature that has a rule in the fight changes what happens there
    const C = ERA8.combat, dead = [], flow = (f) => JSON.stringify(f.events.filter((e) => ['hits', 'heal', 'death', 'react', 'burn'].includes(e.t)));
    for (const [id, X] of Object.entries(C.signs)) if (X.fight) {
      const q = makeRng(5); let n = 0;
      for (let i = 0; i < 30 && n < 3; i++) { const a = randomSquad(C, q, 4), b = randomSquad(C, q, 4); a[0].order = ['wildfire', 'icelance', 'sunburst']; a[1].order = ['icelance', 'icebreaker', a[1].order[2]]; if (flow(runFight(C, [a, b], i + 1)) !== flow(runFight(C, [a.map((u) => ({ ...u, signs: [id] })), b], i + 1))) n++; }
      if (n < 3) dead.push(id);
    }
    if (dead.length) failures.push(`[node8] signatures that change nothing in a fight: ${dead}`); else summaries.push(`[node8] all ${Object.values(C.signs).filter((x) => x.fight).length} signatures with a fight rule change how fights go (${Object.keys(C.signs).length} in all)`);
  }
  families({ failures, summaries });
  shown({ failures, summaries });
  asked({ failures, summaries });
  let fights = 0, fired = 0;
  for (let seed = 1; seed <= 20; seed++) for (const bot of ['sensible', 'random']) {
    const s = newEra(ERA8, seed);
    while (!s.over) {
      const pick = BOTS[bot](ERA8, s);
      if (s.pending.type === 'lineup') {
        const bad = squadProblem(ERA8, s, s.pending, pick); if (bad) failures.push(`[node8] seed ${seed} ${bot}: ${bad}`);
        const was = eraDigest(s), rep = realBattle(ERA8, s, pick); fights++;
        if (eraDigest(s) !== was) failures.push(`[node8] seed ${seed}: watching a fight changed the era`);
        if (rep.foes?.units && rep.foes.units.length !== s.foes.units.length) failures.push(`[node8] seed ${seed}: the enemy squad changed between setup and fight`);
        for (const f of rep.fighters) {
          const p = s.people.find((q) => q.id === f.id), mine = pick.find((u) => u.id === p.id), may = new Set([...mine.order, ...(p.react.includes('bloodlust') ? ['slash'] : []), ...(p.react.includes('quickdraw') ? ['shoot'] : []), ...(pick.find((u) => u.id === p.id).react ?? p.react), ...p.signs, ...bondsIn(s, pick.map((u) => s.people.find((q) => q.id === u.id))).flatMap((l) => (['kinshield', 'student'].includes(l.k) ? [l.a] : [l.a, l.b]).includes(p.id) ? [l.k] : [])]);
          if ([...mine.order, ...(pick.find((u) => u.id === p.id).react ?? p.react)].some((k) => !p.known.includes(k) && !giftActions(p).includes(k))) failures.push(`[node8] seed ${seed} year ${s.year}: ${p.name} has something ready they never learned`);
          for (const k of Object.keys(f.uses)) if (ERA8.combat.abilities[k]) { fired++; if (!may.has(k)) failures.push(`[node8] seed ${seed} year ${s.year}: ${p.name} used ${k} without having learned it`); }
        }
      }
      choose(ERA8, s, pick);
    }
    for (const p of s.people.filter((q) => q.known)) {
      const all = [...allActions(ERA8, p), ...giftActions(p)];
      if (p.known.some((k) => !all.includes(k)) || new Set(p.known).size !== p.known.length) failures.push(`[node8] seed ${seed}: ${p.name} knows something that is not their class's (${p.known})`);
      if (p.order.length !== 3 || p.order.some((k) => isReaction(ERA8, k))) failures.push(`[node8] seed ${seed}: ${p.name}'s order is not three Regular Actions (${p.order})`);
    }
    if (eraDigest(playEra(ERA8, seed, BOTS[bot])) !== eraDigest(s)) failures.push(`[node8] seed ${seed} ${bot}: two runs differ`);
  }
  summaries.push(`[node8] 40 runs of 32 years (${fights} fights, ${fired} actions and reactions fired): every one was learned or a gift; every era repeats exactly; seed ${WINS} beats the last boss, seed ${LOSES} loses to it`);
}

// The family, the fight's size, the numbers in the action texts and the save, all without a browser.
// Brian's calls of 2026-12-24: training deals three actions and keeps them, Mark hunts one enemy from the start, children outdo their parents.
function asked({ failures, summaries }) {
  const C = ERA8.combat, bad = (t) => failures.push(`[era8 asked] ${t}`), before = failures.length; let drills = 0, born = 0, marks = 0, shots = 0;
  for (let seed = 1; seed <= 12; seed++) { const s = newEra(ERA8, seed); s.watch = false; let tries = 0;
    while (!s.over) { const q = s.pending;
      if (q.type === 'drill' && q.options[0].kind === 'learn' && tries < 3) { tries++; choose(ERA8, s, 0); const l = s.pending.options.filter((o) => o.kind === 'learn').map((o) => o.action); drills++;
        if (!l.length || l.length > 3 || new Set(l).size !== l.length) bad(`seed ${seed} year ${s.year}: training offers ${l.length} actions`);
        choose(ERA8, s, s.pending.options.length - 1); choose(ERA8, s, 0); if (s.pending.options.filter((o) => o.kind === 'learn').map((o) => o.action).join() !== l.join()) bad(`seed ${seed} year ${s.year}: stepping back deals other actions`);
        continue; }
      if (q.type !== 'drillpick' && q.type !== 'drill') tries = 0; choose(ERA8, s, BOTS.sensible(ERA8, s)); }
    for (const p of s.people) { const [a, b] = p.parents.map((id) => s.people.find((o) => o.id === id)); if (a && b) { born++; for (const k of ERA8.content.STATS) if (p.genes.stats[k] < Math.min(ERA8.genes.cap, Math.max(a.genes.stats[k], b.genes.stats[k]) + 1)) bad(`seed ${seed}: ${p.name} is born with less ${k} than a parent`); } } }
  for (let i = 1; i <= 300; i++) { const q = makeRng(i), a = randomSquad(C, q, 4), b = randomSquad(C, q, 4), boss = i % 2; a[2] = { cls: 'hunter', at: a[2].at, order: ['shoot', 'twinshot', 'deadly'], reactions: ['quickdraw', 'mark'], name: 'Hunter' };
    if (boss) b[3] = { ...b[3], boss: true, name: 'Boss' };
    const E = runFight(C, [a, b], i).events, me = E[0].units.find((u) => u.name === 'Hunter').id, m = E.find((e) => e.t === 'marked' && e.by === me); if (E.some((e) => e.t === 'marked' && E.slice(0, E.indexOf(e)).some((x) => x.t === 'next'))) bad(`fight ${i}: a mark after the fight began`); if (!m) continue; marks++;
    if (boss && E[0].units.find((u) => u.id === m.u).name !== 'Boss') bad(`fight ${i}: the mark is on ${m.u}, not the boss`); if (E.slice(0, E.indexOf(m)).some((e) => e.t === 'act' && e.u === me)) bad(`fight ${i}: a shot before the mark`);
    const hid = new Set(); for (const e of E.slice(E.indexOf(m))) { if (e.t === 'death' && e.u === m.u) break; if (e.t === 'buff' && ['stealth', 'vanish'].includes(e.k)) hid.add(e.u); if (e.t === 'unstealth') hid.delete(e.u); if (((e.t === 'act' && e.k !== 'twinshot' && e.targets[0] !== m.u) || (e.t === 'shot' && e.target !== m.u)) && e.u === me && !hid.has(m.u)) bad(`fight ${i}: ${e.k} went to ${e.target ?? e.targets[0]}, not the marked ${m.u}`); if (e.u === me && e.t === 'act') shots++; } }
  { // the 30%: a Hunter with a sure mark on a lone enemy, against the same fight without it; their squadmate's hits stay as they were
    const st = { health: 9000, power: 100, giftPower: 100, crit: 0, dodge: 0, armor: 0, agility: 50, presence: 100 }, U = (cls, at, name, reactions, o = {}) => ({ cls, at, name, reactions, order: ['shoot', 'shoot', 'shoot'], stats: { ...st, ...o } });
    const first = (E, name) => { const id = E[0].units.find((u) => u.name === name).id; return E.find((e) => e.t === 'hits' && e.by === id)?.hits[0].amount; }; let seen = 0;
    for (let i = 1; i <= 20; i++) { const go = (r) => runFight(C, [[U('hunter', 'F1', 'Hunter', r, { agility: 90 }), U('hunter', 'F2', 'Mate', [])], [U('warrior', 'F1', 'Foe', [], { power: 1 })]], i).events, A = go(['mark']), B = go([]); if (!A.some((e) => e.t === 'marked')) continue; seen++;
      if (Math.abs(first(A, 'Hunter') / first(B, 'Hunter') - 1 - C.reactions.markDamage / 100) > 0.02 || first(A, 'Mate') !== first(B, 'Mate')) bad(`the marking Hunter hits for ${first(A, 'Hunter')} (${first(B, 'Hunter')} without a mark), the squadmate for ${first(A, 'Mate')} (${first(B, 'Mate')})`); }
    if (!seen) bad('no mark to measure'); }
  if (!marks || !drills || !born) bad(`nothing to test: ${marks} marks, ${drills} trainings, ${born} children`);
  if (failures.length === before) summaries.push(`[era8 asked] ${drills} trainings offered three actions at most and the same ones after stepping back; ${born} children each born above both parents in every stat; ${marks} marks, all at the start and on the boss when there is one, worth 30% to that Hunter alone, and ${shots} actions after them went to the marked enemy`);
}
// Every number on the setup screen against a staged fight: each signature that touches one, each Regular Action (plain and mastered,
// with and without crits, first in the order) and each Reaction that hits. Nobody has armor and nothing else is going on.
function shown({ failures, summaries }) {
  const C = ERA8.combat, AB = C.abilities, before = failures.length, wrong = new Set(); let n = 0;
  const foe = (at, o = {}) => ({ cls: 'warrior', at, order: ['focus', 'focus', 'focus'], name: `Foe ${at}`, reactions: [], stats: { health: 9000, power: 1, giftPower: 1, crit: 0, dodge: 0, armor: 0, agility: 1, presence: 100, ...o } });
  for (const signs of [[], ['eager'], ['bloodprice'], ['sturdy'], ['merciful'], ['steadfast'], ['deadly'], ['eager', 'sturdy'], ['sturdy', 'bloodprice'], ['eager', 'merciful']]) for (const [k, a] of Object.entries(AB)) for (const crit of [0, 100]) for (const honed of a.type === 'regular' ? [0, 1] : [0]) {
    if (a.add || !['regular', 'reaction'].includes(a.type) || (a.type === 'reaction' && !a.damage)) continue;
    const extra = {}; for (const id of signs) for (const f of ['critDamage', 'reactDamage', 'price', 'opener', 'bulk', 'gives']) if (C.signs[id].fight?.[f]) extra[f] = C.signs[id].fight[f];
    const cls = C.classes[a.cls] ? a.cls : 'mage', stats = { health: 200, power: 100, giftPower: 100, crit, dodge: 0, armor: 0, agility: 99, presence: 0.0001 }, regular = a.type === 'regular';
    const me = { cls, at: 'F2', order: regular ? [k, 'focus', 'focus'] : ['strike', 'strike', 'strike'], name: 'Me', ref: 'me', reactions: regular ? [] : [k], signs, honed: honed ? [k] : [], stats };
    const mate = { cls: 'warrior', at: 'F1', order: ['strike', 'strike', 'strike'], name: 'Mate', ref: 'mate', reactions: [], stats: { ...stats, health: 2000, agility: 50, presence: 100, crit: 0 } };
    const who = { ...stats, ...extra, slot: regular ? 0 : undefined, honed: me.honed }, N = actionNumbers(ERA8, k, who), text = actionText(ERA8, k, who);
    const test = (what, says, did) => { n++; if (says === null || says === undefined || Math.abs(says - did) > 1.01) wrong.add(`${k} with ${signs.join(' and ') || 'no signature'}${honed ? ', mastered' : ''}: ${what} says ${says}, did ${did}`); };
    for (let seed = 1, seen = 0; seed <= (regular ? 1 : 12) && !seen; seed++) {
      const E = runFight(C, [[me, mate], [{ ...foe('F1', { agility: 200, power: 900 }), order: ['strike', 'focus', 'focus'] }, foe('F2'), foe('B2')]], seed).events, id = E[0].units.find((u) => u.side === 0 && u.name === 'Me').id;
      const i = E.findIndex((e) => e.t === (regular ? 'act' : 'hits') && e.k === k && (e.u ?? e.by) === id); if (i < 0) continue; seen = 1;
      for (const e of E.slice(regular ? i + 1 : i)) {
        if (['next', 'turnend', 'turn'].includes(e.t)) break;
        if (e.k !== k) continue;
        if (e.t === 'hits' && a.damage) for (const h of e.hits) if (h.kind === 'hit' && !(a.finish && h.amount === (h.crit ? 0 : N.finish))) test(h.crit ? 'a crit' : 'damage', h.crit ? N.crit : N.damage, h.amount);
        if (e.t === 'heal' && !e.from && e.amount && k !== 'layhands') { const max = e.to === id ? 200 : 2000; if (e.left < max) test('healing', +(text.match(/(\d+) healing/)?.[1] ?? N.heal), e.amount); }
        if (e.t === 'shield' && !a.shields) test('a Shield', +text.match(/(?:Shield|worth|for|gains) (?:of )?(\d+)/)?.[1], e.amount);
      }
    }
  }
  for (const w of [...wrong].slice(0, 12)) failures.push(`[era8 numbers] ${w}`);
  if (failures.length === before) summaries.push(`[era8 numbers] ${n} hits, heals and Shields in staged fights came to what the setup screen says, with and without the signatures that change them`);
}
function families({ failures, summaries }) {
  const before = failures.length, bad = (t) => failures.push(`[era8 rules] ${t}`), C = ERA8.content, names = new Set(), looks = new Set(), sizes = {}; let hits = 0, most = 0, saves = 0, big = 0;
  for (let seed = 1; seed <= 60; seed++) {
    let s = newEra(ERA8, seed); const t = newEra(ERA8, seed), grown = s.people.filter((p) => p.discipline && p.role === 'fighter');
    names.add(s.people.map((p) => p.name).join()); looks.add(grown.map((p) => p.face).join());
    if (new Set(s.people.map((p) => p.name)).size !== s.people.length) bad(`seed ${seed}: two people start with the same name`);
    if (new Set(grown.map((p) => p.face)).size !== grown.length) bad(`seed ${seed}: two starting fighters share a face`);
    if (new Set(grown.map((p) => p.discipline)).size < 6) bad(`seed ${seed}: a class is missing from the starting family`);
    for (const p of s.people) if (p.partner) { const o = s.people.find((q) => q.id === p.partner); if (o.sex === p.sex || o.partner !== p.id) bad(`seed ${seed}: ${p.name}'s marriage does not add up`); }
    while (!s.over && seed <= 20) { // (a third of them are played)
      const q = s.pending, text = pack({ s }); big = Math.max(big, text.length); s = unpack(text).s; saves++;
      if (!isDeepStrictEqual(JSON.parse(JSON.stringify(s)), JSON.parse(JSON.stringify(t)))) { bad(`seed ${seed} year ${t.year}: an era read back from a save is not the same`); break; }
      const pick = BOTS.sensible(ERA8, s); BOTS.sensible(ERA8, t);
      if (q.type === 'lineup') {
        const n = s.sizes[s.year]; (sizes[s.year] ??= new Set()).add(n);
        if (q.size !== n || s.foes.units.length !== (s.foes.id ? ERA8.real.identities[s.foes.id].count?.(n) ?? n : n) || !((eraOf(ERA8, s.year) > 1 && ERA8.real.foes.later[yearIn(ERA8, s.year)]) || ERA8.real.foes.sizes[yearIn(ERA8, s.year)]).includes(n) || (!isBossYear(ERA8, s.year) && s.year > 1 && n === s.sizes[s.year - 1])) bad(`seed ${seed} year ${s.year}: ${n} enemies, room for ${q.size}, last year ${s.sizes[s.year - 1]}`);
        const f = realBattle(ERA8, s, pick).fight, U = Object.fromEntries(f.units.map((u) => [u.id, u]));
        for (const e of f.events) { // the first turn's hits, before anything is set off: the text's number less the target's armor
          if (['react', 'death', 'stance', 'perk'].includes(e.t) || (e.t === 'turn' && e.n > 1)) break;
          if (e.t === 'hits' && ERA8.combat.abilities[e.k].damage && ERA8.combat.abilities[e.k].text) for (const h of e.hits) if (h.kind === 'hit' && !U[h.to].boss && !h.parts?.length && !h.why && !['champion', 'swarm', 'glass', 'duelists', 'wall', 'casters'].includes(s.foes.id)) { // (an identity that changes damage is said in its hint)
            const by = U[e.by], N = actionNumbers(ERA8, e.k, { ...by.base, slot: 0 }), // (the first turn is the first action, as the setup screen counts it)
              says = h.crit ? N.crit : N.damage; hits++;
            if (Math.abs(h.amount - says * (1 - (ERA8.combat.abilities[e.k].pierce ? 0 : U[h.to].base.armor) / 100)) > 1.01) bad(`seed ${seed} year ${s.year}: ${e.k} says ${says}, did ${h.amount}`);
          }
        }
      }
      choose(ERA8, s, pick); choose(ERA8, t, pick);
      const P = allPieces(s), held = P.map((g) => g.n); // equipment: nothing doubled, nobody overloaded, no debts
      if (new Set(held).size !== held.length || s.people.some((x) => (x.gear?.length ?? 0) > SLOTS || (x.gear?.length && !canCarry(x))) || s.gold < 0) bad(`seed ${seed} year ${s.year}: the equipment or the gold does not add up`);
      most = Math.max(most, held.length);
    }
    for (const p of s.people) { const f = portraitFile(C, p); if (!existsSync(`public/portraits/${f}.webp`) || !existsSync(`public/figures/${f}.webp`)) bad(`seed ${seed}: ${p.name} has no picture (${f})`); else if ({ ...C.PORTRAITS.bank, ...C.PORTRAITS.bank8 }[f].sex !== p.sex) bad(`seed ${seed}: ${p.name} has a face of the other sex`); }
  }
  if (names.size < 60 || looks.size < 60) bad(`only ${names.size} different families and ${looks.size} different sets of faces in 60 eras`);
  for (const k of Object.keys(ERA8.combat.abilities)) if (ERA8.combat.abilities[k].text && /\b(high|medium|low|minor|small) (damage|healing|Shield)/i.test(actionText(ERA8, k, { power: 100, giftPower: 100, crit: 10, health: 200 }))) bad(`${k}'s text still says low, medium or high`);
  if (failures.length === before) summaries.push(`[era8 rules] 60 eras started, 20 of them played through: 60 different families with all six classes, no shared names or faces at the start; sides of ${Object.values(sizes).map((x) => [...x].sort().join('/')).join(', ')} by year; ${hits} first hits did what the action's text says; up to ${most} pieces of equipment held, none doubled; ${saves} saves read back the same (up to ${Math.round(big / 1024)} KB)`);
}

// Closing the page at the worst moments and coming back (?savetest turns saving on under ?test).
export async function resume8(page, name, click, T) {
  const { failures, summaries, state, advance, shot, settle } = T, before = failures.length, bad = (t) => failures.push(`[${name}] ${t}`);
  const seed = (await state(page)).seed, ns = newEra(ERA8, seed), reload = async () => { await page.reload(); await page.waitForFunction(() => window.__game?.state().loaded); await advance(page, 50); };
  const back = async (where) => {
    const was = await state(page); await reload();
    if (await page.isHidden('#resume')) return bad(`${where}: closed, and there is no way back in`);
    await click('#resume'); const now = await state(page);
    if (now.digest !== was.digest || now.year !== was.year || now.view !== was.view) bad(`${where}: came back to ${now.view} in year ${now.year} (${now.digest}), was ${was.view} in ${was.year} (${was.digest})`);
  };
  if (await page.isVisible('#resume')) bad('Continue shows with nothing saved');
  await click('.mode[data-mode="era"]'); let cards = 0, fights = 0, pages = 0;
  for (let i = 0; i < 400 && (await state(page)).year < 3; i++) {
    const st = await state(page), a = await page.evaluate(() => window.__game.bot());
    if (st.view === 'fight') {
      if (a.wait) { await advance(page, a.wait); continue; }
      if (st.battle.summary) { await click('#fs-continue'); continue; }
      await advance(page, 4000); if (fights++ === 0) { await back('mid-fight'); await back('mid-fight, a second time'); if ((await state(page)).view !== 'fight') break; }
      const e = BOTS.sensible(ERA8, ns); await click('#fs-skip'); await advance(page, 3000); choose(ERA8, ns, e); continue;
    }
    if (a.wait) { await advance(page, a.wait); continue; }
    if (st.view === 'lineup') { await page.evaluate((p) => window.__game.setPlan(p), a.pick); await click('#to-battle'); continue; }
    if (st.view === 'report') { if (pages++ === 0) { await back('after the fight'); await advance(page, 3000); } }
    else if (st.view === 'card') { if (cards++ === 1) { await back('on a card'); await advance(page, 3000); } choose(ERA8, ns, BOTS.sensible(ERA8, ns)); }
    for (const c of a.clicks) await click(c);
  }
  const end = await state(page); if (end.year !== 3 || end.digest !== eraDigest(ns)) bad(`after three closings the era is not Node's (year ${end.year}, ${end.digest}, Node ${eraDigest(ns)})`);
  if (!cards || !fights || !pages) bad(`not every closing was tried (${cards}, ${fights}, ${pages})`);
  await click('#back'); if ((await state(page)).screen !== 'start') bad('Back asks although the era is saved');
  await settle(page); await shot(page, name, 'era-continue');
  await click('.mode[data-mode="era"]'); if ((await state(page)).screen !== 'start') bad('New era replaced a saved one without asking'); else await shot(page, name, 'era-new-asks');
  await click('#resume'); if ((await state(page)).digest !== end.digest) bad('Continue after Back is not where it was left');
  await page.evaluate(() => localStorage.setItem('royal-squad-era', '[{"broken')); await reload();
  if (await page.isVisible('#resume')) bad('a broken save is offered');
  await page.evaluate(() => localStorage.setItem('royal-squad-era', '[{"shape":4,"s":{"$":1}},{"people":{"$":2},"year":3,"pending":{"$":3}},[{"$":3}],{}]')); await reload();
  if (await page.isVisible('#resume') || await page.isDisabled('.mode[data-mode="era"]')) bad('a damaged save stops the start screen');
  // two tabs: the one that continues takes the era over, and the other goes back to its start screen
  await click('.mode[data-mode="era"]'); const two = await page.context().newPage(); await two.goto(page.url()); await two.waitForFunction(() => window.__game?.state().loaded); await two.click('#resume'); await page.waitForTimeout(300);
  if ((await state(page)).screen !== 'start' || (await state(two)).screen !== 'era') bad('an era can be played in two tabs at once');
  await two.close();
  if (failures.length === before) summaries.push(`[${name}] save and resume: closed on a card, mid-fight and after the fight, and came back to the same moment each time (mid-fight twice); the era went on exactly as Node's; New era asks first; broken saves are ignored; one tab at a time`);
}

const card = (q) => ({ type: q.type, title: q.title, subject: q.subject ?? null, options: q.options.map((o) => o.label) });

export async function era8(page, name, click, seed, T) {
  const { failures, summaries, state, advance, shot, settle, layoutCheck } = T, before = failures.length;
  const full = async (step) => { await settle(page); await page.screenshot({ path: `${T.OUT}/${name}-${step}.png`, fullPage: true }); };
  const bad = (m) => failures.push(`[${name}] ${m}`);
  await advance(page, 50);
  if ((await state(page)).screen !== 'start') bad('expected the start screen');
  await click('.mode[data-mode="era"]');
  await page.waitForFunction(() => window.__game.state().battle.ready, null, { timeout: 60000 });
  const ns = newEra(ERA8, seed), seen = new Set(), once = (k) => (seen.has(k) ? false : (seen.add(k), true)), secs = [];
  let year = 1, step = 0, unlocks = 0, locked = 0, called = 0, links = 0, injured = 0, rites = 0, births = 0, weddings = 0, kins = 0, geared = 0, turned = 0, came = 0, last = null;

  async function sheetOf(id, where) {
    const st = await state(page), p = ns.people.find((x) => x.id === id);
    if (st.sheet?.id !== id) return bad(`${where}: the character card of ${p.name} did not open`);
    const ui = await page.$$eval('#sheet .cs-act', (e) => e.map((x) => [x.dataset.action, x.dataset.known === '1', /Locked/.test(x.textContent)]));
    const want = [...p.known, ...giftActions(p)], rest = await page.$$eval('#sheet .cs-lib span', (e) => e.length), signs = await page.$$eval('#sheet .cs-signs [data-sign]', (e) => e.map((x) => x.dataset.sign));
    if (signs.join() !== p.signs.join()) bad(`${where}: ${p.name}'s card shows the signatures ${signs}, the sim ${p.signs}`);
    if (ui.length !== want.length || ui.some(([k, on, l]) => on !== (p.known.includes(k) || giftActions(p).includes(k)) || l === on) || rest !== allActions(ERA8, p).filter((k) => !p.known.includes(k)).length) bad(`${where}: ${p.name}'s card does not list their actions as the sim has them (${JSON.stringify(ui)})`);
    locked += rest;
    const rating = await page.$eval('#sheet [data-rating]', (e) => e.dataset.rating);
    if (rating !== letter(ERA8.ui.letters.rating, Math.max(1, Math.round(worth(ERA8, p, ns) / ERA8.ui.rating.per)))) bad(`${where}: ${p.name}'s Rating is ${rating}`);
    const top = await page.$$eval('#sheet .cs-right > .cs-sec', (e) => e[0].classList.contains('cs-top')), grades = await page.$$eval('#sheet .cs-grade', (e) => e.map((x) => x.textContent));
    if (!top || grades.join() !== ERA8.content.STATS.map((k) => statLetter(ERA8, p, k)).join()) bad(`${where}: ${p.name}'s stats are not at the top as letters (${grades})`);
    const spill = await page.evaluate(() => [...document.querySelectorAll('#sheet *')].filter((e) => { for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations !== Infinity) a.finish(); // measure where things land, not mid-slide
    const r = e.getBoundingClientRect(); return r.width && !e.closest('.v-fig, .v-astro') && (r.left < -1 || r.right > innerWidth + 1); }).length);
    if (spill) bad(`${where}: ${spill} parts of the character card spill off`);
    await shot(page, name, `era-sheet-${where.replace(/\W+/g, '-')}`);
    await click('#sheet-close');
  }

  // Equipment by hand: give a piece on the squad screen, take it off on the character card. Node does the same, so the eras must still agree.
  async function handGear() {
    const same = async (what) => { const d = (await state(page)).digest; if (d !== eraDigest(ns)) bad(`equipment: ${what} left the browser's era different from Node's`); };
    const who = await page.getAttribute('[data-gear-of]', 'data-gear-of'), p = ns.people.find((x) => x.id === who);
    await click(`[data-gwho="${who}"][data-gslot="0"]`); const n = +(await page.getAttribute('.g-own [data-gpick]', 'data-gpick')); await settle(page); await shot(page, name, 'era-gear-list');
    const small = await page.$$eval('.g-own button', (b) => b.filter((x) => x.getBoundingClientRect().height < 40).length); if (small) bad('equipment: a button under 40px');
    await click(`.g-own [data-gpick="${n}"]`); give(ns, n, who, p.gear[0] ? 0 : null); await same('giving a piece');
    const item = ERA8.combat.gear[p.gear.find((g) => g.n === n).id].name; if (!(await page.textContent('.g-slots')).includes(item)) bad(`equipment: ${p.name} does not show the ${item} they were given`);
    await click('.su-hero .v-name'); const at = p.gear.findIndex((g) => g.n === n);
    await click(`#sheet [data-gslot="${at}"]`); await click('#sheet [data-goff]'); give(ns, n, null); await same('taking it off'); await click('#sheet-close');
    if (!(await page.$(`[data-gstore="${n}"]`))) bad('equipment: a piece taken off is not in the stores');
    else if (p.gear.length < SLOTS) { await click(`[data-gstore="${n}"]`); give(ns, n, who); await same('giving it from the stores'); }
    geared++;
  }
  // Year 1's setup by hand: move, swap order, use, leave out, bring in, look at an enemy, open a card.
  async function handSetup() {
    const plan = async () => (await state(page)).lineup.plan, p0 = await plan();
    const front = p0.find((u) => u.at[0] === 'F') ?? p0[0], all = ['F1', 'F2', 'F3', 'B1', 'B2', 'B3'], free = all.find((a) => !p0.some((u) => u.at === a));
    await click(`[data-at="${front.at}"]`); await click(`[data-at="${free}"]`);
    if ((await plan()).find((u) => u.id === front.id).at !== free) bad('setup: tapping a fighter and then an empty place did not move them');
    const mv = page.locator('.su-ico:not([disabled])').first(), was = JSON.stringify((await plan()).find((u) => u.id === front.id).order);
    if (await mv.count()) { await click(`#${await mv.getAttribute('id')}`); if (JSON.stringify((await plan()).find((u) => u.id === front.id).order) === was) bad('setup: the arrow did not change the order'); } else bad('setup: no order arrow to press');
    const use = page.locator('[data-use]').first();
    if (await use.count()) { const k = await use.getAttribute('data-use'); await click(`[data-use="${k}"]`); if (!(await plan()).find((u) => u.id === front.id).order.includes(k)) bad(`setup: "Use it" did not put ${k} in the order`); }
    const rest = page.locator('[data-rest]').first(); // a Reaction rested and brought back
    if (await rest.count()) { const k = await rest.getAttribute('data-rest'), of = async () => (await plan()).find((u) => u.id === front.id).react; await click(`[data-rest="${k}"]`); if ((await of()).includes(k)) bad(`setup: ${k} would not rest`); await click(`[data-ready="${k}"]`); if (!(await of()).includes(k)) bad(`setup: ${k} would not come back`); }
    await click('.su-hero .v-name'); await sheetOf(front.id, 'setup');
    const other = (await plan()).find((u) => u.id !== front.id); // Move, then a taken place: they swap
    await click('#su-move'); await click(`[data-at="${other.at}"]`);
    { const p = await plan(); if (p.find((u) => u.id === front.id).at !== other.at || p.find((u) => u.id === other.id).at !== free) bad('setup: Move did not swap two fighters'); }
    await click('#su-out'); if ((await plan()).length !== p0.length - 1) bad('setup: Leave out did not take them out');
    const b = await page.$eval('.fighter[data-bench]:not(.out)', (e) => e.dataset.bench);
    await click(`.fighter[data-bench="${b}"]`); await click(`[data-at="${other.at}"]`);
    if (!(await plan()).some((u) => u.id === b && u.at === other.at)) bad('setup: a fighter from the bench did not step in');
    const spare = await page.$eval('.fighter[data-bench]:not(.out)', (e) => e.dataset.bench); // a full squad and an empty place: it says why, and changes nothing
    const p9 = JSON.stringify(await plan()); await click(`[data-bench="${spare}"]`); await click(`.su-slot.mine.free`);
    if (JSON.stringify(await plan()) !== p9 || !(await page.$('.su-msg'))) bad('setup: a fifth fighter got in, or was refused without a word');
    const ages = await page.$$eval('.su-slot.mine:not(.free) i', (e) => e.map((x) => x.textContent)); if (!ages.length || ages.some((x) => !/, \d+$/.test(x))) bad(`setup: no age on ${ages}`);
    const rates = await page.$$eval('.su-slot.mine:not(.free)', (e) => e.map((x) => x.querySelector('.su-rate')?.textContent ?? '')); if (rates.some((x) => !/^[SABCD][+-]?$/.test(x))) bad(`setup: a place without a Rating (${rates})`);
    await click('.su-slot.foe:not(.free)'); if (!/Enemy|boss/i.test(await page.textContent('.su-edit'))) bad('setup: tapping an enemy shows nothing about it');
    await shot(page, name, 'era-setup-enemy');
    if (failures.length === before) summaries.push(`[${name}] setup by hand: moved, reordered, swapped an action in, left out, brought in from the bench, looked at an enemy`);
  }

  while (step++ < 9000) {
    const st = await state(page);
    if (st.year !== year) { year = st.year; if (st.digest !== eraDigest(ns)) { bad(`year ${year}: the browser era differs from Node (${st.digest}, Node ${eraDigest(ns)})`); break; } }
    if (st.view === 'over') break;
    const a = await page.evaluate(() => window.__game.bot());
    if (st.view === 'fight') {
      if (a.wait) { await advance(page, a.wait); continue; }
      if (st.battle.summary) { if (once('sum')) await shot(page, name, 'era-fight-results'); await click('#fs-continue'); continue; }
      if (year > 8 && !isBossYear(ERA8, year)) { await click('#fs-skip'); await advance(page, 3000); } // the later eras' ordinary fights are skipped to their results
      let ms = 0, shots = 0, mid = null;
      while (ms < 400000 && !(await state(page)).battle.summary) { // watched in full at 1x
        await advance(page, 400); ms += 400;
        const b = (await state(page)).battle;
        if (b.watch?.cutin && shots < (year === 1 || isBossYear(ERA8, year) ? 3 : 0) && ms % 1200 === 0) await shot(page, name, `era-fight-y${year}-${++shots}`);
        if (b.watch?.fresh?.length) called++;
        if (!mid && ms > 6000 && year === 1) { mid = await page.evaluate(() => window.__game.state().battle.watch.units.find((u) => u.ref)?.ref); }
        if (b.summary) break;
      }
      if (ms) secs.push(ms / 1000);
      const res = await state(page);
      if (!res.battle.summary) { bad(`year ${year}: the fight did not finish on screen`); break; }
      handOut(ns, T.last); // the equipment is in their hands before the fight
      const rep = realBattle(ERA8, ns, T.last), end = res.battle.watch.units;
      for (const u of rep.fight.units) { const v = end.find((z) => z.id === u.id); if (v && v.alive !== u.alive) bad(`year ${year}: on screen ${v.name} is ${v.alive ? 'alive' : 'down'} at the end, in the sim not`); }
      if (ms) T.lengths.push([rep.acts, rep.reactions, ms / 1000]);
      choose(ERA8, ns, T.last);
      continue;
    }
    if (st.view === 'wedding') { // the ceremony stands in for the card: the right pair, and one Continue
      const pd = ns.pending, says = await page.$$eval('#v-rite .what span', (e) => e.map((x) => x.textContent)), want = [pd.subject, pd.subject2].map((id) => ns.people.find((p) => p.id === id).name);
      if (pd.type !== 'wedorparted' || pd.result !== 'wed' || says.join() !== want.join()) bad(`year ${year}: the wedding shows ${says}, the sim ${want} (${pd.type})`);
      if (once('wedding')) { await page.waitForTimeout(4200); await shot(page, name, 'era-wedding'); await layoutCheck(page, name, 'the wedding'); }
      await advance(page, a.wait); if ((await state(page)).view !== 'wedding') { weddings++; choose(ERA8, ns, 0); } continue;
    }
    if (a.wait) {
      const rite = await page.evaluate(() => document.querySelector('#v-rite .what')?.textContent ?? null); // the scene when someone learns something
      if (rite && st.view === 'scene') { births++; const kid = ns.people.at(-1); if (rite !== kid.name || kid.age !== 0) bad(`year ${year}: the birth scene says ${rite}, the child is ${kid.name}`); const sg = await page.$$eval('#v-rite [data-sign]', (e) => e.map((x) => x.dataset.sign)); if (sg.join() !== kid.signs.join()) bad(`year ${year}: the birth shows the signatures ${sg}, the sim ${kid.signs}`); if (once('born')) { await settle(page); await page.waitForTimeout(900); await shot(page, name, 'era-born'); } }
      else if (rite) { rites++; if (rite !== last) bad(`year ${year}: the scene says ${rite}, the pick was ${last}`); if (once('rite')) { await settle(page); await page.waitForTimeout(900); await shot(page, name, 'era-learned'); } }
      await advance(page, a.wait); continue;
    }
    if (['card', 'lineup', 'report'].includes(st.view) && st.battle.sound.want !== 'menu') bad(`year ${year}: no music on the ${st.view} screen`);
    if (st.view === 'lineup') {
      const hurt = ns.people.filter((p) => p.role === 'fighter' && p.hurtUntil >= ns.year), on = await page.$$eval('.su-outs .hurt', (e) => e.length), marks = await page.$$eval('.su-tag.hurt', (e) => e.length);
      if (on !== hurt.length || marks !== hurt.length) bad(`year ${year}: ${hurt.length} injured, but setup marks ${on} at the top and ${marks} in the list`); else injured += on;
      if (hurt.some((p) => ns.pending.available.includes(p.id))) bad(`year ${year}: someone Scarred last year can fight`);
      if (hurt.length && once('hurt')) await full('era-setup-injured');
    }
    if (st.view === 'lineup') { // what the page says about a new action's place is true of the order it opens with
      for (const [, who, how, what] of (await page.$$eval('.su-notes p', (e) => e.map((x) => x.textContent).join('\n'))).matchAll(/^(.+) (opens|ends the round) with the new (.+), in /gm)) {
        const u = st.lineup.plan.find((x) => ns.people.find((p) => p.id === x.id).name === who); if (ERA8.combat.abilities[u?.order[how === 'opens' ? 0 : 2]]?.name !== what) bad(`year ${year}: setup says ${who} ${how} with ${what}, the order is ${u?.order}`);
      }
    }
    if (st.view === 'lineup') { // the enemy's identity and grade, and the bond reactions
      const ui = await page.evaluate(() => ({ foe: document.querySelector('.su-heads .foe').textContent, idea: document.querySelector('.su-idea')?.textContent ?? '', grade: document.querySelector('.su-grade')?.dataset.foe, kin: [...document.querySelectorAll('.su-kin [data-kin]')].map((e) => e.dataset.kin).sort().join() })), kin = bondsIn(ns, st.lineup.plan.map((u) => ns.people.find((p) => p.id === u.id))).map((l) => l.k).sort().join();
      if (ui.foe !== ns.foes.name || !ui.idea.includes(ns.foes.idea) || !/^[SABCD][+-]?$/.test(ui.grade ?? '')) bad(`year ${year}: the enemy reads ${JSON.stringify(ui)}`);
      { const back = await page.$$eval('.su-back .sign-c', (e) => e.map((x) => x.textContent)), want = (ns.foes.signs ?? []).map((id) => ERA8.combat.signs[id].name); if (back.join() !== want.join()) bad(`year ${year}: setup says they come back ${back}, the sim ${want}`); else came += want.length; }
      if (ui.kin !== kin) bad(`year ${year}: setup lists the bond reactions ${ui.kin || 'none'}, the sim ${kin || 'none'}`); else kins += kin ? 1 : 0;
      if (kin && once('kin')) await full('era-setup-bonds');
    }
    if (st.view === 'lineup') { // the bond links and the + on each fighter are the sim's
      const plan = st.lineup.plan, of = (id) => ns.people.find((p) => p.id === id), pairs = plan.flatMap((x, i) => plan.slice(i + 1).map((y) => [x.id, y.id])), wed = pairs.filter(([a, b]) => of(a).married && of(a).partner === b), near = pairs.filter(([a, b]) => !wed.some((w) => w[0] === a && w[1] === b) && bond(ns, a, b) >= ERA8.pairing.bondThreshold);
      const seen = await page.evaluate(() => ({ wed: document.querySelectorAll('.su-links .wed').length, near: +(document.querySelector('.su-links .near')?.dataset.near ?? 0), hearts: document.querySelectorAll('.su-web g.wed').length, gains: Object.fromEntries([...document.querySelectorAll('.su-gain')].map((e) => [e.closest('[data-at]').dataset.at, e.textContent])) }));
      if (seen.wed !== wed.length || seen.hearts !== wed.length || seen.near !== near.length) bad(`year ${year}: setup shows ${seen.wed} married and ${seen.near} close pairs, the sim has ${wed.length} and ${near.length}`);
      for (const u of plan) { const all = fromCompany(ERA8, of(u.id), ns, plan.map((o) => of(o.id))).all, want = all ? `+${Math.round(100 * all)}%` : undefined; if (seen.gains[u.at] !== want) bad(`year ${year}: ${of(u.id).name} shows ${seen.gains[u.at]} from bonds, the sim ${want}`); }
      links += wed.length + near.length;
    }
    if (st.view === 'lineup') {
      const want = BOTS.sensible(ERA8, ns);
      if (JSON.stringify(a.pick) !== JSON.stringify(want)) { bad(`year ${year}: the browser bot's squad differs from Node's`); break; }
      if (year > 1) { // it opens as last year's squad stood
        const open = st.lineup.plan, moved = open.filter((u) => ns.lastSquad.includes(u.id) && ns.people.find((p) => p.id === u.id).at !== u.at);
        if (moved.length) bad(`year ${year}: setup did not remember where ${moved.map((u) => u.id)} stood`);
        if (open.length < ns.pending.size && ns.lastSquad.some((id) => ns.pending.available.includes(id) && !open.some((u) => u.id === id))) bad(`year ${year}: setup dropped someone who could fight`);
      } else { await settle(page); await shot(page, name, 'era-setup'); await handSetup(); }
      if (!geared && allPieces(ns).length > 1 && (await page.$('[data-gear-of]'))) { await handGear(); await page.evaluate((p) => window.__game.setPlan(p), BOTS.sensible(ERA8, ns)); }
      const wants = BOTS.sensible(ERA8, ns);
      await page.evaluate((p) => window.__game.setPlan(p), wants);
      if (year === 1 || year === 9 || isBossYear(ERA8, year)) { await full(`era-setup-y${year}-full`); await layoutCheck(page, name, `year ${year} setup`); }
      const small = await page.$$eval('.setup button', (bs) => bs.filter((b) => b.offsetParent && b.getBoundingClientRect().height < 40).map((b) => b.id || b.className));
      if (small.length) bad(`setup: buttons under 40px (${small.slice(0, 3)})`);
      T.last = wants; await click('#to-battle'); continue;
    }
    if (['card', 'lineup'].includes(st.view)) { const g = await page.textContent('#year .v-gold b').catch(() => ''); if (+g !== ns.gold) bad(`year ${year}: the page shows ${g} gold, the sim has ${ns.gold}`); }
    if (st.view === 'card') {
      if (['childborn', 'anotherchild', 'growingclose'].includes(st.card.type) && ((await page.$$('.kin-t tbody tr')).length !== 5 || !(await page.$('.sign-odds li')))) bad(`${st.card.type}: what each parent passes on is missing`);
      if (['firststeps', 'giftwakes', 'squire', 'comingofage', 'seasoned', 'mastery', 'drill'].includes(st.card.type)) { const r = await page.$eval('.v-rating b', (e) => e.textContent).catch(() => null); if (!(ns.people.find((p) => p.id === st.card.subject).discipline ? /^[SABCD][+-]?$/ : /^\?$/).test(r ?? '')) bad(`${st.card.type}: Rating reads ${r}`); }
      if (st.card.type === 'squire') { const d = await page.$$eval('[data-domain]', (e) => e.map((x) => x.dataset.domain)); if (d.join() !== ns.people.find((p) => p.id === st.card.subject).genes.expressed.join()) bad('squire year: the gift domain is missing'); }
      if (JSON.stringify(st.card) !== JSON.stringify(card(ns.pending))) { bad(`year ${year}: the card differs from Node's (${JSON.stringify(st.card)} / ${JSON.stringify(card(ns.pending))})`); break; }
      const want = BOTS.sensible(ERA8, ns), o = ns.pending.options[want];
      if (JSON.stringify(a.pick) !== JSON.stringify(want)) { bad(`year ${year}: the browser bot picked ${a.pick}, Node ${want}`); break; }
      if (o?.kind === 'unlock') unlocks++;
      if (['seasoned', 'mastery', 'drillpick'].includes(st.card.type)) { // each pick says what it does to the Rating, and it is true
        const p = ns.people.find((x) => x.id === st.card.subject), R = (z, q) => rating(ERA8, z, q).value, says = await page.$$eval('.options .opt-rate', (e) => e.map((x) => x.textContent));
        const want = ns.pending.options.filter((x) => x.kind !== 'back').map((x) => { const n = afterPick(ERA8, ns, ns.pending, x), a = R(ns, p), b = R(n.s, n.p); return ['tactician', 'inspiring', 'teacher'].includes(x.trait ?? x.kind) ? 'Not counted in the Rating' : a !== b ? `Rating ${a} → ${b}` : `Rating stays ${a}`; });
        if (says.join() !== want.join()) bad(`${st.card.type}: the picks say ${says}, the sim ${want}`);
      }
      last = st.card.type === 'stepsdown' ? 'Farewell' : o?.label;
      const kids = ns.people.filter((p) => p.age < 16).map((p) => p.id), faces = await page.$$eval('.chip', (e) => e.filter((x) => x.querySelector('img')).map((x) => x.dataset.id));
      if (faces.some((id) => kids.includes(id))) bad(`year ${year}: a child is shown with an adult portrait`);
      if (once(`card-${st.card.type}`)) { await full(`era-card-${st.card.type}`); await layoutCheck(page, name, st.card.title); }
      choose(ERA8, ns, want);
    }
    if (st.view === 'report') {
      if (st.report.now !== st.report.year) bad(`year ${st.report.year}: the after-fight page already stands in year ${st.report.now}`);
      const text = await page.textContent('.report'); if (/undefined|NaN|\[object/.test(text)) bad(`year ${year}: the after-fight page has blanks`);
      const lost = ns.lastBattle, F = lost && !lost.win ? firstFall(lost) : null, says = F && (await page.$eval('.v-why', (e) => e.textContent).catch(() => ''));
      if (F) { const f = lost.fighters.find((x) => x.unit === F.unit), died = lost.fight.events.findIndex((e) => e.t === 'death' && e.u === F.unit); let turn = 0; for (const e of lost.fight.events.slice(0, died)) if (e.t === 'turn') turn = e.n; if (turn !== F.turn || !says.startsWith(`${f.name} fell first, on turn ${turn}`)) bad(`year ${year}: why it was lost reads "${says}", ${f.name} fell on turn ${turn}`); }
      if (once('report')) { await full('era-report'); await layoutCheck(page, name, 'after the fight'); const ids = await page.$$eval('.rep-fighter', (e) => e.map((x) => x.dataset.person)), id = ids.find((q) => { const p = ns.people.find((x) => x.id === q); return allActions(ERA8, p).some((k) => !p.known.includes(k)); }) ?? ids[0]; await click(`.rep-fighter[data-person="${id}"]`); await sheetOf(id, 'report'); }
    }
    if (st.view === 'eraend') { // the page that closes an era
      const q = ns.pending, e = eraOf(ERA8, ns.year), r = await page.$eval('.report', (x) => ({ mid: 'mid' in x.dataset, result: x.dataset.result, years: x.querySelectorAll('.era-years li').length, won: x.querySelectorAll('.era-years li.won').length, text: x.textContent, go: x.querySelector('#again').textContent }));
      if (q.type !== 'eraend' || !r.mid || r.result !== (ns.metrics.bosses[e - 1] ? 'won' : 'lost') || r.years !== 8 || r.won !== ns.metrics.wins.slice(e * 8 - 8, e * 8).filter(Boolean).length || !r.text.includes(ERA8.real.bosses[e].name) || /undefined|NaN|\[object/.test(r.text)) bad(`year ${year}: the page after the boss reads ${JSON.stringify(r).slice(0, 400)}`);
      await full(`era-turns-${e}`); await layoutCheck(page, name, `the end of era ${e}`); turned++; choose(ERA8, ns, 0);
    }
    for (const c of a.clicks) await click(c);
  }
  const st = await state(page), boss = !!ns.metrics.boss;
  if (turned !== eraCount(ERA8) - 1) bad(`the page between eras came ${turned} times`);
  if (!came) bad('no returning enemy ever showed the signature it came back with');
  if (st.battle.sound.unknown.length) bad(`sounds asked for that do not exist: ${st.battle.sound.unknown}`);
  if (st.view !== 'over' || !ns.over) return bad(`the era did not reach its end (year ${st.year}, ${st.view})`);
  if (st.digest !== eraDigest(ns)) bad(`the finished era differs from Node (${st.digest}, Node ${eraDigest(ns)})`);
  const end = await page.$eval('.report', (e) => e.dataset.result); if (end !== (boss ? 'won' : 'lost')) bad(`the end screen says ${end}`);
  await full('era-end'); await layoutCheck(page, name, 'the end of the era');
  if (!geared) bad('no piece of equipment was ever moved by hand');
  for (const k of ['spoils', 'shop', 'training', 'drill', 'drillpick']) if (!seen.has(`card-${k}`)) bad(`the ${k} card never came`);
  if (!kins) bad('no bond reaction was ever listed');
  if (!links) bad('no bond between two fielded fighters was ever shown');
  if (await page.evaluate(() => localStorage.getItem('royal-squad-era'))) bad('a test run left a save behind');
  if (!called) bad('no new action was called out in any fight');
  if (rites < unlocks) bad(`${unlocks} actions were learned on cards but only ${rites} scenes played`);
  if (!locked) bad('no action left to learn was seen on a character card');
  summaries.push(`[${name}] seed ${seed}: all ${ns.years} years through the buttons, ${ns.metrics.bosses.filter(Boolean).length} of ${eraCount(ERA8)} bosses beaten (the last one ${boss ? 'too' : 'not'}), every card and year the same as Node (${st.digest}); ${unlocks} actions unlocked on growth cards; ${weddings} weddings held; ${injured} times someone sat out injured, marked each time; the fights took ${secs.map((x) => Math.round(x)).join(', ')} s to watch at 1x (${(secs.reduce((x, y) => x + y, 0) / 60).toFixed(1)} minutes)`);
  await click('#again'); await advance(page, 100);
  const nx = await state(page); if (nx.year !== 1 || nx.seed !== seed + 1) bad('Play another era did not start a new one');
  { const b = await page.evaluate(() => window.__game.bot()); if (b.wait) await advance(page, b.wait); }
  for (let i = 0; i < 12 && (await state(page)).year === 1 && !(await page.evaluate(() => window.__game.state().begun)); i++) { const b = await page.evaluate(() => window.__game.bot()); if (b.wait) await advance(page, b.wait); else for (const q of b.clicks) await click(q); }
  await click('#back'); if ((await state(page)).screen === 'start') bad('Back lost an era under way without asking');
  await click('#back'); if ((await state(page)).screen === 'start') bad('a double click on Back lost the era');
  await page.waitForTimeout(600); await click('#back'); await advance(page, 50); if ((await state(page)).screen !== 'start') bad('Back did not return to the start screen');
}

// How long until it can be played, and what it downloads.
export async function loadTime(browser, base, { failures, summaries }) {
  const page = await browser.newPage(); let bytes = 0;
  page.on('response', async (r) => { bytes += Number(r.headers()['content-length'] ?? 0); });
  const t = Date.now(); await page.goto(`${base}?seed=1`);
  await page.waitForFunction(() => window.__game?.state().loaded); const a = Date.now() - t;
  await page.waitForFunction(() => window.__game.state().battle.ready, null, { timeout: 60000 }); const b = Date.now() - t;
  if (a > 5000) failures.push(`[load] the start screen took ${a} ms`);
  summaries.push(`[load] start screen ready in ${(a / 1000).toFixed(1)} s, battle art in ${(b / 1000).toFixed(1)} s, ${(bytes / 1e6).toFixed(1)} MB up to then`);
  await page.close();
}
