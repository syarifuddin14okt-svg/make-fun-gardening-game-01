// SUNNYPATCH GARDEN — the five crops. Each one pays off on a different schedule
// and loves a different season: the choice is what to plant now versus what the
// season rewards. All names, colours and shapes are original.

export const CROPS = [
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    seedPrice: 3,
    sellPrice: 8,
    growDays: 2,
    seasons: ['Spring', 'Summer'],
    colour: '#f7c948',
    leaf: '#3f9e4d',
    blurb: 'Quick and cheerful. Pays back in two days.',
  },
  {
    id: 'starcarrot',
    name: 'Star Carrot',
    seedPrice: 5,
    sellPrice: 14,
    growDays: 3,
    seasons: ['Spring', 'Autumn'],
    colour: '#ff8c42',
    leaf: '#4caf50',
    blurb: 'Steady roots. Sweet in cool weather.',
  },
  {
    id: 'emberpepper',
    name: 'Ember Pepper',
    seedPrice: 7,
    sellPrice: 20,
    growDays: 3,
    seasons: ['Summer'],
    colour: '#e4572e',
    leaf: '#2e7d32',
    blurb: 'Hot summer fruit. Worth the wait.',
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedPrice: 10,
    sellPrice: 30,
    growDays: 4,
    seasons: ['Summer', 'Autumn'],
    colour: '#7ec850',
    leaf: '#388e3c',
    blurb: 'Big and slow. The garden showpiece.',
  },
  {
    id: 'cloudberry',
    name: 'Cloudberry',
    seedPrice: 12,
    sellPrice: 40,
    growDays: 5,
    seasons: ['Autumn', 'Winter'],
    colour: '#7fb3ff',
    leaf: '#5c6bc0',
    blurb: 'Rare blue berries. Autumn gold.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

/** Growth stage 0..3 from days of watered growth vs the crop's growDays. */
export function stageFor(crop, grownDays) {
  if (grownDays <= 0) return 0;
  if (grownDays >= crop.growDays) return 3;
  const frac = grownDays / crop.growDays;
  return frac < 0.45 ? 1 : 2;
}

/** A crop planted in its favourite season grows one day faster. */
export function seasonBonus(crop, season) {
  return crop.seasons.includes(season) ? 1 : 0;
}

/** Coins a harvest is worth: base price, +50% when harvested in a favourite season. */
export function harvestValue(crop, season) {
  return crop.seasons.includes(season)
    ? Math.round(crop.sellPrice * 1.5)
    : crop.sellPrice;
}
