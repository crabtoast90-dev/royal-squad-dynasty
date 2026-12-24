// Plays a finished fight back, one event at a time. It never decides anything: every number shown comes from the sim's events.
import { gearText } from '../combat/gear.js';
import { COMBAT } from '../combat/data.js';
import { PLAY } from '../combat/playback.js';
import { art, animOf, frameAt, face, bossOf } from './art.js';
import { MOVES, LEAD } from './moves.js';
import { sound } from './sound.js';
import { createText } from '../combat/text.js';
import { actionHtml } from '../dynasty/action-text.js';

const AB = COMBAT.abilities, side = (s) => (s ? 'red' : 'blue');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// stronger: whose gift action a Signature mastery has just strengthened. faceOf(unit): the character's own portrait (an address), or null for the class's. first: { unit id: actions they have just unlocked }
export function createWatch({ data, fight, field, $, plain, speed, onDone, faceOf = () => null, stronger = [] }) {
  const start = fight.events[0], T = createText(start), U = {}, F = fight.events;
  const totals = {}; for (const u of start.units) totals[u.side + u.cls] = (totals[u.side + u.cls] ?? 0) + 1;
  start.units.forEach((u, i) => {
    U[u.id] = { ...u, seat: i, short: u.name.replace(/^(Blue|Red) /, ''), hp: u.max, ghost: 1, alive: true, rp: data.rules.regularPoints, xp: data.rules.reactionPoints, next: 0, st: 'idle', t: 0, flash: 0, used: {},
      burn: 0, marked: false, stealth: false, frozen: false, immune: false, channel: false, slowed: false, iced: false, shield: u.shield ?? 0, rage: 0, vengeance: false, bless: 0, x: 0, y: 0, move: null };
  });
  let aims = [], reactor = null, i = 0, beat = null, playing = true, stepping = false, ended = false, active = null, aim = null, isPlain = plain, rate = speed, round = 0, turn = 0, card = null, lastSwing = null, chain = [], strip = [], instant = false, finished = false;
  for (const u of Object.values(U)) { const src = faceOf(u); if (src) { u.pic = new Image(); u.pic.src = src; } }   // your own people wear their portrait on their name plate
  const fx = field.fx, C = field.colors, units = () => Object.values(U);

  function place() { for (const u of units()) if (!u.move) [u.x, u.y] = field.home(u); }
  const go = (u, x, y, ms = PLAY.travel) => { if (instant) { u.x = x; u.y = y; return; } u.move = { x0: u.x, y0: u.y, x1: x, y1: y, t: 0, ms }; };
  const goHome = (u) => { const [x, y] = field.home(u); if (Math.abs(u.x - x) + Math.abs(u.y - y) > 2) go(u, x, y); };
  const pop = (u, text, col, size = 34) => { if (!instant) fx.pop(u.x, u.y - field.tall(u) * 0.18, text, col, size * (field.layout.font / 21)); };
  const landed = [];                                          // for the check: was the hit frame showing when the blow landed?
  const seen = (u) => { const m = art.sheets[u.boss ? bossOf(u.cls) : u.cls]?.[u.side]; if (!m || instant) return; const n = animOf(m, u.k), a = m.anims[n], f = frameAt(m, n, u.t, u.hit, u.total); landed.push({ cls: u.cls, k: u.k, ok: u.st === 'attack' && f === a.first + a.hit }); };
  const back = [], look = (list, z, shift) => { if (!instant) field.look(list && !shift && active && U[active].alive && !list.some((u) => u.boss && !u.alive) ? [...list, U[active]] : list, z, shift); }; // whose turn it is stays in the picture, but for a cut-in and the boss's fall
  const snd = (id, u, level) => { if (!instant) sound.play(id, u ? (u.x / field.layout.w) * 2 - 1 : 0, level); };
  const charge = (u, c) => { if (instant) return; const [x, y] = field.chest(u); fx.ring(x, y, 92, 14, C[c], 0.42, 8); fx.spark(x + field.dir(u) * 30, y - 20, 18, C[c], 90, 0.5, -120); };
  // the portrait cut-in: a band across the field with the face, the reaction's name and why it fired. It runs on the fight's own clock.
  let cut = null; const cuts = [], cutEl = $('cutin'), cutImg = cutEl.querySelector('img');
  // an action unlocked since the last fight is called out the first time it fires
  const fresh = [], isNew = (u, k) => { if (!u.fresh?.includes(k) || fresh.some((f) => f.u === u.id && f.k === k)) return false; fresh.push({ u: u.id, k }); return true; };
  function cutIn(u, name, what, why, ms, small, isNew, falls) {
    cuts.push(u.cls); if (instant) return; const own = faceOf(u), im = own ? { src: own } : u.boss && u.cls === 'warrior' ? art.portraits.boss : art.portraits[u.cls]?.[u.side];
    cut = { t: 0, ms }; cutEl.className = `${side(u.side)}${small ? ' small' : ''}${u.slot % 3 ? ' high' : ''}${own ? ' own' : ''}${u.boss ? ' boss' : ''}${isNew ? ' new' : ''}${falls ? ' falls' : ''}`; cutImg.hidden = !im; if (im) cutImg.src = im.src;
    cutEl.querySelector('b').textContent = name; cutEl.querySelector('em').textContent = what; cutEl.querySelector('span').textContent = why ? `Why: ${why}` : ''; $('callout').hidden = true; cutEl.hidden = false; cutStyle();
  }
  function cutStyle() {
    const p = cut.t / cut.ms, a = 1 - (1 - Math.min(1, p / 0.18)) ** 3, z = Math.max(0, (p - 0.88) / 0.12), S1 = cutEl.style;
    S1.setProperty('--in', a.toFixed(3)); S1.setProperty('--drift', p.toFixed(3)); S1.setProperty('--out', z.toFixed(3));
  }
  function cutEnd() { if (!cut) return; cut = null; cutEl.hidden = true; if (!instant && shown) $('callout').hidden = false; }
  const swing = (u, k, hit, total) => { u.st = 'attack'; u.k = k; u.t = 0; u.hit = hit; u.total = total; };

  // ---- words on screen
  const logEl = $('log'); logEl.replaceChildren();
  function log(e, depth = 0) {
    const s = T.line(e); if (!s) return;
    const p = document.createElement('p'); p.textContent = s; p.className = `l-${e.t}`; if (depth) p.style.marginInlineStart = `${Math.min(depth, 5) * 12}px`;
    const who = U[e.u ?? e.by ?? e.to]; if (who && ['act', 'react', 'skip', 'death', 'revive'].includes(e.t)) p.classList.add(side(who.side));
    logEl.append(p); if (!instant) logEl.scrollTop = logEl.scrollHeight;
  }
  let shown = '', over = null, owed = 0;
  function banner(kind, head, sub, who, isNew) {
    shown = head;
    if (instant) return;
    const b = $('callout'); b.className = `${kind} ${who ? side(who.side) : ''}${isNew ? ' new' : ''}`;
    b.innerHTML = `<b>${esc(head)}</b><span>${esc(sub)}</span>`; b.hidden = !!cut; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  }
  function drawChain() {
    if (instant) return;
    $('chain').innerHTML = chain.map((c) => `<li class="${c.kind} ${c.side} ${c.state}" style="margin-inline-start:${Math.min(c.depth, 5) * 14}px"><b>${esc(c.head)}</b><span>${esc(c.sub)}</span>${c.res ? `<em>${esc(c.res)}</em>` : ''}${c.miss ? `<i>${esc(c.miss)}</i>` : ''}</li>`).join('') || '<li class="empty">No action yet.</li>';
    $('chain').scrollTop = $('chain').scrollHeight;
  }
  const root = (head, sub, u, k) => { chain = [{ kind: 'root', depth: 0, head, sub, side: u ? side(u.side) : '', state: 'now', k, u: u?.id }]; drawChain(); };
  // the chain line a result belongs to, so each result is written under the thing that caused it
  const cause = (k, u) => [...chain].reverse().find((c) => c.k === k && c.u === u) ?? chain[0];
  const result = (c, text) => { if (!c || !text) return; c.res = c.res ? `${c.res}. ${text}` : text; drawChain(); };
  const missed = (text) => { const c = chain.findLast((x) => x.state === 'now') ?? chain[0]; if (!c || !text) return; c.miss = c.miss ? `${c.miss}. ${text}` : text; drawChain(); }; // a reaction that stayed quiet: said, but softly
  const reshow = (c) => { if (c?.kind === 'react' && shown !== c.head) banner('react', c.head, `${T.n(c.u)} reacts. Why: ${c.why}`, U[c.u]); };   // back to this reaction after a Bless answered it
  function drawStrip() {
    if (instant) return;
    $('strip').innerHTML = strip.map((c) => { const u = U[c.id]; return `<li class="${side(u.side)} ${c.state} ${u.alive ? '' : 'out'}" data-id="${u.id}">${u.pic || face(u.boss ? bossOf(u.cls) : u.cls, u.side) ? `<img src="${u.pic?.src ?? face(u.boss ? bossOf(u.cls) : u.cls, u.side, 60)}" alt="">` : ''}<b>${u.boss ? 'Boss' : esc(u.short).replace(/ (\d)$/, '<i> $1</i>')}</b><span>${esc(c.text)}</span></li>`; }).join('');
    $('strip').querySelector('.now')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  const setStrip = (id, state) => { for (const c of strip) { if (c.state === 'now' && c.id !== id) c.state = 'done'; if (c.id === id) c.state = state; } drawStrip(); };
  function drawCard() {
    const el = $('card'); el.hidden = !card; if (!card) return; const u = U[card];
    const row = (k, note, off) => `<li class="${off ? 'off' : ''}"><b>${AB[k].name}</b>${u.fresh?.includes(k) ? ' <i class="pill">New</i>' : ''} <em>${note}</em><span>${actionHtml({ combat: data }, k, { ...fight.units.find((x) => x.id === u.id).base, slot: u.order.indexOf(k) }, u.boss)}</span></li>`;
    const reactions = Object.keys(AB).filter((k) => (u.reactions ? u.reactions.includes(k) : !AB[k].add && AB[k].cls === u.cls && AB[k].type === 'reaction'));
    el.innerHTML = `<div class="${side(u.side)}"><b>${esc(u.name)}</b> ${u.hp}/${u.max} health<button class="btn" id="fs-card-x" aria-label="Close">Close</button>${u.ref ? `<button class="btn" type="button" data-person="${esc(u.ref)}">Character card</button>` : ''}</div><ol>${u.order.map((k, j) => row(k, j === u.next ? 'next' : '', false)).join('')}</ol><ul>${reactions.map((k) => { const m = k === 'mending' ? data.reactions.mendingCharges : 1, left = m - (u.used[k] ?? 0); return row(k, left > 0 ? 'ready' : 'used this round', left <= 0); }).join('')}${(u.signs ?? []).map((k) => `<li><b>${esc(data.signs[k].name)}</b> <em>signature</em><span>${esc(data.signs[k].text)}</span></li>`).join('')}${(u.gear ?? []).map((g) => `<li><b>${esc(data.gear[g.id].name)}</b> <em>equipment</em><span>${esc(gearText(g.id, g.by, data.gear))}</span></li>`).join('')}${(u.bonds ?? []).map((k) => `<li><b>${esc(AB[k].name)}</b> <em>bond</em><span>Always fires, once a round</span></li>`).join('')}</ul>`;
    $('card-x').onclick = () => { card = null; drawCard(); };
  }

  // ---- what each event looks like. Returns how long it takes; `at` schedules something inside that time.
  const S = {};
  const run = (e, at) => S[e.t]?.(e, at) ?? 0;
  const depthNow = () => chain.filter((c) => c.kind === 'react' && c.state === 'now').length;
  S.round = (e) => { look(); round = e.n; for (const u of units()) { u.rp = data.rules.regularPoints; u.xp = data.rules.reactionPoints; u.used = {}; u.bless = 0; if (u.frozen) u.frozen = false; } log(e); $('when').textContent = `Round ${round}`; const boss = e.n === 1 && units().find((u) => u.boss); banner('big', e.n > 1 ? `Round ${e.n}` : $('foe-name').textContent, e.n > 1 ? 'All points and abilities are restored' : 'Round 1'); root(e.n > 1 ? `Round ${e.n} begins` : 'Combat starts', e.n > 1 ? 'Points and abilities are full' : `${T.team(fight.first)} goes first when Agility is tied`); { const t = F.slice(i).find((x) => x.t === 'turn'); if (t) line1(t); } if (boss) { cutIn(boss, 'The Boss', `${boss.max} health, and towers over everyone here`, null, PLAY.cutin); look([boss], PLAY.camera.react, -0.2); snd('taiko', boss); return PLAY.cutin + 250; } return PLAY.round; };
  const line1 = (e) => { strip = e.order.map((id) => { const u = U[id]; return { id, state: 'wait', text: u.channel ? 'busy this round' : u.frozen ? 'in Ice Block' : u.rp > 0 ? AB[u.order[u.next]].name : 'no points' }; }); drawStrip(); };
  S.turn = (e) => { turn = e.n; $('when').textContent = `Round ${round}, turn ${turn} of ${data.rules.turnsPerRound}`; log(e); line1(e); banner('small', `Turn ${e.n}`, `${T.n(e.order[0])} is first: highest Agility`); return PLAY.turn; };
  S.next = (e) => { reactor = null; active = e.u; aim = null; aims = []; lastSwing = null; look([U[e.u]], PLAY.camera.act); for (const u of units()) goHome(u); setStrip(e.u, 'now'); return 0; };
  S.turnend = () => { look(); reactor = null; active = null; aim = null; setStrip(null); for (const u of units()) goHome(u); const later = F.slice(i + 1, i + 3); if (later.some((x) => x.t === 'burn')) root('End of the turn', 'Burning units take damage'); else if (turn === data.rules.turnsPerRound) root('End of the round', 'The 3rd turn is over'); return 0; };
  S.act = (e, at) => {
    const u = U[e.u]; if (!e.replay) u.stance = null; u.rp = e.rp; if (!e.replay) u.next = e.next; const line = T.line(e); log(e, e.replay ? 1 : 0);
    if (e.replay) chain.push({ kind: 'sub', depth: 1, head: AB[e.k].name, sub: line, side: side(u.side), state: 'now', k: e.k, u: u.id }); else root(AB[e.k].name, line, u, e.k);
    const first = isNew(u, e.k); drawChain(); banner('act', AB[e.k].name, line.replace(`: ${AB[e.k].name}`, '').replace(' (again)', '') , u, first); active = e.u;
    look([u, ...e.targets.map((t) => U[t])], PLAY.camera.act); aim = e.targets.map((t) => [e.area ? U[t] : u, U[t], U[t].side === u.side ? C.good : C.accent]);
    // the first time ever: the full portrait band, like a reaction's
    if (first) { cutIn(u, AB[e.k].name, u.gift && AB[e.k].gift && stronger.includes(u.ref) ? '50% stronger now' : `${u.short}'s first time`, null, PLAY.cutin, false, true); if (!instant) sound.cue('first'); look([u], PLAY.camera.react, u.slot % 3 ? -0.24 : 0.24); snd('riser', u); snd('impact', u); at(PLAY.cutin - 170, () => look([u, ...e.targets.map((t) => U[t])], PLAY.camera.act)); return PLAY.cutin + PLAY.act * 0.35; }
    return PLAY.act;
  };
  S.shot = (e) => { for (const f of units()) if (f.id !== e.u) goHome(f); // whoever stepped in front of the last shot goes back first
    const u = U[e.u], head = `${AB[e.k].name}, shot ${e.n} of ${e.of}`; aim = [[u, U[e.target], C.accent]]; log(e, 1); chain.push({ kind: 'sub', depth: 1, head, sub: `${T.n(e.u)} on ${T.n(e.target)}`, side: side(u.side), state: 'now', k: e.k, u: e.u }); drawChain(); banner('act', head, `${T.n(e.u)} on ${T.n(e.target)}`, u); return PLAY.shot; };
  // a reaction's own look, for the ones that are not a blow or a heal
  function flourish(e) {
    const m = MOVES[e.k], u = U[e.u], on = m.on === 'target' ? [U[e.target] ?? u] : m.on === 'squad' ? units().filter((f) => f.side === u.side && f.alive) : m.on ? [u] : [];
    if (instant) return; snd(m.snd[2], u); if (m.big) field.shake(6);
    for (const f of on) {
      const [x, y] = field.chest(f), c = C[m.glow];
      if (m.effect === 'aim') { fx.ring(x, y, 130, 34, C.mark, 0.5, 9); fx.ring(x, y, 90, 20, C.mark, 0.7, 6); for (const a of [0, 1.571, 3.142, 4.712]) fx.spark(x + Math.cos(a) * 70, y + Math.sin(a) * 70, 6, C.mark, 60, 0.6, 0); }
      else if (m.effect) field.show(m.effect, f, { size: m.size, frames: m.frames });
      if (c) { fx.ring(x, y, 16, 96, c, 0.6, 9); fx.ring(x, y + 50, 70, 24, c, 0.5, 6); fx.spark(x, y + 40, 46, c, 200, 0.9, -260); }
    }
  }
  S.react = (e, at) => {
    const u = U[e.u], m = MOVES[e.k], small = e.k === 'bless' || AB[e.k].bond || e.cause.why === 'start', cutMs = small ? PLAY.cutinSmall : PLAY.cutin; reactor = u.id; aims.push(aim); if (e.target && e.target !== e.u) aim = [[u, U[e.target], C.reaction]]; u.xp = e.xp; u.used[e.k] = (u.used[e.k] ?? 0) + 1; log(e, e.depth);
    chain.push({ kind: 'react', depth: e.depth, head: `${AB[e.k].name}: ${T.what(e)}`, sub: `${T.n(e.u)}. ${T.why(e)}`, side: side(u.side), state: 'now', id: e.u + e.k, u: e.u, k: e.k, why: T.why(e) }); drawChain();
    const first = isNew(u, e.k); banner('react', `${AB[e.k].name}: ${T.what(e)}`, `${T.n(e.u)} reacts. Why: ${T.why(e)}`, u, first);
    cutIn(u, AB[e.k].name, T.what(e), T.why(e), cutMs, small, first); if (first && !instant) sound.cue('first'); look([u], PLAY.camera.react, u.slot % 3 ? -0.24 : 0.24); snd(small ? 'swing' : 'impact', u, small ? 0.6 : 0.75);
    if (m.anim && !m.strike && !['parry', 'protector', 'mending', 'guardian', 'soothing', 'vigil', 'frostguard'].includes(e.k)) at(cutMs - 160, () => swing(u, e.k, 280, 760));
    at(cutMs - 170, () => look([u, ...(e.target ? [U[e.target]] : [])], PLAY.camera.hit));
    at(cutMs, () => { if (instant) return; const [x, y] = field.chest(u); fx.ring(x, y, 20, 96, C.reaction, 0.5, 9); pop(u, AB[e.k].name, C.reaction, 32); });
    if (m.on) at(cutMs + 120, () => flourish(e));
    return small ? PLAY.reactSmall : PLAY.react;
  };
  S.done = (e) => { const c = [...chain].reverse().find((x) => x.id === e.u + e.k && x.state === 'now'); if (c) c.state = 'done'; const up = [...chain].reverse().find((x) => x.kind === 'react' && x.state === 'now'); reactor = up ? up.u : null; if (aims.length) aim = aims.pop(); drawChain(); return 0; };
  S.redirect = (e) => { const u = U[e.u], f = U[e.from], d = field.dir(f); go(u, f.x + d * 70, f.y + 2); swing(u, 'protector', PLAY.redirect, PLAY.redirect + 300); snd('shield_up', u); look([u, f], PLAY.camera.hit); aims[aims.length - 1] = aims.at(-1)?.map(([a, , c]) => [a, u, c]) ?? null; result(cause('protector', e.u), 'Stepped in front'); return PLAY.redirect; };
  const owns = (id, x) => U[id].signs?.includes(x) || U[id].gear?.some((g) => g.id === x);
  S.hits = (e, at) => {
    const line = cause(e.k, e.by); reshow(line);
    const u = U[e.by], m = MOVES[e.k], T0 = e.hits.map((h) => U[h.to]), one = T0.length === 1, again = lastSwing === e.by + e.k, wind = again ? PLAY.windupAgain : PLAY.windup, melee = m.anim === 'attack' && !m.bolt;
    const land = wind + (m.bolt ? PLAY.flight : m.sky || !melee ? PLAY.area : 0), total = land + PLAY.recover, lead = LEAD[m.hit] ?? 0;
    lastSwing = e.by + e.k; swing(u, e.k, wind, total); snd(m.snd[0], u); look([u, ...T0], one ? PLAY.camera.hit : PLAY.camera.act);
    if (m.charge && !again) { charge(u, m.charge); at(wind * 0.45, () => charge(u, m.charge)); }
    if (melee) {
      const f = T0[0], x = one ? f.x - field.dir(u) * field.layout.strike : u.x + field.dir(u) * 110, y = one ? f.y + 1 : u.y;
      if (m.blink && !instant) { field.show('smoke', u, { size: 0.8, ms: 55 }); at(130, () => { u.move = null; u.x = x; u.y = y; field.show('smoke', u, { size: 0.6, ms: 45 }); }); } else go(u, x, y);
    }
    at(wind, () => { seen(u); snd(m.snd[1], u); if (instant) return; if (m.bolt === 'storm') field.arc(u, T0, PLAY.flight); else if (m.bolt) for (const f of T0) field.bolt(u, f, PLAY.flight, m.bolt, m.big); if (m.sky) field.sky(u, T0, PLAY.area); });
    if (lead) at(Math.max(0, land - lead), () => { if (!instant) for (const h of e.hits) if (h.kind === 'hit') field.show(m.hit, U[h.to], { size: m.size * (h.crit ? 1.3 : 1), flip: u.side, dx: m.hit === 'slash' ? -field.dir(u) * 14 : 0 }); });
    for (const h of e.hits) if (h.kind === 'parry') at(Math.max(0, land - 130), () => { swing(U[h.to], 'parry', 130, 620); if (!instant) field.show('shield', U[h.to], { size: 1, dx: field.dir(U[h.to]) * 34 }); });
    at(land, () => {
      aim = null; log(e, depthNow()); result(line, T.line(e)); if (e.hits.some((h) => h.kind === 'hit')) snd(m.snd[2], T0[0]);
      for (const h of e.hits) {
        const f = U[h.to], [x, y] = field.chest(f);
        if (h.kind === 'dodge') { pop(f, 'Dodge', C.text, 30); snd('swing', f, 0.7); if (!instant && !f.move) { go(f, f.x - field.dir(f) * 46, f.y, 110); back.push(f); } continue; }
        if (h.kind === 'parry') { pop(f, 'Blocked', C.reaction, 36); snd('guard_block', f); if (!instant) { fx.ring(x, y, 10, 90, C.text, 0.4, 10); fx.spark(x, y, 40, C.text, 320, 0.45, 300); field.shake(3); } continue; }
        if (h.kind === 'immune') { pop(f, 'Immune', C.holy, 32); snd('shield_up', f); if (!instant) fx.ring(x, y, 20, 90, C.holy, 0.35, 8); continue; }
        if (h.soak) f.shield = Math.max(0, f.shield - h.soak); f.hp = h.left; f.flash = 1; if (f.hp > 0) { f.st = 'flinch'; f.t = 0; } else { f.alive = false; f.t = 0; }
        pop(f, h.execute ? 'Executed' : `${h.amount}${h.crit ? '!' : ''}`, h.crit || h.execute ? C.accent : C.text, h.crit || h.execute ? 54 : 40);
        if (h.survived) pop(f, 'Last standing', C.holy, 34); if (h.held) pop(f, 'Still standing', C.holy, 34); for (const id of h.why ?? []) if (SIGN[id] || data.gear?.[id]) pop(U[owns(e.by, id) ? e.by : h.to], T.named(id), C.accent, 24);
        if (instant) continue;
        if (h.crit) snd('impact', f); fx.burst(x, y, h.crit ? C.accent : C.text, h.crit ? 14 : 8, h.crit ? 60 : 36); fx.spark(x, y, h.crit ? 60 : 28, m.bolt === 'fire' || m.hit === 'pillar' ? C.burn : m.bolt === 'arcane' ? C.magic : C.text, h.crit ? 380 : 260, 0.5, 300);
        if (m.stars) fx.spark(x, y - 40, 26, C.regular, 150, 0.8, 60);
        field.shake(h.left <= 0 ? 9 : h.crit ? 7 : m.big ? 5 : 2.5);
      }
    });
    at(land + 260, () => { for (const f of back.splice(0)) goHome(f); });
    at(total, () => { goHome(u); });
    return total;
  };
  S.heal = (e, at) => {
    const line = cause(e.k, e.by); reshow(line);
    const u = U[e.by], m = MOVES[e.k], all = [e]; while (F[i + 1]?.t === 'heal' && F[i + 1].k === e.k && F[i + 1].by === e.by) all.push(F[++i]);
    if (e.from) { for (const h of all) { const f = U[h.to]; f.hp = h.left; log(h, depthNow()); if (h.amount) { pop(f, `+${h.amount}`, C.good, 32); tell(f, h.from); } } return PLAY.small; }
    const own = AB[e.k].damage && !AB[e.k].healing, wind = own ? 0 : 300; if (!own) { swing(u, e.k, wind, wind + PLAY.heal); lastSwing = e.by + e.k; snd(m.snd[0], u); if (m.charge) charge(u, m.charge); }
    look([u, ...all.map((h) => U[h.to])], PLAY.camera.hit);
    at(Math.max(0, wind - 100), () => { if (!instant) for (const h of all) if (h.amount) field.show('heal', U[h.to], { size: all.length > 1 ? 0.9 : 1.15 }); });
    at(wind, () => { aim = null; snd('bell', u); if (all.some((h) => h.amount)) snd('shimmer', u); for (const h of all) { const f = U[h.to]; f.hp = h.left; if (h.amount || all.length === 1) { log(h, depthNow()); result(line, T.line(h)); } if (h.amount) pop(f, `+${h.amount}`, C.good, 36); } if (all.every((h) => !h.amount)) pop(U[e.to], 'Already full', C.text, 26); });
    return own ? PLAY.small * 1.6 : wind + PLAY.heal;
  };
  S.point = (e) => { const u = U[e.u]; u[e.type === 'regular' ? 'rp' : 'xp'] = e.left; log(e, depthNow()); result(chain.findLast((c) => AB[c.k]?.steals), T.line(e)); pop(u, e.had ? `−1 ${e.type === 'regular' ? 'Regular' : 'Reaction'}` : 'No point to lose', e.type === 'regular' ? C.regular : C.reaction, 28); return PLAY.small; };
  S.burning = (e) => { U[e.u].burn = data.rules.burnTurns; return 0; };
  S.marked = (e) => { U[e.u].marked = true; if (!instant) { const [x, y] = field.chest(U[e.u]); fx.ring(x, y, 90, 24, C.mark, 0.5, 9); } return 0; };
  // the depth pass: a signature or a piece of equipment doing its part, by name; stances, poison, cleansing
  const SIGN = data.signs, tell = (u, id) => { if (!instant && SIGN[id]) { const [x, y] = field.chest(u); fx.ring(x, y, 20, 100, C.accent, 0.5, 8); fx.spark(x, y, 26, C.accent, 170, 0.6, -80); } pop(u, T.named(id), C.accent, 28); };
  S.perk = (e) => { const u = U[e.u]; log(e, depthNow()); result(chain[0], T.line(e)); tell(u, e.id); if (e.id === 'executioner') u.rp++; if (['executioner', 'echo', 'twinned', 'whirlwind'].includes(e.id)) { banner('act', T.named(e.id), T.line(e).replace(/^.*?: /, ''), u); snd('riser', u, 0.7); return PLAY.skip; } return PLAY.small; };
  S.stance = (e) => { const u = U[e.u]; u.stance = { defend: 'Guarding', focus: 'Focused', slipstream: 'Focused', reckless: 'Exposed' }[e.k]; log(e, depthNow()); result(chain[0], T.line(e)); pop(u, u.stance, e.k === 'reckless' ? C.mark : C.holy, 30); return PLAY.small; };
  S.grow = S.opener = (e) => { log(e, depthNow()); tell(U[e.u], e.id); return 0; };
  S.poisoned = (e) => { U[e.u].poison = data.rules.poisonTurns; log(e, depthNow()); pop(U[e.u], 'Poisoned', C.good, 28); return PLAY.small * 0.6; };
  S.cleansed = (e) => { Object.assign(U[e.u], { burn: 0, poison: 0, slowed: false }); log(e, depthNow()); pop(U[e.u], 'Cleansed', C.holy, 28); return PLAY.small; };
  S.instead = () => 0;
  S.rise = (e) => { const u = U[e.u]; u.alive = true; u.hp = e.left; u.st = 'idle'; log(e, 1); tell(u, e.id); if (!instant) field.show('holy', u, { size: 1.5, ms: 85 }); snd('choir', u); return PLAY.revive; };
  S.buff = (e) => { const u = U[e.u]; if (e.k === 'vanish') u.stealth = true; if (e.k === 'enrage') u.rage = e.n; if (e.k === 'stealth') u.stealth = true; if (e.k === 'iceblock') u.frozen = true; if (e.k === 'vengeance') { u.vengeance = true; u.immune = true; } if (e.k === 'bless') u.bless = e.n; return 0; };
  S.shield = (e) => { const u = U[e.u]; if (AB[e.k].type === 'sign') tell(u, e.k); u.shield = e.total; log(e, depthNow()); result(cause(e.k, e.by), T.line(e)); pop(u, `Shield ${e.total}`, C.holy, 32); snd('shield_up', u, 0.7); if (!instant) { const [x, y] = field.chest(u); fx.ring(x, y, 20, 90, C.holy, 0.4, 8); } return PLAY.small; };
  S.slowed = (e) => { const u = U[e.u]; u.slowed = true; log(e, depthNow()); result(chain[0], T.line(e)); pop(u, 'Slowed', C.reaction, 30); return PLAY.small; };
  S.iced = (e) => { const u = U[e.u]; u.slowed = false; u.iced = true; log(e, depthNow()); result(chain[0], T.line(e)); pop(u, 'Frozen', C.reaction, 36); snd('shimmer', u); if (!instant) field.show('ice', u, { size: 1.2, frames: [0, 5] }); return PLAY.small; };
  S.again = (e) => { const u = U[e.u]; u.rp++; log(e); banner('act', 'Second wind', `${u.short} acts again after a kill`, u); return PLAY.skip; };
  S.unstealth = (e) => { U[e.u].stealth = false; log(e); return 0; };
  const saidSpent = new Set(); // "already used": once a round for each, or it buries the results
  S.spent = (e) => { const key = `${round}:${e.u}:${e.k}`; if (saidSpent.has(key)) return 0; saidSpent.add(key); log(e, depthNow() + 1); missed(T.line(e)); return 0; };
  S.fade = (e) => { const u = U[e.u]; if (e.k === 'iceblock') { u.frozen = false; if (!instant) field.show('ice', u, { size: 1.4, frames: [5, 8], ms: 90 }); snd('shimmer', u); } else u.immune = false; log(e); return 0; };
  S.channel = (e) => { const u = U[e.u]; u.channel = true; return PLAY.small; };
  S.cancelled = (e) => { log(e, 1); result(chain[0], 'Cancelled, and the point is spent'); aim = null; pop(U[e.u], 'Cancelled', C.reaction, 40); snd('counter', U[e.u]); if (!instant) field.shake(4); return PLAY.small * 2; };
  S.fizzle = (e) => { log(e, 1); banner('act', `${AB[e.k].name} fizzles`, `${T.n(e.u)}: ${e.why}`, U[e.u]); return PLAY.skip; };
  S.skip = (e) => { log(e); const u = U[e.u]; if (e.why === 'iced') { u.iced = false; u.rp = e.rp; } root('Skipped', T.line(e), u); banner('act', `${u.short} cannot act`, T.line(e).replace(/^.*: /, '').replace(/^./, (c) => c.toUpperCase()), u); return PLAY.skip; };
  // a reaction that rolled badly: never a pause. The panel names only the ones a player waits for; the log has them all.
  S.unlucky = (e) => { log(e, depthNow() + 1); if (e.told) missed(T.line(e)); return 0; };
  S.denied = (e) => { log(e, depthNow() + 1); result(chain.at(-1), T.line(e)); pop(U[e.u], 'No Reaction points', C.reaction, 26); return PLAY.small; };
  S.note = (e) => { log(e, 1); banner('act', 'Ice Block did not answer', `${AB[e.k].name} can hit several enemies: it stops only single-target actions`, U[e.u]); return PLAY.note; };
  // who struck the last blow, in words
  const blow = (id) => { for (let j = i; j >= 0 && j > i - 12; j--) { const x = F[j]; if (x.t === 'burn' && x.u === id) return x.poison ? 'Killed by poison' : 'Killed by burning'; if (x.t === 'hits' && x.hits.some((h) => h.to === id && h.left <= 0)) return `${T.n(x.by)}: ${AB[x.k].name}`; } return ''; };
  S.death = (e) => { const u = U[e.u], mine = !!u.ref, boss = u.boss; if (u.alive) { u.alive = false; u.t = 0; } u.hp = 0; u.st = 'idle'; Object.assign(u, { burn: 0, poison: 0, stance: null, marked: false, stealth: false, frozen: false, immune: false, bless: 0, channel: false, slowed: false, iced: false, shield: 0 }); log(e, depthNow()); drawStrip(); pop(u, boss ? `${u.name} falls` : 'Defeated', boss ? C.accent : C.mark, boss ? 60 : 34); snd('knockout', u); look([u], boss ? PLAY.camera.react : PLAY.camera.hit); goHome(u);
    if (boss) { snd('finisher', u); if (!instant) { field.shake(16); const [x, y] = field.chest(u); fx.ring(x, y, 30, 260, C.accent, 0.9, 14); fx.spark(x, y, 90, C.accent, 460, 1.1, 200); } cutIn(u, `${u.name} falls`, blow(e.u), null, PLAY.cutin * 1.25, false, false, true); return PLAY.cutin * 1.25 + 500; }
    if (mine) { cutIn(u, `${u.short} falls`, blow(e.u), null, PLAY.cutinSmall, true, false, true); return PLAY.cutinSmall + 200; }
    return F.slice(i + 1, i + 9).find((x) => x.t !== 'grow')?.t === 'death' ? 0 : PLAY.death; }; // (a killer growing stronger does not split those who fall together)
  S.revive = (e) => { const u = U[e.u]; u.alive = true; u.hp = e.left; u.st = 'idle'; if (turn === data.rules.turnsPerRound || F[i - 1]?.t === 'round') U[e.by].channel = false; else if (U[e.by].channel) U[e.by].channel = 'done'; log(e); root('Resurrection completes', T.line(e), u); banner('react', 'Resurrection completes', T.line(e), u); if (!instant) { const [x, y] = field.chest(u); field.show('holy', u, { size: 1.5, ms: 85 }); snd('choir', u); look([u], PLAY.camera.react); fx.ring(x, y, 20, 140, C.holy, 0.7, 12); fx.spark(x, y, 50, C.holy, 260, 0.7, -60); } return PLAY.revive; };
  S.revivelost = (e) => { log(e, 1); pop(U[e.u], 'Revive lost', C.mark, 32); return PLAY.small; };
  S.pay = (e) => { const u = U[e.u]; u.hp = e.left; u.flash = 0.4; log(e, depthNow()); tell(u, e.id); pop(u, `−${e.amount}`, C.red, 26); return PLAY.small; };
  S.burn = (e) => { look(); snd('fire', null, 0.7); banner('burn', e.poison ? 'Poison' : 'Burn', `End of the turn: ${e.poison ? 'poison does its work' : 'every burning unit takes damage'}`); const all = [e]; while (F[i + 1]?.t === 'burn' && !F[i + 1].poison === !e.poison) all.push(F[++i]); for (const b of all) { const u = U[b.u]; u.hp = b.left; u[b.poison ? 'poison' : 'burn'] = b.turns; u.flash = 0.7; log(b); pop(u, String(b.amount), b.poison ? C.good : C.burn, 32); if (b.left <= 0) { u.alive = false; u.t = 0; } if (!instant) { const [x, y] = field.chest(u); field.show('pillar', u, { size: 0.6, ms: 60 }); fx.spark(x, y, 24, C.burn, 160, 0.6, -120); } } return PLAY.burn; };
  S.end = (e) => { look(); log(e); active = null; aim = null; ended = true; const w = e.winner; if (!instant) sound.sting(w === 0); over = () => banner(`big ${w === 0 ? 'won' : 'lost'}`, w === null ? 'Nobody can win' : `${T.team(w)} wins`, w === null ? `Stopped after ${data.rules.maxRounds} rounds` : `Round ${e.round}, turn ${e.turn}`); over(); return PLAY.end; };
  const MAJOR = new Set(['act', 'react', 'hits', 'heal', 'burn', 'skip', 'death', 'revive', 'note', 'turn', 'round', 'fizzle', 'cancelled', 'end']);

  function begin() {
    while (!beat && i < F.length) {
      const e = F[i], marks = []; const dur = run(e, (t, fn) => marks.push({ t, fn })); i++;
      if (card) drawCard();
      if (instant || dur <= 0) { for (const m of marks) m.fn(); continue; }
      beat = { t: 0, dur, marks, major: MAJOR.has(e.t) };
    }
    if (!beat && i >= F.length && !finished) { finished = true; playing = false; onDone(); }
  }
  function move(ms) {
    if (cut) { cut.t += ms; if (cut.t >= cut.ms - 1e-6) cutEnd(); else cutStyle(); }
    for (const u of units()) {
      u.t += ms; if ((u.st === 'attack' && u.t >= u.total) || (u.st === 'flinch' && u.t >= 330)) { u.st = 'idle'; u.t = 0; }
      if (u.move) { const m = u.move; m.t += ms; const p = Math.min(1, m.t / m.ms); u.x = m.x0 + (m.x1 - m.x0) * p; u.y = m.y0 + (m.y1 - m.y0) * p - Math.sin(p * Math.PI) * 26; if (p >= 1) { u.x = m.x1; u.y = m.y1; u.move = null; } }
      u.flash = Math.max(0, u.flash - ms / 160); u.ghost += (Math.max(0, u.hp / u.max) - u.ghost) * Math.min(1, ms / 220);
    }
  }
  cutEl.hidden = true; field.clear(); place(); begin();
  return {
    update(real, seen = true) {   // seen: is this frame looked at? The test clock runs many steps and draws only the last.
      real /= PLAY.pace; let ms = playing || stepping ? real * rate : 0; const shown = playing || stepping ? ms : 0;
      while (ms > 0 && (playing || stepping)) {
        if (!beat) { begin(); if (!beat) break; }
        const next = Math.min(beat.dur, ...beat.marks.map((m) => m.t)), left = Math.max(0, Math.min(ms, next - beat.t)); beat.t += left; ms -= left; move(left);
        beat.marks = beat.marks.filter((m) => (m.t <= beat.t + 1e-6 ? (m.fn(), false) : true));
        if (beat.t >= beat.dur - 1e-6) { const major = beat.major; beat = null; if (stepping && major) { stepping = false; break; } begin(); }
      }
      if (finished) move(real);
      if (!playing && !stepping && !finished) for (const u of units()) u.flash = Math.max(0, u.flash - real / 160);
      owed += playing || stepping ? Math.max(shown, 0.001) : real; if (!seen) return; const dt = owed; owed = 0;
      field.draw(U, { dt, plain: isPlain, active, aim, reactor });
    },
    play(on) { playing = on; if (on) stepping = false; },
    step() { playing = false; stepping = true; if (beat && beat.t > 0 && !beat.marks.length) { beat = null; cutEnd(); begin(); } },
    skip() { cutEnd(); instant = true; if (beat) { for (const m of beat.marks) m.fn(); beat = null; } begin(); instant = false; for (const u of units()) { u.move = null; u.st = 'idle'; } place(); field.clear(); logEl.scrollTop = logEl.scrollHeight; drawStrip(); drawChain(); over?.(); },
    setSpeed(v) { rate = v; }, setPlain(v) { isPlain = v; }, resize() { for (const u of units()) u.move = null; place(); },
    tap(x, y) { const u = units().map((v) => { const [hx, hy] = field.home(v); return [Math.hypot(hx - x, (hy - 60 - y) * 0.8), v]; }).sort((a, b) => a[0] - b[0])[0]; card = u && u[0] < 110 && card !== u[1].id ? u[1].id : null; drawCard(); },
    state: () => ({ landed, fresh, cuts, cutin: !!cut, effects: field.effects(), zoom: field.zoom, field: [field.layout.w, field.layout.h], applied: i, of: F.length, playing, stepping, ended, finished, round, turn, callout: $('callout').textContent, units: units().map((u) => ({ id: u.id, name: u.name, ref: u.ref ?? null, boss: !!u.boss, shield: u.shield, hp: u.hp, alive: u.alive, rp: u.rp, xp: u.xp, st: u.st, home: field.home(u), x: Math.round(u.x) })) }),
  };
}
