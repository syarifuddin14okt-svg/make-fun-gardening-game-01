// SUNNYPATCH GARDEN — the screenshot scenes behind ?shot=start|play|harvest|season.
// Each one plays the real rules forward from a fresh world with a fixed seed,
// steered by a tiny gardener (buy seeds, till, plant, water, end the day), so every
// frame is what a short game really looks like and the same seed always gives the
// same frame.

import { SCREEN_PLAY } from './render.js';
import {
  buySeed,
  endDay,
  harvestPlot,
  makeWorld,
  plantSeed,
  plotAt,
  refillCan,
  sellAll,
  tillPlot,
  waterPlot,
} from './world.js';

function waterAllPlanted(world) {
  for (const plot of world.plots) {
    if (!plot.crop || plot.wet) continue;
    if (world.water <= 0) refillCan(world);
    waterPlot(world, plot);
  }
}

/** Buy seeds until the pouch holds `want` of `cropId` (spends real coins). */
function stockUp(world, cropId, want) {
  while ((world.seeds[cropId] ?? 0) < want) {
    if (!buySeed(world, cropId)) break;
  }
}

function plantRow(world, bed, from, to, cropId) {
  world.selectedCrop = cropId;
  world.tool = 'seed';
  for (let i = from; i <= to; i += 1) {
    const plot = plotAt(world, bed, i);
    tillPlot(world, plot);
    plantSeed(world, plot);
  }
}

function tillRow(world, bed, from, to) {
  for (let i = from; i <= to; i += 1) tillPlot(world, plotAt(world, bed, i));
}

function mouseOverPlot(bed, index) {
  // Centre of the plot, in canvas pixels (must match render.js plotRect).
  const x = 36 + index * (96 + 18) + 48;
  const y = 150 + bed * (74 + 26 + 22) + 22 + 37;
  return { x, y };
}

function baseUi(mouse) {
  return {
    screen: SCREEN_PLAY,
    paused: false,
    mouse,
    hoverPlot: null,
    banner: '',
    bannerT: 0,
    justWatered: 0,
    sellRect: null,
    seedRows: null,
  };
}

/** Day 1, Spring: beds freshly tilled, seeds in the ground, can in hand. */
function stageStart(world) {
  plantRow(world, 0, 0, 3, 'sunpetal');
  plantRow(world, 0, 4, 7, 'starcarrot');
  tillRow(world, 1, 0, 3);
  world.tool = 'can';
  world.selectedCrop = 'sunpetal';
  // Water the first four plots so the can has done real work.
  for (let i = 0; i < 4; i += 1) waterPlot(world, plotAt(world, 0, i));
  const ui = baseUi(mouseOverPlot(0, 4));
  ui.justWatered = 25;
  ui.hoverPlot = { bed: 0, index: 4 };
  return { world, ui };
}

/** Day 4, Spring: crops at every stage — sprouts, growing vines, ripe flowers. */
function stagePlay(world) {
  plantRow(world, 0, 0, 3, 'sunpetal');
  plantRow(world, 0, 4, 7, 'starcarrot');
  plantRow(world, 1, 0, 1, 'moonmelon');
  waterAllPlanted(world);
  endDay(world); // -> day 2
  waterAllPlanted(world);
  endDay(world); // -> day 3
  plantRow(world, 1, 2, 3, 'emberpepper');
  plantRow(world, 1, 4, 5, 'cloudberry');
  waterAllPlanted(world);
  endDay(world); // -> day 4
  // A weed creeps onto an empty bed and an aphid lands on a pepper.
  plotAt(world, 2, 0).soil = 'tilled';
  plotAt(world, 2, 0).weed = true;
  plotAt(world, 1, 2).aphid = true;
  world.tool = 'can';
  const ui = baseUi(mouseOverPlot(1, 0));
  ui.justWatered = 25;
  ui.hoverPlot = { bed: 1, index: 0 };
  return { world, ui };
}

/** Day 7, Spring: ripe crops glow, the basket already holds a harvest. */
function stageHarvest(world) {
  const staged = stagePlay(world);
  world = staged.world;
  waterAllPlanted(world);
  endDay(world); // -> day 5
  waterAllPlanted(world);
  endDay(world); // -> day 6
  waterAllPlanted(world);
  endDay(world); // -> day 7
  // Pick two ripe sunpetals into the basket; leave the rest glowing.
  harvestPlot(world, plotAt(world, 0, 0));
  harvestPlot(world, plotAt(world, 0, 1));
  world.tool = 'basket';
  const ui = baseUi(mouseOverPlot(0, 5));
  ui.hoverPlot = { bed: 0, index: 5 };
  return { world, ui };
}

/** Day 8, Summer: the calendar turns, peppers and melons go in. */
function stageSeason(world) {
  const staged = stageHarvest(world);
  world = staged.world;
  sellAll(world); // the basket's sunpetals become coins for summer seeds
  waterAllPlanted(world);
  endDay(world); // -> day 8, Summer
  stockUp(world, 'emberpepper', 3);
  stockUp(world, 'moonmelon', 2);
  plantRow(world, 2, 0, 2, 'emberpepper');
  plantRow(world, 2, 3, 4, 'moonmelon');
  waterAllPlanted(world);
  world.tool = 'can';
  const ui = baseUi(mouseOverPlot(2, 1));
  ui.justWatered = 25;
  ui.hoverPlot = { bed: 2, index: 1 };
  return { world, ui };
}

export function stageShot(name, seed = 1) {
  const world = makeWorld(seed);
  if (name === 'start') return stageStart(world);
  if (name === 'play') return stagePlay(world);
  if (name === 'harvest') return stageHarvest(world);
  if (name === 'season') return stageSeason(world);
  return null;
}
