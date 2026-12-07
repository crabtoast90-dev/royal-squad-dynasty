// npm run tune-search: try random tuning sets (numbers only) and print the ones that pass
// every target in BALANCE.md. Used to bring Brian three candidate sets when a target fails.
//   npm run tune-search -- --tries=60 --eras=300 --seed=1
import { DYNASTY } from '../src/dynasty/data.js';
import { runMany, measure } from '../src/dynasty/measure.js';
import { applyTune } from '../src/tune.js';
import { rand } from '../src/dynasty/rng.js';

const arg = (k, d) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d);
const TRIES = arg('tries', 60);
const ERAS = arg('eras', 300);
const r = { rng: arg('seed', 1) };

// The knobs searched, with ranges. Each is a number in data.js, by name.
const KNOBS = {
  // M1: the party battle's numbers (the pairing numbers passed with the 10-year era and were left out).
  'battle.enemies.hp': [260, 340, 20],
  'battle.enemies.atk': [18, 24, 1],
  'battle.enemies.growth': [0, 0.03, 0.01],
  'battle.enemies.threatSpread': [0.1, 0.3, 0.05],
  'battle.boss.hp': [1100, 1600, 100],
  'battle.boss.atk': [18, 28, 2],
  'battle.boss.heavyMult': [2, 3, 0.5],
  'battle.basic.scale': [0.4, 0.8, 0.1],
  'battle.tankWeight': [1.5, 2.5, 0.5],
};
const roll = ([lo, hi, step]) => +(lo + Math.floor(rand(r) * ((hi - lo) / step + 1)) * step).toFixed(3);

const found = [];
for (let i = 0; i < TRIES; i++) {
  const tune = Object.entries(KNOBS).map(([k, range]) => `${k}:${roll(range)}`).join(',');
  const data = applyTune(DYNASTY, tune);
  const m = measure(data, runMany(data, 'sensible', ERAS), runMany(data, 'random', ERAS));
  const fails = m.results.filter((x) => !x.pass).map((x) => `${x.key} ${x.value}`);
  console.log(`${m.passed}/${m.total} ${tune}${fails.length ? `  FAILS: ${fails.join('; ')}` : '  ALL PASS'}`);
  if (!fails.length) found.push(tune);
}
console.log(`\n${found.length} sets passed everything on ${ERAS} eras:\n${found.join('\n')}`);
