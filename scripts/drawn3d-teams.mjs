// Every fighter of the drawn castle fight loads, is drawn as themselves and gets a turn, in both fights.   npm run build first
//   node scripts/drawn3d-teams.mjs [address of the site]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { readFileSync } from 'node:fs';
const url = process.argv[2], server = url ? null : await preview({ appType: 'mpa', preview: { port: 4300 + Math.floor(Math.random() * 200) }, logLevel: 'warn' }), base = url ?? server.resolvedUrls.local[0], b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
const ALL = /CAST = \[([^\]]*)\]/.exec(readFileSync('src/drawn/setup.js', 'utf8'))[1].match(/\w+/g), TEAMS = [ALL.slice(0, 4), ALL.slice(-4)], NAME = (c) => (c === 'warrior' ? 'knight' : c);
for (const f of ['host', 'lord']) await Promise.all(TEAMS.map(async (c) => {
  const p = await b.newPage(), log = []; p.on('pageerror', (e) => log.push(e.message)); p.on('response', (r) => r.status() >= 400 && log.push(`${r.status()} ${r.url()}`));
  await p.goto(`${base}castle-3d.html?test&try=drawn&q=low&fight=${f}&cast=${c}`); await p.waitForFunction(() => window.__castle3d?.game?.ready, null, { timeout: 30000 }).catch(() => log.push('never ready'));
  const drawn = log.length ? [] : await p.evaluate(() => { const g = window.__castle3d.game, turns = new Set(); for (let i = 0; i < 90 && turns.size < 4; i++) { window.__castle3d.advance(240); if (g.state().phase === 'over') break; if (g.state().phase !== 'choose') continue; turns.add(g.fight.actor); for (const u of g.fight.units) if (u.side === 'hero') u.hp = u.max; g.do(['e']); } return g.fight.units.filter((u) => u.side === 'hero').map((u) => [g.view.units.get(u.uid).draw, turns.has(u.uid), g.view.units.get(u.uid).name]); });
  if (!log.length && c.some((w, i) => drawn[i]?.[0] !== NAME(w) || !drawn[i][1])) log.push(JSON.stringify(drawn)); if (log.length) bad++; console.log(log.length ? 'BAD' : 'ok', f, c.join(' '), log.slice(0, 3).join(' | ')); await p.close();
}));
console.log(bad ? 'FAILED' : 'all good'); await b.close(); await server?.close(); process.exit(bad ? 1 : 0);
