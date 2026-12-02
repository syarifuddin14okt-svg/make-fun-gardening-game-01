// SUNNYPATCH GARDEN — what a click does. The selected tool decides the verb:
// hoe tills (and pulls weeds), the can waters, the basket harvests, a seed plants.
// Clicking the well refills the can; clicking an aphid shoos it first.

import { TOOLS } from './config.js';
import {
  buySeed,
  harvestPlot,
  plantSeed,
  pullWeed,
  refillCan,
  shooAphid,
  tillPlot,
  waterPlot,
} from './world.js';

export function useToolOnPlot(world, plot, playSound) {
  if (plot.aphid && world.tool !== TOOLS.BASKET) {
    if (shooAphid(world, plot)) playSound('shoo');
    return true;
  }
  switch (world.tool) {
    case TOOLS.HOE: {
      if (plot.weed) {
        if (pullWeed(world, plot)) playSound('weed');
        return true;
      }
      if (tillPlot(world, plot)) playSound('till');
      return true;
    }
    case TOOLS.CAN: {
      if (waterPlot(world, plot)) playSound('water');
      return true;
    }
    case TOOLS.BASKET: {
      if (harvestPlot(world, plot)) playSound('harvest');
      return true;
    }
    case TOOLS.SEED: {
      if (plot.weed) {
        if (pullWeed(world, plot)) playSound('weed');
        return true;
      }
      if (plantSeed(world, plot)) playSound('plant');
      return true;
    }
    default:
      return false;
  }
}

export function useToolOnWell(world, playSound) {
  if (refillCan(world)) playSound('refill');
}

export function buySeedInShop(world, cropId, playSound) {
  if (buySeed(world, cropId)) playSound('coin');
}

export { TOOLS };
