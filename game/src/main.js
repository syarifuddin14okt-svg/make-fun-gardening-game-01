// SUNNYPATCH GARDEN — the loop: a title screen, the play screen, the end screen,
// and the ?shot= scenes that stage real games for screenshots. One canvas,
// requestAnimationFrame, no network, no build step.

import { VIEW } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawGame } from './render.js';
import { stageShot } from './shots.js';
import { makeWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') ?? 1);
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const audio = makeAudio();

let world;
let ui;
if (shotName) {
  const staged = stageShot(shotName, seed);
  if (staged) {
    world = staged.world;
    ui = staged.ui;
    // The shot frame is a still: draw it once, then keep it still for the camera.
    drawGame(ctx, world, ui, 1000);
    window.__sunnypatch = { world, ui, shot: shotName };
    document.title = `Sunnypatch Garden — ${shotName}`;
  }
}

if (!world) {
  world = makeWorld((Date.now() % 2147483647) + 1);
  ui = {
    screen: SCREEN_TITLE,
    paused: false,
    mouse: null,
    hoverPlot: null,
    banner: '',
    bannerT: 0,
    justWatered: 0,
    sellRect: null,
    seedRows: null,
  };
  makeInput(canvas, world, ui, audio);
  window.__sunnypatch = { world, ui };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(100, now - last);
    last = now;
    if (!ui.paused) {
      if (ui.bannerT > 0) ui.bannerT -= dt / 16.7;
      if (ui.justWatered > 0) ui.justWatered -= 1;
    }
    drawGame(ctx, world, ui, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the status line honest for screen readers.
const status = document.getElementById('status');
if (status) {
  status.textContent = 'Sunnypatch Garden: till beds, plant seeds, water them, harvest and sell.';
}
