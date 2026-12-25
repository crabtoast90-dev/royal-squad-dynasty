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
  root.innerHTML = `<div class="g-top"><b class="g-name"></b><span class="g-turn" aria-live="polite"></span><span class="g-goal"></span><button class="btn g-reach" type="button" aria-pressed="false"><span class="g-long">Enemy </span>reach</button><button class="btn g-speed" type="button">1×</button><button class="btn g-mute" type="button"></button><button class="btn g-leave" type="button">Leave</button></div>
    <div class="g-mid"><canvas class="g-board" aria-label="The board"></canvas></div><div class="g-pop" role="menu" hidden></div><div class="g-level" role="status" hidden></div><aside class="g-team" aria-label="Your fighters"></aside><section class="g-info" aria-live="polite"></section>`;
  const $ = (q) => root.querySelector(q), canvas = $('.g-board'), mid = $('.g-mid'), board = createBoard(canvas, G, UI, { level: levelUp, focus: (x, y) => { if (busy()) watch = [x, y]; } });
  let watch = null; // the square to keep in sight while things play out (a phone scrolls a long map)
  let f = null, setup = null, sel = null, to = null, mode = 'move', aim = null, look = null, reach = false, done = null, opts = {}, message = '', stats = null, faces = {}, offered = false, menu = false, cur = 0, items = [];
  const mine = () => S.alive(f, 0), unit = (id) => S.byId(f, id), me = () => (sel ? { ...unit(sel), x: to[0], y: to[1] } : null);
  const face = (u) => faces[u.id] ?? faceOf(u) ?? `cutins/${u.cls}-${u.side ? 'red' : 'blue'}.webp`;

  function open(o) {                                        // o: { board, mine, foes, seed, starts, limit, onDone, onLeave, name, place }
    placed = false; opts = o; done = o.onDone; sel = to = aim = look = null; mode = 'move'; reach = false; message = ''; stats = { orders: 0, abilities: 0, ready: 0, side: 0, behind: 0, dealt: 0, bonus: 0, playing: 0, deeds: {} };
    place(''); setField(o.board.field); root.hidden = false; $('.g-name').textContent = o.name ?? o.board.name; $('.g-leave').hidden = !o.onLeave;
    const B = S.readBoard(G, o.board); setup = { starts: B.starts, all: o.mine.map((u, i) => ({ ...u, seat: i, spot: u.spot ?? null })), pick: null, limit: Math.min(o.limit ?? o.board.bring ?? G.squad, o.mine.length) };
    begin(); sound.music('battle'); if (o.resume) { setup = null; S.replay(G, f, o.resume); board.load(f); if (f.over) { fit(); render(); finish(); return; } } fit(); render(); reveal(0, 4); if (o.auto && setup) press('fight');
  }
  function setField(name) { const byField = { night: 'Night Knives', ember: 'Ember Court', hunt: 'The Hunt', boss: 'The Warlord' }; place(byField[name] ?? ''); }
  // the fight as it stands while you are still placing people: rebuilt after every change
  function begin() {
    if (opts.squad) { const on = setup.all.filter((u) => u.spot).map((u) => u.ref); setup.all = setup.all.map((u) => ({ ...opts.squad(u.ref, on), seat: u.seat, spot: u.spot })); } // the era: who stands together changes their numbers
    const chosen = setup.all.filter((u) => u.spot).sort((a, b) => a.seat - b.seat);
    f = S.newFight(G, { board: opts.board, mine: chosen.map((u) => ({ ...u, x: u.spot[0], y: u.spot[1] })), foes: opts.foes, seed: opts.seed, send: opts.send, captives: opts.captives, lv: opts.lv }); board.load(f);
  }
  // someone went up a level: a small sheet over them, and what it gave
  function levelUp(e, v) { const el = $('.g-level'); if (!e) { el.hidden = true; return; } const u = S.byId(f, e.u); el.innerHTML = `<b>${esc(u.name)}</b><strong>Level ${e.lv}</strong><ul>${[['Health', e.up.health], ['Damage', e.up.hit], ['Speed', e.up.speed], [G.abilities[u.ability].name, e.up.ap, '%']].map(([n, k, c = '']) => `<li class="${k ? 'up' : ''}">${esc(n)} <i>${k ? `+${k}${c}` : '–'}</i></li>`).join('')}</ul>`; el.hidden = false;
    const [x, y] = board.pageXY(v.x, v.y), R = root.getBoundingClientRect(), B = mid.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, t = board.tile / Math.min(3, devicePixelRatio || 1), up = y - t * 1.3 - h; el.style.left = `${Math.round(Math.max(B.left + 4, Math.min(B.right - w - 4, x - w / 2)) - R.left)}px`; el.style.top = `${Math.round((up > B.top ? up : Math.min(B.bottom - h - 4, y + t * 0.6)) - R.top)}px`; }
  // scroll until a square is well inside the window; slow: glide there
  function reveal(x, y, slow = false) { if (canvas.offsetHeight <= mid.clientHeight + 2) return true; const cy = board.pageXY(x, y)[1], B = mid.getBoundingClientRect(), pad = Math.min(130, B.height * 0.28), d = cy < B.top + pad ? cy - B.top - pad : cy > B.bottom - pad ? cy - B.bottom + pad : 0; if (!d) return true; const was = mid.scrollTop; mid.scrollTop += slow ? Math.sign(d) * Math.max(1, Math.min(Math.abs(d), Math.abs(d) * 0.16)) : d; return mid.scrollTop === was; }
  const ready = () => mine().filter((u) => !u.done), busy = () => board.busy;

  // ---- what lights up
  function marks() {
    const m = { cells: [], labels: [], lines: [], ring: sel, target: look && unit(look)?.side ? look : null, cuts: {}, targets: [] }, put = (x, y, col, a, extra) => m.cells.push({ x, y, col, a, ...extra });
    if (busy()) { board.marks = reach ? threatMarks(m, f) : m; return; }
    if (setup) { for (const [x, y] of setup.starts) put(x, y, 'start', setup.pick != null ? 0.34 : 0.2); const p = setup.pick != null && setup.all[setup.pick]; if (p?.spot) m.ring = f.units.find((u) => !u.side && u.x === p.spot[0] && u.y === p.spot[1])?.id; if (look) enemyMarks(m, look); else if (reach) threatMarks(m, f); for (const x of p?.spot ? p.ties ?? [] : []) { const o = f.units.find((q) => !q.side && q.ref === x.id); if (o && m.ring) m.lines.push([m.ring, o.id, x.k === 'wed' ? 'accent' : 'good']); } board.marks = m; return; }
    if (sel) {
      const u = unit(sel), from = me(), can = S.moves(G, f, u);
      if (reach) threatMarks(m, ghost());
      if (mode === 'move') { for (const c of can.values()) put(c.x, c.y, 'move', c.x === to[0] && c.y === to[1] ? 0.5 : 0.27); for (const t of S.alive(f, 1)) if ([...can.values()].some((c) => S.inReach(u, c, t))) { m.targets.push(t.id); put(t.x, t.y, 'danger', S.inReach(u, from, t) ? 0.4 : 0.16); } }
      else for (const k of new Set(S.aims(G, f, u, from).flatMap((a) => a.cells.map((c) => c.join())))) { const [x, y] = k.split(',').map(Number); put(x, y, 'accent', 0.13); }
      if (aim) { for (const [x, y] of aim.cells) put(x, y, aim.heals.length ? 'holy' : 'accent', 0.42); if (aim.land) put(aim.land[0], aim.land[1], 'move', 0.6);
        const a = mode === 'ability' ? G.abilities[u.ability] : null, F = fore(); for (const t of aim.hits) { const b = S.blow(G, u, from, t, a), h = F.on[t.id], x2 = h?.n > 1; m.cuts[t.id] = Math.min(t.hp, h?.sum ?? b.amount); m.labels.push({ id: t.id, text: `−${x2 && h.even ? `${b.amount} x${h.n}` : h?.sum ?? b.amount}`, sub: b.dodge ? `dodges ${b.dodge}%` : h?.down ? 'kills' : b.plate ? 'shield' : b.thick ? 'too thick' : b.side === 'flat' || b.side === 'front' ? '' : b.side, col: b.dodge || b.plate || b.thick ? 'mark' : b.side === 'behind' || h?.down ? 'good-side' : 'accent' }); }
        if (F.back) m.labels.push({ id: sel, text: `−${F.back.n}`, sub: F.back.down ? 'falls' : F.back.times > 1 ? 'back, twice' : 'back', col: 'mark' });
        for (const t of aim.heals) { const n = S.healOf(u, a, t); if (n) m.labels.push({ id: t.id, text: `+${n}`, col: 'good' }); } }
    } else if (look) enemyMarks(m, look); else if (reach) threatMarks(m, f);
    board.marks = m;
  }
  // What the order being aimed would do, luck left out: the real order, given on a copy. on: per enemy { sum, n, down }. back: what they answer. exp, lv.
  let foreOf = '', foreIs = null;
  function fore() {
    const none = { on: {}, back: null, exp: 0, lv: 0 }; if (!aim) return none; const key = `${sel}${to}${mode}${aim.at}${S.digest(f)}`; if (key === foreOf) return foreIs;
    const c = S.clone(f), out = none; try { for (const e of S.act(G, c, { id: sel, to, do: mode === 'ability' ? 'ability' : 'attack', at: aim.at }, () => false)) { if (e.t === 'exp') out.exp += e.n; if (e.t === 'level') out.lv = e.lv; if (e.t !== 'hit') continue; if (e.back) { out.back ??= { n: 0, times: 0, down: false }; out.back.times++; for (const h of e.hits) { out.back.n += h.dealt; out.back.down ||= h.down; } } else for (const h of e.hits) { const o = (out.on[h.to] ??= { sum: 0, n: 0, down: false, first: h.amount, even: true }); o.sum += h.amount; o.n++; o.even &&= h.amount === o.first; o.down ||= h.down; } } } catch { /* nothing to show */ }
    foreOf = key; foreIs = out; return out;
  }
  const near = (u) => S.alive(f, 1).filter((t) => S.inReach(u, me(), t));
  const ghost = () => { const c = S.clone(f), u = c.units.find((x) => x.id === sel); [u.x, u.y] = to; return c; };
  function threatMarks(m, g) { for (const [k, l] of S.threat(G, g)) { const [x, y] = k.split(',').map(Number); m.cells.push({ x, y, col: 'danger', a: 0.1 + 0.07 * Math.min(4, l.length), n: String(l.length), edge: false, inset: 1 }); } return m; }
  function enemyMarks(m, id) {
    const u = unit(id); if (!u?.alive) return; m.target = id; if (!u.side) { m.ring = id; return; }
    for (const k of S.threat(G, f, id).keys()) { const [x, y] = k.split(',').map(Number); m.cells.push({ x, y, col: 'danger', a: 0.24, edge: false, inset: 2 }); }
    const p = mine().length && S.intent(G, f, id); if (p?.do === 'attack' && !setup) { m.lines.push([id, p.target, 'danger']); m.cuts[p.target] = p.blow.amount; m.labels.push({ id: p.target, text: `−${p.blow.amount}`, sub: p.veil ? 'first one misses' : p.blow.side === 'front' ? '' : p.blow.side, col: 'mark' }); if (p.twice) { m.labels.at(-1).text = `−${p.blow.amount} x2`; m.cuts[p.target] = Math.min(unit(p.target).hp, p.blow.amount * 2); } }
    if (p?.do === 'mend') m.lines.push([id, p.target, 'good']);
  }

  // ---- the panels
  const bar = (u) => `<span class="g-bar"><i style="width:${(100 * u.hp) / u.max}%"></i></span>`;
  const reachWords = (u) => (u.reach[0] === u.reach[1] ? `${u.reach[0]} square` : `${u.reach[0]} to ${u.reach[1]} squares`);
  const TIE = { wed: '♥', bond: '+', kin: '' }, in_ = (id) => setup.all.some((x) => x.ref === id && x.spot);
  // someone to choose from in the era: age, class, Rating, and who here they belong with; those already on the board stand out
  function card(u, i, tied) {
    return `<button class="g-chip g-who${setup.pick === i ? ' on' : ''}${u.spot ? '' : ' off'}${tied.includes(u.ref) ? ' tied' : ''}" type="button" data-i="${i}"><img src="${face({ ...u, side: 0 })}" alt=""><span><b>${esc(u.name)} <small>${u.age}</small><i class="g-rate">${esc(u.rate)}</i></b><em><strong>${esc(G.classes[u.cls].name)} ${u.lv}</strong><span class="g-long"> · ${esc(G.abilities[u.ability].name)} · ${u.max}</span></em><em class="g-ties">${u.ties.map((x) => `<span class="t-${x.k}${in_(x.id) ? ' here' : ''}">${TIE[x.k] ? `${TIE[x.k]} ` : ''}${esc(x.say)}</span>`).join(' ') || '<span class="none">No close ties</span>'}</em></span></button>`;
  }
  function team() {
    const list = setup ? setup.all.map((u) => ({ ...u, id: u.spot ? f.units.find((x) => !x.side && x.x === u.spot[0] && x.y === u.spot[1]).id : null, hp: u.hp ?? u.max })) : f.units.filter((u) => !u.side).map((u) => { const v = busy() && board.view(u.id); return v ? { ...u, hp: v.hp, max: v.max, lv: v.lv, alive: v.alive } : u; }); // while blows play out: only those that have landed
    $('.g-team').classList.toggle('many', list.length > 6); const tied = setup?.pick != null ? (setup.all[setup.pick].ties ?? []).map((x) => x.id) : []; $('.g-team').innerHTML = list.map((u, i) => { if (setup && u.ties) return card(u, i, tied); const cd = setup ? 0 : S.waitFor(f, u), state = setup ? (u.spot ? 'In' : 'Bench') : u.gone ? 'Safe' : !u.alive ? 'Down' : u.done ? 'Done' : ''; const on = setup ? setup.pick === i : sel === u.id || look === u.id;
      return `<button class="g-chip${on ? ' on' : ''}${(setup ? !u.spot : !u.alive || u.done) ? ' off' : ''}" type="button" data-i="${setup ? i : u.id}"><img src="${face({ ...u, side: 0 })}" alt=""><span><b>${esc(u.label ?? u.name)} <small class="g-lv">${u.lv}</small></b>${bar(u)}${setup ? '' : `<span class="g-bar xp"><i style="width:${u.exp ?? 0}%"></i></span>`}<em>${setup ? `<i>${state}</i><span class="g-long"> · ${u.max}</span>` : `${u.hp}/${u.max}${state ? `<i> · ${state}</i>` : ''}${f.quota && u.alive ? `<b class="g-count"> ${u.beat ?? 0} of ${f.quota} beaten</b>` : ''}`}</em><em class="g-ab${cd ? '' : ' up'}"><span class="${setup && u.ref ? '' : 'g-long'}">${esc(G.abilities[u.ability].name)}${setup ? '' : ' '}</span>${setup ? '' : cd ? `in ${cd}` : 'ready'}</em></span></button>`; }).join('');
    $('.g-team').querySelectorAll('.g-chip').forEach((b) => { b.onclick = () => { if (busy()) return; if (setup) { setup.pick = setup.pick === +b.dataset.i ? null : +b.dataset.i; look = null; message = ''; sound.cue('tap'); render(); } else tapUnit(b.dataset.i); }; });
  }
  const btn = (id, label, on = true, cls = '') => `<button class="btn ${cls}" type="button" data-do="${id}"${on ? '' : ' disabled'}>${label}</button>`;
  function head(u, extra = '') { return `<header><img src="${face(u)}" alt=""><div><b>${esc(u.label ?? u.name)}</b><span>${u.side || !u.ref ? '' : `${esc(G.classes[u.cls].name)} · `}Level ${u.lv} · ${u.hp ?? u.max}/${u.max} health${extra}</span></div></header>`; }
  function aboutFoe(u) { const k = G.foes[u.kind] ?? u, p = !setup && mine().length ? S.intent(G, f, u.id) : null, b = p?.blow, slow = (setup ? f.units.filter((x) => !x.side) : mine()).filter((x) => S.twice(G, u, x)), fast = (setup ? f.units.filter((x) => !x.side) : mine()).filter((x) => S.twice(G, x, u)), names = (l) => l.map((x) => esc(x.label)).join(', ');
    return `${head(u, u.kind ? ` · ${esc(k.type)}` : '')}<p class="g-know">${esc(u.know ?? k.know)}</p><p class="g-answer"><b>Answer</b> ${esc(u.answer ?? k.answer)}</p>${fast.length || slow.length ? `<p class="g-speedy">${fast.length ? `<b>Twice as many blows from</b> ${names(fast)}.` : ''}${slow.length ? ` <b class="bad">It strikes twice at</b> ${names(slow)}.` : ''}</p>` : ''}${u.sent ? '<p class="g-soft">Sent by a camp: beating it teaches nothing.</p>' : ''}<p>Speed ${u.speed}. Moves ${u.move}, ${u.mend ? `mends ${Math.round((u.mend * u.power) / 100)}, or hits` : 'hits'} for ${Math.round((u.hit * u.power) / 100)} at ${reachWords(u)}.</p>${p ? `<p class="g-next"><b>If you ended the turn now</b> ${p.do === 'stunned' ? 'it would lose its turn.' : p.do === 'attack' ? `it would hit ${esc(unit(p.target).label)} for ${b.amount}${p.twice ? ', twice' : ''}${UI.sides[b.side] ? `, ${UI.sides[b.side]}` : ''}.` : p.do === 'mend' ? `it would heal ${esc(unit(p.target).label)}.` : p.do === 'flee' ? 'it would run for the road.' : u.hold && !u.woke ? 'it would stay where it is.' : `it could reach nobody, and would walk toward ${esc(unit(p.target).label)}.`}</p>` : ''}`; }
  function aboutMine(u) { return `${head(u, u.exp !== undefined ? ` · ${u.exp}/100 exp` : '')}<p>Speed ${u.speed}. Moves ${u.move}. ${esc(G.classes[u.cls].basic)}: ${Math.round((u.hit * u.power) / 100)} at ${reachWords(u)}.${u.crit ? ` ${u.crit}% critical.` : ''}${u.dodge ? ` Dodges ${u.dodge}%, never from behind.` : ''}${u.armor ? ` Armor ${u.armor}%.` : ''}</p><p class="g-abil"><b>${esc(G.abilities[u.ability].name)}</b> ${esc(abilityText(G, u))} Then ready again ${S.cooldownOf(G, u)} turns later.</p>${u.note ? `<p class="g-note">${esc(u.note)}</p>` : ''}`; }
  function forecast(u) {
    const a = mode === 'ability' ? G.abilities[u.ability] : null, from = me(), F = fore(), rows = aim.hits.map((t) => { const b = S.blow(G, u, from, t, a), h = F.on[t.id] ?? { sum: b.amount, n: 1 }; return `<li><b>${esc(t.label)}</b> <span>${t.hp} → ${Math.max(0, t.hp - h.sum)}</span> <em>${[S.twice(G, u, t) && !a ? `<strong>strikes twice</strong>, ${u.speed - t.speed} faster${h.n > 1 && !h.even ? `: ${h.first}, then ${h.sum - h.first} once it has turned to you` : ''}` : '', UI.sides[b.side], b.plate ? 'its shield takes most of it' : '', b.thick ? 'too thick for an area' : '', b.crit && b.amount < t.hp ? `${b.crit}% critical for ${b.big}` : '', b.dodge ? `it dodges ${b.dodge} in 100` : '', a?.stun && b.amount < t.hp ? 'loses its next turn' : ''].filter(Boolean).join(', ')}</em></li>`; });
    for (const t of aim.heals) { const n = S.healOf(u, a, t); if (n) rows.push(`<li class="heal"><b>${esc(t.label)}</b> <span>${t.hp} → ${t.hp + n}</span></li>`); }
    if (F.back) rows.push(`<li class="back"><b>Strikes back${F.back.times > 1 ? ' twice' : ''}</b> <span>${u.hp} → ${Math.max(0, u.hp - F.back.n)}</span></li>`); else if (mode !== 'ability') { const t = aim.hits[0], b = S.blow(G, u, from, t); rows.push(`<li class="heal"><b>No strike back</b> <em>${F.on[t.id]?.down && !b.dodge ? 'it would be down' : t.stun ? 'it is stunned' : 'you are out of its reach'}</em></li>`); }
    const best = Math.max(...aim.hits.map((t) => t.lv), f.lv); rows.push(`<li class="xp"><b>${F.exp ? `+${F.exp} experience` : 'No experience'}</b>${F.lv ? ` <span>Level ${F.lv}</span>` : ''} <em>${aim.hits.length && aim.hits.every((t) => t.sent) ? 'camp fighters teach nothing' : u.lv - best >= 2 ? `far above their level, so they learn little` : best - u.lv >= 2 ? 'stronger enemies teach more' : ''}</em></li>`);
    return `<ul class="g-fore">${rows.join('')}</ul>`;
  }
  function info() {
    const el = $('.g-info'); let h = '';
    if (busy()) h = `<p class="g-wait">${board.turn?.side ? 'The enemy is moving.' : ''}</p>`;
    else if (setup) {
      const n = setup.all.filter((u) => u.spot).length, p = setup.pick != null ? setup.all[setup.pick] : null;
      h = look && unit(look)?.side ? aboutFoe(unit(look)) : p ? `${aboutMine({ side: 0, ...p })}` : `<h2>${esc(opts.board.title ?? opts.title ?? 'Place your fighters')}</h2>${opts.board.goal ? `<p class="g-aim">${esc(opts.board.goal)}</p>` : ''}<p>${esc(opts.board.hint)}</p>${opts.together ? `<div class="g-pairs">${opts.together(setup.all.filter((u) => u.spot).map((u) => u.ref))}</div>` : ''}<p class="g-soft">Tap a fighter, then a gold square. Tap an enemy to read it.</p>`;
      h += `${message ? `<p class="g-msg">${esc(message)}</p>` : ''}<div class="g-acts">${btn('fight', canStart() ? 'Start the fight' : `Choose ${setup.limit - n} more`, canStart(), 'primary')}${p && opts.onCard ? btn('card', `${esc(p.name)}'s card and equipment`) : ''}</div>`;
    } else if (sel) {
      const u = unit(sel), a = G.abilities[u.ability], next = outlook(aim ? { id: sel, to, do: mode === 'ability' ? 'ability' : 'attack', at: aim.at } : { id: sel, to, do: 'wait' });
      h = `${aim ? `${head(u, ` · ${mode === 'ability' ? esc(a.name) : esc(G.classes[u.cls].basic)}`)}${forecast(u)}` : aboutMine(u)}${message ? `<p class="g-msg">${esc(message)}</p>` : ''}<p class="g-out">${next}</p>
        ${!menu && !aim && mode === 'move' ? '<p class="g-soft">Tap a square to go there, or tap them again to act from where they stand.</p>' : ''}`;
    } else if (look) h = unit(look).side ? aboutFoe(unit(look)) : `${aboutMine(unit(look))}<p class="g-soft">Has already gone this turn.</p>`;
    else h = `${message ? `<p class="g-msg">${esc(message)}</p>` : ''}<h2>${ready().length === mine().length ? 'Your turn' : `${ready().length} left to go`}</h2>${opts.auto && f.turn === 1 ? `<p class="g-aim">${esc(opts.board.goal)}</p><p>${esc(opts.board.hint)}</p>` : ''}<p>Tap one of yours to move it. Tap an enemy to see what it can reach and who it would go for.</p>${goal() ? `<p class="g-aim">${goal(true)}</p>` : ''}<p class="g-out">${outlook()}</p>${f.turn <= 2 ? `<p class="g-soft">Hits from the side do ${Math.round((G.rules.side - 1) * 100)}% more, from behind ${Math.round((G.rules.behind - 1) * 100)}% more. The arrow shows which way someone faces.</p><p class="g-soft">Whoever is hit by a basic attack and stays up hits back, if they can reach that far. Nobody answers an ability. ${G.rules.faster} more Speed than the other one, and they strike twice.</p><p class="g-soft">Rocks stop walking and Piercing Shot. Other shots and spells go over them.</p>` : ''}`;
    if (!busy() && !setup && !sel) h += `<div class="g-acts">${btn('end', ready().length ? 'End turn' : 'Next', true, ready().length ? '' : 'primary')}</div>`;
    el.innerHTML = h; el.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => press(b.dataset.do); });
  }
  // where the mission stands, in a few words (long: in a sentence or two)
  function goal(long) {
    const M = f?.mission; if (!M) return ''; const up = f.camps.filter((c) => c.up).length, n = f.camps.length, held = f.captives.filter((c) => c.state === 'held').length, free = f.captives.filter((c) => c.state === 'free').length, left = f.until - f.turn + 1, K = f.units.find((u) => u.captain && u.alive), due = f.due.length;
    const camps = `Camps broken: ${n - up} of ${n}`, hurry = left > 1 ? `${left} turns left` : 'last turn', next = !long || !up ? '' : due ? ` <b class="bad">${due === 1 ? 'One more arrives' : `${due} more arrive`} when this turn ends</b>, on the red square${due === 1 ? '' : 's'}. Stand on ${due === 1 ? 'it' : 'one'} to keep them out.` : ` The camps send more on turn ${Math.ceil((f.turn + 1) / f.every) * f.every}. ${G.xp.pot ? `Beating those teaches nothing, and each one takes ${G.xp.pot.each} experience off its camp for the whole squad.` : 'Beating those gives no experience.'}`;
    const at = M === 'kills' ? `Still to beat: ${S.owed(f)}, with ${S.alive(f, 1).length} enemies left${f.turn < f.flee ? `. From turn ${f.flee} they slip away, one a turn` : `. ${S.runners(f).map((id) => unit(id).name).join('') || 'Another'} runs next`}` : M === 'camps' ? camps : M === 'rescue' ? (held ? `Captives: ${held} held, ${hurry}${free ? `, ${free} free` : ''}` : `${free} free. Beat everyone left${up ? ' and break the camp' : ''}`) : `${esc(K?.name ?? '')}: ${K ? `${K.hp} of ${K.max}` : 'down'}`; return long ? `<b>${at}.</b>${M !== 'camps' && up ? ` ${up === 1 ? 'One camp still stands.' : `${up} camps still stand.`}` : ''}${next}` : at;
  }
  // What the enemy would do if the turn ended after this order (or now), with luck left out: the real enemy turn, played on a copy.
  function outlook(o) {
    const c = S.clone(f), no = () => false, had = c.units.filter((u) => !u.side && u.alive).map((u) => [u.id, u.label]); try { if (o) S.act(G, c, o, no); } catch { return ''; } if (c.over) return 'This ends the fight.';
    const lost = {}, ev = S.enemyTurn(G, c, no), back = ev.filter((e) => e.back && !byIdSide(e.u)).flatMap((e) => e.hits), downs = back.filter((h) => h.down).length; for (const e of ev) if (e.t === 'hit' && byIdSide(e.u)) for (const h of e.hits) lost[h.to] = (lost[h.to] ?? 0) + h.dealt;
    const l = had.filter(([id]) => lost[id]).map(([id, n]) => `<b>${esc(n)}</b> −${lost[id]}${S.byId(c, id).alive || S.byId(c, id).gone ? '' : ' and down'}`); return `${o ? 'If the turn ended after this' : 'If the turn ended now'}: ${l.length ? l.join(', ') : 'nobody would be hit'}.${back.length ? ` Your side strikes back for ${back.reduce((n, h) => n + h.dealt, 0)}${downs ? ` and downs ${downs}` : ''}.` : ''}`;
  }
  // the little menu beside the fighter: what they can do from here, or, once there is a target, what would happen and a button to do it
  function popup() {
    const el = $('.g-pop'); if (!f || setup || !sel || busy() || f.over || !(menu || aim || mode === 'ability')) { el.hidden = true; items = []; root.classList.remove('docked'); $('.g-info').style.paddingTop = ''; return; }
    $('.g-info').style.paddingTop = '';
    const u = unit(sel), a = G.abilities[u.ability], cd = S.waitFor(f, u), can = near(u), F = fore(), r = F.back; let top = '';
    if (aim) top = `<ul>${aim.hits.slice(0, 3).map((t) => { const b = S.blow(G, u, me(), t, mode === 'ability' ? a : null), h = F.on[t.id]; return `<li><b>${esc(t.label)}</b> <i>−${h?.n > 1 && h.even ? `${b.amount} x${h.n}` : h?.sum ?? b.amount}</i>${h?.down && !b.dodge ? ' kills' : ''}</li>`; }).join('')}${aim.hits.length > 3 ? `<li>and ${aim.hits.length - 3} more</li>` : ''}${aim.heals.length ? '<li class="heal">heals your side</li>' : ''}${r ? `<li class="back"><b>Strikes back</b> <i>−${r.n}</i>${r.down ? ' you fall' : r.times > 1 ? ' twice' : ''}</li>` : ''}<li class="xp">${F.exp ? `+${F.exp} exp${F.lv ? `, level ${F.lv}` : ''}` : 'No exp'}</li></ul>`;
    items = aim || mode === 'ability' ? [['go', mode === 'ability' ? `Use ${a.name}` : 'Attack', !!aim, 'primary'], ['back', 'Back', true]] : [['attack', 'Attack', can.length > 0], ['ability', cd ? `${a.name} in ${cd}` : a.name, !cd, 'abil'], ['wait', 'Wait', true], ['cancel', 'Cancel', true]];
    if (!items[cur]?.[2]) cur = items.findIndex((x) => x[2]); el.innerHTML = `${top}${items.map(([k, l, on, c], i) => `<button class="btn ${c ?? ''}${i === cur ? ' cur' : ''}" type="button" role="menuitem" data-do="${k}"${on ? '' : ' disabled'}>${esc(l)}</button>`).join('')}`; el.hidden = false;
    el.querySelectorAll('[data-do]').forEach((b) => { b.onclick = (e) => { b.blur(); press(b.dataset.do); e.stopPropagation(); }; }); const dock = root.classList.contains('tall') && mode === 'ability'; root.classList.toggle('docked', dock); if (dock) { const R = root.getBoundingClientRect(); el.style.left = '4px'; el.style.top = `${Math.round(mid.getBoundingClientRect().bottom - R.top + 4)}px`; $('.g-info').style.paddingTop = `${el.offsetHeight + 8}px`; } else placePop(el, u, can);
  }
  // above them if that covers nobody who matters, else wherever it covers least
  function placePop(el, u, can) {
    const w = el.offsetWidth, h = el.offsetHeight, [x, y] = board.pageXY(...to), t = board.tile / Math.min(3, devicePixelRatio || 1), A = canvas.getBoundingClientRect(), N = mid.getBoundingClientRect(), B = { left: Math.max(A.left, N.left), right: Math.min(A.right, N.right), top: Math.max(A.top, N.top) }, keep = [[to, 4], ...(aim ? near(u) : can).map((o) => [[o.x, o.y], 12]), ...(aim?.land ? [[aim.land, 2]] : []), ...f.units.filter((o) => o.alive && o.id !== sel).map((o) => [[o.x, o.y], 0.6]), ...(mode === 'ability' ? S.aims(G, f, u, me()).filter((a) => a.hits.length).map((a) => [a.at, 0.5]) : [])].map(([q, k]) => [board.pageXY(...q), k]);
    let best = null; for (const [px, py] of [[x - w / 2, y - t * 1.02 - h], [x + t * 0.62, y - h / 2], [x - t * 0.62 - w, y - h / 2], [x - w / 2, y + t * 0.62], [x + t * 0.62, y - t - h], [x - t * 0.62 - w, y - t - h], [x + t * 1.6, y - h / 2], [x - t * 1.6 - w, y - h / 2], [x - w / 2, y + t * 1.6], [x - w / 2, y - t * 2.4 - h], [x - w / 2, y + t * 2.6], [x - w / 2, y - t * 3.4 - h], [x + t * 2.6, y - h / 2], [x - t * 2.6 - w, y - h / 2], [x - w, y + t * 1.6], [x, y + t * 1.6], [x - w, y - t * 2.4 - h], [x, y - t * 2.4 - h]]) {
      const l = Math.max(B.left + 2, Math.min(B.right - w - 2, px)), p = Math.max(B.top + 2, Math.min(Math.min(innerHeight, N.bottom + (A.height > N.height + 2 ? 0 : 999)) - h - 4, Math.max(B.top + 2, py))), bad = keep.reduce((n, [[cx, cy], k]) => n + k * Math.max(0, Math.min(l + w, cx + t / 2) - Math.max(l, cx - t / 2)) * Math.max(0, Math.min(p + h, cy + t / 2) - Math.max(p, cy - t * 0.8)), 0) + (Math.abs(l - px) + Math.abs(p - py)) * t * 0.05;
      if (!best || bad < best.bad - 1) best = { bad, l, p }; }
    const R = root.getBoundingClientRect(); el.style.left = `${Math.round(best.l - R.left)}px`; el.style.top = `${Math.round(best.p - R.top)}px`;
  }
  // turning to another target with the arrow keys
  function other(d) { const l = near(unit(sel)); if (!aim || mode === 'ability' || l.length < 2) return; const i = l.findIndex((t) => t.id === aim.hits[0].id); target(l[(i + d + l.length) % l.length]); sound.cue('hover'); render(); }
  const target = (t) => { aim = { at: [t.x, t.y], hits: [t], heals: [], cells: [[t.x, t.y]] }; cur = 0; };
  const byIdSide = (id) => unit(id).side;
  let placed = false, seenNow = '', wide = false;
  function render() {
    if (!f) return; $('.g-turn').textContent = setup ? '' : `Turn ${Math.min(busy() && board.turn ? board.turn.turn : f.turn, G.rules.turnLimit)}`; $('.g-goal').innerHTML = setup ? '' : goal(); const r = $('.g-reach'); r.setAttribute('aria-pressed', reach); $('.g-speed').textContent = `${board.rate}×`; $('.g-mute').textContent = sound.muted ? 'Muted' : 'Sound';
    root.classList.toggle('busy', busy()); if (root.classList.toggle('choosing', !!setup && !!opts.squad) !== wide) { wide = !wide; fit(); } marks(); team(); info(); popup();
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
    if (k === 'back') { mode = 'move'; aim = null; menu = true; cur = 0; }
    if (k === 'attack' && sel) { const u = unit(sel), l = near(u); if (l.length) { target(l.sort((a, b) => hope(u, me(), b) / Math.max(1, b.hp) - hope(u, me(), a) / Math.max(1, a.hp))[0]); offered = true; sound.cue('tap'); } }
    if (k === 'ability' && sel) openAbility();
    if (k === 'wait' && sel) { order({ id: sel, to, do: 'wait' }); return; }
    if (k === 'go' && aim) { order({ id: sel, to, do: mode === 'ability' ? 'ability' : 'attack', at: aim.at }); return; }
    if (k === 'end') { endTurn(); return; }
    render();
  }
  function drop() { if (sel) { const u = unit(sel), v = board.view(sel); v.path = null; v.hop = 0; v.x = u.x; v.y = u.y; board.turnTo(sel, u.f); } sel = to = aim = null; mode = 'move'; menu = false; cur = 0; }
  function select(id) { drop(); look = null; const u = unit(id); sel = id; to = [u.x, u.y]; reveal(u.x, u.y); sound.cue('tap'); }
  function tapUnit(id) { const u = unit(id); message = ''; if (!u.alive) return; if (sel === id && mode === 'move') drop(); else if (!u.side && !u.done) select(id); else { drop(); look = look === id ? null : id; sound.cue('hover'); } render(); }
  function openAbility() {
    const u = unit(sel), all = S.aims(G, f, u, me()); if (!S.isReady(f, u)) return; mode = 'ability'; cur = 0; sound.cue('tap'); const val = (a) => a.hits.reduce((n, t) => { const b = S.blow(G, u, me(), t, G.abilities[u.ability]); return n + Math.min(t.hp, b.amount) + (b.amount >= t.hp ? 40 : 0); }, 0) + a.heals.reduce((n, t) => n + Math.min(t.max - t.hp, G.abilities[u.ability].heal), 0);
    aim = all.filter(S.useful).sort((a, b) => val(b) - val(a))[0] ?? null; offered = !!aim; if (!aim) message = 'Nobody in reach from this square. Go back and move closer.';
  }
  function goTo(x, y) { const v = board.view(sel), m = S.moves(G, f, unit(sel)).get(`${x},${y}`); if (!m) return; to = [x, y]; aim = null; menu = true; cur = 0; const was = [Math.round(v.x), Math.round(v.y)], path = was[0] === unit(sel).x && was[1] === unit(sel).y ? S.pathTo(m) : [was, [x, y]]; board.walk(sel, path); sound.cue('place'); }
  const hope = (u, from, t) => S.expected(S.blow(G, u, from, t)) * (S.twice(G, u, t) ? 2 : 1);
  // the best square to hit someone from: from behind if it can, then the side; a bow or a spell stays as far off as it can; then the shortest walk
  function bestSquare(u, t) { let best = null; for (const c of S.moves(G, f, u).values()) if (S.inReach(u, c, t)) { const v = hope(u, c, t) * 10 + (u.reach[1] > 1 ? S.dist(c, t) : 0) - c.n * 0.1; if (!best || v > best.v) best = { v, c }; } return best?.c; }
  function tap(x, y) {
    if (busy() || !f) return; const o = S.at(f, x, y); message = '';
    if (setup) { tapSetup(x, y, o); if (setup) render(); return; }
    if (!sel) { if (o) tapUnit(o.id); else { look = null; message = S.heldAt(f, x, y) ? 'A captive. Move someone onto the cage to free them.' : S.campAt(f, x, y) ? 'A camp. Move someone onto it to break it.' : f.due.some((d) => d.x === x && d.y === y) ? 'Someone arrives here when this turn ends, unless one of yours stands on it.' : ''; render(); } return; }
    const u = unit(sel);
    if (mode === 'ability') {
      const all = S.aims(G, f, u, me()), on = all.filter((a) => a.cells.some(([p, q]) => p === x && q === y)), pick = on.find((a) => a.at[0] === x && a.at[1] === y) ?? on.find(S.useful) ?? on[0];
      if (aim && (pick?.at.join() === aim.at.join() || (aim.cells.some(([p, q]) => p === x && q === y) && !on.some((a) => a.at[0] === x && a.at[1] === y)))) { if (offered) { offered = false; message = 'Tap again to do it.'; render(); } else press('go'); return; }
      offered = false;
      if (pick) { aim = S.useful(pick) ? pick : null; if (!aim) message = 'Nobody would be hit there.'; sound.cue('hover'); } else message = 'Out of reach from this square.';
      render(); return;
    }
    if (o?.side) {
      if (aim?.hits[0].id === o.id) { if (offered) { offered = false; message = 'Tap again to do it.'; render(); } else press('go'); return; } offered = false;
      if (!S.inReach(u, me(), o)) { const c = bestSquare(u, o); if (!c) { drop(); tapUnit(o.id); render(); return; } goTo(c.x, c.y); }
      target(o); sound.cue('hover'); render(); return;
    }
    if (o && o.id !== sel) { if (o.done) message = `${o.label} has already gone.`; else select(o.id); render(); return; }
    if (S.moves(G, f, u).has(`${x},${y}`)) { if (to[0] === x && to[1] === y) { if (aim) { aim = null; menu = true; } else if (menu) drop(); else { menu = true; sound.cue('tap'); } } else goTo(x, y); } else drop();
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
    stats.orders++; if (isReady) stats.ready++; if (o.do === 'ability') stats.abilities++; tally(ev); sel = to = aim = look = null; mode = 'move'; menu = false; cur = 0; run(ev);
  }
  function tally(ev) { for (const e of ev) if (e.t === 'hit') { const d = (stats.deeds[e.u] ??= { dealt: 0, healed: 0, downs: 0 }); for (const h of e.hits) { d.dealt += h.dealt; if (h.down) { d.downs++; (stats.deeds[h.to] ??= { dealt: 0, healed: 0, downs: 0 }).by = e.u; } if (unit(e.u).side) continue; stats.dealt += h.dealt; if (h.side === 'side' || h.side === 'behind') { stats[h.side]++; stats.bonus += h.dealt * (1 - 1 / G.rules[h.side]); } } for (const h of e.heals ?? []) d.healed += h.amount; } }
  function endTurn() { if (ready().length) opts.onOrder?.({ do: 'end' }); drop(); look = null; const ev = S.enemyTurn(G, f); tally(ev); run(ev); }
  function run(ev) {
    watch = null; board.play(ev, () => { board.sync(f); watch = null; if (f.over) { finish(); return; } if (!ready().length) { endTurn(); return; } render(); }); render();
  }
  const canStart = () => { const on = setup.all.filter((u) => u.spot); return on.length === setup.limit || (on.length > 0 && !!opts.blocked && setup.all.every((u) => u.spot || opts.blocked(on.map((x) => x.ref), u.ref))); };
  function finish() { sound.sting(f.over === 'won'); render(); done?.({ won: f.over === 'won', fight: f, stats, faces }); }

  function fit() {
    const w = innerWidth, h = innerHeight, tall = h > w * 1.02; root.classList.toggle('tall', tall);
    const box = $('.g-mid').getBoundingClientRect(); const room = Math.min(h * 0.6, h - 48 - 24 - 78 - 190); mid.style.height = ''; board.fit(tall ? w : box.width, tall ? room : box.height, tall); if (tall) mid.style.height = `${Math.floor(Math.min(room, canvas.offsetHeight || parseFloat(canvas.style.height)))}px`;
  }
  canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); if (busy() || !f) return; if (setup) { setup.pick = null; look = null; render(); } else press(aim || mode === 'ability' ? 'back' : 'cancel'); });
  // a mouse acts as it goes down. A finger acts when it comes up, so that dragging can scroll a long map
  let finger = false; const tapAt = (e) => { const c = board.cellAt(e.clientX, e.clientY); if (c) tap(...c); };
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') board.hover(board.cellAt(e.clientX, e.clientY)); }); canvas.addEventListener('pointerleave', () => board.hover(null));
  canvas.addEventListener('pointerdown', (e) => { finger = e.pointerType !== 'mouse'; if (e.button || finger) return; e.preventDefault(); tapAt(e); });
  canvas.addEventListener('click', (e) => { if (finger) tapAt(e); }); mid.addEventListener('scroll', () => { if (!busy()) popup(); });
  for (const [q, k] of [['.g-reach', 'reach'], ['.g-speed', 'speed'], ['.g-mute', 'mute'], ['.g-leave', 'leave']]) $(q).onclick = () => press(k);
  addEventListener('resize', () => { if (!root.hidden) { fit(); marks(); popup(); } });
  function key(e) { if (root.hidden || !f || e.target.closest?.('textarea, input')) return; const k = e.key.toLowerCase(); if (busy() && k === ' ') { e.preventDefault(); return; }
    if ((k === ' ' || k === 'enter') && !setup && !f.over && !e.target.closest?.('#end')) { e.preventDefault(); document.activeElement?.blur?.(); if (e.repeat) return; if (!sel) { if (ready().length) { select(ready()[0].id); render(); } } else if (!$('.g-pop').hidden) press(items[cur][0]); else { menu = true; render(); } }
    else if (['arrowup', 'arrowdown'].includes(k) && !$('.g-pop').hidden) { e.preventDefault(); const d = k === 'arrowup' ? -1 : 1; do cur = (cur + d + items.length) % items.length; while (!items[cur][2]); sound.cue('hover'); popup(); }
    else if (['arrowleft', 'arrowright'].includes(k) && aim) { e.preventDefault(); other(k === 'arrowleft' ? -1 : 1); }
    else if (k === 'escape') { if (aim || mode === 'ability') press('back'); else press('cancel'); } else if (k === 'r') press('reach'); else if (k === 'a' && sel) press('ability'); else if (k === 'w' && sel) press('wait'); else if (k === 'tab' && !setup && !busy() && ready().length) { e.preventDefault(); const l = ready(), i = l.findIndex((u) => u.id === sel); select(l[(i + 1) % l.length].id); render(); } }
  addEventListener('keydown', key);
  function refresh() { if (setup) { begin(); render(); } } // the era: equipment moved on someone's card
  // the era takes over a fight that was just placed: from here every order goes to it
  const attach = (o) => { Object.assign(opts, o); done = o.onDone ?? done; };
  return { open, refresh, attach, reveal, say(t) { message = t; render(); }, get placed() { return placed; }, tick: (dt) => { if (root.hidden || !f) return; board.tick(dt); if (!f || !busy()) return; if (watch && reveal(...watch, true)) watch = null; const now = `${board.turn?.side}${board.turn?.turn}${f.units.map((u) => { const v = board.view(u.id); return `${v?.hp}/${v?.lv}`; })}`; if (now !== seenNow) { seenNow = now; render(); } }, fit, tap, press, close() { root.hidden = true; f = null; }, board, get fight() { return f; }, get busy() { return busy(); },
    state: () => f && ({ setup: setup && { pick: setup.pick, spots: setup.all.map((u) => u.spot), starts: setup.starts, limit: setup.limit }, turn: f.turn, over: f.over, busy: busy(), sel, to, mode, aim: aim?.at ?? null, reach, message, digest: S.digest(f), stats }) };
}
