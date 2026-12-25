// npm run check:castle: the castle campaign's own check (npm run check runs it last). A whole campaign played with real clicks on a laptop, in step with
// Node all the way; a second one lost; the first weeks on a phone with taps; a closed page picked up again, in the castle and in a fight.
//   -- --url=<live> checks the deployed page. --only=rules|laptop|phone|lost|save. --days=N stops the laptop's campaign there
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import * as S from '../src/castle/sim.js';
import { newPiece } from '../src/dynasty/gear.js';
import { MISSIONS, boardFor } from '../src/castle/missions.js';
import { CASTLE } from '../src/castle/data.js';
import { manage, standFinal, spots, playOn, playCampaign } from '../src/castle/bots.js';
import { readBoard, act, enemyTurn, alive, byId, aims, digest, newFight, fighter, foe, moves, campWorth } from '../src/grid/sim.js';

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), URL_ARG = arg('url'), ONLY = arg('only'), DAYS = +(arg('days') ?? 9999), OUT = 'check-output/castle';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
let FIELD = null;
const failures = [], notes = [], bad = (t) => failures.push(t), D = S.campaignData(), run = (k) => !ONLY || ONLY === k;

// the first campaign in which a squad goes straight on from one mission to the next, stopped as that second fight begins
function straightOn() {
  for (let seed = 1; seed < 40; seed++) { let o = null, out = null; playCampaign(D, seed, 'field', { on(x, s) { if (x.do === 'onward' && !o) { const q = s.squads.find((y) => y.n === x.q); o = { ...x, day: s.day, kept: !!(q.gold || q.pattern || q.piece || q.freed) }; } }, before(s) { const q = o && !out && s.fight.kind === 'mission' && s.squads.find((x) => x.m === s.fight.m && x.legs); if (q) { const c = structuredClone(s), F = S.fightSetup(D, c); out = { seed, o, s: c, q: structuredClone(q), F, day: s.day + 3, f: S.begin(D, c, spots(D, c, F.ids, F.board)) }; } } }); if (out) return out; }
  throw new Error('no squad ever went straight on');
}
if (run('rules')) {
  for (const l of readFileSync('src/castle/castle.css', 'utf8').split('\n')) if (/#[0-9a-f]{3,8}\b|rgba?\(/i.test(l)) bad('src/castle/castle.css holds a color of its own');
  for (const id of Object.keys(MISSIONS)) for (const side of Object.keys(S.G.sides)) for (const n of id === 'camps' ? [0, 1, 2] : [0, 1]) for (const flip of [false, true]) {
    const b = boardFor(id, side, n, flip), B = readBoard(S.G, b), tag = `${id} map ${n + 1} against ${side}`; if (b.map.length !== 10 || b.map.some((l) => l.length !== 15)) bad(`${tag}: not 15 by 10`); if (B.starts.length < 6 || B.foes.length < 6) bad(`${tag}: ${B.starts.length} starting squares, ${B.foes.length} enemies`); if (id === 'kills' && B.foes.length < b.quota * 4 + 2) bad(`${tag}: too few enemies for four counts`); if (id === 'rescue' && B.captives.length !== CASTLE.jobs.rescue.people) bad(`${tag}: ${B.captives.length} cages`); if (/[{}]/.test(b.goal)) bad(`${tag}: ${b.goal}`);
    const f = newFight(S.G, { board: b, mine: [fighter(S.G, 'warrior', { x: B.starts[0][0], y: B.starts[0][1], move: 99 })], foes: [] }), can = moves(S.G, f, f.units[0]); for (const p of [...B.camps, ...B.captives, ...B.arrive, ...B.starts, ...B.foes.map((e) => [e.x, e.y])]) if (!can.has(p.join())) bad(`${tag}: nobody can walk to ${p}`);
  }
  for (const seed of [1, 2]) { const a = playCampaign(D, seed), b = playCampaign(D, seed); if (S.digest(a) !== S.digest(b)) bad(`seed ${seed}: the same campaign twice came out differently`); if (S.fighters(a).length > CASTLE.roster.max) bad(`seed ${seed}: ${S.fighters(a).length} on the roster`); notes.push(`[rules] seed ${seed}: the same campaign twice; ${a.count.won} missions won, ${a.count.lost} lost, ${a.count.missed} let go; ${a.over.won ? 'won' : `lost (${a.over.why})`} on day ${a.day}`); }
  { // what belongs to somebody stays with them; an older save comes along; a camp is worth less the more it has sent
    const s = S.newCampaign(D, 1), p = S.fighters(s)[0], q = S.fighters(s)[1], n = s.stash[0].n; if (S.order(D, s, { do: 'give', n, id: p.id })) bad('cannot give a piece from the stores'); if (!S.order(D, s, { do: 'give', n, id: q.id }) || !S.order(D, s, { do: 'give', n, id: null }) || !p.gear.some((g) => g.n === n)) bad('a piece came off somebody');
    const old = structuredClone(s); delete old.patterns; old.shape = 2; if (S.upgrade(old).shape !== 3 || !S.forgeable(D, old).length) bad('an older save is not brought along');
    const w = [0, 1, 2, 9].map((gave) => campWorth(S.G, { gave })); if (!(w[0] > w[1] && w[1] > w[2] && w[2] >= w[3] && w[3] > 0)) bad(`camps are worth ${w}`);
    for (const c of Object.values(S.G.classes)) if (c.reach[1] > 2) bad(`${c.name} reaches ${c.reach[1]}`);
  }
  { // every piece of the castle's own does what it says, on a small bare board
    const board = { id: 'x', map: ['..........', '..........', '..........', '..........', '..........'] }, G = S.G, K = (id) => D.combat.gear[id].fight, mk = (perks, cls = 'warrior', foes = [{}], more = {}) => newFight(G, { board, seed: 3, mine: [{ ...fighter(G, cls, { crit: 0, dodge: 0, armor: 0, power: 100, max: 500, speed: 5, ...more }), x: 3, y: 2, perks }], foes: foes.map((o, i) => ({ ...foe(G, 'guard', { max: 400, speed: 5 }), x: 4 + i, y: 2, ...o })) });
    const hit = (f, o = { id: 'p1', to: [3, 2], do: 'attack', at: [4, 2] }) => act(G, f, o), dealt = (ev, who) => ev.filter((e) => e.t === 'hit' && e.u === who && e.hits.length).flatMap((e) => e.hits).reduce((n, h) => n + h.dealt, 0), want = (id, ok) => { if (!ok) bad(`the ${D.combat.gear[id].name} does not do what it says`); }, near = (a, b) => Math.abs(a - b) <= 1;
    const plain = hit(mk()), P = dealt(plain, 'p1'), B = dealt(plain, 'e1');
    want('tower', near(dealt(hit(mk(K('tower'))), 'e1'), B * 0.6)); want('riposte', (() => { const go = (k) => { const f = mk(k); f.units[1].woke = true; f.units[0].done = true; return dealt(enemyTurn(G, f), 'p1'); }; return near(go(K('riposte')), go() * 1.75); })()); want('dawn', near(dealt(hit(mk(K('dawn'))), 'p1'), P * 1.4));
    want('tooth', (() => { const f = mk(K('tooth'), 'warrior', [{ max: 1 }, { x: 3, y: 3 }]); hit(f); f.units[0].done = false; return dealt(hit(f, { id: 'p1', to: [3, 2], do: 'attack', at: [3, 3] }), 'p1') > P * 1.1; })()); want('cloak', (() => { const f = mk(K('cloak'), 'warrior', [{ max: 1 }, { x: 3, y: 3, max: 1 }, { x: 8 }]); hit(f); const one = !f.units[0].done; hit(f, { id: 'p1', to: [3, 2], do: 'attack', at: [3, 3] }); return one && f.units[0].done; })());
    want('ram', (() => { const f = mk(K('ram')), ev = hit(f); return f.units[1].x === 5 && dealt(ev, 'e1') === 0; })()); want('siphon', (() => { const f = mk(K('siphon')); f.units[0].hp = 100; const ev = act(G, f, { id: 'p1', to: [3, 2], do: 'ability', at: [4, 2] }); return near(f.units[0].hp, 100 + dealt(ev, 'p1') * 0.35); })()); want('echo', (() => { const go = (k) => { const f = mk(k); act(G, f, { id: 'p1', to: [3, 2], do: 'ability', at: [4, 2] }); return f.units[0].ready; }; return go(K('echo')) === go() - 1; })());
    want('knife', (() => { const go = (k) => { const f = mk(k); f.units[1].f = 0; return dealt(hit(f), 'p1'); }; return near(go(K('knife')), go() * 1.3); })()); want('smoke', (() => { const f = mk(K('smoke')); return dealt(hit(f), 'e1') === 0 && f.units[0].hp === 500; })());
    const s = S.newCampaign(D, 1), p = S.fighters(s)[0], was = S.squadUnit(D, s, p.id, [p.id]); p.gear = [{ n: 90, id: 'haft', past: [] }]; want('haft', S.squadUnit(D, s, p.id, [p.id]).reach[1] === was.reach[1] + 1); p.gear = [{ n: 91, id: 'belt', past: [] }]; const b = S.squadUnit(D, s, p.id, [p.id]); want('belt', near(b.max, was.max * 1.3) && b.move === was.move - 1);
    // waiting for a camp to send more teaches less, never more
    const learn = (gave) => { const f = newFight(G, { board: { id: 'c', mission: 'camps', map: ['..C.......', '..........', '.........C'] }, seed: 1, mine: [{ ...fighter(G, 'warrior'), x: 1, y: 0 }, { ...fighter(G, 'mage'), x: 0, y: 2 }], foes: [{ ...foe(G, 'guard'), x: 8, y: 1 }] }); f.camps[0].gave = gave; act(G, f, { id: 'p1', to: [2, 0], do: 'wait' }); return f.units.filter((u) => !u.side).map((u) => u.exp); }; if (!(learn(0)[0] > learn(3)[0] && learn(0)[1] === learn(0)[0])) bad(`a camp teaches ${learn(0)}, then ${learn(3)}`);
    notes.push('[rules] all twelve of the castle\'s own pieces do what they say; a camp teaches the whole squad, less for each fighter it has sent');
  }
  { // straight on to the next mission: the Health they have left, no equipment, and what was won goes home
    const { seed, q, F, f, s, o } = FIELD ??= straightOn(); if (o.kept) bad('a squad that goes on keeps what it won with it'); for (const u of f.units.filter((x) => !x.side)) if (Math.abs(u.hp - Math.max(1, Math.round(u.max * q.hp[u.ref]))) > 1) bad(`${u.label} went on with ${u.hp} Health`);
    const g = newPiece(s, 'vial'); s.stash.push(g); if (S.giveNo(D, s, g.n, S.byId(s, F.ids[0])) !== 'Away') bad('a squad in the field can be given equipment'); notes.push(`[rules] seed ${seed}: a squad went straight on with the Health it had left, and what it had won went home`);
  }
  const i = playCampaign(D, 1, 'idle'); if (i.over.won) bad('doing nothing wins the campaign');
}

let server = null, base = URL_ARG;
if (!base && ONLY !== 'rules') { await build({ logLevel: 'warn' }); server = await preview({ preview: { port: 4209, strictPort: false }, logLevel: 'warn' }); base = server.resolvedUrls.local[0]; }
const browser = ONLY === 'rules' ? null : await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const DEV = { laptop: { viewport: { width: 1366, height: 768 } }, phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } };
async function open(name, dev, query) {
  const ctx = await browser.newContext(DEV[dev]), page = await ctx.newPage(), touch = !!DEV[dev].hasTouch; page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => bad(`[${name}] error: ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error') bad(`[${name}] console: ${m.text()}`); }); page.on('response', (r) => { if (r.status() >= 400) bad(`[${name}] HTTP ${r.status()} ${r.url()}`); });
  const load = async () => { const t0 = Date.now(); await page.goto(`${base}castle.html?${query}`); await page.waitForFunction(() => window.__castle?.ready); const ms = Date.now() - t0; if (ms > 5000) bad(`[${name}] took ${ms} ms to open`); return ms; }; notes.push(`[${name}] ready to play in ${((await load()) / 1000).toFixed(1)} s`);
  const P = { name, page, ctx, load, shots: new Set(), press: (q) => (touch ? page.locator(q).first().tap() : page.locator(q).first().click()), advance: (n) => page.evaluate((x) => window.__castle.advance(x), n), digest: () => page.evaluate(() => window.__castle.digest()), get: (k) => page.evaluate((x) => { const u = window.__castle.ui; return u[x]; }, k),
    async square([x, y]) { const [a, b] = await page.evaluate(([p, q]) => { const g = window.__castle.game; g.reveal?.(p, q); return window.__castle.at(p, q); }, [x, y]); await (touch ? page.touchscreen.tap(a, b) : page.mouse.click(a, b)); },
    async shot(n, { once = true, wait = 420 } = {}) { if (once && P.shots.has(n)) return; P.shots.add(n); await page.waitForTimeout(wait); await page.screenshot({ path: `${OUT}/${name}-${n}.png`, scale: 'css' }); await P.layout(n); },
    settle: () => page.evaluate(() => { for (let i = 0; i < 500 && window.__castle.game.busy; i++) window.__castle.advance(192); }),
    async layout(tag) { const l = await page.evaluate(() => { const o = [], w = innerWidth; if (document.documentElement.scrollWidth > w + 1) o.push(`the page scrolls sideways to ${document.documentElement.scrollWidth}`); const t = document.body.innerText.match(/undefined|NaN|\[object|\{\w+\}/); if (t) o.push(`says "${t[0]}"`);
      for (const b of document.querySelectorAll('button')) { if (!b.checkVisibility?.({ checkVisibilityCSS: true, checkOpacity: true })) continue; const r = b.getBoundingClientRect(); if (r.width && (r.height < 35.5 || r.width < 35.5)) o.push(`"${b.textContent.trim().slice(0, 24)}" is ${Math.round(r.width)}x${Math.round(r.height)}`); if (r.width && (r.left < -1 || r.right > w + 1)) o.push(`"${b.textContent.trim().slice(0, 24)}" runs off the screen`); } return o; }); for (const x of new Set(l)) bad(`[${name}] ${tag}: ${x}`); } };
  return P;
}
// Every order given the way a person gives it: to the place, then the taps
const at = async (P, f) => { if ((await P.get('at')) !== f) await P.press(f ? `#rail [data-to=${f}]` : '[data-act=home]'); };
async function give(P, s, o) {
  if (o.do === 'send') { await at(P, 'table'); if (await P.get('pick')) await P.press('[data-act=unchoose]'); await P.shot('table'); await P.press(`[data-act=pick][data-m="${o.m}"]`); for (const id of o.ids) await P.press(`.pc[data-id="${id}"]`); await P.shot(s.squads.length ? 'choose-second' : 'choose'); await P.press('[data-act=send]'); }
  if (o.do === 'onward') { await at(P, 'table'); if (await P.get('pick')) await P.press('[data-act=unchoose]'); await P.press(`[data-act=pick][data-m="${o.m}"]`); await P.shot('choose-field'); await P.press(`[data-act=onward][data-q="${o.q}"]`); await P.shot('field'); const want = new Set(o.ids); for (const id of await P.get('squad')) if (!want.has(id)) await P.press(`.pc[data-id="${id}"]`); await P.press('[data-act=goon]'); }
  if (o.do === 'train') { await at(P, 'barracks'); if ((await P.get('who')) !== o.id) await P.press(`.pc[data-id="${o.id}"]`); await P.shot('barracks'); await P.press(`[data-act=train][data-id="${o.id}"][data-drill=${o.drill}]`); }
  if (o.do === 'forge') { await at(P, 'smith'); await P.shot('smith'); await P.press(`[data-act=forge][data-piece=${o.piece}]`); }
  if (o.do === 'give') { await at(P, 'smith'); await P.press(`.gear[data-act=piece][data-n="${o.n}"]`); await P.shot('smith-give'); await P.press(`.pc[data-id="${o.id}"]`); await P.shot('smith-forgood'); await P.press('[data-act=giveto]'); }
  if (o.do === 'honour') { await at(P, 'hall'); if ((await P.get('who')) !== o.id) await P.press(`.duel [data-act=who][data-id="${o.id}"]`); await P.shot('hall'); await P.press(`[data-act=honour][data-id="${o.id}"][data-i="${o.i}"]`); }
  if (o.do === 'build') { await at(P, o.at); await P.press(`[data-act=build][data-at=${o.at}]`); }
  if (o.do === 'defend') { await P.press('[data-act=walls]'); for (const id of o.gate) await P.press(`#over .pc[data-id="${id}"]`); await P.press('[data-act=wall][data-k=lord]'); for (const id of o.lord) await P.press(`#over .pc[data-id="${id}"]`); await P.shot('walls'); await P.press('[data-act=defend]'); }
}
// One fight by hand, its orders worked out in Node. short: end every turn at once (to lose). resume: close the page after so many orders
async function fight(P, s, { bot = 'greedy', resume = 0 } = {}) {
  const F = S.fightSetup(D, s), tag = `[${P.name}] day ${s.day}, ${F.title}`; if (!(await P.page.evaluate(() => window.__castle.fighting))) await P.press('[data-act=fight]'); await P.advance(200); if (F.job !== 'boss') await P.shot(`fight-${F.job}`); else await P.shot('fight-boss');
  const at0 = await P.page.evaluate(() => window.__castle.state().fight.plan), plan = F.ids.map((id) => at0.find((u) => u.id === id)), mine = spots(D, s, F.ids, F.board); if (JSON.stringify(plan) !== JSON.stringify(mine)) bad(`${tag}: the page places them elsewhere`);
  const f = S.begin(D, s, plan), orders = bot ? playOn(S.begin(D, s, plan), bot) : []; let n = 0;
  if (!bot) { while (!f.over) { await P.settle(); await P.press('[data-do=end]'); orders.push({ do: 'end' }); enemyTurn(S.G, f); } }
  else for (const o of orders) {
    await P.settle(); if (resume && n === resume) { await P.load(); await P.press('[data-act=resume]'); await P.press('[data-act=fight]'); await P.settle(); await P.advance(200); notes.push(`[${P.name}] ${F.title}: page closed after ${n} orders and the fight picked up again`); }
    const z = await P.page.evaluate(() => window.__castle.game.state()); if (z.digest !== digest(f)) { bad(`${tag}, order ${n + 1}: the page and Node disagree`); return null; }
    const u = byId(f, o.id); await P.square([u.x, u.y]); await P.square(o.to); await P.advance(450);
    const aim = () => P.page.evaluate(() => window.__castle.game.state()?.aim?.join());
    if (o.do === 'attack') { await P.square(o.at); if ((await aim()) !== o.at.join()) { bad(`${tag}, order ${n + 1}: could not aim at ${o.at}`); return null; } await P.press('[data-do=go]'); }
    else if (o.do === 'ability') { await P.press('[data-do=ability]'); const k = aims(S.G, f, u, { x: o.to[0], y: o.to[1] }).find((x) => x.at.join() === o.at.join()); if ((await aim()) !== k.at.join()) await P.square(o.at); if ((await aim()) !== k.at.join()) { bad(`${tag}, order ${n + 1}: could not aim at ${o.at}`); return null; } await P.press('[data-do=go]'); }
    else await P.press('[data-do=wait]');
    act(S.G, f, o); if (!f.over && !alive(f, 0).some((x) => !x.done)) enemyTurn(S.G, f); if (++n === 4) { await P.advance(600); await P.shot(`fight-${F.job}-4`, { wait: 50 }); }
  }
  await P.settle(); await P.advance(300); await P.page.waitForFunction(() => !window.__castle.fighting); const kind = s.fight.kind, r = S.settle(D, s, plan, orders), won = await P.page.evaluate(() => window.__castle.rep.won);
  if (won !== r.won) bad(`${tag}: the page says ${won}, Node ${r.won}`); await P.shot(`report-${r.won ? 'won' : 'lost'}`); if (await P.page.locator('.further').count()) { await P.shot('further'); await P.press('.further [data-act=onward]'); if (!(await P.get('field')) || !(await P.get('squad')).length) bad(`${tag}: straight on, from the page after the fight, does not open the squad`); await P.press('[data-act=unchoose]'); notes.push(`${tag} the page after a fight led straight on`); } else await P.press('[data-act=closerep]'); return { kind, job: F.job, won: r.won, turns: r.turns, n };
}
// A whole campaign: Node decides, the page is clicked, and after every day that stops the two are compared.
async function campaign(name, dev, seed, { style = 'sensible', query = '', until = 9999, resume = 0, lose = false } = {}) {
  const P = await open(name, dev, `test&seed=${seed}${query}`), s = S.newCampaign(D, seed), fights = []; let orders = 0, two = 0, days = 0; await P.shot('start'); await P.press('[data-act=new]'); await P.shot('home-first');
  const same = async (when) => { if ((await P.digest()) === S.digest(s)) return true; bad(`[${name}] ${when}: the page and Node disagree`); await P.shot('disagree', { once: false }); return false; };
  while (!s.over && s.day < until) {
    if (s.fight) { const r = await fight(P, s, { bot: lose && s.fight.kind !== 'mission' ? null : 'greedy', resume: resume && !fights.length ? resume : 0 }); if (!r) return; fights.push(r); if (!(await same(`after ${r.job}`))) return; continue; }
    if (s.final) { const o = standFinal(D, s, style); await give(P, s, o); const no = S.order(D, s, o); if (no) { bad(`[${name}] the last day: ${no}`); return; } orders++; continue; }
    const todo = []; manage(D, s, style, (o) => { todo.push([o, structuredClone(s)]); const no = S.order(D, s, o); if (no) bad(`[${name}] day ${s.day}: ${o.do}: ${no}`); });
    for (const [o, was] of todo) { await give(P, was, o); orders++; } if (todo.length && !(await same(`day ${s.day}, after ${todo.map(([o]) => o.do).join(', ')}`))) return;
    if (s.squads.length > 1) { if (!P.shots.has('two-out')) { await at(P, 'table'); await P.shot('two-out'); await at(P, null); await P.shot('home-two-out'); } two++; }
    // run the clock a day at a time: it must stop by itself on the same day as Node's
    if (!(await P.get('play'))) { await P.press('#top [data-act=play][data-x="2"]'); } if ((await P.get('at')) !== null) bad(`[${name}] Play did not go back to the castle`);
    const ev = S.tick(D, s); await P.page.evaluate(() => { const c = window.__castle, d = c.state().day; for (let i = 0; i < 60 && c.state().day === d; i++) c.advance(16); }); days++; const stop = ev.some((e) => e.stop), play = await P.get('play'); if (stop === !!play) { bad(`[${name}] day ${s.day}: the clock ${play ? 'ran on' : 'stopped'} (${ev.map((e) => e.t).join(', ') || 'nothing happened'})`); return; }
    if (stop) { if (!(await same(`day ${s.day}`))) return; await P.shot(`stop-${ev.find((e) => e.stop).t}`); if (ev.some((e) => e.t === 'trained')) { const shown = await P.page.evaluate(() => document.querySelectorAll('#over .gain').length); if (shown !== ev.filter((e) => e.t === 'trained').length) bad(`[${name}] day ${s.day}: ${shown} training pages`); await P.press('#over [data-act=closetrained]'); } }
    if (S.fighters(s).some((p) => p.hurt > 0 && S.whereIs(D, s, p).at === 'hurt') && !P.shots.has('infirmary')) { await at(P, 'infirmary'); await P.shot('infirmary'); }
  }
  if (s.over) { await P.shot('end'); const t = await P.page.evaluate(() => document.querySelector('#over h1')?.textContent); if (!t) bad(`[${name}] no last page`); notes.push(`[${name}] last page: ${t}`); }
  notes.push(`[${name}] seed ${seed}: ${days} days, ${orders} orders by hand, ${fights.length} fights by hand (${fights.map((r) => `${r.job} ${r.won ? 'won' : 'lost'}`).join(', ')}), ${two} days with two or more squads out; ${s.over ? (s.over.won ? 'campaign won' : `campaign lost (${s.over.why})`) : `stopped on day ${s.day}`}; in step with Node all the way`);
  if (!lose && until > 700 && !two) bad(`[${name}] never had two squads out`); await P.ctx.close(); return s;
}
// letting everything go: the threat fills or the Warlord wins, with nobody sent anywhere
// equipment given on the page where a squad is chosen
async function arming() {
  const P = await open('arm', 'laptop', 'test&seed=1'); await P.press('[data-act=new]'); await P.press('#top [data-act=play][data-x="2"]'); await P.page.evaluate(() => { const c = window.__castle; for (let i = 0; i < 4000 && !c.state().missions.some((m) => m.state === 'open'); i++) c.advance(64); });
  await at(P, 'table'); await P.press('[data-act=pick]'); const four = await P.page.evaluate(() => window.__castle.S.fighters(window.__castle.state()).slice(0, 4).map((p) => p.id)); for (const id of four) { await P.press(`.pc[data-id="${id}"]`); await P.shot('one'); } await P.shot('stores'); if (await P.page.evaluate(() => { const a = document.querySelector('.lead .slots').getBoundingClientRect(), b = document.querySelector('.lead .pinned').getBoundingClientRect(); return a.bottom > b.top; })) bad('[arm] the squad is hidden behind the buttons');
  await P.press('.arm [data-act=piece]'); await P.shot('who-gets'); await P.press('.arm [data-act=gift]'); await P.shot('for-good'); await P.press('.arm [data-act=giveto]'); await P.shot('armed');
  const [stash, has] = await P.page.evaluate((id) => { const s = window.__castle.state(); return [s.stash.length, s.people.find((p) => p.id === id).gear.length]; }, four[0]); if (stash !== 1 || has !== 1) bad(`[arm] ${stash} left in the stores, ${has} on the fighter`); if ((await P.get('squad')).length !== 4) bad('[arm] the squad was lost while arming it'); notes.push('[arm] a piece given for good on the page where the squad is chosen'); await P.ctx.close();
}
// what a new player is told: the first steps, a tip in each place, the page before the first fight, and How to play
async function lessons(dev) {
  const P = await open(`tips-${dev}`, dev, 'test&tips&seed=1'); await P.press('[data-act=new]'); await P.shot('home'); if ((await P.page.locator('.steps li').count()) !== 6) bad('[tips] no first steps');
  for (const f of ['barracks', 'smith', 'infirmary', 'hall', 'table']) { await at(P, f); if (!(await P.page.locator('.tip').count())) bad(`[tips] none in ${f}`); await P.shot(f); await P.press('.tip [data-act=seen]'); if (await P.page.locator('.tip').count()) bad(`[tips] the one in ${f} stays`); }
  await P.press('#top [data-act=play][data-x="2"]'); const run1 = (what) => P.page.evaluate((w) => { const c = window.__castle; for (let i = 0; i < 9000; i++) { const s = c.state(); if (w === 'open' ? s.missions.some((m) => m.state === 'open') : s.fight) break; if (!c.ui.play) { document.querySelector('.note [data-act=play], #over [data-act=closetrained]')?.click(); } c.advance(64); } }, what);
  await run1('open'); await at(P, 'table'); await P.press('[data-act=pick]'); if (!(await P.page.locator('.tip').count())) bad('[tips] none where the squad is chosen'); const four = await P.page.evaluate(() => window.__castle.S.fighters(window.__castle.state()).slice(0, 4).map((p) => p.id)); for (const id of four) await P.press(`.pc[data-id="${id}"]`); await P.shot('chosen');
  if ((await P.page.locator('.pc.on .going').count()) !== 4) bad('[tips] four chosen, and the cards do not all say so'); await P.press(`.pc[data-id="${four[0]}"]`); if ((await P.get('squad')).length !== 3) bad('[tips] tapping somebody chosen does not take them out'); await P.press(`.pc[data-id="${four[0]}"]`); await P.press('[data-act=send]'); await at(P, null); await P.press('#top [data-act=play][data-x="2"]'); await run1('fight');
  await P.press('[data-act=fight]'); await P.shot('lesson'); if (await P.page.evaluate(() => window.__castle.fighting)) bad('[tips] the fight began without its page'); await P.press('[data-act=learned]'); if (!(await P.page.evaluate(() => window.__castle.fighting))) bad('[tips] the fight does not begin'); await P.load(); await P.press('[data-act=new]'); await P.press('[data-act=help]'); await P.shot('help'); await P.press('[data-act=nohelp]'); await P.press('[data-act=notips]'); if (await P.page.locator('.steps').count()) bad('[tips] cannot be hidden'); notes.push(`[tips] ${dev}: first steps, a tip in each place, the page before the first fight, How to play, and all of it can be hidden`); await P.ctx.close();
}
// every plate on the castle is wholly on the screen, whatever the window (Kelly's laptop cut the Blacksmith off)
async function plates() {
  const P = await open('plates', 'laptop', 'test&seed=1'); await P.press('[data-act=new]'); const sizes = [[1920, 1080], [1920, 860], [1536, 703], [1440, 700], [1366, 600], [1280, 560], [2560, 1100], [1024, 700], [900, 1100]];
  for (const [w, h] of sizes) { await P.page.setViewportSize({ width: w, height: h }); await P.page.waitForTimeout(60); const out = await P.page.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(), b = [...document.querySelectorAll('.spot')].map((e) => [e.dataset.to, e.getBoundingClientRect()]); const o = b.filter(([, r]) => r.top < v.top - 1 || r.bottom > v.bottom + 1 || r.left < -1).map(([k]) => `${k} is cut off`); b.forEach(([k, r], i) => b.slice(i + 1).forEach(([j, q]) => { if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) o.push(`${k} covers ${j}`); })); return o; }); for (const x of out) bad(`[plates] ${w}x${h}: ${x}`); await P.shot(`${w}x${h}`); }
  notes.push(`[plates] all five wholly on screen at ${sizes.length} window sizes`); await P.ctx.close();
}
const jobs = []; if (run('arm')) jobs.push(arming); if (run('plates')) jobs.push(plates); if (run('tips')) jobs.push(() => lessons('laptop'), () => lessons('phone'));
if (run('further')) jobs.push(() => campaign('further', 'laptop', 4, { until: 176 }));
if (run('field')) FIELD ??= straightOn(); if (run('field')) jobs.push(() => campaign('field', 'laptop', FIELD.seed, { style: 'field', until: FIELD.day }));
if (run('laptop')) jobs.push(() => campaign('laptop', 'laptop', 1, { until: DAYS, query: '&savetest', resume: 5 }));
if (run('lost')) jobs.push(() => campaign('lost', 'laptop', 3, { style: 'idle', lose: true }));
if (run('phone')) jobs.push(() => campaign('phone', 'phone', 2, { until: 75 }));
await Promise.all(jobs.map((j) => j().catch((e) => bad(`stopped: ${e.message.split('\n').slice(0, 6).join(' / ')}`))));
await browser?.close(); await server?.close?.(); server?.httpServer?.close();
const text = [`# Castle check ${failures.length ? 'FAILED' : 'passed'}${ONLY ? ` (only ${ONLY})` : ''}`, `target: ${base ?? 'rules only'}`, '', ...notes, '', '## failures', ...(failures.length ? [...new Set(failures)] : ['none'])].join('\n'); writeFileSync(`${OUT}/summary.txt`, `${text}\n`); console.log(text); process.exit(failures.length ? 1 : 0);
