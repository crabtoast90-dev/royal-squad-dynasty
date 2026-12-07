// The battle screen (M2): the party fight in the frame look. Shows only what the sim decided:
// the turn strip, the foes with their intent, the squad, the shared point pool, the action menu
// (then a target), the fight log. The dynasty screen (dynasty.js) drives it: it hands over a
// view model (vm: a snapshot of the battle state, moved line by line through a foe-turn beat)
// and the player's step (menu, target, beat, over). Player picks go back through callbacks.
import { esc, person, giftsShown, giftColors } from './shared.js';
import { portraitImg, portraitFile } from './portrait.js';
import { previewAction } from '../dynasty/battle.js';

const BASE = import.meta.env?.BASE_URL ?? '/';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

// A snapshot of what the screen draws, from the engine's battle state b (plain data).
export function snapshot(b) {
  return structuredClone({
    round: b.round, points: b.points, cap: b.cap, turn: b.turn, announced: b.announced, over: b.over, win: b.win,
    strip: b.strip, menu: b.menu, legal: b.legal, boss: b.boss, year: b.year,
    squad: b.squad.map((f) => ({ id: f.id, name: f.name, cls: f.cls, hp: f.hp, maxHp: f.maxHp, shield: f.shield, up: f.up, immune: f.immune })),
    foes: b.foes.map((e) => ({ id: e.id, name: e.name, kind: e.kind, hp: Math.max(0, e.hp), maxHp: e.maxHp, slowed: e.slowed, frozen: e.frozen, intent: e.intent, dead: e.hp <= 0 })),
  });
}

// What a beat needs to move the screen line by line: the engine's state at the end of it, the
// name of the boss's heavy attack (content), and each foe's attacks during the beat, in order,
// from the engine's events (so a foe's shown intent after each of its turns is the one it really
// had then, not only the last one).
// Some Shield gains are not in the words (a Stormblade's on-hit Shield): the acting fighter's
// Shield right after their action is worked back from the end state and the foe hits after it.
export function beatContext(data, b, fromEvent, lines = []) {
  const upcoming = {};
  for (const ev of b.events.slice(fromEvent)) if (ev.type === 'attack' || ev.type === 'heavy') (upcoming[ev.by] ??= []).push({ target: ev.target, heavy: ev.type === 'heavy' });
  const final = snapshot(b);
  const shieldAfter = {};
  const i = lines.findIndex((l) => isActionLine(final, l));
  const actor = i >= 0 ? final.squad.find((f) => lines[i].startsWith(`Round ${lines[i].match(/^Round (\d+)/)[1]}: ${f.name}:`)) : null;
  if (actor && actor.up) {
    let sh = actor.shield;
    for (const l of lines.slice(i + 1)) { const m = l.match(new RegExp(`hits ${reEsc(actor.name)} for \\d+ \\((\\d+) on the Shield\\)`)); if (m) sh += Number(m[1]); }
    shieldAfter[actor.id] = sh;
  }
  return { final, heavy: data.content.FOES.heavy.toLowerCase(), upcoming, shieldAfter };
}

// The fight's opening state, before any foe faster than every fighter has acted: everyone at full
// health, each foe's first intent (its first attack), Shields before any foe hit them. The opening
// lines are then played onto it (see applyLine).
export function openingSnapshot(b, ctx) {
  const vm = snapshot(b);
  vm.round = 1;
  for (const f of vm.squad) { f.hp = f.maxHp; f.up = true; f.immune = false; }
  for (const e of vm.foes) { e.hp = e.maxHp; e.dead = false; e.slowed = false; e.frozen = false; e.intent = ctx.upcoming[e.id]?.[0] ?? e.intent; }
  // A Shield the squad started with (Spoils) is worn by the opening hits: add back what they took.
  for (const line of b.log.slice(1)) {
    for (const f of vm.squad) {
      const m = line.match(new RegExp(`hits ${reEsc(f.name)} for \\d+ \\((\\d+) on the Shield\\)`));
      if (m) f.shield += Number(m[1]);
    }
  }
  vm.announced = null;
  return vm;
}

const capFirst = (x) => x[0].toUpperCase() + x.slice(1);
const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A fighter's own action line ("Round 2: Maud: Holy Light ...") or end-of-turn line: shorter beat.
export const isActionLine = (vm, line) => vm.squad.some((f) => new RegExp(`^Round \\d+: ${reEsc(f.name)}:`).test(line));

// Move the view model by one line of the fight log (the engine's own words), so a foe turn can be
// watched landing: health bars, Shields, downs, statuses, intents, the announced heavy attack. Only
// for the beat between two decisions: at the next decision the screen is the engine's exact state.
// ctx: beatContext(). Returns { actor, struck: [ids], amounts: { id: '-12' } } for highlighting.
export function applyLine(vm, line, ctx) {
  const out = { actor: null, struck: [], amounts: {} };
  const m = line.match(/^Round (\d+): (.*)$/);
  if (!m) return out;
  vm.round = Number(m[1]);
  const text = m[2];
  const heavy = reEsc(ctx.heavy);
  const foes = [...vm.foes].sort((a, b) => b.name.length - a.name.length);
  const squad = [...vm.squad].sort((a, b) => b.name.length - a.name.length);
  const foeByName = (n) => vm.foes.find((e) => e.name.toLowerCase() === n.toLowerCase());
  const fighterByName = (n) => vm.squad.find((f) => f.name === n);
  const foeAlt = foes.map((e) => reEsc(e.name)).join('|');
  const sqAlt = squad.map((f) => reEsc(f.name)).join('|');
  const nextIntent = (e) => ctx.upcoming[e.id]?.[0] ?? ctx.final.foes.find((x) => x.id === e.id)?.intent ?? null;
  const add = (id, txt) => { out.amounts[id] = out.amounts[id] ? `${out.amounts[id]} ${txt}` : txt; if (!out.struck.includes(id)) out.struck.push(id); };
  // Who acts: a foe or a fighter named first.
  const leadFoe = foes.find((e) => text.toLowerCase().startsWith(e.name.toLowerCase()));
  const leadFighter = squad.find((f) => text.startsWith(f.name)) ?? squad.find((f) => new RegExp(`(?:from|Second wind: )${reEsc(f.name)}\\b`).test(text));
  out.actor = leadFoe?.id ?? leadFighter?.id ?? null;
  // A foe's own turn: a Frozen foe thaws and skips; otherwise its Slowed wears off, the heavy
  // attack lands, and it shows its next intent.
  if (leadFoe && /is Frozen and skips its turn/.test(text)) { leadFoe.frozen = false; return out; }
  const foeHit = text.match(new RegExp(`^(${foeAlt})(?:'s ${heavy})? hits (${sqAlt}) for (\\d+)(?: \\((\\d+) on the Shield\\))?\\.`, 'i'));
  const foeTurn = foeHit || new RegExp(`^(${foeAlt})(?:'s ${heavy})? strikes`, 'i').test(text) || new RegExp(`^(?:${sqAlt}) dodges (${foeAlt})`, 'i').test(text);
  if (foeTurn) {
    const e = leadFoe ?? foeByName(text.match(new RegExp(`dodges (${foeAlt})`, 'i'))?.[1] ?? '');
    if (e) {
      out.actor = e.id;
      e.slowed = false;
      const was = ctx.upcoming[e.id]?.shift(); // the attack it just made
      if (was?.heavy && vm.announced?.by === e.id) vm.announced = null;
      e.intent = nextIntent(e);
    }
  }
  if (foeHit) {
    const f = fighterByName(foeHit[2]);
    const dmg = Number(foeHit[3]);
    const sh = Number(foeHit[4] ?? 0);
    f.hp = Math.max(0, f.hp - dmg);
    f.shield = Math.max(0, f.shield - sh);
    add(f.id, `−${dmg}`);
  }
  const dodge = text.match(new RegExp(`^(${sqAlt}) dodges`));
  if (dodge) add(fighterByName(dodge[1]).id, 'dodge');
  const noDmg = text.match(new RegExp(`strikes (${sqAlt}), who takes no damage`));
  if (noDmg) add(fighterByName(noDmg[1]).id, 'immune');
  const down = text.match(new RegExp(`^(${sqAlt}) is downed\\.`));
  if (down) { const f = fighterByName(down[1]); f.up = false; f.hp = 0; f.shield = 0; add(f.id, 'Downed'); for (const e of vm.foes) if (!e.dead && e.intent?.target === f.id) e.intent = nextIntent(e); }
  const stand = text.match(new RegExp(`^(${sqAlt}) takes the killing blow`));
  if (stand) { const f = fighterByName(stand[1]); f.hp = 1; add(f.id, 'Last standing'); }
  const ready = text.match(new RegExp(`^(${foeAlt}) readies an? ${heavy} on (${sqAlt})`, 'i'));
  if (ready) { const e = foeByName(ready[1]); const f = fighterByName(ready[2]); vm.announced = { by: e.id, target: f.id }; e.intent = { target: f.id, heavy: true }; }
  // Fighters' hits on foes: "the first foe 23 crit, killed".
  const flips = {}; // freezes and shatters on each foe in this line: they alternate (only a Frozen foe shatters)
  if (!foeHit) {
    for (const h of text.matchAll(new RegExp(`(${foeAlt}) (\\d+)((?: crit| shatter)*)(, killed)?`, 'gi'))) {
      const e = foeByName(h[1]);
      if (!e) continue;
      const d = Number(h[2]);
      e.hp = Math.max(0, e.hp - d);
      if (h[3]?.includes('shatter')) (flips[e.id] ??= { e, start: e.frozen, n: 0, slowed: false }).n++;
      add(e.id, `−${d}${h[3]?.includes('crit') ? ' crit' : ''}`);
      if (h[4] || e.hp <= 0) { e.hp = 0; e.dead = true; e.intent = null; e.slowed = false; e.frozen = false; if (vm.announced?.by === e.id) vm.announced = null; }
    }
  }
  // Heals and Shields.
  const actorF = vm.squad.find((f) => f.id === out.actor);
  for (const h of text.matchAll(new RegExp(`heals (themself|${sqAlt}) (\\d+)(?: and Shields (\\d+))?`, 'g'))) {
    const f = h[1] === 'themself' ? actorF : fighterByName(h[1]);
    if (!f) continue;
    f.hp = Math.min(f.maxHp, f.hp + Number(h[2]));
    if (h[3]) f.shield += Number(h[3]);
    add(f.id, `+${h[2]}`);
  }
  const gain = text.match(/gains (\d+) Shield/);
  if (gain && actorF) add(actorF.id, `+${gain[1]} Shield`);
  if (actorF && ctx.shieldAfter?.[actorF.id] !== undefined && text.startsWith(`${actorF.name}:`)) actorF.shield = ctx.shieldAfter[actorF.id];
  else if (gain && actorF) actorF.shield += Number(gain[1]);
  if (/immune to damage until their next turn/.test(text) && actorF) { actorF.immune = true; add(actorF.id, 'immune'); }
  for (const st of text.matchAll(new RegExp(`(${foeAlt}) is (Slowed|Frozen)`, 'gi'))) {
    const e = foeByName(st[1]);
    if (!e || e.dead) continue;
    if (st[2] === 'Frozen') { const f = (flips[e.id] ??= { e, start: e.frozen, n: 0 }); f.n++; f.froze = true; } else (flips[e.id] ??= { e, start: e.frozen, n: 0 }).slowed = true;
    add(e.id, st[2]);
  }
  for (const { e, start, n, froze, slowed } of Object.values(flips)) {
    if (e.dead) continue;
    e.frozen = start ? n % 2 === 0 : n % 2 === 1;
    if (froze) e.slowed = false;
    if (slowed && !e.frozen) e.slowed = true;
  }
  const pts = text.match(/Points (\d+)\.$/);
  if (pts) vm.points = Number(pts[1]);
  if (/and the point comes back/.test(text)) vm.points = Math.min(vm.cap, vm.points + 1);
  // A fighter's turn starts: their Divine Shield ends.
  if (actorF && !/immune/.test(text) && text.startsWith(`${actorF.name}:`)) actorF.immune = false;
  return out;
}

const foeMark = (vm, e) => (e.kind === 'boss' ? '♛' : ROMAN[vm.foes.filter((x) => x.kind !== 'boss').indexOf(e)] ?? '?');

// A foe's shield (no art yet): a dark heraldic shield with a helm, a crown for the boss.
function foeArt(boss) {
  return `<svg viewBox="0 0 40 46" class="foe-art" aria-hidden="true">
    <path d="M3 4 H37 V22 C37 35 20 43 20 43 C20 43 3 35 3 22 Z" fill="var(--color-heraldic-dark)" stroke="var(--color-gilt-dark)" stroke-width="2"/>
    <path d="M7 8 H33 V22 C33 31 20 38 20 38 C20 38 7 31 7 22 Z" fill="none" stroke="var(--color-heraldic)" stroke-width="1.5"/>
    <path d="M13 26 C13 15 27 15 27 26 L27 31 L13 31 Z" fill="var(--color-bg)"/>
    <path d="M14 24 H26" stroke="var(--color-heraldic-light)" stroke-width="2"/>
    <path d="M20 17 V31" stroke="var(--color-heraldic-dark)" stroke-width="1.5"/>
    ${boss ? '<path d="M10 4 L13 -2 L17 3 L20 -4 L23 3 L27 -2 L30 4 Z" fill="var(--color-gilt)" stroke="var(--color-gilt-dark)" stroke-width="1" transform="translate(0 2)"/>' : ''}
  </svg>`;
}

// A round portrait face for the strip.
function face(C, p) {
  const gs = giftColors(C, giftsShown(p));
  return `<span class="face"${gs[0] ? ` style="--gift:${gs[0]}"` : ''}><img src="${BASE}portraits/${portraitFile(C, p)}.webp" alt="" width="28" height="28"></span>`;
}

const bar = (hp, max, shield = 0) => `<span class="hpbar"><span class="hp-fill" style="--f:${Math.max(0, Math.min(1, hp / max)).toFixed(3)}"></span>${shield >= 1 ? `<span class="hp-shield" style="--s:${Math.min(1, shield / max).toFixed(3)}"></span>` : ''}</span>`;

// opts: { step: 'menu' | 'target' | 'beat' | 'over', action (picked, in target step), line (the
// beat's current line), fx ({ actor, struck, amounts }), hint (text), placeholder }
export function renderBattle(root, { data, s, b, vm, step, action, line, fx = {}, log, onAction, onTarget, onBack, onSkip }) {
  const C = data.content;
  const nameOf = (id) => vm.squad.find((f) => f.id === id)?.name ?? vm.foes.find((e) => e.id === id)?.name ?? id;
  const picking = step === 'target' ? b.legal.find((a) => a.action === action) : null;
  const previews = {};
  if (picking) for (const t of picking.targets) previews[t] = previewAction(data, b, picking.action, t);
  const now = step === 'beat' ? fx.actor : step === 'over' ? null : vm.turn;
  const incoming = {};
  for (const e of vm.foes) if (!e.dead && e.intent) (incoming[e.intent.target] ??= []).push(e);

  // The turn strip: the rest of this round, then the next (dimmer).
  const strip = vm.strip.length ? vm.strip : [];
  let marked = false;
  const stripHtml = strip.map((x, i) => {
    const isNow = !marked && x.id === now && x.round === vm.strip[0]?.round && (marked = true);
    const divider = i > 0 && x.round !== strip[i - 1].round ? `<li class="strip-round" aria-hidden="true">R${x.round}</li>` : '';
    const e = x.side === 'foe' ? vm.foes.find((f) => f.id === x.id) : null;
    const p = x.side === 'squad' ? person(s, x.id) : null;
    const body = p ? face(C, p) : `<span class="strip-foe${e?.kind === 'boss' ? ' boss' : ''}">${e ? foeMark(vm, e) : '?'}</span>`;
    return `${divider}<li class="strip-item${x.round > strip[0].round ? ' next' : ''}${isNow ? ' now' : ''}${x.frozen ? ' frozen' : ''}${x.slowed ? ' slowed' : ''}" data-id="${esc(x.id)}" title="${esc(x.name)}">${body}</li>`;
  }).join('');

  const foeCard = (e) => {
    const pv = picking?.targetKind === 'foe' ? previews[e.id] : null;
    const can = picking?.targetKind === 'foe' && picking.targets.includes(e.id);
    const heavy = e.intent?.heavy;
    const statuses = e.dead ? [] : [e.frozen ? 'Frozen' : '', e.slowed ? 'Slowed' : ''].filter(Boolean);
    const amt = fx.amounts?.[e.id];
    return `<li><button class="unit foe${e.kind === 'boss' ? ' boss' : ''}${e.dead ? ' dead' : ''}${can ? ' pickable' : ''}${fx.actor === e.id ? ' acting' : ''}${fx.struck?.includes(e.id) ? ' struck' : ''}" data-id="${esc(e.id)}" type="button"${can ? '' : ' tabindex="-1" aria-disabled="true"'}>
      <span class="foe-top">${foeArt(e.kind === 'boss')}<span class="foe-mark">${foeMark(vm, e)}</span></span>
      <span class="u-name">${e.kind === 'boss' ? 'The boss' : `<span class="nm-ord">${esc(capFirst(e.name.replace(/^the /, '').replace(/ \S+$/, '')))}</span><span class="nm-foe"> ${esc(e.name.split(' ').at(-1))}</span>`}</span>
      ${bar(e.hp, e.maxHp)}
      <span class="u-hp">${e.dead ? 'Fallen' : `${Math.round(e.hp)} / ${e.maxHp}`}</span>
      ${statuses.length ? `<span class="u-status">${statuses.map((x) => `<span class="status ${x.toLowerCase()}">${x}</span>`).join('')}</span>` : ''}
      ${!e.dead && e.intent ? `<span class="intent${heavy ? ' heavy' : ''}">${heavy ? 'Heavy ' : ''}→ ${esc(nameOf(e.intent.target))}</span>` : ''}
      ${pv ? `<span class="preview">≈${Math.round(Object.values(pv.dmg).reduce((a, x) => a + x, 0))}${pv.kills.includes(e.id) ? ' · kill' : ''}${pv.freezes.includes(e.id) ? ' · freeze' : pv.slows.includes(e.id) ? ' · slow' : ''}</span>` : ''}
      ${amt ? `<span class="float">${esc(amt)}</span>` : ''}
    </button></li>`;
  };

  const fighterTile = (f) => {
    const p = person(s, f.id);
    const pv = picking?.targetKind === 'ally' ? previews[f.id] : null;
    const can = picking?.targetKind === 'ally' && picking.targets.includes(f.id);
    const aims = incoming[f.id] ?? [];
    const amt = fx.amounts?.[f.id];
    const statuses = [f.immune ? 'Immune' : ''].filter(Boolean);
    return `<li><button class="unit fighter-tile${f.up ? '' : ' downed'}${f.id === now ? ' acting' : ''}${can ? ' pickable' : ''}${fx.struck?.includes(f.id) ? ' struck' : ''}${aims.some((e) => e.intent.heavy) ? ' threatened' : ''}" data-id="${esc(f.id)}" type="button"${can ? '' : ' tabindex="-1" aria-disabled="true"'}>
      <span class="u-chip">${p ? portraitImg(C, p, giftColors(C, giftsShown(p)), [], { small: true }) : ''}${aims.length && f.up ? `<span class="aims${aims.some((e) => e.intent.heavy) ? ' heavy' : ''}" title="${aims.length} foes will attack">${aims.length}</span>` : ''}</span>
      <span class="u-name">${esc(f.name)}</span>
      ${bar(f.hp, f.maxHp, f.shield)}
      <span class="u-hp">${f.up ? `${Math.round(f.hp)} / ${f.maxHp}${f.shield >= 1 ? ` <span class="u-shield">+${Math.round(f.shield)}</span>` : ''}` : 'Downed'}</span>
      ${statuses.length ? `<span class="u-status">${statuses.map((x) => `<span class="status">${x}</span>`).join('')}</span>` : ''}
      ${pv ? `<span class="preview heal">+${Math.round((pv.heal[f.id] ?? 0) + (pv.shield[f.id] ?? 0))}</span>` : ''}
      ${amt ? `<span class="float">${esc(amt)}</span>` : ''}
    </button></li>`;
  };

  const pips = Array.from({ length: vm.cap }, (_, i) => `<span class="pip${i < vm.points ? ' on' : ''}"></span>`).join('');
  const pool = `<div class="pool" role="img" aria-label="${vm.points} of ${vm.cap} points"><span class="pool-label" aria-hidden="true">Points</span>${pips}</div>`;
  const turnF = vm.squad.find((f) => f.id === vm.turn);

  let panel;
  if (step === 'menu') {
    const items = b.menu.map((m) => {
      const none = m.targetKind === 'none';
      let pvText = '';
      if (none && m.ok) {
        const pv = previewAction(data, b, m.action, null);
        const dmg = Object.values(pv.dmg).reduce((a, x) => a + x, 0);
        const heal = Object.values(pv.heal).reduce((a, x) => a + x, 0);
        pvText = pv.immune ? 'immune' : dmg ? `≈${Math.round(dmg)} in all` : heal ? `+${Math.round(heal)} in all` : '';
      }
      const text = m.kind === 'active' ? capFirst(m.text.replace(/^Active, [^:]+:\s*/, '')) : m.text;
      return `<li><button class="option act" data-action="${esc(m.action)}" data-kind="${m.kind}" type="button"${m.ok ? '' : ' disabled'}>
        <span class="act-cost ${m.points > 0 ? 'gain' : 'spend'}">${m.points > 0 ? '+1' : '−1'}</span>
        <span class="opt-body"><span class="opt-label">${esc(m.name)}<span class="act-kind">${{ basic: 'Basic', discipline: 'Discipline', gift: 'Gift', active: 'Class' }[m.kind]}</span>${none ? '<span class="act-kind">No target</span>' : ''}${pvText ? `<span class="act-pv">${esc(pvText)}</span>` : ''}</span>
        <span class="opt-text">${esc(m.ok ? text : m.why)}</span></span>
      </button></li>`;
    }).join('');
    panel = `<div class="turn-head"><span class="turn-who">${turnF ? `<b>${esc(turnF.name)}</b>'s turn <span class="f-class">${esc(turnF.cls ?? '')}</span>` : ''}</span>${pool}</div>
      <ol class="options acts" data-n="${b.menu.length}">${items}</ol>`;
  } else if (step === 'target') {
    panel = `<div class="turn-head"><span class="turn-who"><b>${esc(picking.name)}</b>: tap ${picking.targetKind === 'ally' ? 'an ally' : 'a foe'}</span>${pool}</div>
      <p class="pick-hint">${esc(picking.kind === 'active' ? capFirst(picking.text.replace(/^Active, [^:]+:\s*/, '')) : picking.text)}</p>
      <div class="target-bar"><button id="battle-back" class="btn" type="button">‹ Back to actions</button></div>`;
  } else if (step === 'over') {
    panel = `<div class="turn-head"><span class="turn-who">The fight is over</span>${pool}</div><div class="result ${vm.win ? 'won' : 'lost'}">${vm.win ? 'Won' : 'Lost'}</div>`;
  } else {
    const foeActs = vm.foes.some((e) => e.id === fx.actor);
    panel = `<div class="turn-head"><span class="turn-who">${foeActs ? 'The foes act' : fx.actor ? `<b>${esc(nameOf(fx.actor))}</b> acts` : 'The fight begins'}</span>${pool}</div>
      <button class="beat-line reveal" id="beat-skip" type="button" aria-live="polite">${line ? esc(line.replace(/^Round \d+: /, '')) : '…'}<span class="beat-tap">tap to skip</span></button>`;
  }

  const ann = vm.announced ? `<div class="ribbon heavy-warn" data-target="${esc(vm.announced.target)}"><span>${esc(C.FOES.heavy)} on ${esc(nameOf(vm.announced.target))} next turn</span></div>` : '';
  const logHtml = log.map((l) => {
    const r = l.match(/^Round (\d+): (.*)$/);
    return `<li>${r ? `<span class="log-round">R${r[1]}</span> ${esc(r[2])}` : esc(l)}</li>`;
  }).join('');

  root.innerHTML = `
  <section class="battle" data-step="${step}" data-type="battle">
    <div class="strip-row"><span class="strip-label">Round ${vm.round}</span><ol class="strip">${stripHtml}</ol></div>
    ${ann}
    <ol class="foes${picking?.targetKind === 'foe' ? ' picking' : ''}" data-n="${vm.foes.length}" style="--n:${vm.foes.length}">${vm.foes.map(foeCard).join('')}</ol>
    <p class="placeholder-flag foe-flag">foes are plain shields: no foe art yet</p>
    <ol class="squad${picking?.targetKind === 'ally' ? ' picking' : ''}">${vm.squad.map(fighterTile).join('')}</ol>
    <div class="battle-side">
      <section class="turn-panel">${panel}</section>
      <ol class="b-log" aria-label="The fight so far">${logHtml}</ol>
    </div>
  </section>`;
  const logEl = root.querySelector('.b-log');
  if (logEl) logEl.scrollTop = logEl.scrollHeight;
  root.querySelectorAll('.act').forEach((x) => x.addEventListener('click', () => onAction(x.dataset.action)));
  if (picking) root.querySelectorAll('.unit.pickable').forEach((x) => x.addEventListener('click', () => onTarget(x.dataset.id)));
  root.querySelector('#battle-back')?.addEventListener('click', onBack);
  root.querySelector('#beat-skip')?.addEventListener('click', onSkip);
  // Keyboard and screen readers: focus moves to what can be pressed now.
  const first = root.querySelector('.act:not(:disabled), .unit.pickable, #beat-skip');
  first?.focus({ preventScroll: true });
}
