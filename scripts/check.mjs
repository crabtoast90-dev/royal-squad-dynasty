// npm run check: build, open the site headless on laptop and phone, walk through every
// screen on the test clock, save screenshots, and fail on console errors, failed
// requests, buttons too small or cards spilling off a phone, or a browser sim that differs from
// the same sim run in Node. Add steps here for every feature you build.
//   npm run check                    build and check this checkout
//   npm run check -- --url=<live>    check a deployed site instead
//   npm run check -- --only=defeat   only the runs whose name contains "defeat" (quick iteration;
//                                    the full check must still pass before a merge)
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DYNASTY } from '../src/dynasty/data.js';
import { playEra, eraDigest, newEra, choose, lineupProblem, lineupBlockers } from '../src/dynasty/sim.js';
import { battleWords } from '../src/dynasty/battle.js';
import { BOTS } from '../src/dynasty/bots.js';
import { sampleEra } from '../src/dynasty/sample.js';
import { portraitFile } from '../src/view/portrait.js';
import { snapshot, openingSnapshot, applyLine, beatContext, isActionLine } from '../src/view/battle-view.js';
import { applyTune } from '../src/tune.js';
import { yearSeconds } from '../src/dynasty/measure.js';
import { CAPS, loadNotes, saveNotes, notesToText } from '../src/feedback-store.js';

const RUNS = 'check-output';
const KEEP = 5;
const OUT = join(RUNS, new Date().toISOString().replace(/[:.]/g, '-')); // one folder per run
const URL_ARG = process.argv.find((a) => a.startsWith('--url='))?.slice(6);
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const SEED = 1;
const TUNE = 'genes.houseDominance:0.95,battle.boss.hp:1000'; // ?tune must reach the browser's sim the same way Node applies it

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (existsSync('/opt/pw-browsers/chromium')) return '/opt/pw-browsers/chromium';
  return undefined; // playwright's own download, if installed
}

const failures = [];
const log = [];
const summaries = [];
mkdirSync(OUT, { recursive: true });
for (const old of readdirSync(RUNS).filter((f) => /^\d{4}-/.test(f)).sort().slice(0, -KEEP)) rmSync(join(RUNS, old), { recursive: true, force: true });

// Node determinism: the same seed and the same bot give the same era, card for card.
for (const seed of [SEED, 2, 3]) for (const bot of ['sensible', 'random']) {
  const [x, y] = [playEra(DYNASTY, seed, BOTS[bot]), playEra(DYNASTY, seed, BOTS[bot])];
  if (eraDigest(x) !== eraDigest(y)) failures.push(`[node] seed ${seed} ${bot}: two runs differ`);
  else summaries.push(`[node] seed ${seed} ${bot} era twice: identical (${eraDigest(x)}, boss ${x.metrics.boss ? 'won' : 'lost'})`);
}

// The battle (Node, B1): the same seed gives the same battle reports, event for event, and a report reads in words.
{
  const reports = (seed) => {
    const s = newEra(DYNASTY, seed);
    const out = [];
    let last = null;
    while (!s.over) {
      choose(DYNASTY, s, BOTS.sensible(DYNASTY, s));
      if (s.lastBattle && s.lastBattle !== last) out.push((last = s.lastBattle));
    }
    return out;
  };
  const [a, b] = [reports(SEED), reports(SEED)];
  const before = failures.length;
  if (JSON.stringify(a) !== JSON.stringify(b)) failures.push('[battle] seed 1: two runs gave different battle reports');
  if (a.length !== DYNASTY.era.years) failures.push(`[battle] seed 1: ${a.length} battle reports for ${DYNASTY.era.years} years`);
  const rep = a.find((r) => r.events.some((e) => e.type === 'down'));
  if (!rep) failures.push('[battle] seed 1: no battle in the era had a down, so the report words could not be checked');
  const words = rep ? battleWords(DYNASTY, rep) : [];
  const names = rep?.fighters.map((f) => f.name) ?? [];
  if (rep && (!words.length || words.some((w) => /undefined|NaN|\[object|\bp\d+\b|\be\d+\b/.test(w)))) failures.push(`[battle] report has raw ids or blanks: ${words.join(' / ')}`);
  if (rep && !/^(Won|Lost)/m.test(words.join('\n'))) failures.push('[battle] report does not say won or lost');
  if (rep && !words.some((w) => names.some((n) => w.includes(`${n} was downed by the`)))) failures.push('[battle] a down is not reported in words');
  if (failures.length === before) summaries.push(`[battle] seed 1: ${a.length} battle reports identical on two runs (${a.filter((r) => r.win).length} won); year ${rep?.year} reads: ${words.join(' ')}`);
}

// The party battle engine (Node, M1): a fight replays identically from its seed and the actions
// taken; the battle state exposes the turn strip, foe intents, points and legal actions; the boss
// announces its heavy attack on its turn before; points never go above the cap or below 0.
{
  const before = failures.length;
  // Play eras with a bot to their year-N battle; return the state just before it, and the fight's choices.
  const toBattle = (seed, year, bot) => {
    const s = newEra(DYNASTY, seed);
    while (!s.over && !(s.pending?.type === 'battle' && s.year === year)) choose(DYNASTY, s, BOTS[bot](DYNASTY, s));
    return s;
  };
  const playFight = (s, botOrChoices) => {
    const choices = [];
    const states = [];
    let i = 0;
    while (s.pending?.type === 'battle') {
      const b = s.pending.battle;
      const tf = b.squad.find((x) => x.id === b.turn);
      states.push(JSON.parse(JSON.stringify({ evCount: b.events.length, gifts: tf.giftAbilities.length, actives: tf.actives.length, points: b.points, cap: b.cap, turn: b.turn, strip: b.strip, legal: b.legal, menu: b.menu, foes: b.foes.map((e) => ({ id: e.id, kind: e.kind, hp: e.hp, intent: e.intent, acts: e.acts })), squad: b.squad.map((f) => ({ id: f.id, hp: f.hp, shield: f.shield, up: f.up })), announced: b.announced, round: b.round })));
      const c = Array.isArray(botOrChoices) ? botOrChoices[i++] : BOTS[botOrChoices](DYNASTY, s);
      choices.push(c);
      choose(DYNASTY, s, c);
    }
    return { choices, states, rep: s.lastBattle };
  };
  // 1. Replay: the same seed and the same actions give the same fight, line for line (random bot's actions, so every kind of action is tried).
  let replays = 0;
  for (const [seed, year] of [[1, 1], [2, 4], [3, DYNASTY.era.bossEvery]]) {
    const a = toBattle(seed, year, 'sensible');
    const b2 = structuredClone(a);
    const first = playFight(a, 'random');
    const again = playFight(b2, first.choices);
    if (JSON.stringify(first.rep) !== JSON.stringify(again.rep)) failures.push(`[battle] seed ${seed} year ${year}: replaying the same ${first.choices.length} actions gave a different fight`);
    else replays++;
  }
  // 2. The state a screen needs, and 3. the boss's announced heavy attack, and 4. the point pool, over many fights.
  let checked = 0, heavies = 0, announcedOk = 0, minP = Infinity, maxP = -Infinity, strips = 0, withPoints = 0, intentsOk = 0;
  for (let seed = 1; seed <= 12; seed++) for (const bot of ['sensible', 'random']) {
    const s = toBattle(seed, DYNASTY.era.bossEvery, bot);
    if (s.pending?.type !== 'battle') continue;
    const f = playFight(s, bot);
    for (const st of f.states) {
      checked++;
      minP = Math.min(minP, st.points);
      maxP = Math.max(maxP, st.points);
      if (st.points < 0 || st.points > DYNASTY.battle.points.cap || st.cap !== DYNASTY.battle.points.cap) failures.push(`[battle] seed ${seed} ${bot}: points ${st.points} (cap ${st.cap})`);
      if (!st.turn || st.strip[0]?.id !== st.turn || !st.strip.some((x) => x.side === 'foe') || st.strip.some((x) => !x.name)) failures.push(`[battle] seed ${seed} ${bot}: the turn strip does not start with the fighter on turn or lacks foes (${JSON.stringify(st.strip.slice(0, 4))})`);
      else strips++;
      if (st.foes.some((e) => e.hp > 0 && !st.squad.some((x) => x.up && x.id === e.intent?.target))) failures.push(`[battle] seed ${seed} ${bot} round ${st.round}: a standing foe shows no intent on a standing fighter`);
      if (!st.legal.some((x) => x.action === 'basic') || st.legal.some((x) => x.points < 0 && st.points < 1) || st.legal.some((x) => x.targetKind !== 'none' && !x.targets.length)) failures.push(`[battle] seed ${seed} ${bot}: legal actions are wrong at ${st.points} points (${JSON.stringify(st.legal.map((x) => [x.action, x.points, x.targets.length]))})`);
      if (st.points < 1 && st.menu.filter((m) => !m.ok).length !== st.menu.length - 1) failures.push(`[battle] seed ${seed} ${bot}: at 0 points the menu does not grey out every ability`);
      if (st.points >= 1) {
        const kinds = (k) => st.legal.filter((x) => x.action === k || x.action.startsWith(`${k}:`)).length;
        if (kinds('discipline') !== 1 || kinds('gift') !== st.gifts || kinds('active') !== st.actives) failures.push(`[battle] seed ${seed} ${bot}: at ${st.points} points the legal actions miss the discipline, gift or class active (${st.legal.map((x) => x.action).join(', ')}; ${st.gifts} gifts, ${st.actives} actives)`);
        else withPoints++;
      }
    }
    // Every foe attack lands on the fighter its shown intent named (the last decision state before
    // that turn), unless that fighter was downed in between and the foe picked again.
    const ev = f.rep.events;
    ev.forEach((x, i) => {
      if (x.type !== 'attack' && x.type !== 'heavy') return;
      const st = f.states.filter((y) => y.evCount <= i && y.foes.find((e) => e.id === x.by)?.acts === x.act - 1).at(-1);
      if (!st) return; // the foe acted twice between two decisions (end of one round, start of the next): its intent in between was never shown
      const shown = st.foes.find((e) => e.id === x.by).intent?.target;
      const downedSince = ev.slice(st.evCount, i).some((y) => y.type === 'down' && y.who === shown);
      if (shown !== x.target && !downedSince) failures.push(`[battle] seed ${seed} ${bot}: ${x.by} showed it would attack ${shown} but attacked ${x.target}`);
      else intentsOk++;
    });
    // The boss: every heavy attack was announced on the boss's turn before (between its previous act and this one, the shown intent was heavy).
    for (const h of ev.filter((e) => e.type === 'heavy')) {
      heavies++;
      // The announcement comes after the boss's previous turn (or the fight's start) and before this one.
      const hi = ev.indexOf(h);
      const prevHeavy = ev.slice(0, hi).filter((e) => e.type === 'heavy' && e.by === h.by).at(-1);
      const ann = ev.slice(prevHeavy ? ev.indexOf(prevHeavy) + 1 : 0, hi).filter((e) => e.type === 'announce' && e.by === h.by && e.onAct === h.act);
      const shown = f.states.filter((st) => st.foes.find((e) => e.id === h.by)?.acts === h.act - 1); // decision states between its last turn and this one (can be none)
      if (h.act % DYNASTY.battle.boss.heavyEvery !== 0) failures.push(`[battle] seed ${seed} ${bot}: the boss's heavy attack came on its turn ${h.act}, not every ${DYNASTY.battle.boss.heavyEvery}rd`);
      else if (!ann.length || shown.some((st) => !st.foes.find((e) => e.id === h.by).intent?.heavy || st.announced?.by !== h.by)) failures.push(`[battle] seed ${seed} ${bot}: the boss's heavy attack on its turn ${h.act} was not announced on its turn before`);
      else {
        const lastAnn = ann.at(-1);
        const downedSince = ev.slice(ev.indexOf(lastAnn), ev.indexOf(h)).some((y) => y.type === 'down' && y.who === lastAnn.target);
        if (lastAnn.target !== h.target && !downedSince) failures.push(`[battle] seed ${seed} ${bot}: the boss announced its heavy attack on ${lastAnn.target} but hit ${h.target}`);
        else announcedOk++;
      }
    }
  }
  if (!heavies) failures.push('[battle] no boss fight in 24 reached a heavy attack, so the announcement was not checked');
  if (!checked || !withPoints || !intentsOk) failures.push(`[battle] nothing was checked (${checked} decision states, ${withPoints} with points, ${intentsOk} foe attacks against shown intents)`);
  if (failures.length === before) summaries.push(`[battle] party battle engine: ${replays} fights replay identically from seed + actions; ${checked} decision states expose the turn strip (${strips} start with the fighter on turn), every standing foe's intent, the points and the legal actions; points stayed ${minP}-${maxP} (cap ${DYNASTY.battle.points.cap}); in all ${withPoints} states with points the discipline, gift and class active (when the class has one) were legal; ${intentsOk} foe attacks hit the fighter their shown intent named (or re-aimed after that fighter fell); all ${announcedOk} of the boss's heavy attacks were announced on its turn before and hit the announced fighter (24 boss fights)`);
}

// The battle screen's beat (Node, M2): after each pick the screen plays the fight's lines one by
// one, moving its copy of the state by the engine's own words. By the last line it must equal the
// engine's state (health, downs, Shield, Immune, Slowed and Frozen, intents, the announced heavy
// attack, points), or the screen would jump at the next decision. Also the beat's length per fight
// on the test clock (data.ui.battle).
{
  const before = failures.length;
  let seqs = 0;
  const beat = { ord: [], boss: [] };
  for (let seed = 1; seed <= 6; seed++) for (const bot of ['sensible', 'random']) {
    const s = newEra(DYNASTY, seed);
    while (!s.over) {
      if (s.pending?.type !== 'battle') { choose(DYNASTY, s, BOTS[bot](DYNASTY, s)); continue; }
      const b = s.pending.battle;
      let secs = 0;
      const play = (vm, lines, ctx) => {
        const fin = ctx.final;
        for (const l of lines) {
          applyLine(vm, l, ctx);
          if (/^Round \d+: /.test(l)) secs += isActionLine(vm, l) ? DYNASTY.ui.battle.actionLine : DYNASTY.ui.battle.foeLine;
        }
        seqs++;
        const bad = [];
        for (const f of fin.squad) {
          const v = vm.squad.find((x) => x.id === f.id);
          if (Math.abs(v.hp - f.hp) > 1 || v.up !== f.up) bad.push(`${f.name} health`);
          if (Math.abs(v.shield - f.shield) > 1) bad.push(`${f.name} Shield ${Math.round(v.shield)}/${Math.round(f.shield)}`);
          if (f.id !== fin.turn && !!v.immune !== !!f.immune) bad.push(`${f.name} Immune`); // Divine Shield ends as its fighter's turn starts, the end of the beat
        }
        for (const e of fin.foes) {
          const v = vm.foes.find((x) => x.id === e.id);
          if (Math.abs(v.hp - e.hp) > 1 || v.dead !== e.dead) bad.push(`${e.name} health`);
          if (!e.dead && (!!v.slowed !== !!e.slowed || !!v.frozen !== !!e.frozen)) bad.push(`${e.name} Slowed/Frozen`);
          if (!e.dead && JSON.stringify(v.intent) !== JSON.stringify(e.intent)) bad.push(`${e.name} intent`);
        }
        if (JSON.stringify(vm.announced) !== JSON.stringify(fin.announced)) bad.push('announced heavy attack');
        if (vm.points !== fin.points && !fin.over) bad.push('points');
        if (bad.length && failures.length - before < 3) failures.push(`[battle-view] seed ${seed} ${bot} year ${b.year}: the beat's lines leave the screen off from the engine (${bad.join(', ')}): ${lines.join(' / ').slice(0, 300)}`);
      };
      { const ctx = beatContext(DYNASTY, b, 0, b.log.slice(1)); play(openingSnapshot(b, ctx), b.log.slice(1), ctx); }
      while (s.pending?.type === 'battle') {
        const vm = snapshot(b);
        const from = b.log.length;
        const fromEvent = b.events.length;
        choose(DYNASTY, s, BOTS[bot](DYNASTY, s));
        play(vm, b.log.slice(from), beatContext(DYNASTY, b, fromEvent, b.log.slice(from)));
      }
      if (bot === 'sensible') (b.boss ? beat.boss : beat.ord).push(secs);
    }
  }
  const avg = (a) => Math.round(a.reduce((x, y) => x + y, 0) / (a.length || 1));
  if (failures.length === before) summaries.push(`[battle-view] ${seqs} beats (every pick in 12 eras, both bots): the screen's health, downs, Shields, Immune, Slowed/Frozen, intents, announced heavy attack and points end exactly on the engine's; the beats add about ${avg(beat.ord)} s to an ordinary fight and ${avg(beat.boss)} s to the boss (sensible bot)`);
}

// The reveal schedule (Node, A1b): Gift is one stat. The gift wakes always shows the gift with its
// Gift grade; Squire year shows every stat not yet shown; no gene is a separate gift strength.
{
  const before = failures.length;
  let wakes = 0, squires = 0, giftAt4 = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = newEra(DYNASTY, seed);
    const shownAt = {};
    while (!s.over) {
      const c = s.pending;
      if (c?.type === 'firststeps') shownAt[c.subject] = [...c.reveal.stats]; // followed only from age 4
      if (c?.type === 'giftwakes') {
        wakes++;
        if (JSON.stringify(c.reveal.stats) !== '["gift"]') failures.push(`[reveal] seed ${seed}: The gift wakes shows ${JSON.stringify(c.reveal.stats)}, not the Gift grade`);
        if ((shownAt[c.subject] ?? []).includes('gift')) giftAt4++;
        if (shownAt[c.subject]) shownAt[c.subject] = [...new Set([...shownAt[c.subject], 'gift'])];
      }
      if (c?.type === 'squire' && shownAt[c.subject]) {
        squires++;
        const all = [...new Set([...shownAt[c.subject], ...c.reveal.stats])].sort();
        if (JSON.stringify(all) !== JSON.stringify([...DYNASTY.content.STATS].sort()) || c.reveal.stats.some((k) => shownAt[c.subject].includes(k))) failures.push(`[reveal] seed ${seed}: Squire year shows ${JSON.stringify(c.reveal.stats)} after ${JSON.stringify(shownAt[c.subject])}`);
      }
      choose(DYNASTY, s, BOTS.sensible(DYNASTY, s));
    }
    const odd = s.people.find((p) => 'giftStrength' in p.genes);
    if (odd) failures.push(`[reveal] seed ${seed}: ${odd.name} still carries a gift strength gene`);
  }
  if (!wakes || !squires) failures.push(`[reveal] 40 eras showed ${wakes} Gift wakes and ${squires} Squire years (followed from age 4), so the schedule was not checked`);
  if (failures.length === before) summaries.push(`[reveal] 40 eras: all ${wakes} Gift wakes cards show the Gift grade (${giftAt4} of them shown again after age 4); all ${squires} Squire years show exactly the stats not yet shown; no separate gift strength gene`);
}

// Feedback storage (Node): screenshots capped oldest first, a full or broken storage never throws.
{
  const fake = (limit = Infinity) => ({ data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { if (v.length > limit) throw new Error('quota'); this.data[k] = v; } });
  const note = (i, shotLen) => ({ id: `n${i}`, at: 'x', reason: 'Idea', text: `note ${i}`, errors: [], shot: 'S'.repeat(shotLen) });
  const st = fake();
  let list = [];
  for (let i = 0; i < 60; i++) list = saveNotes(st, 'k', [...list, note(i, 100_000)]).notes; // 6M characters of screenshots offered
  const shots = list.reduce((a, n) => a + (n.shot?.length ?? 0), 0);
  const firstWithShot = list.findIndex((n) => n.shot);
  if (shots > CAPS.shotChars) failures.push(`[node] feedback: screenshots total ${shots} characters, cap is ${CAPS.shotChars}`);
  else if (!list.at(-1).shot || list[0].shot || firstWithShot < 1) failures.push('[node] feedback: the oldest screenshots were not the ones dropped');
  else if (list.length !== 60 || loadNotes(st, 'k').length !== 60) failures.push('[node] feedback: notes were lost when screenshots were dropped');
  else summaries.push(`[node] feedback storage: 60 notes offered with 6 MB of screenshots, kept ${shots} characters of screenshots (newest), all 60 notes`);
  const tiny = saveNotes(fake(250_000), 'k', Array.from({ length: 8 }, (_, i) => note(i, 90_000))); // storage that only takes 250 KB
  if (!tiny.ok || JSON.stringify(tiny.notes).length > 250_000 || tiny.notes.at(-1).id !== 'n7') failures.push('[node] feedback: a small storage quota was not handled');
  else summaries.push(`[node] feedback storage: a 250 KB quota is handled (${tiny.notes.length} notes kept, newest first)`);
  const dead = saveNotes(fake(10), 'k', [note(0, 50)]);
  if (dead.ok) failures.push('[node] feedback: unusable storage reported success');
  if (loadNotes({ getItem: () => 'not json' }, 'k').length) failures.push('[node] feedback: corrupt storage was not ignored');
  if (!notesToText([note(1, 0)], { game: 'g', commit: 'c' }).includes('id: n1')) failures.push('[node] feedback: text export is missing the id');
}

// The look: DESIGN.md and src/theme.css must list the same values; no other stylesheet may hold colors.
{
  const theme = readFileSync('src/theme.css', 'utf8');
  const design = readFileSync('DESIGN.md', 'utf8');
  // Every variable in the file except the reduced-motion overrides and the documented hue-free textures.
  const vars = [...theme.replace(/@media[^{]*\{[^{}]*\{[^}]*\}\s*\}/g, '').matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]).filter(([n]) => !n.startsWith('--texture-'));
  const rows = design.split('\n').filter((l) => l.startsWith('|') && l.includes('`--')).map((l) => l.split('|').map((c) => c.trim()));
  const documented = new Map();
  for (const cells of rows) {
    const names = [...cells[2].matchAll(/`(--[a-z0-9-]+)`/g)].map((m) => m[1]);
    const values = cells[3].split(' / ');
    names.forEach((n, i) => documented.set(n, names.length === values.length ? values[i] : cells[3]));
  }
  let drift = 0;
  for (const [n, v] of vars) {
    if (!documented.has(n)) { failures.push(`[design] ${n} is in src/theme.css but not in DESIGN.md`); drift++; }
    else if (documented.get(n).toLowerCase() !== v.toLowerCase()) { failures.push(`[design] ${n}: DESIGN.md says "${documented.get(n)}", src/theme.css says "${v}"`); drift++; }
  }
  for (const n of documented.keys()) if (!vars.some(([k]) => k === n)) { failures.push(`[design] ${n} is in DESIGN.md but not in src/theme.css`); drift++; }
  for (const f of readdirSync('src').filter((f) => f.endsWith('.css') && f !== 'theme.css')) {
    const hard = readFileSync(join('src', f), 'utf8').match(/#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla)\(/g);
    if (hard) { failures.push(`[design] src/${f} has colors of its own (${[...new Set(hard)].join(', ')}): use var(--color-...) from src/theme.css`); drift++; }
  }
  if (!drift) summaries.push(`[design] DESIGN.md matches src/theme.css (${vars.length} values); no colors outside theme.css`);
}

// Portraits: every starting character has their own, and everyone born or recruited in an era gets one of their sex.
{
  const C = DYNASTY.content;
  const startFiles = DYNASTY.start.map((e) => C.PORTRAITS.start[e.name]);
  const before = failures.length;
  for (const e of DYNASTY.start) if (!C.PORTRAITS.start[e.name]) failures.push(`[portraits] ${e.name} has no portrait`);
  if (new Set(startFiles).size !== startFiles.length) failures.push('[portraits] two starting characters share a portrait');
  let people = 0;
  for (const seed of [1, 2, 3]) for (const p of playEra(DYNASTY, seed, BOTS.sensible).people) {
    const f = portraitFile(C, p);
    people++;
    if (!f || !existsSync(join('public', 'portraits', `${f}.webp`))) failures.push(`[portraits] ${p.name} (seed ${seed}) has no portrait file (${f})`);
    else if (C.PORTRAITS.bank[f].sex !== p.sex) failures.push(`[portraits] ${p.name} (seed ${seed}) got a portrait of the other sex`);
  }
  if (failures.length === before) summaries.push(`[portraits] 16 starting characters have their own portrait; all ${people} people across 3 eras get an existing portrait of their sex`);
}

// How long a year takes (A1): the reading-time estimate (data.ui.time), as npm run sim reports it.
{
  const secs = yearSeconds(DYNASTY, playEra(DYNASTY, SEED, BOTS.sensible));
  summaries.push(`[time] seed ${SEED}, sensible bot: year 1 about ${secs[0]} s, year 2 about ${secs[1]} s; the whole era averages ${Math.round(secs.reduce((a, x) => a + x, 0) / secs.length)} s a year (target 60-90 s; BALANCE.md has the 200-era figure)`);
}

let server;
let base = URL_ARG;
if (!base) {
  await build({ logLevel: 'warn' });
  server = await preview({ preview: { port: 4327, strictPort: false }, logLevel: 'warn' });
  base = server.resolvedUrls.local[0];
}
const browser = await chromium.launch({
  executablePath: chromePath(),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const shot = (page, name, step) => page.screenshot({ path: join(OUT, `${name}-${step}.png`) });
const state = (page) => page.evaluate(() => window.__game.state());
const advance = (page, ms) => page.evaluate((t) => window.__game.advance(t), ms);

async function run(name, contextOptions, script, extra = '') {
  if (ONLY && !name.includes(ONLY)) return;
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  page.on('console', (msg) => {
    const line = `[${name}] console.${msg.type()}: ${msg.text()}`;
    log.push(line);
    if (msg.type() === 'error') failures.push(line);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failures.push(`[${name}] HTTP ${res.status()} ${res.url()}`);
  });
  page.on('pageerror', (err) => failures.push(`[${name}] page error: ${err.message}`));
  page.on('request', (req) => {
    const u = req.url();
    if (!/^(data|blob):/.test(u) && new URL(u).origin !== new URL(base).origin) failures.push(`[${name}] request left the site: ${u}`);
  });
  const url = new URL(base);
  url.search = `?test${/[?&]seed=/.test(`&${extra}`) ? '' : `&seed=${SEED}`}${extra}`;
  await page.goto(url.href.replace('test=', 'test'));
  await page.waitForFunction(() => window.__game?.state().loaded, null, { timeout: 60000 });
  await script(page, name);
  await context.close();
}

// The sample card on screen must be the one the same sim gives in Node.
async function checkSample(page, name, data) {
  const s = await state(page);
  const node = sampleEra(data, SEED);
  const want = { type: node.pending.type, title: node.pending.title, subject: node.pending.subject, options: node.pending.options.map((o) => o.label) };
  if (s.screen !== 'sample' || !s.card) return failures.push(`[${name}] no card on screen (screen ${s.screen})`);
  if (JSON.stringify(s.card) !== JSON.stringify(want) || s.digest !== eraDigest(node)) failures.push(`[${name}] card differs from Node (browser ${JSON.stringify(s.card)} ${s.digest}, Node ${JSON.stringify(want)} ${eraDigest(node)})`);
  else summaries.push(`[${name}] sample card matches Node: ${want.title}, year ${node.year}, options ${want.options.join(' / ')} (${eraDigest(node)})`);
  const shown = await page.$$eval('.option', (bs) => bs.map((b) => b.querySelector('.opt-label').textContent));
  if (JSON.stringify(shown) !== JSON.stringify(want.options)) failures.push(`[${name}] option buttons show ${shown}, expected ${want.options}`);
  const layout = await page.evaluate(() => {
    const card = document.querySelector('.card').getBoundingClientRect();
    const small = [...document.querySelectorAll('.option, #back')].filter((b) => b.getBoundingClientRect().height < 40).length;
    return { overflow: document.documentElement.scrollWidth > innerWidth + 1, left: card.left, right: card.right, width: innerWidth, small, fonts: document.fonts.check('700 20px Cinzel') && document.fonts.check('400 17px "EB Garamond"') };
  });
  if (layout.overflow || layout.left < 0 || layout.right > layout.width) failures.push(`[${name}] card spills off the screen (${JSON.stringify(layout)})`);
  if (layout.small) failures.push(`[${name}] ${layout.small} buttons are shorter than 40px`);
  if (!layout.fonts) failures.push(`[${name}] the bundled fonts (Cinzel, EB Garamond) did not load`);
  await page.waitForFunction(() => document.querySelector('.portrait-img')?.complete, null, { timeout: 10000 }).catch(() => {});
  const pic = await page.$eval('.portrait-frame', (f) => ({ frame: f.dataset.frame, loaded: f.querySelector('img').complete && f.querySelector('img').naturalWidth > 0, src: f.querySelector('img').getAttribute('src') }));
  if (pic.frame !== node.pending.reveal.gift.map((g) => data.content.DOMAINS[g].hairColor).join(' ')) failures.push(`[${name}] portrait frame is not the gift's color (${pic.frame})`);
  if (!pic.loaded) failures.push(`[${name}] portrait image did not load (${pic.src})`);
  // The framed-portrait look: nothing on the card spills off, the portrait is big, the stand-in flag shows,
  // the gilt frame image really loads, small text stays readable, and on a phone the first option starts on screen.
  const look = await page.evaluate(async () => {
    const W = innerWidth;
    const spill = [...document.querySelectorAll('.card, .card *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > W + 1); }).map((e) => e.className.baseVal ?? e.className).slice(0, 5);
    const gilt = getComputedStyle(document.querySelector('.portrait-gilt')).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    let giltOk = false;
    if (gilt) { const i = new Image(); i.src = gilt; try { await i.decode(); giltOk = i.naturalWidth > 0; } catch {} }
    const tiny = [...document.querySelectorAll('.card .opt-label, .card .opt-text, .card .parents, .card .gift-ability')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 13).length;
    return {
      spill, giltOk, tiny,
      portraitW: Math.round(document.querySelector('.portrait-window').getBoundingClientRect().width),
      flag: [...document.querySelectorAll('.portrait figcaption')].some((f) => f.offsetParent && /Stand-in portrait/.test(f.textContent)),
      firstTop: Math.round(document.querySelector('.option').getBoundingClientRect().top), height: Math.round(document.querySelector('#nextup')?.getBoundingClientRect().top ?? innerHeight), // the next-up bar covers the bottom
    };
  });
  if (look.spill.length) failures.push(`[${name}] parts of the card spill off the screen: ${look.spill.join(', ')}`);
  if (!look.giltOk) failures.push(`[${name}] the gilt frame image did not load`);
  if (look.tiny) failures.push(`[${name}] ${look.tiny} card texts are under 13px`);
  if (look.portraitW < 130) failures.push(`[${name}] portrait only ${look.portraitW}px wide`);
  if (!look.flag) failures.push(`[${name}] no "Stand-in portrait" flag on screen`);
  if (look.firstTop > look.height - 24) failures.push(`[${name}] the first option starts below the first screen (${look.firstTop}px; the next-up bar starts at ${look.height})`);
  summaries.push(`[${name}] framed-portrait card: portrait ${look.portraitW}px, first option starts at ${look.firstTop}px, above the next-up bar at ${look.height}, gilt frame loaded, nothing spills`);
}

// The start screen, then the playable year (A1): years 1 and 2 through the real buttons with the
// sensible bot's picks (__game.bot()), in lockstep with the same sim in Node: every card on screen
// must be Node's card, every pick Node's pick, and after each year the era digest must match.
async function walk(page, name, click) {
  await advance(page, 100);
  const s = await state(page);
  if (s.screen !== 'start') failures.push(`[${name}] expected the start screen, got ${s.screen}`);
  if (!(await page.isEnabled('.mode[data-mode="dynasty"]'))) failures.push(`[${name}] mode button not enabled after loading`);
  await page.evaluate(() => document.fonts.ready);
  await shot(page, name, '0-start');
  await page.keyboard.press('n');
  await advance(page, 50);
  if ((await page.locator('#fb-button, #fb-window').count()) || (await state(page)).paused) failures.push(`[${name}] feedback is not off in ?test (button or N key reacted)`);
  await click('.mode[data-mode="dynasty"]');
  await advance(page, 100);
  if ((await state(page)).screen !== 'dynasty') failures.push(`[${name}] the start screen's main entry did not open the dynasty mode`);
  await playYears(page, name, click, { seed: SEED, untilYear: 3, shots: true });
  await click('#back');
  await advance(page, 100);
  if ((await state(page)).screen !== 'start') failures.push(`[${name}] back did not return to the start screen`);
}

const nodeCard = (q) => ({ type: q.type, title: q.title, subject: q.subject ?? null, options: q.options.map((o) => o.label) });

// Layout on whatever screen is showing: nothing spills off, buttons at least 40px, fonts loaded.
async function layoutCheck(page, name, label) {
  const l = await page.evaluate(() => {
    const W = innerWidth;
    const spill = [...document.querySelectorAll('#table *, #nextup *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && e.offsetParent !== null && (r.left < -1 || r.right > W + 1); }).map((e) => e.className.baseVal ?? e.className).slice(0, 5);
    const small = [...document.querySelectorAll('.option, .fighter, #to-battle, #continue, #back, #nextup-toggle, .mode, .unit.pickable, #battle-back, .beat-line')].filter((b) => b.offsetParent !== null && b.getBoundingClientRect().height < 40).map((b) => b.className || b.id);
    const last = [...document.querySelectorAll('.act, #battle-back, #beat-skip')].filter((b) => b.offsetParent !== null).at(-1);
    const below = last && last.getBoundingClientRect().bottom > innerHeight + 1 ? `${last.className || last.id} ends ${Math.round(last.getBoundingClientRect().bottom - innerHeight)}px below the screen` : null;
    return { overflow: document.documentElement.scrollWidth > W + 1, spill, small, below, fonts: document.fonts.check('700 20px Cinzel') && document.fonts.check('400 17px "EB Garamond"') };
  });
  if (l.below) failures.push(`[${name}] ${label}: the battle's buttons do not fit on one screen (${l.below})`);
  if (l.overflow || l.spill.length) failures.push(`[${name}] ${label}: spills off the screen (${l.spill.join(', ') || 'page wider than the screen'})`);
  if (l.small.length) failures.push(`[${name}] ${label}: ${l.small.length} buttons shorter than 40px (${l.small.slice(0, 3).join(', ')})`);
  if (!l.fonts) failures.push(`[${name}] ${label}: the bundled fonts did not load`);
  return l;
}

const settle = (page) => page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => (i.complete ? null : i.decode().catch(() => {})))]));

// The battle screen (M2) against Node's engine at a decision: the same fighter on turn, points,
// legal actions and targets, foe intents, the announced heavy attack, everyone's health and Shield.
function battleDiff(st, nb) {
  const want = {
    turn: nb.turn, points: nb.points, cap: nb.cap, round: nb.round,
    legal: nb.legal.map((a) => ({ action: a.action, targets: a.targets })),
    intents: Object.fromEntries(nb.foes.filter((e) => e.hp > 0).map((e) => [e.id, e.intent])), announced: nb.announced,
    squad: nb.squad.map((f) => ({ id: f.id, hp: f.hp, shield: Math.round(f.shield), up: f.up, immune: !!f.immune })), foes: nb.foes.map((e) => ({ id: e.id, hp: Math.max(0, e.hp), slowed: !!e.slowed, frozen: !!e.frozen })),
    strip: nb.strip.map((x) => x.id), menu: nb.menu.map((m) => ({ action: m.action, ok: m.ok })),
  };
  const got = { turn: st.turn, points: st.points, cap: st.cap, round: st.round, legal: st.legal, intents: st.intents, announced: st.announced, squad: st.squad, foes: st.foes, strip: st.strip, menu: st.menu };
  return Object.keys(want).filter((k) => JSON.stringify(want[k]) !== JSON.stringify(got[k])).map((k) => `${k}: browser ${JSON.stringify(got[k])}, Node ${JSON.stringify(want[k])}`);
}

async function playYears(page, name, click, { seed, untilYear, shots, onLineup, wide = false, doubleTap = false, need = ['gift', 'coa', 'coa-beat', 'report', 'lineup', 'spoils', 'battle-start', 'battle-menu', 'battle-target', 'foe-beat', 'battle-over'] }) {
  const B = DYNASTY.ui.beat;
  const ns = newEra(DYNASTY, seed);
  const nskip = Number(new URL(page.url()).searchParams.get('year') ?? 1);
  while (!ns.over && ns.year < nskip) choose(DYNASTY, ns, BOTS.sensible(DYNASTY, ns));
  const seen = new Set();
  const once = (k) => (seen.has(k) ? false : (seen.add(k), true));
  let year = (await state(page)).year;
  let steps = 0;
  const before = failures.length;
  const log = [];
  let screensChecked = 0;
  const fights = { decisions: 0, clicks: 0, matched: 0, beats: 0, testSeconds: 0 };
  let botPick = null; // the sensible bot's pick for the decision on screen (Node's), until its last click
  const t0 = (await state(page)).time;
  while (steps++ < 3000) {
    let st = await state(page);
    if (st.year !== year) {
      // A new year: the browser's era must be Node's, card for card.
      if (st.digest !== eraDigest(ns)) failures.push(`[${name}] after year ${year} the browser era differs from Node (browser ${st.digest}, Node ${eraDigest(ns)})`);
      else summaries.push(`[${name}] year ${year} played through the buttons; era matches Node (${st.digest})`);
      year = st.year;
    }
    if (st.view === 'over') {
      // The era's end (year 10's boss fought): the result is Node's.
      if (!ns.over) failures.push(`[${name}] the browser shows the era's end but Node's era is not over`);
      const want = ns.lastBattle?.boss ? (ns.lastBattle.win ? 'The boss fell' : 'The boss won') : 'No boss fought';
      if (st.era?.text !== want || st.digest !== eraDigest(ns)) failures.push(`[${name}] era end: shows "${st.era?.text}" (Node: "${want}"; digest ${st.digest === eraDigest(ns) ? 'matches' : 'differs'})`);
      else summaries.push(`[${name}] the era ends after year ${year}: "${st.era.text}", era matches Node (${st.digest})`);
      if (shots) { await settle(page); await shot(page, name, '16-era-end'); await layoutCheck(page, name, 'era end'); seen.add('era-end'); }
      break;
    }
    if (year >= untilYear && st.view !== 'report') break;
    if (shots && st.view === 'battle' && once('battle-start')) { await settle(page); await shot(page, name, '10-battle-start'); await layoutCheck(page, name, 'battle start'); }
    const a = await page.evaluate(() => window.__game.bot());
    if (a.wait && a.view === 'battle') {
      const bs = st.battle;
      if (bs.step === 'beat') fights.beats++;
      if (shots && bs.step === 'beat' && new RegExp(`^Round \\d+: (The \\w+ foe|The boss)(?:'s ${DYNASTY.content.FOES.heavy.toLowerCase()})? hits`).test(bs.line ?? '') && once('foe-beat')) {
        // A foe turn mid-beat: the line is on screen, the foe glows, the fighter it hit flashes with the damage.
        await settle(page);
        await shot(page, name, '13-battle-foe-turn');
        const fx = await page.evaluate(() => ({ acting: document.querySelector('.unit.foe.acting')?.dataset.id, struck: [...document.querySelectorAll('.fighter-tile.struck .float')].map((x) => x.textContent), line: document.querySelector('.beat-line')?.textContent }));
        if (!fx.acting || !fx.struck.length || !fx.line) failures.push(`[${name}] a foe turn mid-beat does not show the foe acting and the hit landing (${JSON.stringify(fx)})`);
        else summaries.push(`[${name}] foe turn mid-beat: ${fx.acting} glows, the fighter it hit shows ${fx.struck.join(' ')}; the line reads "${fx.line.replace(/tap to skip$/, '')}"`);
        await layoutCheck(page, name, 'foe turn');
      }
      if (shots && bs.step === 'over' && once('battle-over')) { await settle(page); await shot(page, name, '15-battle-result'); await layoutCheck(page, name, 'battle result'); }
      await advance(page, a.wait);
      continue;
    }
    if (a.view === 'battle') {
      // A battle step through the real buttons: an action, then (if it has one) a target.
      const bs = st.battle;
      if (ns.pending?.type !== 'battle') { failures.push(`[${name}] year ${year}: the browser shows a fight but Node has no fight pending`); break; }
      if (a.step === 'action') {
        fights.decisions++;
        const diff = battleDiff(bs, ns.pending.battle);
        if (diff.length) failures.push(`[${name}] year ${year} round ${bs.round}: the battle screen differs from Node: ${diff.join('; ').slice(0, 600)}`);
        else fights.matched++;
        botPick = BOTS.sensible(DYNASTY, ns);
        if (JSON.stringify(a.pick) !== JSON.stringify(botPick)) failures.push(`[${name}] year ${year}: the browser bot's battle step ${JSON.stringify(a.pick)}, Node's ${JSON.stringify(botPick)}`);
        if (shots && bs.points >= 1 && bs.menu.length >= 3 && once('battle-menu')) {
          await settle(page);
          await shot(page, name, '11-battle-menu');
          const m = await page.evaluate(() => [...document.querySelectorAll('.act')].map((b) => ({ name: b.querySelector('.opt-label').firstChild.textContent, cost: b.querySelector('.act-cost').textContent, text: b.querySelector('.opt-text').textContent, ok: !b.disabled })));
          if (m.length !== bs.menu.length || m.some((x) => !x.name || !/^[+−]1$/.test(x.cost) || !x.text)) failures.push(`[${name}] the action menu does not show every action with its name, text and point cost (${JSON.stringify(m)})`);
          else summaries.push(`[${name}] action menu: ${m.map((x) => `${x.name} (${x.cost})`).join(', ')}`);
          await layoutCheck(page, name, 'action menu');
        }
        if (shots && bs.announced && once('heavy')) {
          await settle(page);
          await shot(page, name, '14-boss-heavy');
          const h = await page.evaluate(() => ({ ribbon: document.querySelector('.heavy-warn')?.textContent.trim(), intent: document.querySelector('.unit.boss .intent.heavy')?.textContent, badge: !!document.querySelector('.aims.heavy') }));
          const who = ns.pending.battle.squad.find((f) => f.id === bs.announced.target)?.name;
          if (h.ribbon !== `${DYNASTY.content.FOES.heavy} on ${who} next turn` || !h.intent || !h.badge) failures.push(`[${name}] the boss's announced heavy attack is not shown plainly (${JSON.stringify(h)}, target ${who})`);
          else summaries.push(`[${name}] boss: "${h.ribbon}" on a ribbon over the foes, "${h.intent}" on the boss, a red badge on ${who}`);
          await layoutCheck(page, name, 'boss heavy attack');
        }
        // Wider fights (M2 review): a menu of 4-6 actions, five foes, the boss with its ribbon over a long menu, on one screen.
        if (wide) {
          const tags = [bs.menu.length >= 4 && `menu-${bs.menu.length}`, bs.foes.length === 5 && 'five-foes', bs.announced && bs.menu.length >= 4 && 'boss-heavy-wide'].filter(Boolean);
          for (const tag of tags) if (once(tag)) {
            await settle(page);
            await shot(page, name, `20-${tag}`);
            const fit = await layoutCheck(page, name, tag);
            if (!fit.below) summaries.push(`[${name}] ${tag}: ${bs.menu.length} actions, ${bs.foes.length} foes${bs.announced ? ', heavy-attack ribbon' : ''}: every button on one screen`);
          }
        }
      } else if (a.step === 'target' && shots && once('battle-target')) {
        await settle(page);
        await shot(page, name, '12-battle-target');
        const tg = await page.evaluate(() => ({ pickable: [...document.querySelectorAll('.unit.pickable')].map((u) => u.dataset.id), previews: [...document.querySelectorAll('.unit.pickable .preview')].map((x) => x.textContent), back: !!document.querySelector('#battle-back') }));
        const legal = bs.legal.find((x) => x.action === bs.action);
        if (JSON.stringify(tg.pickable) !== JSON.stringify(legal?.targets) || tg.previews.length !== tg.pickable.length || !tg.back) failures.push(`[${name}] the target pick does not offer exactly the legal targets with a preview each and a way back (${JSON.stringify(tg)}, legal ${JSON.stringify(legal?.targets)})`);
        else summaries.push(`[${name}] target pick for ${bs.action}: ${tg.pickable.length} targets lit with expected results (${tg.previews.join(', ')}), Back to actions shown`);
        await layoutCheck(page, name, 'target pick');
      }
      if (a.final && a.step === 'action' && doubleTap && !seen.has('double-tap')) {
        // A double tap on the pick: the second tap lands where the button was (now the beat's line)
        // and then on the beat's line itself; neither may skip the foes' turns unseen.
        seen.add('double-tap');
        const box = await page.locator(a.clicks.at(-1)).boundingBox();
        const L = ns.pending.battle.log.length;
        await click(a.clicks.at(-1));
        fights.clicks++;
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        if (page.viewportSize().width < 900) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
        if (await page.isVisible('#beat-skip')) await page.click('#beat-skip', { force: true });
        choose(DYNASTY, ns, botPick);
        const want = ns.pending?.battle?.log[L] ?? ns.lastBattle?.log[L];
        const after = (await state(page)).battle;
        if (after?.step !== 'beat' || after.line !== want) failures.push(`[${name}] a double tap on ${JSON.stringify(a.pick)} skipped the beat (screen: ${after?.step}, "${after?.line}"; first line should be "${want}")`);
        else summaries.push(`[${name}] double tap on ${a.step === 'action' ? 'a no-target action' : 'a target'} (${a.pick.action}): the extra taps were ignored, the beat starts on its first line "${want}"`);
        botPick = null;
        continue;
      }
      for (const sel of a.clicks) { await click(sel); fights.clicks++; }
      if (a.final) { choose(DYNASTY, ns, botPick); botPick = null; }
      continue;
    }
    if (a.view === 'report' && once(`digest-${year}`)) {
      // The fight is over: the era (cards, fight, deeds) must be Node's.
      if (st.digest !== eraDigest(ns)) failures.push(`[${name}] after year ${year}'s fight the browser era differs from Node (browser ${st.digest}, Node ${eraDigest(ns)})`);
      else summaries.push(`[${name}] year ${year}'s fight played through the buttons: ${st.report.win ? 'won' : 'lost'}; era matches Node after the fight (${st.digest})`);
    }
    if (a.wait) {
      if (shots && st.card?.type === 'giftwakes' && once('gift')) {
        // The reveal: before (the frame waits), during (it ignites in the gift's color), after (the pick).
        await settle(page);
        await advance(page, 300);
        await shot(page, name, '3-gift-wakes-a-before');
        const frameBefore = await page.$eval('.card', (c) => ({ beat: c.dataset.beat, ignite: Number(getComputedStyle(c).getPropertyValue('--ignite')), options: getComputedStyle(c.querySelector('.options li')).opacity }));
        const chipBefore = await page.evaluate((id) => document.querySelector(`#nextup .chip[data-id="${id}"] .portrait-frame`)?.dataset.frame ?? 'missing', st.card.subject);
        if (chipBefore !== 'none') failures.push(`[${name}] The gift wakes: the next-up board gives the gift away before the reveal (the child's chip frame is "${chipBefore}")`);
        await advance(page, (B.anticipation - 0.3 + B.ignite * 0.65) * 1000);
        await shot(page, name, '3-gift-wakes-b-during');
        const frameDuring = await page.$eval('.card', (c) => ({ beat: c.dataset.beat, ignite: Number(getComputedStyle(c).getPropertyValue('--ignite')) }));
        // A1b: the beat lasts anticipation + ignite + deal-in on the test clock (Brian: "a little too short" at 3.3 s).
        const beatLength = B.anticipation + B.ignite + B.dealIn;
        await advance(page, (B.ignite * 0.35 + B.dealIn) * 1000 - 100);
        const nearEnd = await page.$eval('.card', (c) => c.dataset.beat);
        await advance(page, 150);
        await page.waitForTimeout(50);
        const atEnd = await page.$eval('.card', (c) => c.dataset.beat);
        if (nearEnd !== 'deal' || atEnd !== 'done') failures.push(`[${name}] The gift wakes: the beat does not last ${beatLength.toFixed(1)} s on the test clock (0.1 s before the end: ${nearEnd}; 0.05 s after: ${atEnd})`);
        else summaries.push(`[${name}] The gift wakes beat lasts ${beatLength.toFixed(1)} s on the test clock (still dealing 0.1 s before, done 0.05 s after)`);
        await shot(page, name, '3-gift-wakes-c-after');
        await page.screenshot({ path: join(OUT, `${name}-3-gift-wakes-c-after-full.png`), fullPage: true });
        const frameAfter = await page.$eval('.card', (c) => ({ beat: c.dataset.beat, frame: c.querySelector('.portrait-frame').dataset.frame, seal: c.querySelector('.portrait-seal')?.textContent.trim() }));
        // A1b: the age-8 card shows the gift and its Gift grade together, so the tutor pick has information.
        const giftGrade = await page.$eval('.card .reveal', (r) => ({ gifts: [...r.querySelectorAll('.gift-name')].map((g) => g.firstChild.textContent.trim()), grade: [...r.querySelectorAll('.stat')].find((e) => e.querySelector('b')?.textContent === 'Gift')?.textContent.replace(/^Gift\s*/, '').trim() }));
        const wantGrade = DYNASTY.content.GRADES[ns.people.find((x) => x.id === st.card.subject).genes.stats.gift];
        if (!giftGrade.gifts.length || giftGrade.grade !== wantGrade) failures.push(`[${name}] The gift wakes: the card does not show the gift and its Gift grade together (${JSON.stringify(giftGrade)}, Node's grade ${wantGrade})`);
        else summaries.push(`[${name}] The gift wakes shows the gift and its grade together: ${giftGrade.gifts.join(' + ')}, Gift ${giftGrade.grade}`);
        if (frameBefore.beat !== 'wait' || frameBefore.ignite !== 0 || Number(frameBefore.options) !== 0) failures.push(`[${name}] The gift wakes: no waiting beat before the reveal (${JSON.stringify(frameBefore)})`);
        else if (frameDuring.beat !== 'ignite' || !(frameDuring.ignite > 0.2 && frameDuring.ignite < 0.8)) failures.push(`[${name}] The gift wakes: the frame is not igniting mid-reveal (${JSON.stringify(frameDuring)})`);
        else if (frameAfter.beat !== 'done' || frameAfter.frame === 'none' || !frameAfter.seal) failures.push(`[${name}] The gift wakes: after the reveal the frame has no gift color or seal (${JSON.stringify(frameAfter)})`);
        else summaries.push(`[${name}] The gift wakes reveal: waits (frame dark, options hidden), ignites (${frameDuring.ignite.toFixed(2)} at mid-shot), then shows the ${frameAfter.seal} seal and frame ${frameAfter.frame} and deals the options in; all on the test clock`);
        await layoutCheck(page, name, 'The gift wakes');
        continue;
      }
      if (shots && st.card?.type === 'comingofage' && once('coa-beat')) {
        // Coming of age: the same beat; the scroll's grades come in one after another while the frame ignites.
        await settle(page);
        await advance(page, 300);
        const wait = await page.$eval('.card', (c) => ({ beat: c.dataset.beat, options: Number(getComputedStyle(c.querySelector('.options li')).opacity), scroll: Number(getComputedStyle(c.querySelector('.reveal')).opacity) }));
        await advance(page, (B.anticipation - 0.3 + B.ignite * 0.5) * 1000);
        await shot(page, name, '4-coming-of-age-during');
        const mid = await page.$eval('.card', (c) => ({ beat: c.dataset.beat, ignite: Number(getComputedStyle(c).getPropertyValue('--ignite')), stats: [...c.querySelectorAll('.stats .stat')].map((e) => Number(getComputedStyle(e).opacity)), options: Number(getComputedStyle(c.querySelector('.options li')).opacity) }));
        if (wait.beat !== 'wait' || wait.options !== 0 || wait.scroll !== 0) failures.push(`[${name}] Coming of age: no waiting beat before the reveal (${JSON.stringify(wait)})`);
        else if (mid.beat !== 'ignite' || !(mid.ignite > 0.2 && mid.ignite < 0.8) || mid.options !== 0 || !(mid.stats[0] === 1 && mid.stats.at(-1) < 1)) failures.push(`[${name}] Coming of age: mid-reveal the grades are not coming in one by one with the classes still hidden (${JSON.stringify(mid)})`);
        else summaries.push(`[${name}] Coming of age reveal: waits (scroll and classes hidden), then the grades come in one by one (${mid.stats.map((x) => x.toFixed(1)).join(' ')} at mid-shot), then the six classes deal in`);
        continue;
      }
      await advance(page, a.wait);
      continue;
    }
    // A1b: Gift is one stat; no screen (card, lineup, report, the next-up drawer even when closed) names a separate gift strength.
    screensChecked++;
    const strengthText = await page.evaluate(() => (document.body.textContent.match(/gift(?:'s)?[\s-]+strength|strength\s+(?:Poor|Fair|Good|Strong|Exceptional)/i) ?? [])[0] ?? null);
    if (strengthText && once('gift-strength')) failures.push(`[${name}] year ${year}, ${a.view}: the screen still shows "${strengthText}"`);
    if (a.view === 'card' && st.card?.type === 'squire' && once('squire-rest')) summaries.push(`[${name}] Squire year shows the rest of the stats: ${(await page.$$eval('.card .reveal .stat', (e) => e.map((x) => x.textContent))).join(', ')}`);
    // A decision: compare with Node first.
    if (a.view === 'card' || a.view === 'lineup') {
      const want = BOTS.sensible(DYNASTY, ns);
      if (a.view === 'card' && JSON.stringify(st.card) !== JSON.stringify(nodeCard(ns.pending))) failures.push(`[${name}] year ${year}: the card on screen differs from Node's (browser ${JSON.stringify(st.card)}, Node ${JSON.stringify(nodeCard(ns.pending))})`);
      if (a.view === 'lineup' && JSON.stringify(st.lineup.available) !== JSON.stringify(ns.pending.available)) failures.push(`[${name}] year ${year}: the lineup offers different fighters than Node`);
      if (a.view === 'lineup' && lineupProblem(ns, ns.pending, a.pick)) failures.push(`[${name}] year ${year}: the bot's lineup breaks the rules (${lineupProblem(ns, ns.pending, a.pick)})`);
      if (JSON.stringify(a.pick) !== JSON.stringify(want)) failures.push(`[${name}] year ${year}: the browser bot picked ${JSON.stringify(a.pick)}, Node's ${JSON.stringify(want)}`);
      choose(DYNASTY, ns, want);
      log.push(a.view === 'card' ? `${st.card.title}: ${st.card.options[a.pick]}` : `lineup of ${a.pick.length}`);
    }
    const type = st.card?.type;
    if (shots) {
      await settle(page);
      if (a.view === 'card' && ['firststeps', 'squire', 'seasoned', 'mastery'].includes(type) && once('milestone')) { await shot(page, name, `2-milestone-${type}`); await layoutCheck(page, name, st.card.title); }
      if (type === 'comingofage' && once('coa')) {
        await shot(page, name, '4-coming-of-age');
        await page.screenshot({ path: join(OUT, `${name}-4-coming-of-age-full.png`), fullPage: true });
        const cls = await page.$$eval('.option', (bs) => bs.map((b) => ({ label: b.querySelector('.opt-label').textContent, disc: b.querySelector('.opt-disc')?.textContent, text: b.querySelector('.opt-text').textContent, tags: [...b.querySelectorAll('.tag')].map((t) => t.textContent) })));
        if (cls.length !== 6 || cls.some((c) => !c.disc || !c.text)) failures.push(`[${name}] Coming of age does not show six named classes with their effect (${JSON.stringify(cls)})`);
        else summaries.push(`[${name}] Coming of age: ${cls.map((c) => `${c.label} (${c.disc}${c.tags.length ? `; ${c.tags.join(', ')}` : ''})`).join(' / ')}`);
        await layoutCheck(page, name, 'Coming of age');
      }
      if (type && !['firststeps', 'giftwakes', 'comingofage'].includes(type) && once(`card-${type}`)) { await shot(page, name, `5-card-${type}`); await layoutCheck(page, name, st.card.title); }
      if (a.view === 'report' && once('report')) {
        await shot(page, name, '7-battle-report');
        await page.screenshot({ path: join(OUT, `${name}-7-battle-report-full.png`), fullPage: true });
        const rep = await page.evaluate(() => ({ result: document.querySelector('.result')?.textContent, flag: document.querySelector('.report .placeholder-flag')?.textContent, lines: [...document.querySelectorAll('.rep-lines p')].map((p) => p.textContent), rows: document.querySelectorAll('.rep-fighter').length }));
        if (!/^(Won|Lost)$/.test(rep.result ?? '') || !rep.flag || !rep.lines.length || rep.rows < 1) failures.push(`[${name}] battle report is missing the result, the placeholder flag, its lines or the fighters (${JSON.stringify(rep)})`);
        else if (rep.lines.some((l) => /undefined|NaN|\bp\d+\b/.test(l))) failures.push(`[${name}] battle report has raw ids or blanks: ${rep.lines.join(' / ')}`);
        else summaries.push(`[${name}] battle report: ${rep.result}, ${rep.rows} fighters, ${rep.lines.length} lines (placeholder flag shown): ${rep.lines.join(' ')}`);
        await layoutCheck(page, name, 'battle report');
      }
    }
    if (a.view === 'lineup') {
      for (const sel of a.clicks.slice(0, -1)) await click(sel);
      if (onLineup) await onLineup(page, a);
      if (shots && once('lineup')) {
        await settle(page);
        await shot(page, name, '6-lineup');
        await page.screenshot({ path: join(OUT, `${name}-6-lineup-full.png`), fullPage: true });
        const lu = await page.evaluate(() => ({ on: document.querySelectorAll('.fighter.on').length, bonds: document.querySelectorAll('.bond-line').length, go: !document.querySelector('#to-battle').disabled }));
        if (lu.on !== a.pick.length || !lu.go || lu.bonds !== (a.pick.length * (a.pick.length - 1)) / 2) failures.push(`[${name}] the lineup did not take the bot's ${a.pick.length} taps (${JSON.stringify(lu)})`);
        else summaries.push(`[${name}] lineup: ${lu.on} fighters toggled on by tapping, ${lu.bonds} bond lines shown, To battle enabled`);
        await layoutCheck(page, name, 'lineup');
        // The next-up board: open the drawer, look, close it.
        await click('#nextup-toggle');
        await settle(page);
        await shot(page, name, '9-next-up-board');
        const rows = await page.$$eval('.nu-row', (rs) => rs.map((r) => r.querySelector('.nu-head b').textContent + ': ' + [...r.querySelectorAll('.nu-cell')].map((c) => c.textContent.replace(/^(Might|Finesse|Vigor|Gift|Traits)/, '$1 ')).join(', ')));
        if (!rows.length) failures.push(`[${name}] the next-up board shows no children`);
        else summaries.push(`[${name}] next-up board (year ${year}): ${rows.join(' | ')}`);
        await layoutCheck(page, name, 'next-up board');
        const broken = await page.evaluate(() => {
          const out = [];
          for (const cell of document.querySelectorAll('#nextup .nu-cell, #nextup .nu-head')) {
            if (cell.scrollWidth > cell.clientWidth + 1) out.push(`${cell.textContent} (wider than its cell)`);
            const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
              for (const m of n.textContent.matchAll(/\S+/g)) {
                const r = document.createRange();
                r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
                const lines = new Set([...r.getClientRects()].filter((x) => x.width).map((x) => Math.round(x.top)));
                if (lines.size > 1) out.push(`"${m[0]}" broken across lines`);
              }
            }
          }
          return out;
        });
        if (broken.length) failures.push(`[${name}] next-up board text does not fit: ${broken.slice(0, 4).join('; ')}`);
        await click('#nextup-toggle');
      }
      await click(a.clicks.at(-1));
      continue;
    }
    if (shots && type === 'spoils' && once('spoils')) {
      const flag = await page.$eval('.card .placeholder-flag', (e) => e.textContent).catch(() => '');
      if (!flag) failures.push(`[${name}] the Spoils card has no placeholder flag`);
    }
    for (const sel of a.clicks) await click(sel);
    if (shots && type === 'spoils' && seen.has('spoils') && !seen.has('spoils-shot')) { seen.add('spoils-shot'); await page.waitForTimeout(300); await shot(page, name, '8-spoils-picked'); }
  }
  if (steps >= 3000) failures.push(`[${name}] the bot did not finish years ${year} to ${untilYear - 1} in 3000 steps`);
  const WHAT = { gift: 'The gift wakes reveal', coa: 'Coming of age card', 'coa-beat': 'Coming of age reveal', report: 'battle report', lineup: 'lineup', spoils: 'Spoils card', 'battle-start': 'battle start', 'battle-menu': 'action menu', 'battle-target': 'target pick', 'foe-beat': 'foe turn mid-beat', 'battle-over': 'battle result', heavy: "boss's announced heavy attack", 'era-end': "era's end", 'menu-4': 'menu of 4 actions', 'menu-5': 'menu of 5 actions', 'menu-6': 'menu of 6 actions', 'five-foes': 'fight with five foes', 'boss-heavy-wide': 'boss heavy attack over a long menu', 'double-tap': 'double tap on a no-target action' };
  if (shots) for (const k of need) if (!seen.has(k)) failures.push(`[${name}] the years played never showed the ${WHAT[k]}, so it was not checked (pick another seed)`);
  if (fights.decisions) summaries.push(`[${name}] fights: ${fights.decisions} fighter decisions through ${fights.clicks} taps, ${fights.matched} matched Node's engine exactly (turn, points, legal actions, intents, announced attack, health); ${fights.beats} beat waits; ${((await state(page)).time - t0).toFixed(1)} s on the test clock in all`);
  if (!seen.has('gift-strength')) summaries.push(`[${name}] no screen names a separate gift strength (${screensChecked} screens read, the next-up drawer included)`);
  if (failures.length === before) summaries.push(`[${name}] played: ${log.join('; ')}`);
  return ns;
}

// A kept-apart pair (seed 21, year 5: the sensible bot plays years 1-4 first): tapping both
// blocks the second with the reason shown, then the bot's own lineup goes through.
async function apartPair(page, name, click) {
  await advance(page, 100);
  await playYears(page, name, click, {
    seed: 21, untilYear: 6, shots: false,
    onLineup: async (pg) => {
      const q = await pg.evaluate(() => window.__game.state().lineup);
      const ns = newEra(DYNASTY, 21);
      while (!(ns.year === 5 && ns.pending.type === 'lineup')) choose(DYNASTY, ns, BOTS.sensible(DYNASTY, ns));
      const valid = new Set(ns.pending.available);
      const pair = ns.pending.apart.find(([x, y]) => valid.has(x) && valid.has(y));
      if (!pair) return failures.push(`[${name}] seed 21 year 5 has no kept-apart pair any more (pick another seed)`);
      for (const id of q.picked) await click(`.fighter[data-id="${id}"]`); // clear the bot's picks
      await click(`.fighter[data-id="${pair[0]}"]`);
      await click(`.fighter[data-id="${pair[1]}"]`);
      const r = await pg.evaluate((id) => ({ picked: window.__game.state().lineup.picked, blocked: document.querySelector(`.fighter[data-id="${id}"]`).classList.contains('blocked'), why: document.querySelector(`.fighter[data-id="${id}"] .f-why`)?.textContent }), pair[1]);
      await shot(pg, name, 'kept-apart');
      const until = lineupBlockers(ns, [pair[0]], pair[1])[0]?.until;
      if (!until || lineupProblem(ns, ns.pending, pair) === null) failures.push(`[${name}] the sim's lineup rules do not block the kept-apart pair ${pair}`);
      if (r.picked.includes(pair[1]) || !r.blocked || !(r.why ?? '').includes(`Kept apart from`) || !(r.why ?? '').includes(`year ${until}`)) failures.push(`[${name}] a kept-apart pair was not blocked with its reason (${JSON.stringify(r)})`);
      else summaries.push(`[${name}] kept-apart pair blocked in the lineup: "${r.why}"`);
      await layoutCheck(pg, name, 'lineup with a kept-apart pair');
      await click(`.fighter[data-id="${pair[0]}"]`); // clear again; the bot's clicks were worked out for an empty lineup
      for (const id of q.picked) await click(`.fighter[data-id="${id}"]`);
    },
  });
}

// The year-10 boss (M2): the sensible bot plays years 1-9, then year 10's cards, lineup and the boss
// fight go through the real buttons in lockstep with Node, the heavy attack shown before it lands,
// then the report, the after-battle cards and the era's end.
// Wider fights (M2 review): seed 7 year 1 (five foes, a 4-action menu, a no-target action the bot
// picks: the double-tap test), seed 26 year 6 (five foes, a dual-domain fighter's 5-action menu),
// seed 50 year 10 (the boss with a 6-action menu under the heavy-attack ribbon).
async function wideFight(page, name, click, year, need) {
  await advance(page, 100);
  await playYears(page, name, click, { seed: Number(new URL(page.url()).searchParams.get('seed')), untilYear: year + 1, shots: true, wide: true, doubleTap: year === 1, need });
}

async function bossYear(page, name, click) {
  await advance(page, 100);
  await playYears(page, name, click, { seed: SEED, untilYear: 99, shots: true, need: ['battle-start', 'battle-menu', 'battle-target', 'foe-beat', 'heavy', 'battle-over', 'report', 'era-end'] });
}

// ?mode skips the start screen; ?tune changes numbers by name (Node applies the same string).
async function tuned(page, name) {
  await advance(page, 100);
  await advance(page, (DYNASTY.ui.beat.anticipation + DYNASTY.ui.beat.ignite + DYNASTY.ui.beat.dealIn) * 1000 + 100); // let the reveal beat finish
  if ((await state(page)).screen !== 'sample') failures.push(`[${name}] ?mode=sample did not skip the start screen`);
  await checkSample(page, name, applyTune(DYNASTY, TUNE));
}

// ?debug shows the FPS overlay.
async function debugOverlay(page, name) {
  await advance(page, 100);
  if (!(await page.isVisible('#fps'))) failures.push(`[${name}] ?debug did not show the FPS overlay`);
  summaries.push(`[${name}] ?debug overlay visible`);
}


// Feedback notes: open with the button (phone) or N (laptop), the game pauses, save a note in two taps,
// the game resumes exactly, the note is stored, copied, downloaded and cleared. ?feedbacktest turns it on in ?test.
async function feedbackFlow(page, name, click, key) {
  await advance(page, 1000);
  await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', { message: 'check sample error', filename: 'check.js', lineno: 1 })));
  const snap = async () => { const s = await state(page); return JSON.stringify({ t: s.time, card: s.card, picked: s.picked }); };
  const before = await snap();
  if (key) await page.keyboard.press('n'); else await click('#fb-button');
  if (!(await page.isVisible('#fb-window'))) return failures.push(`[${name}] feedback window did not open`);
  if (!(await state(page)).paused) failures.push(`[${name}] game not paused while the feedback window is open`);
  await advance(page, 700);
  if ((await snap()) !== before) failures.push(`[${name}] game moved while the feedback window was open`);
  if (!(await page.$eval('#fb-shot', (i) => i.src.startsWith('data:image/jpeg') && i.naturalWidth > 0))) failures.push(`[${name}] no screenshot in the feedback window`);
  await shot(page, name, '4-feedback-window');
  await click('.fb-chip[data-reason="Too hard"]');
  await page.fill('#fb-text', 'Check note <b>bold</b> & more');
  await click('#fb-save'); // two taps: a reason, then Save
  if (await page.isVisible('#fb-window')) failures.push(`[${name}] window still open after Save`);
  if ((await snap()) !== before || (await state(page)).paused) failures.push(`[${name}] game state not restored exactly after closing`);
  await advance(page, 500);
  if (Math.abs((await state(page)).time - JSON.parse(before).t - 0.5) > 0.02) failures.push(`[${name}] game did not resume after closing`);
  await shot(page, name, '5-feedback-saved');
  const notes = await page.evaluate(() => window.__game.feedback.notes());
  const raw = await page.evaluate(() => window.__game.feedback.notes().length && localStorage.getItem(window.__game.feedback.key));
  const n = notes[0];
  if (notes.length !== 1 || !raw || JSON.parse(raw).length !== 1) failures.push(`[${name}] note not stored on the device (${notes.length} notes)`);
  else if (n.reason !== 'Too hard' || n.text !== 'Check note <b>bold</b> & more' || n.seed !== String(SEED) || n.mode !== 'sample' || !n.commit || !n.gameTime || !/screen sample/.test(n.summary) || !n.shot?.startsWith('data:image/jpeg') || !/^[a-z0-9]{6}$/.test(n.id) || !n.errors.some((e) => e.includes('check sample error'))) failures.push(`[${name}] stored note is missing context: ${JSON.stringify({ ...n, shot: n.shot?.slice(0, 22) })}`);
  else summaries.push(`[${name}] feedback: window paused the game, note ${n.id} stored (reason, text, seed ${n.seed}, mode ${n.mode}, build ${n.commit}, ${n.shot.length} char screenshot, sample error captured); game resumed exactly`);

  if (key) await page.keyboard.press('n'); else await click('#fb-button');
  await click('#fb-copy');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  for (const want of [`id: ${n.id}`, 'reason: Too hard', 'Check note <b>bold</b> & more', 'seed: 1', 'mode: sample', `build: ${n.commit}`, 'check sample error']) if (!copied.includes(want)) failures.push(`[${name}] copied text is missing "${want}"`);
  const [dl] = await Promise.all([page.waitForEvent('download'), click('#fb-download')]);
  const file = readFileSync(await dl.path(), 'utf8');
  if (!/feedback-\d{4}-\d\d-\d\d\.html$/.test(dl.suggestedFilename()) || !file.includes('data:image/jpeg') || !file.includes(n.id) || file.includes('<b>bold</b>')) failures.push(`[${name}] downloaded file is wrong (${dl.suggestedFilename()})`);
  await shot(page, name, '6-feedback-export');
  await click('#fb-clear');
  if (!(await page.isVisible('#fb-clear-yes'))) failures.push(`[${name}] Clear notes did not ask to confirm`);
  await click('#fb-clear-no');
  if ((await page.evaluate(() => window.__game.feedback.notes().length)) !== 1) failures.push(`[${name}] "Keep them" lost the note`);
  await click('#fb-clear');
  await click('#fb-clear-yes');
  if ((await page.evaluate(() => window.__game.feedback.notes().length)) !== 0) failures.push(`[${name}] Clear notes did not clear`);
  await page.keyboard.press('Escape');
  if (await page.isVisible('#fb-window') || (await snap()) === '') failures.push(`[${name}] Esc did not close the window`);
  summaries.push(`[${name}] feedback: copy (clipboard text has id, reason, note, seed, mode, build, errors), download (html with screenshot, note text escaped), clear with confirm: all worked; no request left the site`);
}

const DEVICES = {
  laptop: [{ viewport: { width: 1280, height: 720 } }, (page) => (sel) => page.click(sel)],
  phone: [{ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, (page) => (sel) => page.tap(sel)],
};
for (const [name, [opts, input]] of Object.entries(DEVICES)) {
  await run(name, opts, (page) => walk(page, name, input(page)));
  await run(`${name}-tune`, opts, (page) => tuned(page, `${name}-tune`), `&mode=sample&tune=${TUNE}`);
  await run(`${name}-apart`, opts, (page) => apartPair(page, `${name}-apart`, input(page)), '&seed=21&mode=dynasty&year=5');
  await run(`${name}-boss`, opts, (page) => bossYear(page, `${name}-boss`, input(page)), '&mode=dynasty&year=10');
  await run(`${name}-wide4`, opts, (page) => wideFight(page, `${name}-wide4`, input(page), 1, ['menu-4', 'five-foes', 'double-tap']), '&seed=7&mode=dynasty&year=1');
  await run(`${name}-wide5`, opts, (page) => wideFight(page, `${name}-wide5`, input(page), 6, ['menu-5', 'five-foes']), '&seed=26&mode=dynasty&year=6');
  await run(`${name}-wide6`, opts, (page) => wideFight(page, `${name}-wide6`, input(page), 10, ['menu-6', 'boss-heavy-wide']), '&seed=50&mode=dynasty&year=10');
}
await run('laptop-feedback', { ...DEVICES.laptop[0], permissions: ['clipboard-read', 'clipboard-write'] }, (page) => feedbackFlow(page, 'laptop-feedback', DEVICES.laptop[1](page), true), '&mode=sample&feedbacktest');
await run('phone-feedback', { ...DEVICES.phone[0], permissions: ['clipboard-read', 'clipboard-write'] }, (page) => feedbackFlow(page, 'phone-feedback', DEVICES.phone[1](page), false), '&mode=sample&feedbacktest');
await run('laptop-debug', DEVICES.laptop[0], (page) => debugOverlay(page, 'laptop-debug'), '&debug');

await browser.close();
await server?.close();

const report = [
  `# Check ${failures.length ? 'FAILED' : 'passed'}${ONLY ? ` (ONLY runs matching "${ONLY}")` : ''} — ${new Date().toISOString()}`,
  `target: ${base}`,
  '',
  ...summaries,
  '',
  '## failures',
  ...(failures.length ? failures : ['none']),
  '',
  '## console',
  ...(log.length ? log : ['(empty)']),
].join('\n');
writeFileSync(join(OUT, 'summary.txt'), report + '\n');
console.log(report);
console.log(`\nScreenshots and summary in ${OUT}/`);
process.exit(failures.length ? 1 : 0);
