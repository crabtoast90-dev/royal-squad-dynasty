// Pictures along the Rogue's big finish: the eyes, then the ink scene.   node scripts/castle3d-finish.mjs <folder> [--foes=wick,wick,toller] [--face=storm-f1] [--at=0.1,0.5] [--cut=0.1,0.5] [--size=1366x768]    Serves dist/ (build first).
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { pack } from '../src/save.js';
import * as S from '../src/castle3d/sim.js';
import { reachFight } from './castle3d-look.mjs';
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, OUT = process.argv[2], D = S.campaignData(); mkdirSync(OUT, { recursive: true });
const has = (x) => { const F = S.fightSetup(D, x); return F.ids.some((id) => { const u = S.squadUnit(D, x, id, F.ids); return u.cls === 'rogue' && u.lv >= 4; }); }, s = reachFight(+arg('seed', 1), has);
const server = await preview({ preview: { port: 4395, strictPort: false }, logLevel: 'warn' }), [w, h] = arg('size', '1366x768').split('x').map(Number), b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', (e) => console.log('ERROR', e.stack.slice(0, 600))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(m.type(), m.text().slice(0, 900)); });
await p.addInitScript((t) => localStorage.setItem('royal-squad-castle-3d', t), pack(s)); await p.goto(`${server.resolvedUrls.local[0]}castle-3d.html?test&savetest&q=${arg('q', 'high')}`); await p.waitForFunction(() => window.__castle3d?.ready);
await p.locator('[data-act=resume]').click(); await p.locator('[data-act=fight]').first().click(); await p.waitForFunction(() => window.__castle3d.game.ready, null, { timeout: 90000 });
console.log('ready', await p.evaluate(() => !!window.__castle3d.game.finale));
const go = async (kind, times, start) => { await p.evaluate(start, [arg('foes', 'wick,wick,toller,wick,wick').split(','), `./portraits/${arg('face', 'storm-f1')}.webp`, arg('who', 'rogue-f')]); await p.waitForTimeout(300); let t = 0; for (const at of times.split(',').map(Number)) { await p.evaluate((ms) => { const g = window.__castle3d; for (let k = 0; k < ms; k += 16) g.game.tick(Math.min(16, ms - k)); g.game.draw(); }, (at - t) * 1000); t = at; await p.screenshot({ path: `${OUT}/${kind}-${at.toFixed(2)}.png`, timeout: 90000 }); } await p.evaluate(() => window.__castle3d.game.endPreview()); };
if (arg('cut', '0.08,0.45,0.90')) await go('eyes', arg('cut', '0.08,0.45,0.90'), ([f, u]) => window.__castle3d.game.preview(f, u));
await go('ink', arg('at', '0.08,0.20,0.60,1.10,1.60'), ([f, , w]) => window.__castle3d.game.preview(f, null, w));
await go('poster', '0.90', ([f, , w]) => window.__castle3d.game.preview(f, 'poster', w));
await b.close(); await server.close();
