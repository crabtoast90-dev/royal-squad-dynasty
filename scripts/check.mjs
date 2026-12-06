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
import { playEra, eraDigest, newEra, choose } from '../src/dynasty/sim.js';
import { battleWords } from '../src/dynasty/battle.js';
import { BOTS } from '../src/dynasty/bots.js';
import { sampleEra } from '../src/dynasty/sample.js';
import { portraitFile } from '../src/view/portrait.js';
import { applyTune } from '../src/tune.js';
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
  url.search = `?test&seed=${SEED}${extra}`;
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
      firstTop: Math.round(document.querySelector('.option').getBoundingClientRect().top), height: innerHeight,
    };
  });
  if (look.spill.length) failures.push(`[${name}] parts of the card spill off the screen: ${look.spill.join(', ')}`);
  if (!look.giltOk) failures.push(`[${name}] the gilt frame image did not load`);
  if (look.tiny) failures.push(`[${name}] ${look.tiny} card texts are under 13px`);
  if (look.portraitW < 130) failures.push(`[${name}] portrait only ${look.portraitW}px wide`);
  if (!look.flag) failures.push(`[${name}] no "Stand-in portrait" flag on screen`);
  if (look.firstTop > look.height - 24) failures.push(`[${name}] the first option starts below the first screen (${look.firstTop}px of ${look.height})`);
  summaries.push(`[${name}] framed-portrait card: portrait ${look.portraitW}px, first option starts at ${look.firstTop}px of ${look.height}, gilt frame loaded, nothing spills`);
}

async function walk(page, name, click) {
  await advance(page, 100);
  let s = await state(page);
  if (s.screen !== 'start') failures.push(`[${name}] expected the start screen, got ${s.screen}`);
  if (!(await page.isEnabled('.mode[data-mode="sample"]'))) failures.push(`[${name}] mode button not enabled after loading`);
  await page.evaluate(() => document.fonts.ready);
  await shot(page, name, '0-start');
  await page.keyboard.press('n');
  await advance(page, 50);
  if ((await page.locator('#fb-button, #fb-window').count()) || (await state(page)).paused) failures.push(`[${name}] feedback is not off in ?test (button or N key reacted)`);
  await click('.mode[data-mode="sample"]');
  await advance(page, 200);
  await page.evaluate(() => document.fonts.ready);
  await checkSample(page, name, DYNASTY);
  await shot(page, name, '1-sample-card');
  await page.screenshot({ path: join(OUT, `${name}-1-sample-card-full.png`), fullPage: true });
  summaries.push(`## ${name} sample\n${await page.evaluate(() => window.__game.stateText())}`);
  const first = (await state(page)).card.options[0];
  await click('.option[data-i="0"]');
  await page.waitForTimeout(400); // let the pick's glow transition settle for the screenshot
  s = await state(page);
  if (s.picked !== first || !(await page.isVisible('#picked'))) failures.push(`[${name}] picking an option did not register (${s.picked})`);
  await shot(page, name, '2-picked');
  await click('#again');
  if ((await state(page)).picked) failures.push(`[${name}] Show it again did not reset the card`);
  await click('#back');
  await advance(page, 100);
  if ((await state(page)).screen !== 'start') failures.push(`[${name}] back did not return to the start screen`);
}

// ?mode skips the start screen; ?tune changes numbers by name (Node applies the same string).
async function tuned(page, name) {
  await advance(page, 100);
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
