// Pictures of the castle's 3D fight, for looking at. Starts from a campaign played by the scripted players up to a fight, so any moment can be reached.
//   node scripts/castle3d-look.mjs <folder> [--fight=N] [--job=rescue|kills|camps|boss|gate] [--seed=N] [--turns=N] [--shots=N] [--size=1366x768] [--dev=phone] [--q=low]
// Serves dist/ (npm run build first).
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { pack } from '../src/save.js';
import * as S from '../src/castle3d/sim.js';
import { playCampaign } from '../src/castle3d/bots.js';
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, OUT = process.argv[2], D = S.campaignData();
export function reachFight(seed, want) { let out = null, n = 0; for (let k = seed; k < seed + 40 && !out; k++) { n = 0; playCampaign(D, k, 'sensible', { before(s) { n++; if (!out && want(s, n)) out = structuredClone(s); } }); } return out; }
if (OUT && process.argv[1].endsWith('castle3d-look.mjs')) {
  mkdirSync(OUT, { recursive: true }); const nth = +arg('fight', 1), job = arg('job'), s = reachFight(+arg('seed', 1), (x, n) => n >= nth && (!job || (job === 'gate' ? x.fight.kind === 'gate' : S.fightSetup(D, x).job === job && x.fight.kind !== 'gate')));
  const server = await preview({ preview: { port: 4391, strictPort: false }, logLevel: 'warn' }), base = server.resolvedUrls.local[0], [w, h] = arg('size', '1366x768').split('x').map(Number), b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(m.type(), m.text().slice(0, 600)); });
  await page.addInitScript((t) => localStorage.setItem('royal-squad-castle-3d', t), pack(s)); await page.goto(`${base}castle-3d.html?test&savetest&q=${arg('q', 'low')}${arg('more', '')}`); await page.waitForFunction(() => window.__castle3d?.ready);
  const shot = async (n) => { await page.evaluate(() => window.__castle3d.game.draw()); await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 90000 }); }, adv = (ms) => page.evaluate((m) => { window.__castle3d.advance(m); return window.__castle3d.game.state(); }, ms);
  await page.screenshot({ path: `${OUT}/00-start.png` }); await page.locator('[data-act=resume]').click(); await page.screenshot({ path: `${OUT}/01-castle.png` }); let t = Date.now(); await page.locator('[data-act=fight]').first().click(); console.log('fight built in', Date.now() - t, 'ms');
  const settle = async () => { let st; for (let i = 0; i < 400; i++) { st = await adv(480); if (st.phase === 'choose' || st.phase === 'over') break; } return st; };
  let st = await settle(); await adv(800); await shot('02-first'); console.log(JSON.stringify(st)); const turns = +arg('turns', 3), every = +arg('every', 400); let k = 3;
  for (let i = 0; i < turns; i++) { st = await page.evaluate(() => window.__castle3d.game.state()); if (st.phase !== 'choose') break; const o = await page.evaluate(() => { const g = window.__castle3d.game, l = window.__f ? [['e']] : g.think(); window.__f = l[0][0] === 'f'; g.do(l[0]); return l[0]; }); if (every) for (let q = 0; q < +arg('shots', 3); q++) { await adv(every); await shot(`${String(k++).padStart(2, '0')}-${o.join('_')}`); } st = await settle(); if (!every) await shot(`${String(k++).padStart(2, '0')}-${o.join('_')}`); }
  console.log(JSON.stringify(st)); await b.close(); await server.close();
}
