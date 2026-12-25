// BALANCE-CASTLE.md from what scripts/castle.mjs played.
const pct = (x) => `${Math.round(100 * x)}%`, avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0), n1 = (x) => x.toFixed(1), n0 = (x) => x.toFixed(0);
const NAME = { sensible: 'Careful: sends the weakest four who should still win', strongest: 'Always the four strongest at home', same: 'Always the same four', bare: 'Sends squads, never trains, forges or heals faster', idle: 'Does nothing' };
export function write(D, R, N) {
  const K = D.castle, W = (l) => pct(avg(l.map((x) => +x.won))), S = R.sensible, M = (r, j) => r.flatMap((c) => c.reps).filter((x) => x.kind === 'mission' && (!j || x.job === j)), T = (k) => avg(S.map((c) => c.T[k] ?? 0));
  // minutes: a fight's turn takes him about 28 s (his grid fights), a choice about 6, a stop about 2, a day the clock's own
  const mins = avg(S.map((c) => (c.reps.reduce((a, r) => a + r.turns, 0) * 28 + c.T.orders * 6 + c.log * 2 + (c.day * K.ui.day[1]) / 1000) / 60)), fightMins = avg(S.map((c) => (c.reps.reduce((a, r) => a + r.turns, 0) * 28) / 60));
  const d = R.four.map((x) => x.strong - x.spare), P = (j, b) => R.push.filter((x) => x.job === j && x.b === b), dealt = avg(S.map((c) => c.reps.length * 2));
  const line = (k) => { const r = R[k]; return `| ${NAME[k]} | ${W(r)} | ${pct(avg(r.map((c) => +(c.why === 'threat'))))} | ${n1(avg(r.map((c) => c.count.won + c.count.lost)))} | ${M(r).length ? W(M(r)) : '-'} | ${n1(avg(r.map((c) => c.used)))} of ${n1(avg(r.map((c) => c.size)))} | ${pct(avg(r.map((c) => c.top4)))} |`; };
  return `# Balance report: the castle and the campaign

Written by \`npm run castle -- --write\` on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC from ${N} seeded campaigns per player. Do not edit by hand. The players are scripts, and the fighting script is a simple one that attacks whatever it can; a person plans better, so these win rates are a floor.

## Who wins

| Player | Campaign won | Lost to the threat | Missions fought | Missions won | Fighters who saw a fight | Fights taken by the busiest four |
|---|---|---|---|---|---|---|
${Object.keys(NAME).map(line).join('\n')}

The careful player: ${n1(avg(S.map((c) => c.count.missed)))} missions let go, threat ${n0(avg(S.map((c) => c.threat)))} on the last day, the gate held ${W(S.flatMap((c) => c.reps).filter((x) => x.kind === 'gate'))}, the Warlord beaten ${W(S.flatMap((c) => c.reps).filter((x) => x.kind === 'lord'))}.

## Is the time between fights his?

- **Choices he makes against screens dealt to him:** ${n0(T('orders'))} choices a campaign (${n1(T('send'))} squads sent, ${n0(T('train'))} drills, ${n0(T('forge'))} pieces forged, ${n0(T('give'))} handed out, ${n0(T('honour'))} honours, ${n1(T('build'))} improvements) against ${n0(dealt)} screens put in front of him (each fight and the page after it). The auto-battler's era was 32 against 215.
- **The clock stops ${n0(avg(S.map((c) => c.log)))} times a campaign**, and at ${pct(avg(S.map((c) => c.T.live / c.log)))} of them there is something to decide. The other ${pct(1 - avg(S.map((c) => c.T.live / c.log)))} are news only (somebody healed, a squad home).
- **Waiting with nothing worth doing:** ${pct(avg(S.map((c) => c.T.empty / c.T.day)))} of campaign days pass with every place full and no mission open. They pass at ${K.ui.day[1] / 1000} s a day (${K.ui.day[2] / 1000} s at double speed): about ${n1((avg(S.map((c) => c.T.empty)) * K.ui.day[1]) / 60000)} minutes in a campaign of ${n0(mins)}. The longest run without a stop averages ${n0(avg(S.map((c) => c.T.long)))} days, ${n0((avg(S.map((c) => c.T.long)) * K.ui.day[1]) / 1000)} s.
- **Length:** about ${n0(mins)} minutes, ${n0(fightMins)} of them fighting. Worked out from 28 s a fight turn, 6 s a choice and 2 s a stop, not timed with a person.
- **Two squads out at once:** ${pct(avg(S.map((c) => c.T.two / c.T.day)))} of days.

## Is sending the four strongest the answer?

Campaigns were stopped at ${d.length} moments when a squad was sent and played to the last day both ways. The four strongest at home were clearly better ${pct(avg(d.map((x) => +(x > 1))))} of the time, clearly worse ${pct(avg(d.map((x) => +(x < -1))))}, and made no clear difference the rest (the careful pick was already those four ${pct(avg(R.four.map((x) => +x.same)))} of the time). In the auto-battler the strongest were best 52% of the time.

## Does backing up and waiting lose?

The same squads on the same missions, five ways to play. Share won, turns taken, and the experience the squad came away with when it won.

| | Pushes forward | Pushes, planning ahead | Waits four turns, then pushes | Never leaves its side | Runs in without thinking |
|---|---|---|---|---|---|
${['rescue', 'kills', 'camps'].map((j) => `| ${K.jobs[j].name} | ${['greedy', 'planner', 'wait4', 'waits', 'nearest'].map((b) => `${W(P(j, b))}, ${n1(avg(P(j, b).map((x) => x.turns)))}, ${n0(avg(P(j, b).filter((x) => x.won).map((x) => x.xp)))} exp${j === 'rescue' ? ` (${n1(avg(P(j, b).map((x) => x.freed)))} saved)` : ''}`).join(' | ')} |`).join('\n')}

## Is the enemy bigger than you?

An ordinary enemy's Health against your fighters' (the huge ones and captains left out), and what one blow does each way, by mission.

| Mission | Your Health | Theirs | You hit for | They hit for | Level |
|---|---|---|---|---|---|
${[...new Set(S.flatMap((c) => c.size_.map((x) => x.k)))].map((k) => { const l = S.flatMap((c) => c.size_).filter((x) => x.k === k), a = (i) => n0(avg(l.map((x) => x.v[i]))); return `| ${k} | ${a(0)} | ${a(1)} | ${a(2)} | ${a(3)} | ${n1(avg(l.map((x) => x.v[4])))} |`; }).join('\n')}

The smith learns ${n1(avg(S.map((c) => c.pat)))} of the 12 new patterns in a campaign, and ${n0(avg(S.map((c) => c.gear)))} pieces are in somebody's hands at the end.

## The careful player's missions

${['rescue', 'kills', 'camps'].map((j) => `- ${K.jobs[j].name}: won ${W(M(S, j))}`).join('\n')}
- ${n1(avg(M(S).map((x) => x.downs)))} of four go down in a mission on average. Levels at the end: best ${n1(avg(S.map((c) => c.lv[0])))}, eighth ${n1(avg(S.map((c) => c.lv[7])))}, fifteenth ${n1(avg(S.map((c) => c.lv[14])))}.
`;
}
