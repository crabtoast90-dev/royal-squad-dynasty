// Stills of one class's figure doing one thing, in the real fight, as one sheet: from the tactics camera, or near.
//   node scripts/figure-shots.mjs <out folder> --who=warrior --do=cleave,walk,hurt,die,idle [--beside=paladin] [--at=0,.2,.4] [--cam=tactics|near|front] [--turn=0.6] [--fx] [--q=high] [--big]
// --fx plays the skill's own light as well. Serves dist/ (npm run build first).
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pack } from '../src/save.js';
import { reachFight } from './castle3d-look.mjs';
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}`)); return a ? a.split('=')[1] ?? true : d; }, OUT = process.argv[2]; mkdirSync(OUT, { recursive: true });
const WHO = arg('who', 'warrior'), BES = arg('beside'), DO = arg('do', 'idle').split(','), CAM = arg('cam', 'tactics'), s = reachFight(+arg('seed', 1), (x, n) => n >= 1);
const server = await preview({ preview: { port: 4700 + Math.floor(Math.random() * 200), strictPort: false }, logLevel: 'warn' }), b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await b.newContext({ viewport: { width: 1100, height: 700 } })).newPage(); page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(m.type(), m.text().slice(0, 600)); });
await page.addInitScript((t) => localStorage.setItem('royal-squad-castle-3d', t), pack(s)); await page.goto(`${server.resolvedUrls.local[0]}castle-3d.html?test&savetest&q=${arg('q', 'low')}`); await page.waitForFunction(() => window.__castle3d?.ready); await page.locator('[data-act=resume]').click(); await page.locator('[data-act=fight]').first().click(); await page.waitForFunction(() => window.__castle3d.game.view);
await page.addStyleTag({ content: 'body>*:not(:has(canvas)){visibility:hidden!important} #f3-c{visibility:visible!important} [id^=f3-]:not(#f3-c){visibility:hidden!important} [id^=f3-] *{visibility:hidden!important}' });
for (const act of DO) {
  const at = String(arg('at', { idle: '0,1', walk: '.25,.45,.65,.85', die: '.15,.3,.5,.8', hurt: '.05,.12,.25,.5' }[act] ?? '0,.2,.35,.5,.65,.8,1.0,1.3')).split(',').map(Number), files = [];
  await page.evaluate(({ WHO, BES, act, CAM, turn, side }) => {
    const V = window.__castle3d.game.view, U = [...V.units.values()]; for (const u of U) { V.S.remove(u.f.group, u.ring); u.trail?.drop(); } V.units.clear(); V.close = null; V.off = 0;
    const B = V.D.board, free = (x, y) => B[y]?.[x] && B[y][x] !== '#' && B[y][x] !== 'o' && B[y][x] !== ' ' && B[y][x] === '.'; let cx = 5, cy = 3, best = -1; for (let y = 2; y < 7; y++) for (let x = 3; x < 9; x++) { let n = 0; for (let a = -1; a <= 2; a++) for (let c = -1; c <= 3; c++) n += free(x + a, y + c) ? 1 : 0; if (n > best && free(x, y) && free(x, y + 1) && free(x, y + 3) && free(x + 2, y)) { best = n; cx = x; cy = y; } } const L = window.__L = { t: 0 }; const far = ['bow', 'piercing', 'volley', 'bolt', 'chain', 'flamestrike', 'light', 'aegis', 'bless', 'nova', 'fast', 'hammer', 'hurt', 'die'].includes(act) ? 3 : 1; V.add(1, WHO, 'hero', cx, cy, side ? 1 : 0, side ? 0 : 1, '#c8281e'); if (BES) V.add(2, BES, 'hero', cx + 2, cy, 0, 1, '#2a55c8'); if (!['idle', 'walk'].includes(act) && !BES) V.add(3, 'toller', 'foe', side ? cx + far : cx, side ? cy : cy + far, side ? -1 : 0, side ? 0 : -1);
    const a = V.units.get(1).A, r = a.root.slice(); for (const u of V.units.values()) { u.ring.visible = false; for (let i = 0; i < 40; i++) u.A.step(1 / 60); }
    L.set = () => { const cams = { tactics: [-0.62, 0.6, 23.2], near: [turn, 0.32, 6.5], front: [turn, 0.12, 5.2], mid: [turn, 0.5, 11] }[CAM]; V.yaw = V.goal.yaw = cams[0]; V.pitch = V.goal.pitch = cams[1]; V.dist = V.goal.dist = cams[2]; const f = [r[0] + (BES ? 1.2 : 0), CAM === 'tactics' ? 0.8 : 1.15, r[1] + (act === 'walk' ? 1 : 0.3)]; V.focus.set(...f); V.goal.focus.set(...f); };
    L.go = () => { if (act === 'walk') V.walk(1, [[cx, cy], [cx, cy + 1], [cx, cy + 2]], 2.1); else if (act === 'hurt') V.struck(1, 3, true, 'any'); else if (act === 'die') V.die(1, 3); else if (act !== 'idle') V.play(1, act, () => { const f = V.units.get(3), h = V.units.get(1).H; if (['bow', 'bolt', 'light', 'piercing', 'volley'].includes(act)) V.shot(1, 3); if (act === 'chain') V.arcTo(1, 3, h); if (act === 'flamestrike') V.called(1, [side ? [cx + far, cy] : [cx, cy + far]], h); if (act === 'hammer') V.fall([side ? [cx + far, cy] : [cx, cy + far]], h, 0.9); if (act === 'nova') V.nova(1, 2, h); if (act === 'aegis' || act === 'fast') V.ward(1, h); if (act === 'bless') V.grace(1, h);  if (f && act !== 'fast') V.struck(3, 1, true, act); }); if (act === 'fast') V.units.get(1).A.plant = true; }; L.set(); for (let i = 0; i < 20; i++) { V.sim(1 / 60); V.frame(1 / 60); L.set(); } L.go();
  }, { WHO, BES, act, CAM, turn: +arg('turn', 0.7), side: !!arg('side') });
  for (const t of at) {
    const c = await page.evaluate((t) => { const V = window.__castle3d.game.view, L = window.__L; while (L.t < t - 1e-6) { const d = Math.min(1 / 60, t - L.t); V.sim(d); V.frame(d); L.t += d; L.set(); } L.set(); V.kick = V.shake = V.punch = 0; V.frame(1e-5); V.render(); const r = V.units.get(1).A.root, p = V.project(V.cam.position.clone().set(r[0], 0.9, r[1])); return p; }, t);
    const big = CAM === 'tactics' && !arg('big'), w = big ? (BES ? 340 : 260) : 520, h = big ? 240 : 640, x = big ? Math.max(0, Math.min(1100 - w, c[0] - (BES ? 100 : w / 2))) : 290, y = big ? Math.max(0, Math.min(700 - h, c[1] - h / 2 - 10)) : 30; const f = `${OUT}/${WHO}-${act}-${String(Math.round(t * 100)).padStart(3, '0')}.png`; await page.screenshot({ path: f, clip: arg('big') && CAM === 'tactics' ? undefined : { x, y, width: w, height: h }, timeout: 90000 }); files.push(f);
  }
  execFileSync('python3', ['-c', `import sys
from PIL import Image
o,*f=sys.argv[1:];I=[Image.open(x).convert('RGB') for x in f];h=I[0].height;n=min(len(I),4 if I[0].width>300 else 6);w=I[0].width;r=-(-len(I)//n);W=Image.new('RGB',(w*n,h*r))
for k,i in enumerate(I):W.paste(i,(k%n*w,k//n*h))
W.save(o,quality=90)`, `${OUT}/${WHO}-${act}-${CAM}.jpg`, ...files]);
}
await b.close(); await server.close();
