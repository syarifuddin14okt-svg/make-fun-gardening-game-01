// SUNNYPATCH GARDEN — the garden itself: beds, plots, seasons, weather and the
// day that ends cleanly. Pure state + rules; no drawing, no input here.

import {
  DAYS_PER_SEASON,
  GOAL_COINS,
  SEASONS,
  TOTAL_DAYS,
  WEATHERS,
  WEATHER_CHANCE,
  SOIL,
  START_COINS,
  CAN_CAPACITY,
} from './config.js';
import { cropById, harvestValue, seasonBonus, stageFor } from './crops.js';
import { intBetween, makeRng, pickWeighted } from './random.js';

export const PLOT_EMPTY = null;

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function makePlot(bed, index) {
  return {
    bed,
    index,
    soil: SOIL.GRASS,
    wet: false,
    crop: PLOT_EMPTY, // crop id or null
    grown: 0, // watered days of growth banked
    weed: false,
    aphid: false,
    aphidDays: 0,
    sparkle: 0, // frames left of the harvest-ready glow
  };
}

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let bed = 0; bed < 3; bed += 1) {
    for (let i = 0; i < 8; i += 1) plots.push(makePlot(bed, i));
  }
  const world = {
    seed,
    rng,
    plots,
    day: 1,
    weather: 'sunny',
    coins: START_COINS,
    earned: 0, // coins ever earned from selling (the goal counts this + coins on hand)
    water: CAN_CAPACITY,
    seeds: { sunpetal: 4, starcarrot: 4, emberpepper: 2, moonmelon: 2, cloudberry: 2 },
    harvest: { sunpetal: 0, starcarrot: 0, emberpepper: 0, moonmelon: 0, cloudberry: 0 },
    selectedCrop: 'sunpetal',
    tool: 'can',
    over: false,
    won: false,
    log: ['Welcome to Sunnypatch! Till a bed, plant a seed, water it.'],
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, weedsPulled: 0, aphidsShooed: 0 },
  };
  rollWeather(world);
  return world;
}

export function rollWeather(world) {
  world.weather = pickWeighted(world.rng, WEATHERS, [
    WEATHER_CHANCE.sunny,
    WEATHER_CHANCE.cloudy,
    WEATHER_CHANCE.rainy,
  ]);
}

export function plotAt(world, bed, index) {
  return world.plots[bed * 8 + index];
}

export function cropStage(plot) {
  if (!plot.crop) return -1;
  return stageFor(cropById(plot.crop), plot.grown);
}

export function isMature(plot) {
  return plot.crop !== null && cropStage(plot) === 3;
}

export function say(world, text) {
  if (world.log.length > 0 && world.log[world.log.length - 1] === text) return;
  world.log.push(text);
  if (world.log.length > 4) world.log.shift();
}

// ---- actions the tools perform; each returns true when it did something ----

export function tillPlot(world, plot) {
  if (plot.soil === SOIL.TILLED) return false;
  plot.soil = SOIL.TILLED;
  plot.wet = false;
  plot.weed = false;
  return true;
}

export function pullWeed(world, plot) {
  if (!plot.weed) return false;
  plot.weed = false;
  world.stats.weedsPulled += 1;
  say(world, 'Weed pulled. The bed breathes again.');
  return true;
}

export function plantSeed(world, plot) {
  const cropId = world.selectedCrop;
  if (plot.soil !== SOIL.TILLED || plot.crop !== null || plot.weed) return false;
  if ((world.seeds[cropId] ?? 0) <= 0) {
    say(world, `No ${cropById(cropId).name} seeds left — buy more in the shop.`);
    return false;
  }
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.grown = 0;
  world.stats.planted += 1;
  say(world, `${cropById(cropId).name} planted. Keep it watered!`);
  return true;
}

export function waterPlot(world, plot) {
  if (plot.soil !== SOIL.TILLED || plot.wet) return false;
  if (world.water <= 0) {
    say(world, 'The can is empty — click the well to refill it.');
    return false;
  }
  world.water -= 1;
  plot.wet = true;
  world.stats.watered += 1;
  return true;
}

export function refillCan(world) {
  if (world.water >= CAN_CAPACITY) return false;
  world.water = CAN_CAPACITY;
  say(world, 'Can refilled at the well. Slosh slosh.');
  return true;
}

export function shooAphid(world, plot) {
  if (!plot.aphid) return false;
  plot.aphid = false;
  plot.aphidDays = 0;
  world.stats.aphidsShooed += 1;
  say(world, 'Aphid shooed away!');
  return true;
}

export function harvestPlot(world, plot) {
  if (!isMature(plot)) return false;
  const crop = cropById(plot.crop);
  world.harvest[plot.crop] += 1;
  world.stats.harvested += 1;
  plot.crop = PLOT_EMPTY;
  plot.grown = 0;
  plot.sparkle = 0;
  say(world, `${crop.name} harvested — into the basket!`);
  return true;
}

export function sellAll(world) {
  let gained = 0;
  let count = 0;
  const season = seasonOf(world.day);
  for (const cropId of Object.keys(world.harvest)) {
    const n = world.harvest[cropId];
    if (n <= 0) continue;
    const crop = cropById(cropId);
    gained += n * harvestValue(crop, season);
    count += n;
    world.harvest[cropId] = 0;
  }
  if (count === 0) return 0;
  world.coins += gained;
  world.earned += gained;
  world.stats.sold += count;
  say(world, `Sold ${count} harvest for ${gained} coins${gained > 0 ? '!' : '.'}`);
  return gained;
}

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (world.coins < crop.seedPrice) {
    say(world, `Not enough coins for ${crop.name} seeds (${crop.seedPrice}c).`);
    return false;
  }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  say(world, `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

// ---- the day ends cleanly: growth, drying, weeds, aphids, weather, seasons ----

export function endDay(world) {
  if (world.over) return;
  const season = seasonOf(world.day);
  let grew = 0;
  let wilted = 0;
  for (const plot of world.plots) {
    if (plot.crop) {
      if (plot.wet) {
        plot.grown += 1 + seasonBonus(cropById(plot.crop), season);
        grew += 1;
      } else if (plot.grown > 0 && world.rng() < 0.25) {
        // A thirsty crop slips back a little.
        plot.grown = Math.max(0, plot.grown - 1);
        wilted += 1;
      }
      if (isMature(plot)) plot.sparkle = 90;
    }
    if (plot.aphid) {
      plot.aphidDays += 1;
      if (plot.aphidDays >= 2 && plot.crop && plot.grown > 0) {
        plot.grown -= 1;
        plot.aphidDays = 0;
        say(world, 'An aphid nibbled a crop back a stage!');
      }
    }
    // Rain waters everything; otherwise the soil dries overnight.
    plot.wet = world.weather === 'rainy' ? true : false;
    // Weeds creep onto empty tilled beds.
    if (plot.soil === SOIL.TILLED && !plot.crop && !plot.weed && world.rng() < 0.12) {
      plot.weed = true;
    }
    // Aphids arrive on growing crops.
    if (plot.crop && !isMature(plot) && !plot.aphid && world.rng() < 0.1) {
      plot.aphid = true;
      plot.aphidDays = 0;
    }
  }
  world.day += 1;
  if (world.day > TOTAL_DAYS) {
    world.over = true;
    // The goal counts everything the garden produced: coins on hand plus coins earned.
    world.won = world.earned + world.coins >= GOAL_COINS;
    say(world, world.won ? 'Harvest Festival! You beat the goal!' : 'The season ends. So close — plant again!');
    return;
  }
  rollWeather(world);
  const nextSeason = seasonOf(world.day);
  if (nextSeason !== season) {
    say(world, `${nextSeason} arrives! New favourites, new chances.`);
  } else if (world.weather === 'rainy') {
    say(world, `Day ${world.day}: rain waters every bed for free.`);
  } else {
    say(world, `Day ${world.day} — ${grew} crops grew${wilted ? `, ${wilted} thirsty` : ''}.`);
  }
  if (world.water < CAN_CAPACITY && world.rng() < 0.5) world.water = Math.min(CAN_CAPACITY, world.water + 2);
}

/** Coins still needed to reach the goal (on hand + earned). */
export function goalProgress(world) {
  return Math.min(1, (world.coins + world.earned) / GOAL_COINS);
}

/** A fresh world with a fixed seed for deterministic screenshots. */
export function seededWorld(seed) {
  return makeWorld(seed);
}

export { intBetween };
