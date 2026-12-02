// SUNNYPATCH GARDEN — every tuning number in one place.
// A 2D canvas gardening game: till beds, plant seeds, water, harvest, sell,
// and beat the season's coin goal before Autumn ends.

export const VIEW = { width: 1280, height: 720 };

// Garden geometry: 3 beds, 8 plots each.
export const GARDEN = {
  beds: 3,
  plotsPerBed: 8,
  plotW: 96,
  plotH: 74,
  gapX: 18,
  gapY: 26,
  x0: 36,
  y0: 150,
  bedLabelH: 22,
};

// Right-hand panel (seed pouch, harvest basket, shop, well).
export const PANEL = { x: 968, y: 96, w: 288, h: 560 };

// Bottom tool belt.
export const BELT = { x: 36, y: 640, h: 64 };

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 21; // Spring + Summer + Autumn; Winter never arrives in one run.
export const GOAL_COINS = 200; // earn this much (coins on hand + sold) by end of day 21 to win.
export const START_COINS = 24;
export const CAN_CAPACITY = 12; // water units the can holds
export const WATER_PER_PLOT = 1;

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
export const WEATHER_CHANCE = { sunny: 0.55, cloudy: 0.25, rainy: 0.2 };

export const TOOLS = {
  HOE: 'hoe',
  CAN: 'can',
  BASKET: 'basket',
  SEED: 'seed',
};

export const KEYS = {
  hoe: ['1'],
  can: ['2'],
  basket: ['3'],
  seeds: ['4', '5', '6', '7', '8'],
  endDay: [' ', 'Enter'],
  mute: ['m', 'M'],
  pause: ['p', 'P'],
  restart: ['r', 'R'],
  help: ['h', 'H'],
};

// Soil moisture: 0 dry, 1 watered. A watered plot dries after one day unless it rains.
export const SOIL = { GRASS: 'grass', TILLED: 'tilled' };

export const STAGE_NAMES = ['seed', 'sprout', 'growing', 'mature'];
