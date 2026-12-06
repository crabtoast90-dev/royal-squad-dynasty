// The sample card screen: play the era with the sensible bot until the first "The gift wakes" card.
import { newEra, choose } from './sim.js';
import { sensibleBot } from './bots.js';

export function sampleEra(data, seed) {
  const s = newEra(data, seed);
  while (!s.over && s.pending?.type !== 'giftwakes') choose(data, s, sensibleBot(data, s));
  return s;
}
