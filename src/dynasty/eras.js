// Where a year falls in the campaign: four eras of eight years, each ending in a boss (Brian, 2026-12-24: "Lets build out a 2nd 3rd and
// 4th era, so it goes 32 years"). Pure. In the 20-year version there is one era, and these say so.
export const eraOf = (data, y) => Math.floor((y - 1) / data.era.bossEvery) + 1;              // 1 to 4
export const yearIn = (data, y) => ((y - 1) % data.era.bossEvery) + 1;                       // 1 to 8
export const isBossYear = (data, y) => y % data.era.bossEvery === 0;
export const bossYear = (data, y) => eraOf(data, y) * data.era.bossEvery;                    // the boss this year leads up to (or is)
export const eraCount = (data) => Math.ceil(data.era.years / data.era.bossEvery);
export const ERA_WORDS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
