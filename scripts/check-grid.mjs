// npm run check:grid: the grid fight's own check (npm run check runs it after the live game's). Builds, opens grid.html on a laptop and a phone,
// plays all three boards through with real clicks and taps, in step with Node, and saves screenshots. -- --url=<live> checks the deployed page.
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { GRID, mission } from '../src/grid/data.js';
import { fighter, newFight, act, enemyTurn, alive, digest, aims, moves, threat, plan, readBoard, inReach, byId, clone, sideOf, blow, missionFight, twice, lesson } from '../src/grid/sim.js';
import { planner, greedy } from '../src/grid/bots.js';
import { playBoard, playMission, SQUAD } from '../src/grid/measure.js';

const URL_ARG = process.argv.find((a) => a.startsWith('--url='))?.slice(6), ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7), OUT = 'check-output/grid';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const failures = [], notes = [], bad = (t) => failures.push(t);

// ---- the rules, in Node
if (!ONLY || ONLY === 'rules') {
  for (const l of readFileSync('src/grid/grid.css', 'utf8').split('\n')) if (/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(l)) bad(`src/grid/grid.css holds a color of its own: ${l.slice(0, 80)}`);
  for (const b of GRID.boards) {
    const B = readBoard(GRID, b); if (B.foes.length < 5 || B.foes.length > 6) bad(`${b.id}: ${B.foes.length} enemies`); if (B.starts.length < 8) bad(`${b.id}: ${B.starts.length} starting squares`);
    const x = playBoard(GRID, b, 'planner', 3), y = playBoard(GRID, b, 'planner', 3); if (digest(x.f) !== digest(y.f)) bad(`${b.id}: the same fight twice came out differently`);
  }
  let hits = 0, turns = 0; // no cheating: every enemy hit is one the reach button showed, and one its own plan named
  for (let seed = 1; seed <= 12; seed++) for (const b of GRID.boards) {
    const mine = b.squad.map((c, i) => fighter(GRID, c, { x: 1, y: 2 + i })), f = newFight(GRID, { board: b, mine, seed });
    while (!f.over) {
      act(GRID, f, planner(GRID, f, { look: 0 })); if (f.over || alive(f, 0).some((u) => !u.done)) continue;
      const shown = threat(GRID, f), first = alive(f, 1).filter((u) => !u.stun).map((u) => [u.id, plan(GRID, clone(f), u)]), was = new Map(f.units.map((u) => [u.id, `${u.x},${u.y}`])), ev = enemyTurn(GRID, f); turns++;
      const gone = new Set(ev.flatMap((e) => (e.hits ?? []).filter((h) => h.down).map((h) => h.to)));
      for (const e of ev) if (e.t === 'hit' && e.hits.length) { hits++; if (!gone.size && !shown.get(was.get(e.hits[0].to))?.length) bad(`${b.id} seed ${seed}: ${e.u} hit a square the reach button did not show`); }
      if (first.some(([, p]) => !p)) bad(`${b.id}: an enemy without a plan`);
      for (const u of f.units.filter((q) => q.alive)) if (f.walls[u.y][u.x] || f.units.some((o) => o !== u && o.alive && o.x === u.x && o.y === u.y)) bad(`${b.id}: ${u.id} stands where it cannot`);
    }
  }
  const t = { x: 5, y: 5, f: 0 }; if (sideOf({ x: 6, y: 5 }, t) !== 'front' || sideOf({ x: 4, y: 5 }, t) !== 'behind' || sideOf({ x: 5, y: 4 }, t) !== 'side') bad('front, side and behind are mixed up');
  // experience: the further above an enemy, the less it teaches; speed: enough of it strikes twice
  { const f = { lv: 3 }, foe = { side: 1, lv: 3, hp: 1, max: 1 }, at = (lv) => lesson(GRID, { side: 0, lv, exp: 0 }, foe, true); const got = [1, 3, 5, 7, 9].map(at); if (!got.every((n, i) => !i || n < got[i - 1]) || !(got[3] <= got[1] / 3)) bad(`experience for a kill does not fall off by level: ${got}`); if (at(3) && lesson(GRID, { side: 0, lv: 3, exp: 0 }, { ...foe, sent: true }, true)) bad('a camp fighter teaches something'); if (!twice(GRID, { speed: 13 }, { speed: 8 }) || twice(GRID, { speed: 12 }, { speed: 8 })) bad('striking twice is not 5 more Speed'); notes.push(`[rules] experience for beating a level 3 enemy at level 1, 3, 5, 7, 9: ${got.join(', ')}`); void f; }
  for (const id of Object.keys(GRID.missions)) { const x = playMission(GRID, id, 'pack', 'greedy', 3), y = playMission(GRID, id, 'pack', 'greedy', 3); if (digest(x.f) !== digest(y.f)) bad(`${id}: the same mission twice came out differently`); }
  const s = { ...fighter(GRID, 'warrior'), plate: true, f: 0, x: 5, y: 5, armor: 0 }, k = fighter(GRID, 'warrior'); if (!(blow(GRID, k, { x: 6, y: 5 }, s).amount * 2 < blow(GRID, k, { x: 5, y: 4 }, s).amount)) bad('a Shield is no weaker from the side');
  notes.push(`[rules] ${turns} enemy turns, ${hits} enemy hits: each on a square the reach button had shown; the same fight twice is the same fight`);
}

// ---- the page
let server = null, base = URL_ARG; if (!base) { await build({ logLevel: 'error' }); server = await preview({ preview: { port: 4207, strictPort: false }, logLevel: 'error' }); base = server.resolvedUrls.local[0]; }
const browser = await chromium.launch({ executablePath: existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
const DEVICES = { laptop: { viewport: { width: 1280, height: 720 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, sideways: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } };
async function visit(dev, query, fn, name = dev) {
  const ctx = await browser.newContext(DEVICES[dev]), page = await ctx.newPage(), touch = !!DEVICES[dev].hasTouch;
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) bad(`[${name}] console: ${m.text()}`); }); page.on('pageerror', (e) => bad(`[${name}] ${e.message}`)); page.on('requestfailed', (r) => bad(`[${name}] failed: ${r.url()}`)); page.on('response', (r) => { if (r.status() >= 400) bad(`[${name}] ${r.status()}: ${r.url()}`); });
  const t0 = Date.now(); await page.goto(new URL(`grid.html?${query}`, base).href); await page.waitForFunction(() => window.__grid?.ready, null, { timeout: 20000 }); const opened = Date.now() - t0;
  const P = {
    page, name, opened, state: () => page.evaluate(() => __grid.state()), advance: (ms) => page.evaluate((n) => __grid.advance(n), ms), shot: (n) => page.screenshot({ path: `${OUT}/${name}-${n}.png` }),
    press: (sel) => (touch ? page.tap(sel) : page.click(sel)), async square([x, y]) { const [a, b] = await page.evaluate(([p, q]) => __grid.at(p, q), [x, y]); if (touch) await page.touchscreen.tap(a, b); else await page.mouse.click(a, b); },
    async settle() { return page.evaluate(() => { let t = 0; while (__grid.busy() && t < 120000) { __grid.advance(16); t += 16; } return t; }); },
    async layout(where) {
      const wrong = await page.evaluate(() => { const out = [], W = innerWidth, H = innerHeight; for (const e of document.querySelectorAll('button')) { const r = e.getBoundingClientRect(); if (!r.width || e.closest('[hidden]')) continue; if (r.height < 40) out.push(`button ${e.textContent.trim().slice(0, 20)} is ${Math.round(r.height)}px tall`); if (r.right > W + 1 || r.left < -1) out.push(`button ${e.textContent.trim().slice(0, 20)} is off the side`); } const c = document.querySelector('.g-mid').getBoundingClientRect(); if (c.width && (c.right > W + 1 || c.bottom > H + 1 || c.top < 0)) out.push('the board does not fit'); if (document.documentElement.scrollWidth > W + 1) out.push('the page scrolls sideways'); for (const b of document.querySelectorAll('.g-acts button')) { const r = b.getBoundingClientRect(); if (r.width && r.bottom > H + 1) out.push(`${b.textContent} is below the screen`); } return out; });
      for (const w of wrong) bad(`[${name}] ${where}: ${w}`);
    },
  };
  await fn(P); await ctx.close();
}
// One whole fight by hand: the planner says what to do, the clicks do it, and Node plays the same orders beside it.
async function playThrough(P, id) {
  const small = GRID.boards.find((x) => x.id === id), { page } = P; await P.press(small ? `.g-pick[data-b=${id}]` : `.g-pick[data-m=${id}]`); const b = await page.evaluate(() => __grid.board()), squad = small ? b.squad : SQUAD; await P.advance(400); await P.shot(`${id}-1-place`); await P.layout(`${id} placing`);
  // swap someone from the bench in and out again, by hand
  const all = (await P.state()).setup.spots, bench = small ? 4 : b.bring; let s = await P.state(); if (bench < squad.length) { await P.press(`.g-chip >> nth=${bench}`); await P.square(all[0]); s = await P.state(); if (s.setup.spots[bench]?.join() !== all[0].join() || s.setup.spots[0]) bad(`[${P.name}] ${id}: the bench swap did not work (${JSON.stringify(s.setup.spots)})`); await P.press('.g-chip >> nth=0'); await P.square(all[0]); }
  s = await P.state(); if (JSON.stringify(s.setup.spots) !== JSON.stringify(all)) bad(`[${P.name}] ${id}: swapping back did not work`);
  const plan0 = small ? { board: b } : missionFight(GRID, b, 3), mine = squad.flatMap((c, i) => (all[i] ? [fighter(GRID, c, { ...(small ? {} : { lv: 3 }), x: all[i][0], y: all[i][1], ref: undefined })] : [])), f = newFight(GRID, { ...plan0, mine, seed: 1 });
  await P.press('[data-do=fight]'); let played = await P.settle(), orders = 0, used = 0; const same = async (when) => { const got = (await P.state()).digest; if (got !== digest(f)) { bad(`[${P.name}] ${id}: the page and Node differ after ${when}`); return false; } return true; };
  if (!await same('placing')) return;
  await P.press('.g-reach'); await P.advance(32); await P.shot(`${id}-2-reach`); await P.press('.g-reach'); const e0 = alive(f, 1)[0]; await P.square([e0.x, e0.y]); await P.advance(32); await P.shot(`${id}-3-enemy`); if (!/Answer/.test(await page.textContent('.g-info'))) bad(`[${P.name}] ${id}: tapping an enemy says nothing about it`); await P.square([e0.x, e0.y]);
  while (!f.over && orders < 200) {
    const o = small ? planner(GRID, f, { look: 4 }) : greedy(GRID, f), u = byId(f, o.id), was = f.turn, tag = `${id} order ${orders + 1}`; await P.square([u.x, u.y]); s = await P.state(); if (s.sel !== o.id) { bad(`[${P.name}] ${tag}: tapping ${o.id} did not pick them (${s.sel})`); return; }
    await P.square(o.to); await P.advance(500); if (orders === 1) { await P.shot(`${id}-4-move`); await P.layout(`${id} moving`); }
    if (o.do === 'attack') { await P.square(o.at); if (orders % 2) await P.square(o.at); else { if (orders < 14) await P.layout(`${id} attack`); await P.press('[data-do=go]'); } }
    else if (o.do === 'ability') { used++; await P.press('[data-do=ability]'); s = await P.state(); const k = aims(GRID, f, u, { x: o.to[0], y: o.to[1] }).find((a) => a.at.join() === o.at.join()); if (s.aim?.join() !== o.at.join()) await P.square(k.at); s = await P.state(); if (s.aim?.join() !== o.at.join()) { bad(`[${P.name}] ${tag}: could not aim ${u.ability} at ${o.at} (${s.aim}, ${s.message})`); return; } await P.advance(32); if (used <= 4) await P.shot(`${id}-5-${u.ability}`); if (used <= 2) await P.layout(`${id} ability`); await P.press('[data-do=go]'); }
    else await P.press('[data-do=wait]');
    act(GRID, f, o); if (!f.over && !alive(f, 0).some((x) => !x.done)) enemyTurn(GRID, f); orders++; if (used === 1 && o.do === 'ability') { await P.advance(640); await P.shot(`${id}-6-blow`); }
    if (f.turn !== was && was === 2) { let n = 0; while (n < 3 && (await P.state()).busy) { await P.advance(1300); await P.shot(`${id}-7-enemy-turn-${++n}`); } }
    played += await P.settle(); if (!await same(tag)) return;
  }
  await P.advance(600); await P.shot(`${id}-8-end`); await P.layout(`${id} end`); if (!await page.isVisible('#end h1')) bad(`[${P.name}] ${id}: no result at the end`); notes.push(`[${P.name}] ${id}: ${f.over} in ${f.turn} turns, ${orders} orders by hand (${used} abilities), in step with Node all the way; ${Math.round(played / 1000)} s of it is watching at 1×`);
  await P.press('#end [data-k=menu]'); if (!(await P.state()).menu) bad(`[${P.name}] ${id}: no way back to the boards`);
}
const PARTS = [['', 'laptop', GRID.boards.map((b) => b.id)], ['', 'phone', GRID.boards.map((b) => b.id)], ['missions', 'laptop', Object.keys(GRID.missions)], ['missions', 'phone', Object.keys(GRID.missions)]];
await Promise.all(PARTS.map(async ([what, dev, ids]) => { if (!ONLY || ONLY === dev || ONLY === what) await visit(dev, 'test&seed=1', async (P) => { if (P.opened > 5000) bad(`[${dev}] opened in ${P.opened} ms`); notes.push(`[${dev}] ready to play in ${(P.opened / 1000).toFixed(1)} s`); if (!what) await P.shot('menu'); await P.layout('menu'); for (const id of ids) await playThrough(P, id); }); }));
if (!ONLY || ONLY === 'sideways') await visit('sideways', 'test&seed=1&board=gate', async (P) => { await P.press('[data-do=fight]'); await P.settle(); await P.square([1, 2]); await P.advance(50); await P.layout('sideways'); await P.shot('gate'); });
// giving up every turn loses, and the page says so; the keys work; notes can be left
if (!ONLY || ONLY === 'lose') await visit('laptop', 'test&seed=1&board=gate&feedbacktest', async (P) => {
  await P.press('[data-do=fight]'); await P.settle(); await P.page.keyboard.press('Tab'); if (!(await P.state()).sel) bad('[lose] Tab does not pick a fighter'); await P.page.keyboard.press('Escape'); if ((await P.state()).sel) bad('[lose] Esc does not cancel'); await P.page.keyboard.press('r'); if (!(await P.state()).reach) bad('[lose] R does not show the enemy reach'); await P.page.keyboard.press('r');
  await P.press('#fb-button'); if (!await P.page.isVisible('#fb-window')) bad('[lose] no feedback window'); await P.page.keyboard.press('Escape');
  for (let i = 0; i < 25 && !(await P.state()).over; i++) { await P.press('[data-do=end]'); await P.settle(); } await P.advance(500); if ((await P.state()).over !== 'lost' || !/Lost/.test(await P.page.textContent('#end'))) bad('[lose] ending every turn does not lose'); await P.shot('end'); await P.press('#end [data-k=again]'); if (!(await P.state()).setup) bad('[lose] Try again does not start again'); notes.push('[lose] ending every turn loses, says so and offers another try; Tab, Esc and R work; a note can be left');
}, 'lose');
// a turn with the keyboard alone: space picks someone, opens their menu and does what is lit; arrows move the light; Esc steps back
if (!ONLY || ONLY === 'keys') await visit('laptop', 'test&seed=1&board=gate', async (P) => {
  await P.press('[data-do=fight]'); await P.settle(); const key = (k) => P.page.keyboard.press(k), lit = () => P.page.evaluate(() => document.querySelector('.g-pop:not([hidden]) .cur')?.dataset.do ?? null);
  await key('Space'); const first = (await P.state()).sel; if (!first || await lit()) bad('[keys] space does not pick a fighter'); await key('Space'); if (!await lit()) bad('[keys] space does not open the menu'); await key('Escape'); if ((await P.state()).sel) bad('[keys] Esc does not step back');
  await key('Space'); await key('Space'); for (let i = 0; i < 4 && await lit() !== 'wait'; i++) await key('ArrowDown'); await key('Space'); await P.settle(); if (!P.page || (await P.page.evaluate(() => __grid.fight().units.find((u) => u.id === 'p1').done)) !== true) bad('[keys] space does not do what is lit');
  const [u, t] = await P.page.evaluate(() => { const f = __grid.fight(); return [f.units.find((x) => !x.side && !x.done).id, f.units.find((x) => x.side)]; }); notes.push(`[keys] a fighter picked, opened and sent off with space and arrows alone (${first}; next ${u})`);
}, 'keys');
if (!ONLY || ONLY === 'speed') await visit('laptop', 'board=gate&seed=1', async (P) => { // real time: how smooth it runs
  await P.page.click('[data-do=fight]'); const gaps = await P.page.evaluate(() => new Promise((ok) => { const l = []; let t = performance.now(); const go = (n) => { l.push(n - t); t = n; if (l.length < 90) requestAnimationFrame(go); else ok(l.slice(5)); }; requestAnimationFrame(go); })); const worst = Math.max(...gaps); notes.push(`[speed] real clock: worst gap between pictures ${Math.round(worst)} ms`); if (worst > 1000) bad(`[speed] the page froze for ${Math.round(worst)} ms`);
}, 'speed');
await browser.close(); await server?.close();
const text = [`# Grid check ${failures.length ? 'FAILED' : 'passed'}${ONLY ? ` (only ${ONLY})` : ''}`, `target: ${base}`, '', ...notes, '', '## failures', ...(failures.length ? failures : ['none'])].join('\n'); writeFileSync(`${OUT}/summary.txt`, `${text}\n`); console.log(text); process.exit(failures.length ? 1 : 0);
