// SUNNYPATCH GARDEN — mouse and keyboard. Clicks land on plots, the well, the
// seed rows, the shop buttons, the belt and the End Day button; keys pick tools.

import { BELT, KEYS } from './config.js';
import { CROPS } from './crops.js';
import { END_DAY_RECT, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SELL_RECT, WELL_RECT, plotAtPoint } from './render.js';
import { buySeedInShop, useToolOnPlot, useToolOnWell } from './player.js';
import { endDay, sellAll } from './world.js';

function inRect(px, py, r) {
  return r && px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}

export function makeInput(canvas, world, ui, audio, onEndDay) {
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function startGame() {
    ui.screen = SCREEN_PLAY;
    audio.ensure();
    audio.play('day');
  }

  function finishDay() {
    if (world.over) return;
    endDay(world);
    audio.play('day');
    ui.banner = world.over ? '' : `Day ${world.day} — ${world.weather === 'rainy' ? 'rainy' : world.weather}`;
    ui.bannerT = 90;
    if (world.over) {
      ui.screen = SCREEN_OVER;
      audio.play(world.won ? 'win' : 'error');
    }
    if (onEndDay) onEndDay();
  }

  function clickAt(px, py) {
    audio.ensure();
    if (ui.screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (ui.screen === SCREEN_OVER) return;
    // End Day / Sell buttons in the garden area.
    if (inRect(px, py, END_DAY_RECT)) {
      finishDay();
      return;
    }
    if (inRect(px, py, SELL_RECT)) {
      if (sellAll(world) > 0) audio.play('coin');
      return;
    }
    // The well refills the can.
    if (inRect(px, py, WELL_RECT)) {
      useToolOnWell(world, (n) => audio.play(n));
      return;
    }
    // Seed pouch rows: click the row to pick the seed, the +button to buy one.
    if (ui.seedRows) {
      for (const row of ui.seedRows) {
        if (inRect(px, py, row.buyRect)) {
          buySeedInShop(world, row.crop, (n) => audio.play(n));
          return;
        }
        if (inRect(px, py, row.rect)) {
          world.selectedCrop = row.crop;
          world.tool = 'seed';
          audio.play('plant');
          return;
        }
      }
    }
    // The Sell All button in the panel.
    if (inRect(px, py, ui.sellRect)) {
      if (sellAll(world) > 0) audio.play('coin');
      return;
    }
    // A plot: the selected tool does its work.
    const hit = plotAtPoint(world, px, py);
    if (hit) {
      const plot = world.plots[hit.bed * 8 + hit.index];
      const before = world.water;
      useToolOnPlot(world, plot, (n) => audio.play(n));
      if (world.tool === 'can' && world.water < before) ui.justWatered = 30;
      return;
    }
    // The tool belt: click a tool to pick it up.
    if (py >= BELT.y && py < BELT.y + BELT.h) {
      const tools = ['hoe', 'can', 'basket', 'seed'];
      const slot = Math.floor((px - BELT.x) / 200);
      if (slot >= 0 && slot < tools.length) {
        world.tool = tools[slot];
        audio.play('plant');
      }
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    ui.mouse = p;
    ui.hoverPlot = plotAtPoint(world, p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouse = null;
    ui.hoverPlot = null;
  });
  canvas.addEventListener('mousedown', (event) => {
    clickAt(...Object.values(canvasPoint(event)));
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (ui.screen === SCREEN_TITLE && (key === ' ' || key === 'Enter')) {
      startGame();
      return;
    }
    if (KEYS.restart.includes(key)) {
      window.location.reload();
      return;
    }
    if (ui.screen !== SCREEN_PLAY) return;
    if (KEYS.mute.includes(key)) {
      audio.muted = !audio.muted;
      return;
    }
    if (KEYS.pause.includes(key)) {
      ui.paused = !ui.paused;
      return;
    }
    if (KEYS.endDay.includes(key)) {
      event.preventDefault();
      finishDay();
      return;
    }
    if (KEYS.hoe.includes(key)) world.tool = 'hoe';
    else if (KEYS.can.includes(key)) world.tool = 'can';
    else if (KEYS.basket.includes(key)) world.tool = 'basket';
    else if (KEYS.seeds.includes(key)) {
      const idx = KEYS.seeds.indexOf(key);
      const crop = CROPS[idx];
      if (crop) {
        world.selectedCrop = crop.id;
        world.tool = 'seed';
      }
    }
  });

  return { clickAt, finishDay };
}
