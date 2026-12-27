// Checks art.html on a phone and a laptop: every picture loads, a tap opens and closes one, nothing sticks out sideways.   node scripts/check-art.mjs <folder> [address of the site]
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const [out, url] = process.argv.slice(2);
const server = url ? null : await preview({ preview: { port: 4391 } });
const base = url ?? 'http://localhost:4391/';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let bad = 0;
for (const [name, w, h] of [['phone', 390, 844], ['laptop', 1366, 768]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const fail = (t) => { bad += 1; console.log(name, t); };
  p.on('console', (m) => { if (m.type() === 'error') fail(m.text()); });
  p.on('pageerror', (e) => fail(e.message));
  p.on('requestfailed', (r) => { if (!/fonts\./.test(r.url())) fail('failed ' + r.url()); });
  const t = Date.now();
  await p.goto(base + 'art.html', { waitUntil: 'load' });
  const ms = Date.now() - t;
  await p.screenshot({ path: `${out}/${name}-top.png` });
  for (const i of await p.$$('figure img')) await i.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 20000 });
  const r = await p.evaluate(() => ({ n: document.querySelectorAll('figure img').length, all: document.querySelectorAll('img[src]').length, ok: [...document.images].filter((i) => i.naturalWidth).length, wide: document.documentElement.scrollWidth - innerWidth }));
  await p.click('button[data-id=ancestors]');
  await p.waitForFunction(() => document.querySelector('#big img')?.naturalWidth === 1920);
  await p.screenshot({ path: `${out}/${name}-big.png` });
  await p.click('#big');
  const closed = await p.evaluate(() => !document.getElementById('big').open);
  // the playable Finish: the eyes, the painted scene and the poster all show, and a tap leaves
  await p.click('[data-play=won]'); const seen = [];
  for (const [q, n] of [['#f3-cut.on', 'eyes'], ['#f3-fin.on', 'ink'], ['#f3-fin .won.in', 'poster']]) { await p.waitForSelector(q, { timeout: 15000 }); await p.waitForTimeout(n === 'ink' ? 500 : 250); await p.screenshot({ path: `${out}/${name}-${n}.png` }); seen.push(n); }
  await p.mouse.click(w / 2, h / 2); await p.waitForSelector('#f3-fin.on', { state: 'detached', timeout: 3000 }).catch(() => fail('a tap does not leave the poster'));
  await p.locator('#moments').evaluate((e) => e.scrollIntoView());
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}-moments.png` });
  if (r.n !== 25 || r.ok !== r.all || r.wide > 0 || !closed || ms > 5000) bad += 1;
  console.log(name, JSON.stringify({ ...r, closed, ms }));
}
await b.close();
await server?.close();
console.log(bad ? 'FAILED' : 'all good');
process.exit(bad ? 1 : 0);
