// npm run check:era: the grid era's own check (npm run check runs it last). One whole era played with real clicks on a laptop, in step with Node,
// its first two years on a phone with taps, and a fight picked up again after the page was closed. -- --url=<live> checks the deployed page.
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { ERA, YEAR_BOARD as G, begin, pickFour, playOut } from '../src/grid/year/rules.js';
import { eraDigest, newEra, choose, advance, playEra } from '../src/dynasty/sim.js';
import { sensibleBot } from '../src/dynasty/bots.js';
import { readBoard, act, enemyTurn, alive, byId, aims, digest, newFight, fighter, moves } from '../src/grid/sim.js';
import { mission } from '../src/grid/data.js';

const URL_ARG = process.argv.find((a) => a.startsWith('--url='))?.slice(6), ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7), OUT = 'check-output/era';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const failures = [], notes = [], bad = (t) => failures.push(t), DATA = { ...ERA, player: 'greedy' };

if (!ONLY || ONLY === 'rules') {
  for (const f of ['src/grid/year/year.css']) for (const l of readFileSync(f, 'utf8').split('\n')) if (/#[0-9a-f]{3,8}\b|rgba?\(/i.test(l)) bad(`${f} holds a color of its own`);
  for (const [id, M] of Object.entries(G.missions)) for (const side of Object.keys(G.sides)) M.maps.forEach((_, n) => { for (const flip of [false, true]) { // every map can be read, is the size it should be, and every camp and captive can be walked to
    const b = mission(G, id, side, n, flip), B = readBoard(G, b), tag = `${id} map ${n + 1} against ${side}`; if (b.map.some((l) => l.length !== 15) || b.map.length !== 10) bad(`${tag}: not 15 by 10`); if (B.foes.length < 8 || B.foes.length > 14 || B.starts.length < b.bring + 4) bad(`${tag}: ${B.foes.length} enemies, ${B.starts.length} starting squares`);
    if (id === 'camps' && B.camps.length !== 3) bad(`${tag}: ${B.camps.length} camps`); if (id === 'rescue' && B.captives.length !== 2) bad(`${tag}: ${B.captives.length} captives`); if ((id === 'captain' || id === 'boss') && B.foes.filter((e) => G.foes[e.kind].captain).length !== 1) bad(`${tag}: no captain`); if (B.arrive.length < B.camps.length + 1) bad(`${tag}: too few squares to arrive on`);
    const f = newFight(G, { board: b, mine: [fighter(G, 'warrior', { x: B.starts[0][0], y: B.starts[0][1], move: 99 })], foes: [] }), can = moves(G, f, f.units[0]); for (const p of [...B.camps, ...B.captives, ...B.arrive, ...B.starts]) if (!can.has(p.join())) bad(`${tag}: nobody can walk to ${p}`); } });
  let least = 9, dead = 0, top = 0; const seen = new Set();
  for (let i = 1; i <= 6; i++) {
    const watch = (d, s) => { if (s.pending.type === 'lineup') least = Math.min(least, s.pending.available.length); return sensibleBot(d, s); }, a = playEra(DATA, i, watch), b = playEra(DATA, i, sensibleBot);
    if (eraDigest(a) !== eraDigest(b)) bad(`seed ${i}: the same era twice came out differently`); if (a.metrics.wins.length !== 4) bad(`seed ${i}: ${a.metrics.wins.length} fights`); dead += a.people.filter((p) => p.role === 'dead').length;
    for (const p of a.people) { for (const g of p.signs ?? []) { seen.add(g); if (!DATA.combat.signs[g]) bad(`${p.name} has ${g}, which is switched off`); } for (const g of p.gear ?? []) if (!DATA.combat.gear[g.id]) bad(`${p.name} carries ${g.id}, which is switched off`); if (p.react?.length || p.gifted?.length) bad(`${p.name} has a reaction or a gift action`); if (p.discipline && p.known.length !== 1) bad(`${p.name} knows ${p.known.length} abilities`); if (p.role === 'fighter' && !(p.lv >= 1 && p.lv <= 20 && p.exp >= 0 && p.exp < 100)) bad(`${p.name} is level ${p.lv} with ${p.exp} experience`); top = Math.max(top, p.lv ?? 0); }
  }
  if (top < 8) bad(`nobody got past level ${top}`); if (least < 4) bad(`only ${least} fighters to choose from in some year`); if (dead) bad(`${dead} people died`); notes.push(`[rules] 6 eras twice: the same each time; never fewer than ${least} to choose from; nobody died; the best reached level ${top}; ${seen.size} signatures seen`);
}

let server = null, base = URL_ARG;
if (!base) { await build({ logLevel: 'warn' }); server = await preview({ preview: { port: 4208, strictPort: false }, logLevel: 'warn' }); base = server.resolvedUrls.local[0]; }
const browser = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const DEV = { laptop: { viewport: { width: 1280, height: 720 } }, phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } };
async function open(name, query) {
  const ctx = await browser.newContext(DEV[name]), page = await ctx.newPage(), touch = !!DEV[name].hasTouch; page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => bad(`[${name}] error: ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error') bad(`[${name}] console: ${m.text()}`); }); page.on('response', (r) => { if (r.status() >= 400) bad(`[${name}] HTTP ${r.status()} ${r.url()}`); });
  const t0 = Date.now(), load = async (q = query) => { await page.goto(`${base}grid-era.html?${q}`); await page.waitForFunction(() => window.__era?.ready); }; await load(); const ms = Date.now() - t0; if (ms > 5000) bad(`[${name}] took ${ms} ms to open`); notes.push(`[${name}] ready to play in ${(ms / 1000).toFixed(1)} s`);
  const P = { name, page, load, ctx, press: (q) => (touch ? page.locator(q).first().tap() : page.locator(q).first().click()), state: () => page.evaluate(() => window.__era.state()), advance: (n) => page.evaluate((x) => window.__era.advance(x), n),
    async square([x, y]) { const [a, b] = await page.evaluate(([p, q]) => window.__era.at(p, q), [x, y]); await (touch ? page.touchscreen.tap(a, b) : page.mouse.click(a, b)); },
    async shot(n, wait = 0) { if (wait) await page.waitForTimeout(wait); await page.screenshot({ path: `${OUT}/${name}-${n}.png`, scale: 'css' }); },
    settle: () => page.evaluate(() => { for (let i = 0; i < 400 && window.__era.field.game.busy; i++) window.__era.advance(200); }),
    async layout(tag) { const l = await page.evaluate(() => { const o = [], w = innerWidth, h = innerHeight; if (document.documentElement.scrollWidth > w + 1) o.push(`the page scrolls sideways to ${document.documentElement.scrollWidth}`);
      for (const b of document.querySelectorAll('button')) { if (!b.checkVisibility?.({ checkVisibilityCSS: true, checkOpacity: true })) continue; const r = b.getBoundingClientRect(); if (r.width && (r.height < 39.5 || r.width < 39.5) && !b.matches('.act-more, .cs-lock')) o.push(`"${b.textContent.trim().slice(0, 24)}" is ${Math.round(r.width)}x${Math.round(r.height)}`); if (b.closest('#fight') && r.width && (r.left < -1 || r.right > w + 1 || r.bottom > h + 1 || r.top < -1)) o.push(`"${b.textContent.trim().slice(0, 24)}" runs off the screen`); } return o; }); for (const x of new Set(l)) bad(`[${name}] ${tag}: ${x}`); } };
  return P;
}

// A fight by hand, its orders worked out in Node. resume: close the page after that many orders and pick it up again.
async function fight(P, s, tag, { resume = 0, shots = false } = {}) {
  const plan = pickFour(DATA, s, s.lastFour ?? []), orders = playOut(begin(DATA, s, plan), 'greedy'), f = begin(DATA, s, plan); let left = null;
  await P.advance(200); let z = (await P.state()).field; if (z.setup.spots.filter(Boolean).length !== plan.length) bad(`${tag}: ${z.setup.spots.filter(Boolean).length} placed to begin with`);
  if (shots) { // swap two people round by hand and back, read an enemy, open someone's card from the board
    await P.shot(`y${s.year}-place`); await P.layout(`year ${s.year}, placing`); const [a, b] = z.setup.spots, bench = s.pending.available.length > plan.length;
    const swap = async (i, at) => { await P.press(`.g-chip >> nth=${i}`); await P.square(at); }; await swap(0, b); await swap(0, a); if (bench) { const k = plan.length; await swap(k, a); const m = (await P.state()).field; if (m.setup.spots[k]?.join() !== a.join() && !m.message) bad(`${tag}: someone from the bench could not take a place`); if (m.setup.spots[k]) await swap(0, a); }
    await P.press('.g-chip >> nth=1'); await P.shot(`y${s.year}-place-person`); await P.press('[data-do=card]'); if ((await P.state()).sheet?.kind !== 'person') bad(`${tag}: the card did not open from the board`); await P.shot(`y${s.year}-place-card`, 500); await P.press('#sheet-close'); await P.press('.g-chip >> nth=1');
    z = (await P.state()).field; if (z.setup.spots[0]?.join() !== a.join() || z.setup.spots[1]?.join() !== b.join()) bad(`${tag}: swapping back did not work`);
  }
  await P.press('[data-do=fight]'); let n = 0;
  for (const o of orders) {
    await P.settle(); if (resume && n === resume) { await P.load(); await P.press('#resume'); await P.settle(); await P.advance(200); notes.push(`[${P.name}] year ${s.year}: page closed after ${n} orders and picked up again`); }
    z = (await P.state()).field; if (z.digest !== digest(f)) { bad(`${tag}, order ${n + 1}: the page and Node disagree`); return null; }
    const u = byId(f, o.id); await P.square([u.x, u.y]); await P.square(o.to); await P.advance(450);
    if (o.do === 'attack') { await P.square(o.at); await P.press('[data-do=go]'); }
    else if (o.do === 'ability') { await P.press('[data-do=ability]'); const k = aims(G, f, u, { x: o.to[0], y: o.to[1] }).find((x) => x.at.join() === o.at.join()); if ((await P.state()).field.aim?.join() !== o.at.join()) await P.square(o.at); if ((await P.state()).field.aim?.join() !== k.at.join()) { bad(`${tag}, order ${n + 1}: could not aim at ${o.at}`); return null; } await P.press('[data-do=go]'); }
    else await P.press('[data-do=wait]');
    act(G, f, o); if (!f.over && !alive(f, 0).some((x) => !x.done)) enemyTurn(G, f); n++; if (shots && n === 3) { await P.advance(700); await P.shot(`y${s.year}-blow`); } left = f.over;
  }
  await P.settle(); await P.advance(300); plan[0].orders = orders; return { plan, n, won: left === 'won' };
}
async function play(name, seed, years, query) {
  const P = await open(name, `test&seed=${seed}${query}`), s = newEra(DATA, seed), seen = new Set(), won = []; await P.shot('0-start', 300); await P.layout('the start'); await P.press('#new'); let cards = 0, wrong = 0;
  for (let i = 0; i < 900 && !s.over && s.year <= years; i++) {
    let z = await P.state(); if (z.view === 'lineup') {
      const y = s.year, r = await fight(P, s, `[${name}] year ${y}`, { shots: y === 2 || y === 8, resume: y === 4 && query.includes('savetest') ? 5 : 0 }); if (!r) return; won.push(r.won); choose(DATA, s, r.plan, { hold: true }); z = await P.state(); if (z.view !== 'report') { bad(`[${name}] year ${y}: no page after the fight (${z.view})`); return; }
      if (z.report.win !== s.lastBattle.win) bad(`[${name}] year ${y}: the page says ${z.report.win}, Node ${s.lastBattle.win}`); await P.shot(`y${y}-after`, 700); await P.layout(`year ${y}, after`); await P.advance(1500); await P.press('#continue'); advance(DATA, s); if ((await P.state()).digest !== eraDigest(s)) { bad(`[${name}] after year ${y}: the page and Node disagree`); return; } continue;
    }
    const b = await P.page.evaluate(() => { const x = window.__era.bot(); return x.wait ? x : { view: x.view }; }); if (b.wait) { await P.advance(b.wait); continue; }
    if (z.view !== 'card') { bad(`[${name}] year ${s.year}: stuck on ${z.view}`); return; }
    if (z.card.title !== s.pending.title || z.digest !== eraDigest(s)) { bad(`[${name}] year ${s.year}: the page shows ${z.card.title}, Node ${s.pending.title}`); if (++wrong > 2) return; }
    const c = s.pending.type; if (!seen.has(c)) { seen.add(c); await P.advance(200); await P.shot(`card-${c}`, 700); await P.layout(`card ${c}`); const t = await P.page.evaluate(() => document.getElementById('card-root').innerText); const no = t.match(/\bReactions?\b|gift actions?|Regular Action|new action|squad screen|undefined|NaN/i); if (no) bad(`[${name}] ${c} speaks of "${no[0]}"`); }
    const k = sensibleBot(DATA, s); await P.press(`.option[data-i="${k}"]`); choose(DATA, s, k); cards++;
  }
  if (s.over) { const z = await P.state(); if (z.view !== 'over') bad(`[${name}] the era did not end on its last page (${z.view})`); await P.shot('over', 700); }
  notes.push(`[${name}] seed ${seed}: ${won.length} fights by hand (${won.map((w) => (w ? 'won' : 'lost')).join(', ')}), ${cards} cards of ${seen.size} kinds, in step with Node all the way`); await P.ctx.close();
}
// a fight saved under older numbers, whose orders cannot be played any more, starts over: the family is kept
async function stale() {
  const P = await open('laptop', 'test&seed=1&savetest&year=2'); await P.press('#new'); for (let i = 0; i < 80 && (await P.state()).view !== 'lineup'; i++) { const b = await P.page.evaluate(() => { const x = window.__era.bot(); return x.wait ?? null; }); if (b) await P.advance(b); else { const s = await P.page.evaluate(() => window.__era.state().card?.options.length); if (s) await P.press('.option[data-i="0"]'); else await P.advance(200); } }
  await P.advance(300); await P.press('[data-do=fight]'); await P.settle(); await P.press('[data-do=end]'); await P.settle(); const year = (await P.state()).year;
  const hit = await P.page.evaluate(() => { let n = 0; for (const k of Object.keys(localStorage)) { const t = localStorage.getItem(k); if (t.includes('{"do":"end"}')) { localStorage.setItem(k, t.replace('{"do":"end"}', '{"id":"p1","to":[14,9],"do":"wait"}')); n++; } } return n; }); if (!hit) bad('[stale] no saved orders to spoil');
  await P.load(); await P.press('#resume'); await P.settle(); const z = await P.state(); if (z.screen !== 'era' || z.year !== year || z.field?.turn !== 1) bad(`[stale] the family was lost or the fight did not start over (${z.screen}, year ${z.year}, turn ${z.field?.turn})`); else notes.push('[stale] a fight whose saved orders no longer fit starts over, and the family is kept'); await P.advance(200); await P.shot('stale'); await P.ctx.close();
}
const jobs = []; if (!ONLY || ONLY === 'stale') jobs.push(stale()); if (!ONLY || ONLY === 'laptop') jobs.push(play('laptop', 1, 8, '&savetest')); if (!ONLY || ONLY === 'phone') jobs.push(play('phone', 2, 2, '')); await Promise.all(jobs);
await browser.close(); await server?.close?.(); server?.httpServer?.close();
const text = [`# Grid era check ${failures.length ? 'FAILED' : 'passed'}${ONLY ? ` (only ${ONLY})` : ''}`, `target: ${base}`, '', ...notes, '', '## failures', ...(failures.length ? [...new Set(failures)] : ['none'])].join('\n'); writeFileSync(`${OUT}/summary.txt`, `${text}\n`); console.log(text); process.exit(failures.length ? 1 : 0);
