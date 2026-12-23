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
import { battleWords, power } from '../src/dynasty/battle.js';
import { shownStats } from '../src/dynasty/people.js';
import { BOTS } from '../src/dynasty/bots.js';
import { sampleEra } from '../src/dynasty/sample.js';
import { portraitFile } from '../src/view/portrait.js';
import { applyTune } from '../src/tune.js';
import { yearSeconds } from '../src/dynasty/measure.js';
import { node8, era8, resume8, loadTime, LOSES, WINS } from './check8.mjs';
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
  if (failures.length === before) summaries.push(`[battle] seed 1: 20 battle reports identical on two runs (${a.filter((r) => r.win).length} won); year ${rep?.year} reads: ${words.join(' ')}`);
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
  const own = readFileSync('src/vesper/vesper.css', 'utf8').match(/:[^;{}]*(#[0-9a-fA-F]{3,8}\b|\b(rgb|hsl)a?\()/g)?.filter((x) => !/#000|url\(/.test(x)); // #000 is only used in masks
  if (own?.length) { failures.push(`[design] src/vesper/vesper.css has colors of its own (${own.slice(0, 3).join(', ')}): they belong in src/vesper/theme.css`); drift++; }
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

node8({ failures, summaries });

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
  await page.waitForFunction(() => window.__game.state().battle?.ready !== false, null, { timeout: 60000 }); // the battle's art loads behind the first screen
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
    return { overflow: document.documentElement.scrollWidth > innerWidth + 1, left: card.left, right: card.right, width: innerWidth, small, fonts: (document.body.classList.contains('vesper') ? ['700 20px Cinzel', '400 17px "Barlow Semi Condensed"', 'italic 700 40px "Cormorant Garamond"'] : ['700 20px Cinzel', '400 17px "EB Garamond"']).every((f) => document.fonts.check(f)) };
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
  const look = await page.evaluate(async () => { for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations !== Infinity) a.finish(); // measure where things land, not mid-slide
   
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
    const spill = [...document.querySelectorAll('#table *, #nextup *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && e.offsetParent !== null && !e.closest('.v-fig, .v-astro') && (r.left < -1 || r.right > W + 1); }).map((e) => e.className.baseVal ?? e.className).slice(0, 5);
    const small = [...document.querySelectorAll('.option, .fighter, #to-battle, #continue, #back, #nextup-toggle, .mode')].filter((b) => b.offsetParent !== null && b.getBoundingClientRect().height < 40).map((b) => b.className || b.id);
    return { overflow: document.documentElement.scrollWidth > W + 1, spill, small, fonts: (document.body.classList.contains('vesper') ? ['700 20px Cinzel', '400 17px "Barlow Semi Condensed"', 'italic 700 40px "Cormorant Garamond"'] : ['700 20px Cinzel', '400 17px "EB Garamond"']).every((f) => document.fonts.check(f)) };
  });
  if (l.overflow || l.spill.length) failures.push(`[${name}] ${label}: spills off the screen (${l.spill.join(', ') || 'page wider than the screen'})`);
  if (l.small.length) failures.push(`[${name}] ${label}: ${l.small.length} buttons shorter than 40px (${l.small.slice(0, 3).join(', ')})`);
  if (!l.fonts) failures.push(`[${name}] ${label}: the bundled fonts did not load`);
  return l;
}

const settle = (page) => page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => (i.complete ? null : i.decode().catch(() => {}))),
  Promise.race([new Promise((ok) => setTimeout(ok, 1500)), Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})))])])); // and the page's own sweep is over

async function playYears(page, name, click, { seed, untilYear, shots, onLineup, onScreen, onBeat }) {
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
  while (steps++ < 400) {
    let st = await state(page);
    if (st.year !== year) {
      // A new year: the browser's era must be Node's, card for card.
      if (st.digest !== eraDigest(ns)) failures.push(`[${name}] after year ${year} the browser era differs from Node (browser ${st.digest}, Node ${eraDigest(ns)})`);
      else summaries.push(`[${name}] year ${year} played through the buttons; era matches Node (${st.digest})`);
      year = st.year;
    }
    if (year >= untilYear && st.view !== 'report') break;
    const a = await page.evaluate(() => window.__game.bot());
    if (a.wait && onBeat && st.beat === 'reveal' && (await onBeat(page, st))) continue;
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
    if (onScreen) await onScreen(page, a, st, ns); // A3: a run can look around (open character cards) before the bot acts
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
  if (steps >= 400) failures.push(`[${name}] the bot did not finish years ${year} to ${untilYear - 1} in 400 steps`);
  if (shots) for (const [k, what] of [['gift', 'The gift wakes reveal'], ['coa', 'Coming of age card'], ['coa-beat', 'Coming of age reveal'], ['report', 'battle report'], ['lineup', 'lineup'], ['spoils', 'Spoils card']]) if (!seen.has(k)) failures.push(`[${name}] the years played never showed the ${what}, so it was not checked (pick another seed)`);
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

// The character card and family view (A3): open them from every place a person shows (a card's name
// plate and an option's "i", a lineup row's "i", the next-up board, a battle report row, the year
// bar's Family button), and check against Node's era at the same moment: only the stats shownStats()
// gives, the gift only once revealed, innate traits only from 16, the Rating only when every stat is
// known (and equal to power / ui.rating.per). Opening and closing must leave the game exactly as it
// was (state and digest), and the year must still play through with the bot and match Node.
async function characterCards(page, name, click) {
  const C = DYNASTY.content;
  const done = new Set();
  const once = (k) => (done.has(k) ? false : (done.add(k), true));
  const found = (ns, id) => ns.people.find((x) => x.id === id) ?? ns.pending?.candidates?.find((x) => x.id === id);
  const plain = async () => { const s = await state(page); delete s.sheet; return JSON.stringify(s); };
  let opened = 0;

  // What the card on screen shows, against Node's person.
  async function verify(ns, id, label) {
    const p = found(ns, id);
    const st = await state(page);
    if (st.sheet?.kind !== 'person' || st.sheet.id !== id) return failures.push(`[${name}] ${label}: the character card of ${p?.name ?? id} did not open (sheet ${JSON.stringify(st.sheet)})`);
    await settle(page);
    const ui = await page.evaluate(() => {
      const sh = document.querySelector('#sheet');
      return {
        name: sh.querySelector('.plate .name')?.textContent,
        stats: [...sh.querySelectorAll('[data-stat]')].map((e) => ({ k: e.dataset.stat, known: e.dataset.known === '1', grade: e.querySelector('.cs-grade').textContent, val: e.querySelector('.cs-val')?.textContent ?? null })),
        gifts: [...sh.querySelectorAll('[data-gift]')].map((e) => e.dataset.gift),
        frame: sh.querySelector('.cs-portrait .portrait-frame')?.dataset.frame,
        traits: [...sh.querySelectorAll('[data-trait]')].map((e) => e.dataset.trait),
        traitsHidden: !!sh.querySelector('[data-traits-hidden]'),
        rating: sh.querySelector('[data-rating]')?.dataset.rating,
        text: sh.textContent,
        spill: [...sh.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && e.offsetParent !== null && !e.closest('.v-fig, .v-astro') && (r.left < -1 || r.right > innerWidth + 1); }).map((e) => e.className.baseVal ?? e.className).slice(0, 4),
        small: [...sh.querySelectorAll('button')].filter((b) => b.offsetParent !== null && b.getBoundingClientRect().height < 40).map((b) => b.className || b.id),
        wide: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    const before = failures.length;
    const known = shownStats(DYNASTY, p);
    if (ui.name !== p.name) failures.push(`[${name}] ${label}: the card shows "${ui.name}", not ${p.name}`);
    for (const c of ui.stats) {
      const want = known.includes(c.k);
      if (c.known !== want || (want ? c.grade !== C.GRADES[p.genes.stats[c.k]] : c.grade !== '?')) failures.push(`[${name}] ${label}: ${p.name}'s ${c.k} shows "${c.grade}" (${c.known ? 'shown' : 'hidden'}); the sim has it ${want ? `revealed as ${C.GRADES[p.genes.stats[c.k]]}` : 'hidden'}`);
      if (c.val !== null && !p.revealed.all) failures.push(`[${name}] ${label}: ${p.name}'s ${c.k} shows a number before 16`);
    }
    if (ui.stats.length !== C.STATS.length) failures.push(`[${name}] ${label}: ${ui.stats.length} stats on the card`);
    const wantGifts = p.revealed.gift ? p.genes.expressed : ['none'];
    if (JSON.stringify(ui.gifts) !== JSON.stringify(wantGifts)) failures.push(`[${name}] ${label}: ${p.name}'s gift shows ${ui.gifts}, the sim has ${p.revealed.gift ? p.genes.expressed : 'not revealed it'}`);
    const wantFrame = p.revealed.gift ? p.genes.expressed.map((g) => C.DOMAINS[g].hairColor).join(' ') : 'none';
    if (ui.frame !== wantFrame) failures.push(`[${name}] ${label}: the portrait frame is "${ui.frame}", expected "${wantFrame}"`);
    // Traits: none at all until everything is revealed (16); then exactly the ones held.
    if (!p.revealed.all && (ui.traits.length || !ui.traitsHidden)) failures.push(`[${name}] ${label}: ${p.name} is not fully revealed but the card shows traits (${ui.traits.join(', ') || 'no "?"'})`);
    if (p.revealed.all && JSON.stringify([...ui.traits].sort()) !== JSON.stringify([...p.traits].sort())) failures.push(`[${name}] ${label}: ${p.name}'s traits show ${ui.traits}; the sim holds ${p.traits}`);
    const wantRating = p.discipline && p.revealed.all ? String(Math.max(1, Math.round(power(DYNASTY, p, ns) / DYNASTY.ui.rating.per))) : '?';
    if (ui.rating !== wantRating) failures.push(`[${name}] ${label}: Rating ${ui.rating}, expected ${wantRating}`);
    if (/undefined|NaN|\[object/.test(ui.text)) failures.push(`[${name}] ${label}: the card has blanks or raw values`);
    if (ui.spill.length || ui.wide) failures.push(`[${name}] ${label}: the card spills off the screen (${ui.spill.join(', ')})`);
    if (ui.small.length) failures.push(`[${name}] ${label}: ${ui.small.length} buttons on the card shorter than 40px (${ui.small.slice(0, 3).join(', ')})`);
    if (failures.length === before) summaries.push(`[${name}] ${label}: ${p.name}, ${p.age}, ${p.role}: stats ${ui.stats.map((c) => `${c.k} ${c.grade}${c.val ? ` ${c.val}` : ''}`).join(', ')}; gift ${ui.gifts.join('+')}; traits ${ui.traits.join(', ') || 'none shown'}; Rating ${ui.rating} (matches Node: only what the sim revealed)`);
    opened++;
    return p;
  }
  // Open from a button, check, screenshot, close (button or Esc), and check nothing changed.
  async function look(ns, sel, id, label, shotName, { close = 'button', then } = {}) {
    const before = await plain();
    await click(sel);
    const p = await verify(ns, id, label);
    // Nothing behind the sheet can be reached: the game is inert and Tab stays in the sheet.
    const keys = await page.evaluate(() => ({ inert: ['table', 'nextup', 'back'].filter((id) => document.getElementById(id) && !document.getElementById(id).inert) }));
    const escaped = [];
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(i % 3 === 2 ? 'Shift+Tab' : 'Tab');
      const where = await page.evaluate(() => { const a = document.activeElement; return !a || a === document.body || document.querySelector('#sheet').contains(a) ? null : a.id || a.className; });
      if (where) escaped.push(where);
    }
    if (keys.inert.length || escaped.length) failures.push(`[${name}] ${label}: the game behind the card is reachable (not inert: ${keys.inert.join(', ') || 'none'}; Tab reached ${[...new Set(escaped)].join(', ') || 'nothing'})`);
    else if (once('inert')) summaries.push(`[${name}] with the card open the game behind is inert: 30 Tab / Shift+Tab presses stayed in the card`);
    await page.$eval('.sheet-panel', (e) => { e.scrollTop = 0; });
    if (shotName) await shot(page, name, shotName);
    if (then) await then(p);
    if (close === 'esc') await page.keyboard.press('Escape'); else await click('#sheet-close');
    const after = await state(page);
    if (after.sheet || !(await page.isHidden('#sheet'))) failures.push(`[${name}] ${label}: the card did not close (${close === 'esc' ? 'Esc' : 'Close button'})`);
    delete after.sheet;
    after.battle.sound = JSON.parse(before).battle.sound; // sounds load in their own time
    const settled = (x) => x.replace(/"portraits":\d+/, ''); // pictures still downloading are not the game changing
    if (settled(JSON.stringify(after)) !== settled(before)) failures.push(`[${name}] ${label}: opening and closing the card changed the game (before ${before}, after ${JSON.stringify(after)})`);
  }

  await advance(page, 100);
  await playYears(page, name, click, {
    seed: SEED, untilYear: 4, shots: false,
    // During a reveal beat a tap on the name plate must not open the card (it would show the gift or
    // class before the reveal plays); it skips the beat like any other tap.
    onBeat: async (pg, st) => {
      if (!once(`beat-${st.card.type}`)) return false;
      await advance(pg, 300);
      const was = await pg.$eval('.card', (c) => c.dataset.beat);
      await click(`.card .plate[data-person="${st.card.subject}"]`);
      await advance(pg, 50);
      const now = await state(pg);
      const beat = await pg.$eval('.card', (c) => c.dataset.beat);
      if (now.sheet || !(await pg.isHidden('#sheet'))) failures.push(`[${name}] ${st.card.title}: tapping the name plate during the reveal beat opened the card`);
      else if (was !== 'wait' || !['deal', 'done'].includes(beat)) failures.push(`[${name}] ${st.card.title}: a tap on the name plate during the beat did not skip it (${was} -> ${beat})`);
      else summaries.push(`[${name}] ${st.card.title}: a tap on the name plate during the reveal beat did not open the card and skipped the beat (${was} -> ${beat})`);
      return true;
    },
    onScreen: async (pg, a, st, ns) => {
      if (a.view === 'card' && st.card.subject && once('subject')) {
        await look(ns, `.card .plate[data-person="${st.card.subject}"]`, st.card.subject, `${st.card.title} card's name plate`, 'cc-0-card-subject');
        const opt = ns.pending.options.map((o) => o.recruit ?? (o.fighter ? found(ns, o.fighter) : o.parent ? found(ns, o.parent) : null)).find(Boolean);
        if (opt) await look(ns, `.option + .who-info[data-person="${opt.id}"]`, opt.id, `${st.card.title} option's "i"`, null, { close: 'esc' });
      }
      if (a.view === 'lineup' && once('lineup')) {
        const f = ns.people.find((x) => x.role === 'fighter' && !x.partner);
        await look(ns, `.roster .who-info[data-person="${f.id}"]`, f.id, 'lineup row (a fighter)', 'cc-2-fighter', { close: 'esc' });
        // A married parent: partner and children listed and tappable; a child opens from there; then the family view.
        const par = ns.people.find((x) => x.role === 'fighter' && x.married && ns.people.some((k) => k.parents.includes(x.id) && k.role === 'child'));
        if (!par) failures.push(`[${name}] no married fighter with children at year 3 (pick another seed)`);
        else await look(ns, `.roster .who-info[data-person="${par.id}"]`, par.id, 'lineup row (a married parent)', 'cc-3-married-parent', {
          then: async (p) => {
            await page.$eval('#sheet .cs-family', (e) => e.scrollIntoView({ block: 'center' }));
            await shot(page, name, 'cc-3-married-parent-family');
            const fam = await page.$$eval('#sheet .cs-family .who', (bs) => bs.map((b) => b.dataset.person));
            const kids = ns.people.filter((k) => k.parents.includes(p.id));
            const missing = [p.partner, ...kids.map((k) => k.id)].filter((id) => !fam.includes(id));
            if (missing.length) failures.push(`[${name}] ${p.name}'s card does not list ${missing.map((id) => found(ns, id).name).join(', ')} (partner and children)`);
            else summaries.push(`[${name}] ${p.name}'s card lists partner ${found(ns, p.partner).name} (married) and children ${kids.map((k) => k.name).join(', ')}, each tappable`);
            const kid = [...kids].filter((k) => k.role === 'child').sort((x, y) => shownStats(DYNASTY, x).length - shownStats(DYNASTY, y).length)[0];
            await click(`#sheet .cs-family .who[data-person="${kid.id}"]`);
            await verify(ns, kid.id, `child opened from ${p.name}'s card`);
            await shot(page, name, 'cc-4-child-from-parent');
            await click('#sheet-family');
            await settle(page);
            const fv = await page.evaluate(() => ({ kind: window.__game.state().sheet?.kind, couples: [...document.querySelectorAll('#sheet .fam-couple')].map((c) => ({ parents: [...c.querySelectorAll('.fam-parents .who')].map((b) => b.dataset.person), kids: [...c.querySelectorAll('.fam-kids .who')].map((b) => b.dataset.person), status: c.dataset.status })), houses: document.querySelectorAll('#sheet .fam-house').length, spill: [...document.querySelectorAll('#sheet *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && e.offsetParent !== null && !e.closest('.v-fig, .v-astro') && (r.left < -1 || r.right > innerWidth + 1); }).length, small: [...document.querySelectorAll('#sheet button')].filter((b) => b.offsetParent !== null && b.getBoundingClientRect().height < 40).length }));
            await shot(page, name, 'cc-5-family');
            await page.screenshot({ path: join(OUT, `${name}-cc-5-family-full.png`), fullPage: false });
            await page.$eval('#sheet .fam-houses', (e) => e.scrollIntoView({ block: 'start' }));
            await shot(page, name, 'cc-5-family-lines');
            const before = failures.length;
            if (fv.kind !== 'family') failures.push(`[${name}] the Family button did not open the family view`);
            for (const pr of ns.pairs.filter((x) => x.status === 'married')) {
              const c = fv.couples.find((x) => x.parents.includes(pr.a) && x.parents.includes(pr.b));
              const kidsOf = ns.people.filter((k) => k.parents.includes(pr.a) && k.parents.includes(pr.b)).map((k) => k.id).sort();
              if (!c || c.status !== 'married' || JSON.stringify([...c.kids].sort()) !== JSON.stringify(kidsOf)) failures.push(`[${name}] family view: the married couple ${found(ns, pr.a).name} and ${found(ns, pr.b).name} is missing or lists the wrong children (${JSON.stringify(c)})`);
            }
            if (fv.houses < 1) failures.push(`[${name}] family view shows no family lines`);
            if (fv.spill || fv.small) failures.push(`[${name}] family view: ${fv.spill} parts spill off, ${fv.small} buttons under 40px`);
            if (failures.length === before) summaries.push(`[${name}] family view: ${fv.couples.length} couples (${fv.couples.map((c) => `${c.parents.map((id) => found(ns, id).name).join(' & ')} ${c.status}, ${c.kids.length} children`).join('; ')}), ${fv.houses} family lines`);
            const anyone = fv.couples[0].kids[0];
            await click(`#sheet .fam-couple .who[data-person="${anyone}"]`);
            await verify(ns, anyone, 'someone opened from the family view');
            await click('#sheet-back');
            if ((await state(page)).sheet?.kind !== 'family') failures.push(`[${name}] Back did not return to the family view`);
          },
        });
        // The next-up board: the youngest child with stats still hidden.
        await click('#nextup-toggle');
        const kid = ns.people.filter((k) => k.role === 'child' && shownStats(DYNASTY, k).length < C.STATS.length).sort((x, y) => shownStats(DYNASTY, y).length - shownStats(DYNASTY, x).length)[0];
        if (!kid) failures.push(`[${name}] no child with hidden stats at year 3 (pick another seed)`);
        else await look(ns, `#nextup .nu-who[data-person="${kid.id}"]`, kid.id, 'next-up board (a child with stats still hidden)', 'cc-1-child-hidden');
        await click('#nextup-toggle');
        // The year bar's Family button.
        await click('#family-open');
        if ((await state(page)).sheet?.kind !== 'family') failures.push(`[${name}] the year bar's Family button did not open the family view`);
        await click('#sheet-close');
        await layoutCheck(page, name, 'lineup with the info buttons');
      }
      if (a.view === 'report' && once('report')) {
        const id = await page.$eval('.rep-fighter[data-person]', (b) => b.dataset.person);
        await look(ns, `.rep-fighter[data-person="${id}"]`, id, 'battle report row', 'cc-6-report-row');
      }
    },
  });
  for (const k of ['subject', 'lineup', 'report', 'beat-comingofage']) if (!done.has(k)) failures.push(`[${name}] the character card was never opened from the ${k} (pick another seed)`);
  summaries.push(`[${name}] character cards: ${opened} opened from the card, an option, the lineup, the next-up board, the family view and the battle report; the year played on and matched Node`);
}

// The gift wakes (?mode=sample starts on it, the beat running): a tap on the name plate during the
// reveal must not open the character card (it would show the gift early); it skips the beat instead.
async function giftBeatTap(page, name, click) {
  await settle(page);
  await advance(page, 300);
  const st = await state(page);
  const was = await page.$eval('.card', (c) => c.dataset.beat);
  await click(`.card .plate[data-person="${st.card.subject}"]`);
  await advance(page, 50);
  const beat = await page.$eval('.card', (c) => c.dataset.beat);
  if ((await state(page)).sheet || !(await page.isHidden('#sheet'))) failures.push(`[${name}] The gift wakes: tapping the name plate during the reveal beat opened the card`);
  else if (st.card.type !== 'giftwakes' || was !== 'wait' || !['deal', 'done'].includes(beat)) failures.push(`[${name}] The gift wakes: a tap on the name plate during the beat did not skip it (${st.card.type}, ${was} -> ${beat})`);
  else summaries.push(`[${name}] The gift wakes: a tap on the name plate during the reveal beat did not open the card and skipped the beat (${was} -> ${beat})`);
  await advance(page, 3000);
  await click(`.card .plate[data-person="${st.card.subject}"]`);
  if ((await state(page)).sheet?.id !== st.card.subject) failures.push(`[${name}] The gift wakes: after the beat the name plate did not open the card`);
  await shot(page, name, 'cc-7-gift-wakes-after-beat-card');
  await click('#sheet-close');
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
const T8 = { lengths: [], failures, summaries, state, advance, shot, settle, layoutCheck, OUT };
if (!ONLY || 'load'.includes(ONLY)) await loadTime(browser, base, T8);
// Three walks at once, each on its own page: the eight-year era on a laptop, the same on a phone, and the 20-year version on both.
const era = async (name, [opts, input]) => {
  await run(`${name}-save`, opts, (page) => resume8(page, `${name}-save`, input(page), { ...T8 }), '&seed=5&savetest');
  await run(`${name}-era8`, opts, (page) => era8(page, `${name}-era8`, input(page), name === 'phone' ? WINS : LOSES, { ...T8 }), `&seed=${name === 'phone' ? WINS : LOSES}`);
};
const old = async () => {
  for (const [name, [opts, input]] of Object.entries(DEVICES)) {
    await run(name, opts, (page) => walk(page, name, input(page)));
    await run(`${name}-tune`, opts, (page) => tuned(page, `${name}-tune`), `&mode=sample&tune=${TUNE}`);
    await run(`${name}-apart`, opts, (page) => apartPair(page, `${name}-apart`, input(page)), '&seed=21&mode=dynasty&year=5');
    await run(`${name}-character`, opts, (page) => characterCards(page, `${name}-character`, input(page)), '&mode=dynasty&year=3');
    await run(`${name}-character-beat`, opts, (page) => giftBeatTap(page, `${name}-character-beat`, input(page)), '&mode=sample');
  }
};
await Promise.all([...Object.entries(DEVICES).map(([name, d]) => era(name, d)), old()]);
await run('laptop-feedback', { ...DEVICES.laptop[0], permissions: ['clipboard-read', 'clipboard-write'] }, (page) => feedbackFlow(page, 'laptop-feedback', DEVICES.laptop[1](page), true), '&mode=sample&feedbacktest');
// the feedback window is on the page but shut: the keys must still work (they did not until 2026-12-23)
await run('laptop-keys', DEVICES.laptop[0], async (page) => {
  const muted = () => page.evaluate(() => localStorage.getItem('rsc-muted')), was = await muted();
  await page.keyboard.press('m'); const once = await muted(); await page.keyboard.press('m'); const twice = await muted();
  if (once !== '1' || twice !== '0') failures.push(`[laptop-keys] M does not switch the sound off and on (${was}, ${once}, ${twice})`); else summaries.push('[laptop-keys] M switches the sound off and on with the feedback window on the page');
}, '&mode=era&feedbacktest');
await run('phone-feedback', { ...DEVICES.phone[0], permissions: ['clipboard-read', 'clipboard-write'] }, (page) => feedbackFlow(page, 'phone-feedback', DEVICES.phone[1](page), false), '&mode=sample&feedbacktest');
await run('laptop-debug', DEVICES.laptop[0], (page) => debugOverlay(page, 'laptop-debug'), '&debug');

if (T8.lengths.length) summaries.push(`[era8] fights watched (actions, reactions, seconds at 1x): ${T8.lengths.map((x) => x.join('/')).join(' ')}`);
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
