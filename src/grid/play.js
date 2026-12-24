// The grid fight you play: choosing who goes where, then turns. The rules are in sim.js; this turns taps into orders and shows what they would do.
//   const G1 = createGridFight({ root, G, faceOf, now });  G1.open({ fight or setup, onDone })
// A tap picks; a second tap on the same thing does it. That works the same with a mouse and with a finger.
import { createBoard } from './board.js';
import { GRID_UI as UI, abilityText } from './data.js';
import * as S from './sim.js';
import { sound } from '../fight/sound.js';
import { place } from '../fight/art.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function createGridFight({ root, G, faceOf = () => null }) {
  root.innerHTML = `<div class="g-top"><b class="g-name"></b><span class="g-turn" aria-live="polite"></span><button class="btn g-reach" type="button" aria-pressed="false"><span class="g-long">Enemy </span>reach</button><button class="btn g-speed" type="button">1×</button><button class="btn g-mute" type="button"></button><button class="btn g-leave" type="button">Leave</button></div>
    <div class="g-mid"><canvas class="g-board" aria-label="The board"></canvas></div><aside class="g-team" aria-label="Your fighters"></aside><section class="g-info" aria-live="polite"></section>`;
  const $ = (q) => root.querySelector(q), canvas = $('.g-board'), board = createBoard(canvas, G, UI);
  let f = null, setup = null, sel = null, to = null, mode = 'move', aim = null, look = null, reach = false, done = null, opts = {}, message = '', stats = null, faces = {}, offered = false;
  const mine = () => S.alive(f, 0), unit = (id) => S.byId(f, id), me = () => (sel ? { ...unit(sel), x: to[0], y: to[1] } : null);
  const face = (u) => faces[u.id] ?? faceOf(u) ?? `cutins/${u.cls}-${u.side ? 'red' : 'blue'}.webp`;

  function open(o) {                                        // o: { board, mine, foes, seed, starts, limit, onDone, onLeave, name, place }
    placed = false; opts = o; done = o.onDone; sel = to = aim = look = null; mode = 'move'; reach = false; message = ''; stats = { orders: 0, abilities: 0, ready: 0, side: 0, behind: 0, dealt: 0, bonus: 0, playing: 0, deeds: {} };
    place(''); setField(o.board.field); root.hidden = false; $('.g-name').textContent = o.name ?? o.board.name; $('.g-leave').hidden = !o.onLeave;
    const B = S.readBoard(G, o.board); setup = { starts: B.starts, all: o.mine.map((u, i) => ({ ...u, seat: i, spot: u.spot ?? null })), pick: null, limit: Math.min(G.squad, o.limit ?? G.squad, o.mine.length) };
    begin(); sound.music('battle'); if (o.resume) { setup = null; S.replay(G, f, o.resume); board.load(f); if (f.over) { fit(); render(); finish(); return; } } fit(); render();
  }
  function setField(name) { const byField = { night: 'Night Knives', ember: 'Ember Court', hunt: 'The Hunt', boss: 'The Warlord' }; place(byField[name] ?? ''); }
  // the fight as it stands while you are still placing people: rebuilt after every change
  function begin() {
    if (opts.squad) { const on = setup.all.filter((u) => u.spot).map((u) => u.ref); setup.all = setup.all.map((u) => ({ ...opts.squad(u.ref, on), seat: u.seat, spot: u.spot })); } // the era: who stands together changes their numbers
    const chosen = setup.all.filter((u) => u.spot).sort((a, b) => a.seat - b.seat);
    f = S.newFight(G, { board: opts.board, mine: chosen.map((u) => ({ ...u, x: u.spot[0], y: u.spot[1] })), foes: opts.foes, seed: opts.seed }); board.load(f);
  }
  const ready = () => mine().filter((u) => !u.done), busy = () => board.busy;

  // ---- what lights up
  function marks() {
    const m = { cells: [], labels: [], lines: [], ring: sel, target: look && unit(look)?.side ? look : null, cuts: {}, targets: [] }, put = (x, y, col, a, extra) => m.cells.push({ x, y, col, a, ...extra });
    if (busy()) { board.marks = reach ? threatMarks(m, f) : m; return; }
    if (setup) { for (const [x, y] of setup.starts) put(x, y, 'start', setup.pick != null ? 0.34 : 0.2); const p = setup.pick != null && setup.all[setup.pick]; if (p?.spot) m.ring = f.units.find((u) => !u.side && u.x === p.spot[0] && u.y === p.spot[1])?.id; if (look) enemyMarks(m, look); else if (reach) threatMarks(m, f); board.marks = m; return; }
    if (sel) {
      const u = unit(sel), from = me(), can = S.moves(G, f, u);
      if (reach) threatMarks(m, ghost());
      if (mode === 'move') { for (const c of can.values()) put(c.x, c.y, 'move', c.x === to[0] && c.y === to[1] ? 0.5 : 0.27); for (const t of S.alive(f, 1)) if ([...can.values()].some((c) => S.inReach(u, c, t))) { m.targets.push(t.id); put(t.x, t.y, 'danger', S.inReach(u, from, t) ? 0.4 : 0.16); } }
      else for (const k of new Set(S.aims(G, f, u, from).flatMap((a) => a.cells.map((c) => c.join())))) { const [x, y] = k.split(',').map(Number); put(x, y, 'accent', 0.13); }
      if (aim) { for (const [x, y] of aim.cells) put(x, y, aim.heals.length ? 'holy' : 'accent', 0.42); if (aim.land) put(aim.land[0], aim.land[1], 'move', 0.6);
        const a = mode === 'ability' ? G.abilities[u.ability] : null; for (const t of aim.hits) { const b = S.blow(G, u, from, t, a); m.cuts[t.id] = b.amount; m.labels.push({ id: t.id, text: `−${b.amount}`, sub: b.dodge ? `dodges ${b.dodge}%` : b.amount >= t.hp ? 'kills' : b.plate ? 'shield' : b.thick ? 'too thick' : b.side === 'flat' || b.side === 'front' ? '' : b.side, col: b.dodge || b.plate || b.thick ? 'mark' : b.side === 'behind' || b.amount >= t.hp ? 'good-side' : 'accent' }); }
        for (const t of aim.heals) { const n = S.healOf(u, a, t); if (n) m.labels.push({ id: t.id, text: `+${n}`, col: 'good' }); } }
    } else if (look) enemyMarks(m, look); else if (reach) threatMarks(m, f);
    board.marks = m;
  }
  const ghost = () => { const c = S.clone(f), u = c.units.find((x) => x.id === sel); [u.x, u.y] = to; return c; };
  function threatMarks(m, g) { for (const [k, l] of S.threat(G, g)) { const [x, y] = k.split(',').map(Number); m.cells.push({ x, y, col: 'danger', a: 0.1 + 0.07 * Math.min(4, l.length), n: String(l.length), edge: false, inset: 1 }); } return m; }
  function enemyMarks(m, id) {
    const u = unit(id); if (!u?.alive) return; m.target = id; if (!u.side) { m.ring = id; return; }
    for (const k of S.threat(G, f, id).keys()) { const [x, y] = k.split(',').map(Number); m.cells.push({ x, y, col: 'danger', a: 0.24, edge: false, inset: 2 }); }
    const p = mine().length && S.intent(G, f, id); if (p?.do === 'attack' && !setup) { m.lines.push([id, p.target, 'danger']); m.cuts[p.target] = p.blow.amount; m.labels.push({ id: p.target, text: `−${p.blow.amount}`, sub: p.blow.side === 'front' ? '' : p.blow.side, col: 'mark' }); }
    if (p?.do === 'mend') m.lines.push([id, p.target, 'good']);
  }

  // ---- the panels
  const bar = (u) => `<span class="g-bar"><i style="width:${(100 * u.hp) / u.max}%"></i></span>`;
  const reachWords = (u) => (u.reach[0] === u.reach[1] ? `${u.reach[0]} square` : `${u.reach[0]} to ${u.reach[1]} squares`);
  function team() {
    const list = setup ? setup.all.map((u) => ({ ...u, id: u.spot ? f.units.find((x) => !x.side && x.x === u.spot[0] && x.y === u.spot[1]).id : null, hp: u.hp ?? u.max })) : f.units.filter((u) => !u.side).map((u) => { const v = busy() && board.view(u.id); return v ? { ...u, hp: v.hp, alive: v.alive } : u; }); // while blows play out: only those that have landed
    $('.g-team').classList.toggle('many', list.length > 6); $('.g-team').innerHTML = list.map((u, i) => { const cd = setup ? 0 : S.waitFor(f, u), state = setup ? (u.spot ? 'In' : 'Bench') : !u.alive ? 'Down' : u.done ? 'Done' : ''; const on = setup ? setup.pick === i : sel === u.id || look === u.id;
      return `<button class="g-chip${on ? ' on' : ''}${(setup ? !u.spot : !u.alive || u.done) ? ' off' : ''}" type="button" data-i="${setup ? i : u.id}"><img src="${face({ ...u, side: 0 })}" alt=""><span><b>${esc(u.label ?? u.name)}</b>${bar(u)}<em>${setup ? `<i>${state}</i><span class="g-long"> · ${u.max}</span>` : `${u.hp}/${u.max}${state ? `<i> · ${state}</i>` : ''}`}</em><em class="g-ab${cd ? '' : ' up'}"><span class="${setup && u.ref ? '' : 'g-long'}">${esc(G.abilities[u.ability].name)}${setup ? '' : ' '}</span>${setup ? '' : cd ? `in ${cd}` : 'ready'}</em></span></button>`; }).join('');
    $('.g-team').querySelectorAll('.g-chip').forEach((b) => { b.onclick = () => { if (busy()) return; if (setup) { setup.pick = setup.pick === +b.dataset.i ? null : +b.dataset.i; look = null; message = ''; sound.cue('tap'); render(); } else tapUnit(b.dataset.i); }; });
  }
  const btn = (id, label, on = true, cls = '') => `<button class="btn ${cls}" type="button" data-do="${id}"${on ? '' : ' disabled'}>${label}</button>`;
  function head(u, extra = '') { return `<header><img src="${face(u)}" alt=""><div><b>${esc(u.label ?? u.name)}</b><span>${u.side || !u.ref ? '' : `${esc(G.classes[u.cls].name)} · `}${u.hp ?? u.max}/${u.max} health${extra}</span></div></header>`; }
  function aboutFoe(u) { const k = G.foes[u.kind] ?? u, p = !setup && mine().length ? S.intent(G, f, u.id) : null, b = p?.blow;
    return `${head(u, u.kind ? ` · ${esc(k.type)}` : '')}<p class="g-know">${esc(u.know ?? k.know)}</p><p class="g-answer"><b>Answer</b> ${esc(u.answer ?? k.answer)}</p><p>Moves ${u.move}, ${u.mend ? `mends ${Math.round((u.mend * u.power) / 100)}, or hits` : 'hits'} for ${Math.round((u.hit * u.power) / 100)} at ${reachWords(u)}.</p>${p ? `<p class="g-next"><b>If you ended the turn now</b> ${p.do === 'stunned' ? 'it would lose its turn.' : p.do === 'attack' ? `it would hit ${esc(unit(p.target).label)} for ${b.amount}${UI.sides[b.side] ? `, ${UI.sides[b.side]}` : ''}.` : p.do === 'mend' ? `it would heal ${esc(unit(p.target).label)}.` : `it could reach nobody, and would walk toward ${esc(unit(p.target).label)}.`}</p>` : ''}`; }
  function aboutMine(u) { return `${head(u)}<p>Moves ${u.move}. ${esc(G.classes[u.cls].basic)}: ${Math.round((u.hit * u.power) / 100)} at ${reachWords(u)}.${u.crit ? ` ${u.crit}% critical.` : ''}${u.dodge ? ` Dodges ${u.dodge}%, never from behind.` : ''}${u.armor ? ` Armor ${u.armor}%.` : ''}</p><p class="g-abil"><b>${esc(G.abilities[u.ability].name)}</b> ${esc(abilityText(G, u))} Then ready again ${G.rules.cooldown} turns later.</p>${u.note ? `<p class="g-note">${esc(u.note)}</p>` : ''}`; }
  function forecast(u) {
    const a = mode === 'ability' ? G.abilities[u.ability] : null, from = me(), rows = aim.hits.map((t) => { const b = S.blow(G, u, from, t, a); return `<li><b>${esc(t.label)}</b> <span>${t.hp} → ${Math.max(0, t.hp - b.amount)}</span> <em>${[UI.sides[b.side], b.plate ? 'its shield takes most of it' : '', b.thick ? 'too thick for an area' : '', b.crit && b.amount < t.hp ? `${b.crit}% critical for ${b.big}` : '', b.dodge ? `it dodges ${b.dodge} in 100` : '', a?.stun && b.amount < t.hp ? 'loses its next turn' : ''].filter(Boolean).join(', ')}</em></li>`; });
    for (const t of aim.heals) { const n = S.healOf(u, a, t); if (n) rows.push(`<li class="heal"><b>${esc(t.label)}</b> <span>${t.hp} → ${t.hp + n}</span></li>`); }
    return `<ul class="g-fore">${rows.join('')}</ul>`;
  }
  function info() {
    const el = $('.g-info'); let h = '';
    if (busy()) h = `<p class="g-wait">${board.turn?.side ? 'The enemy is moving.' : ''}</p>`;
    else if (setup) {
      const n = setup.all.filter((u) => u.spot).length, p = setup.pick != null ? setup.all[setup.pick] : null;
      h = look && unit(look)?.side ? aboutFoe(unit(look)) : p ? `${aboutMine({ side: 0, ...p })}` : `<h2>${esc(opts.title ?? 'Place your fighters')}</h2><p>${esc(opts.board.hint)}</p><p class="g-soft">Tap a fighter, then a gold square. Tap an enemy to read it.</p>`;
      h += `${message ? `<p class="g-msg">${esc(message)}</p>` : ''}<div class="g-acts">${btn('fight', canStart() ? 'Start the fight' : `Choose ${setup.limit - n} more`, canStart(), 'primary')}${p && opts.onCard ? btn('card', `${esc(p.name)}'s card and equipment`) : ''}</div>`;
    } else if (sel) {
      const u = unit(sel), moved = to[0] !== u.x || to[1] !== u.y, cd = S.waitFor(f, u), a = G.abilities[u.ability], next = outlook(aim ? { id: sel, to, do: mode === 'ability' ? 'ability' : 'attack', at: aim.at } : { id: sel, to, do: 'wait' });
      h = `${aim ? `${head(u, ` · ${mode === 'ability' ? esc(a.name) : esc(G.classes[u.cls].basic)}`)}${forecast(u)}` : aboutMine(u)}${message ? `<p class="g-msg">${esc(message)}</p>` : ''}<p class="g-out">${next}</p>
        <div class="g-acts">${btn('go', mode === 'ability' ? `Use ${esc(a.name)}` : aim ? 'Attack' : 'Pick a target', !!aim, 'primary')}${mode === 'ability' ? btn('back', 'Back to moving', true, 'abil') : btn('ability', cd ? `${esc(a.name)} in ${cd}` : esc(a.name), !cd, 'abil')}${btn('wait', moved ? 'Move and wait' : 'Wait here')}${btn('cancel', 'Cancel')}</div>`;
    } else if (look) h = unit(look).side ? aboutFoe(unit(look)) : `${aboutMine(unit(look))}<p class="g-soft">Has already gone this turn.</p>`;
    else h = `${message ? `<p class="g-msg">${esc(message)}</p>` : ''}<h2>${ready().length === mine().length ? 'Your turn' : `${ready().length} left to go`}</h2><p>Tap one of yours to move it. Tap an enemy to see what it can reach and who it would go for.</p><p class="g-soft">Hits from the side do ${Math.round((G.rules.side - 1) * 100)}% more, from behind ${Math.round((G.rules.behind - 1) * 100)}% more. The arrow shows which way someone faces: the way they last moved or hit.</p><p class="g-out">${outlook()}</p><p class="g-soft">Rocks stop walking and Piercing Shot. Other shots and spells go over them.</p>`;
    if (!busy() && !setup && !sel) h += `<div class="g-acts">${btn('end', ready().length ? 'End turn' : 'Next', true, ready().length ? '' : 'primary')}</div>`;
    el.innerHTML = h; el.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => press(b.dataset.do); });
  }
  // What the enemy would do if the turn ended after this order (or now), with luck left out: the real enemy turn, played on a copy.
  function outlook(o) {
    const c = S.clone(f), no = () => false, had = c.units.filter((u) => !u.side && u.alive).map((u) => [u.id, u.label]); try { if (o) S.act(G, c, o, no); } catch { return ''; } if (c.over) return 'This ends the fight.';
    const lost = {}, ev = S.enemyTurn(G, c, no); for (const e of ev) if (e.t === 'hit' && byIdSide(e.u)) for (const h of e.hits) lost[h.to] = (lost[h.to] ?? 0) + h.dealt;
    const l = had.filter(([id]) => lost[id]).map(([id, n]) => `<b>${esc(n)}</b> −${lost[id]}${S.byId(c, id).alive ? '' : ' and down'}`); return `${o ? 'If the turn ended after this' : 'If the turn ended now'}: ${l.length ? l.join(', ') : 'nobody would be hit'}.`;
  }
  const byIdSide = (id) => unit(id).side;
  let placed = false, seenNow = '';
  function render() {
    if (!f) return; $('.g-turn').textContent = setup ? '' : `Turn ${Math.min(busy() && board.turn ? board.turn.turn : f.turn, G.rules.turnLimit)}`; const r = $('.g-reach'); r.setAttribute('aria-pressed', reach); $('.g-speed').textContent = `${board.rate}×`; $('.g-mute').textContent = sound.muted ? 'Muted' : 'Sound';
    root.classList.toggle('busy', busy()); marks(); team(); info();
  }

  // ---- taps
  function press(k) {
    if (busy() && !['reach', 'speed', 'mute', 'leave'].includes(k)) return; message = '';
    if (k === 'reach') { reach = !reach; look = null; sound.cue('tap'); }
    if (k === 'speed') { board.rate = board.rate === 1 ? 2 : board.rate === 2 ? 3 : 1; sound.cue('tap'); }
    if (k === 'mute') sound.mute(!sound.muted);
    if (k === 'leave') { opts.onLeave?.(); return; }
    if (k === 'card' && setup) { opts.onCard?.(setup.all[setup.pick].ref); return; }
    if (k === 'fight' && setup && canStart()) { setup = null; look = null; sound.cue('march'); placed = true; opts.onPlaced?.(f.units.filter((u) => !u.side).map((u) => ({ ref: u.ref, cls: u.cls, spot: [u.x, u.y] }))); run([{ t: 'side', side: 0, turn: 1 }]); return; }
    if (k === 'cancel') drop();
    if (k === 'back') { mode = 'move'; aim = null; }
    if (k === 'ability' && sel) openAbility();
    if (k === 'wait' && sel) { order({ id: sel, to, do: 'wait' }); return; }
    if (k === 'go' && aim) { order({ id: sel, to, do: mode === 'ability' ? 'ability' : 'attack', at: aim.at }); return; }
    if (k === 'end') { endTurn(); return; }
    render();
  }
  function drop() { if (sel) { const u = unit(sel), v = board.view(sel); v.path = null; v.hop = 0; v.x = u.x; v.y = u.y; board.turnTo(sel, u.f); } sel = to = aim = null; mode = 'move'; }
  function select(id) { drop(); look = null; const u = unit(id); sel = id; to = [u.x, u.y]; sound.cue('tap'); }
  function tapUnit(id) { const u = unit(id); message = ''; if (!u.alive) return; if (sel === id && mode === 'move') drop(); else if (!u.side && !u.done) select(id); else { drop(); look = look === id ? null : id; sound.cue('hover'); } render(); }
  function openAbility() {
    const u = unit(sel), all = S.aims(G, f, u, me()); if (!S.isReady(f, u)) return; mode = 'ability'; sound.cue('tap'); const val = (a) => a.hits.reduce((n, t) => { const b = S.blow(G, u, me(), t, G.abilities[u.ability]); return n + Math.min(t.hp, b.amount) + (b.amount >= t.hp ? 40 : 0); }, 0) + a.heals.reduce((n, t) => n + Math.min(t.max - t.hp, G.abilities[u.ability].heal), 0);
    aim = all.filter(S.useful).sort((a, b) => val(b) - val(a))[0] ?? null; offered = !!aim; if (!aim) message = 'Nobody in reach from this square. Go back and move closer.';
  }
  function goTo(x, y) { const v = board.view(sel), m = S.moves(G, f, unit(sel)).get(`${x},${y}`); if (!m) return; to = [x, y]; aim = null; const was = [Math.round(v.x), Math.round(v.y)], path = was[0] === unit(sel).x && was[1] === unit(sel).y ? S.pathTo(m) : [was, [x, y]]; board.walk(sel, path); sound.cue('place'); }
  // the best square to hit someone from: from behind if it can, then the side; a bow or a spell stays as far off as it can; then the shortest walk
  function bestSquare(u, t) { let best = null; for (const c of S.moves(G, f, u).values()) if (S.inReach(u, c, t)) { const v = S.expected(S.blow(G, u, c, t)) * 10 + (u.reach[1] > 1 ? S.dist(c, t) : 0) - c.n * 0.1; if (!best || v > best.v) best = { v, c }; } return best?.c; }
  function tap(x, y) {
    if (busy() || !f) return; const o = S.at(f, x, y); message = '';
    if (setup) { tapSetup(x, y, o); if (setup) render(); return; }
    if (!sel) { if (o) tapUnit(o.id); else { look = null; render(); } return; }
    const u = unit(sel);
    if (mode === 'ability') {
      const all = S.aims(G, f, u, me()), on = all.filter((a) => a.cells.some(([p, q]) => p === x && q === y)), pick = on.find((a) => a.at[0] === x && a.at[1] === y) ?? on.find(S.useful) ?? on[0];
      if (aim && (pick?.at.join() === aim.at.join() || (aim.cells.some(([p, q]) => p === x && q === y) && !on.some((a) => a.at[0] === x && a.at[1] === y)))) { if (offered) { offered = false; message = 'Tap again to do it.'; render(); } else press('go'); return; }
      offered = false;
      if (pick) { aim = S.useful(pick) ? pick : null; if (!aim) message = 'Nobody would be hit there.'; sound.cue('hover'); } else message = 'Out of reach from this square.';
      render(); return;
    }
    if (o?.side) {
      if (aim?.hits[0].id === o.id) { press('go'); return; }
      if (!S.inReach(u, me(), o)) { const c = bestSquare(u, o); if (!c) { message = `${o.label} is out of reach this turn.`; aim = null; render(); return; } goTo(c.x, c.y); }
      aim = { at: [o.x, o.y], hits: [o], heals: [], cells: [[o.x, o.y]] }; sound.cue('hover'); render(); return;
    }
    if (o && o.id !== sel) { if (o.done) message = `${o.label} has already gone.`; else select(o.id); render(); return; }
    if (S.moves(G, f, u).has(`${x},${y}`)) { if (to[0] === x && to[1] === y) { if (aim) aim = null; else if (o) drop(); } else goTo(x, y); } else drop();
    render();
  }
  function tapSetup(x, y, o) {
    if (o?.side) { look = look === o.id ? null : o.id; setup.pick = null; return; } look = null;
    const here = setup.all.findIndex((u) => u.spot && u.spot[0] === x && u.spot[1] === y), start = setup.starts.some(([a, b]) => a === x && b === y); if (!start) { setup.pick = null; return; }
    if (setup.pick == null) { if (here >= 0) setup.pick = here; return; }
    const p = setup.all[setup.pick], n = setup.all.filter((u) => u.spot).length, no = !p.spot && opts.blocked?.(setup.all.filter((u, i) => u.spot && i !== here).map((u) => u.ref), p.ref); if (no) { message = no; return; }
    if (here === setup.pick) { setup.pick = null; return; }
    if (here >= 0) { setup.all[here].spot = p.spot; p.spot = [x, y]; } else if (p.spot || n < setup.limit) p.spot = [x, y]; else { message = `Only ${setup.limit} fight. Tap one of those on the board to take their place.`; return; }
    setup.pick = null; sound.cue('place'); begin();
  }
  function order(o) {
    const u = unit(o.id), isReady = S.isReady(f, u), v = board.view(sel); if (v.path) { [v.x, v.y] = to; v.path = null; v.hop = 0; } opts.onOrder?.({ id: o.id, to: [...o.to], do: o.do, ...(o.at ? { at: [...o.at] } : {}) }); const ev = S.act(G, f, o).filter((e) => e.t !== 'move'); // they have walked there already
    stats.orders++; if (isReady) stats.ready++; if (o.do === 'ability') stats.abilities++; tally(ev); sel = to = aim = look = null; mode = 'move'; run(ev);
  }
  function tally(ev) { for (const e of ev) if (e.t === 'hit') { const d = (stats.deeds[e.u] ??= { dealt: 0, healed: 0, downs: 0 }); for (const h of e.hits) { d.dealt += h.dealt; if (h.down) { d.downs++; (stats.deeds[h.to] ??= { dealt: 0, healed: 0, downs: 0 }).by = e.u; } if (unit(e.u).side) continue; stats.dealt += h.dealt; if (h.side === 'side' || h.side === 'behind') { stats[h.side]++; stats.bonus += h.dealt * (1 - 1 / G.rules[h.side]); } } for (const h of e.heals ?? []) d.healed += h.amount; } }
  function endTurn() { if (ready().length) opts.onOrder?.({ do: 'end' }); drop(); look = null; const ev = S.enemyTurn(G, f); tally(ev); run(ev); }
  function run(ev) {
    board.play(ev, () => { board.sync(f); if (f.over) { finish(); return; } if (!ready().length) { endTurn(); return; } render(); }); render();
  }
  const canStart = () => { const on = setup.all.filter((u) => u.spot); return on.length === setup.limit || (on.length > 0 && !!opts.blocked && setup.all.every((u) => u.spot || opts.blocked(on.map((x) => x.ref), u.ref))); };
  function finish() { sound.sting(f.over === 'won'); render(); done?.({ won: f.over === 'won', fight: f, stats, faces }); }

  function fit() {
    const w = innerWidth, h = innerHeight, tall = h > w * 1.02; root.classList.toggle('tall', tall);
    const box = $('.g-mid').getBoundingClientRect(); board.fit(tall ? w : box.width, tall ? Math.min(h * 0.62, h - 48 - 78 - 190) : box.height, tall);
  }
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); const c = board.cellAt(e.clientX, e.clientY); if (c) tap(...c); });
  for (const [q, k] of [['.g-reach', 'reach'], ['.g-speed', 'speed'], ['.g-mute', 'mute'], ['.g-leave', 'leave']]) $(q).onclick = () => press(k);
  addEventListener('resize', () => { if (!root.hidden) { fit(); marks(); } });
  function key(e) { if (root.hidden || !f || e.target.closest?.('textarea, input')) return; const k = e.key.toLowerCase(); if (k === 'escape') press('cancel'); else if (k === 'r') press('reach'); else if (k === 'a' && sel) press('ability'); else if (k === 'w' && sel) press('wait'); else if (k === 'enter' && aim) { e.preventDefault(); press('go'); } else if (k === 'tab' && !setup && !busy() && ready().length) { e.preventDefault(); const l = ready(), i = l.findIndex((u) => u.id === sel); select(l[(i + 1) % l.length].id); render(); } }
  addEventListener('keydown', key);
  function refresh() { if (setup) { begin(); render(); } } // the era: equipment moved on someone's card
  // the era takes over a fight that was just placed: from here every order goes to it
  const attach = (o) => { Object.assign(opts, o); done = o.onDone ?? done; };
  return { open, refresh, attach, say(t) { message = t; render(); }, get placed() { return placed; }, tick: (dt) => { if (root.hidden || !f) return; board.tick(dt); if (!f || !busy()) return; const now = `${board.turn?.side}${board.turn?.turn}${f.units.map((u) => board.view(u.id)?.hp)}`; if (now !== seenNow) { seenNow = now; render(); } }, fit, tap, press, close() { root.hidden = true; f = null; }, board, get fight() { return f; }, get busy() { return busy(); },
    state: () => f && ({ setup: setup && { pick: setup.pick, spots: setup.all.map((u) => u.spot), starts: setup.starts, limit: setup.limit }, turn: f.turn, over: f.over, busy: busy(), sel, to, mode, aim: aim?.at ?? null, reach, message, digest: S.digest(f), stats }) };
}
