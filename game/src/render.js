// SUNNYPATCH GARDEN — every pixel the game paints. One canvas, hand-drawn shapes,
// a garden palette of its own: the beds are the hero, the interface stays tidy.
// Screens: title, play, end. The HUD shows the season calendar, the seed pouch,
// the harvest basket, the water can and the coin goal at all times.

import { BELT, CAN_CAPACITY, DAYS_PER_SEASON, GARDEN, GOAL_COINS, PANEL, SEASONS, VIEW } from './config.js';
import { CROPS, cropById, harvestValue } from './crops.js';
import { cropStage, dayInSeason, goalProgress, isMature, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT = (px, weight = 700) => `${weight} ${px}px "Trebuchet MS", "Segoe UI", sans-serif`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, colour, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function plotRect(bed, index) {
  const x = GARDEN.x0 + index * (GARDEN.plotW + GARDEN.gapX);
  const y = GARDEN.y0 + bed * (GARDEN.plotH + GARDEN.gapY + GARDEN.bedLabelH) + GARDEN.bedLabelH;
  return { x, y, w: GARDEN.plotW, h: GARDEN.plotH };
}

export function plotAtPoint(world, px, py) {
  for (let bed = 0; bed < GARDEN.beds; bed += 1) {
    for (let i = 0; i < GARDEN.plotsPerBed; i += 1) {
      const r = plotRect(bed, i);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return { bed, index: i };
    }
  }
  return null;
}

export const WELL_RECT = { x: 36, y: 516, w: 118, h: 104 };
export const END_DAY_RECT = { x: 700, y: 520, w: 150, h: 46 };
export const SELL_RECT = { x: 700, y: 576, w: 150, h: 46 };

// ---- scene ----

function drawSky(ctx, world, time) {
  const rainy = world.weather === 'rainy';
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  if (rainy) {
    grad.addColorStop(0, '#7d94a8');
    grad.addColorStop(1, '#b9c8d2');
  } else if (world.weather === 'cloudy') {
    grad.addColorStop(0, '#8ec8e8');
    grad.addColorStop(1, '#d8ecf5');
  } else {
    grad.addColorStop(0, '#6ec1f0');
    grad.addColorStop(1, '#d9f2e2');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, 320);
  // Sun (hidden behind rain clouds).
  if (!rainy) {
    const sx = 1140;
    const sy = 62;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.55)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 40, sy + Math.sin(a) * 40);
      ctx.lineTo(sx + Math.cos(a) * 52, sy + Math.sin(a) * 52);
      ctx.stroke();
    }
  }
  // Drifting clouds.
  ctx.fillStyle = rainy ? 'rgba(90, 105, 120, 0.85)' : 'rgba(255, 255, 255, 0.9)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 6) % 1500) - 120;
    const cy = 46 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rolling hills and the back fence.
  ctx.fillStyle = '#8fce7e';
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(320, 236, 640, 292);
  ctx.quadraticCurveTo(980, 340, 1280, 272);
  ctx.lineTo(1280, 330);
  ctx.lineTo(0, 330);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7cc06e';
  ctx.fillRect(0, 300, VIEW.width, 420);
  ctx.strokeStyle = '#a9805a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 318);
  ctx.lineTo(1280, 318);
  ctx.moveTo(0, 336);
  ctx.lineTo(1280, 336);
  ctx.stroke();
  ctx.fillStyle = '#b08a5e';
  for (let x = 20; x < 1280; x += 90) ctx.fillRect(x, 306, 10, 40);
}

function drawCrop(ctx, crop, stage, cx, baseY, size, sparkle, time) {
  const s = size / 40;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    // Seeds: three tiny dots in the soil.
    ctx.fillStyle = '#5b3a1e';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(dx * s, -3 * s, 2.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -12 * s);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-7 * s, -12 * s, 7 * s, 4 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse(7 * s, -12 * s, 7 * s, 4 * s, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    // Growing: a bushy plant with buds of the crop's colour.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22 * s);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-11, -16, 9], [11, -16, 9], [0, -24, 10]]) {
      ctx.beginPath();
      ctx.ellipse(dx * s, dy * s, r * s, (r - 3) * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.arc(0, -28 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Mature: the full plant, crop by crop.
    const sway = Math.sin(time / 500 + cx / 40) * 1.5;
    ctx.translate(sway, 0);
    if (crop.id === 'sunpetal') {
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -30 * s);
      ctx.stroke();
      ctx.fillStyle = '#f7c948';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 11 * s, -34 * s + Math.sin(a) * 11 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(0, -34 * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'starcarrot') {
      ctx.fillStyle = '#4caf50';
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.ellipse(dx * s, -18 * s, 4 * s, 12 * s, dx * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff8c42';
      ctx.beginPath();
      ctx.moveTo(-8 * s, -8 * s);
      ctx.lineTo(8 * s, -8 * s);
      ctx.lineTo(0, 4 * s);
      ctx.closePath();
      ctx.fill();
    } else if (crop.id === 'emberpepper') {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.ellipse(0, -16 * s, 16 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e4572e';
      for (const [dx, dy] of [[-8, -12], [6, -18], [0, -8]]) {
        ctx.beginPath();
        ctx.ellipse(dx * s, dy * s, 4.5 * s, 7 * s, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.id === 'moonmelon') {
      ctx.strokeStyle = '#388e3c';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10 * s, -14 * s, 4 * s, -24 * s);
      ctx.stroke();
      ctx.fillStyle = '#7ec850';
      ctx.beginPath();
      ctx.arc(0, -12 * s, 13 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4e9a3d';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(0, -12 * s, 8 * s, -1.2, 1.2);
      ctx.arc(0, -12 * s, 4 * s, -1.2, 1.2);
      ctx.stroke();
    } else {
      // cloudberry
      ctx.fillStyle = '#5c6bc0';
      ctx.beginPath();
      ctx.ellipse(0, -16 * s, 15 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fb3ff';
      for (const [dx, dy] of [[-8, -14], [4, -20], [9, -10], [-2, -8]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(dx * s - 1.5 * s, dy * s - 1.5 * s, 1.4 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7fb3ff';
      }
    }
    if (sparkle > 0) {
      ctx.fillStyle = `rgba(255, 235, 120, ${0.18 + 0.12 * Math.sin(time / 180)})`;
      ctx.beginPath();
      ctx.arc(0, -16 * s, 24 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlot(ctx, world, plot, time, hover) {
  const r = plotRect(plot.bed, plot.index);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 10;
  // Soil.
  if (plot.soil === 'grass') {
    ctx.fillStyle = '#69b455';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#4e9a3d';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const gx = r.x + 14 + i * 16;
      ctx.beginPath();
      ctx.moveTo(gx, r.y + r.h - 12);
      ctx.lineTo(gx + 3, r.y + r.h - 26);
      ctx.lineTo(gx + 6, r.y + r.h - 12);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = plot.wet ? '#5d3a1e' : '#8a5a32';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = plot.wet ? '#4a2c15' : '#6f4525';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i += 1) {
      const fy = r.y + (r.h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(r.x + 8, fy);
      ctx.lineTo(r.x + r.w - 8, fy);
      ctx.stroke();
    }
    if (plot.wet) {
      ctx.fillStyle = 'rgba(120, 180, 255, 0.35)';
      roundRect(ctx, r.x + 4, r.y + r.h - 14, r.w - 8, 8, 4);
      ctx.fill();
    }
  }
  if (plot.weed) {
    ctx.strokeStyle = '#2d6a1e';
    ctx.lineWidth = 3;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, baseY);
      ctx.lineTo(cx + dx - 4, baseY - 22);
      ctx.moveTo(cx + dx, baseY);
      ctx.lineTo(cx + dx + 4, baseY - 20);
      ctx.stroke();
    }
    text(ctx, 'weed!', cx, r.y + 14, FONT(11), '#d8f0c0', 'center');
  }
  if (plot.crop) {
    const crop = cropById(plot.crop);
    drawCrop(ctx, crop, cropStage(plot), cx, baseY, 40, plot.sparkle, time);
    if (isMature(plot)) {
      // A gold READY pill at the top of the plot: ripe at a glance.
      ctx.fillStyle = '#f7c948';
      roundRect(ctx, r.x + r.w / 2 - 26, r.y + 5, 52, 16, 8);
      ctx.fill();
      ctx.strokeStyle = '#8a6d00';
      ctx.lineWidth = 1;
      roundRect(ctx, r.x + r.w / 2 - 26, r.y + 5, 52, 16, 8);
      ctx.stroke();
      text(ctx, '✦ READY', cx, r.y + 13.5, FONT(10), '#5d4037', 'center');
    }
    if (plot.aphid) {
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(cx + 16, baseY - 30, 4, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, '!', cx + 16, baseY - 44, FONT(16), '#ff5252', 'center');
    }
  }
  if (hover) {
    ctx.strokeStyle = '#fff8d0';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
  }
  if (plot.sparkle > 0) plot.sparkle -= 1;
}

function drawGarden(ctx, world, ui, time) {
  for (let bed = 0; bed < GARDEN.beds; bed += 1) {
    const labelY = GARDEN.y0 + bed * (GARDEN.plotH + GARDEN.gapY + GARDEN.bedLabelH) + 8;
    text(ctx, `Bed ${bed + 1}`, GARDEN.x0, labelY, FONT(14), '#3d2b12');
    for (let i = 0; i < GARDEN.plotsPerBed; i += 1) {
      const plot = world.plots[bed * 8 + i];
      const hover = ui.hoverPlot && ui.hoverPlot.bed === bed && ui.hoverPlot.index === i;
      drawPlot(ctx, world, plot, time, hover);
    }
  }
  // The well: click it to refill the can.
  const w = WELL_RECT;
  ctx.fillStyle = '#9a9a9a';
  roundRect(ctx, w.x, w.y + 34, w.w, 66, 8);
  ctx.fill();
  ctx.fillStyle = '#6e6e6e';
  ctx.fillRect(w.x + 8, w.y + 34, w.w - 16, 10);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(w.x + 6, w.y, 10, 44);
  ctx.fillRect(w.x + w.w - 16, w.y, 10, 44);
  ctx.fillStyle = '#a9805a';
  ctx.beginPath();
  ctx.moveTo(w.x - 4, w.y + 6);
  ctx.lineTo(w.x + w.w / 2, w.y - 14);
  ctx.lineTo(w.x + w.w + 4, w.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6db3';
  ctx.beginPath();
  ctx.ellipse(w.x + w.w / 2, w.y + 52, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'WELL — click to refill', w.x + w.w / 2, w.y + 88, FONT(11), '#3d2b12', 'center');
  // Water level in the can.
  text(ctx, `Can: ${world.water}/${CAN_CAPACITY}`, w.x + w.w + 14, w.y + 40, FONT(15), '#1d4e7a');
  ctx.fillStyle = '#d7e8f5';
  roundRect(ctx, w.x + w.w + 14, w.y + 52, 120, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#2f8fd0';
  roundRect(ctx, w.x + w.w + 14, w.y + 52, 120 * (world.water / CAN_CAPACITY), 12, 6);
  ctx.fill();
}

// ---- top bar: title, coins, goal, season calendar, weather ----

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(255, 251, 235, 0.94)';
  ctx.fillRect(0, 0, VIEW.width, 88);
  ctx.fillStyle = '#3f9e4d';
  ctx.fillRect(0, 88, VIEW.width, 4);
  text(ctx, '🌻 Sunnypatch Garden', 24, 30, FONT(26), '#2e7d32');
  text(ctx, `🪙 ${world.coins} coins`, 24, 62, FONT(17), '#8a6d00');
  const earned = world.earned + world.coins;
  text(ctx, `Goal ${GOAL_COINS}c — ${earned}/${GOAL_COINS}`, 200, 62, FONT(15), '#5d4037');
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, 360, 54, 180, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#f7c948';
  roundRect(ctx, 360, 54, 180 * goalProgress(world), 14, 7);
  ctx.fill();

  // Season calendar: 21 day cells in 3 season groups.
  const calX = 620;
  const calY = 16;
  const cell = 15;
  const gap = 3;
  const seasonColours = { Spring: '#7ec850', Summer: '#f7c948', Autumn: '#e8823a', Winter: '#7fb3ff' };
  for (let s = 0; s < 3; s += 1) {
    const season = SEASONS[s];
    const gx = calX + s * (7 * (cell + gap) + 26);
    text(ctx, season, gx, calY + 6, FONT(11), seasonColours[season]);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const x = gx + d * (cell + gap);
      const y = calY + 16;
      const isToday = day === world.day;
      const isPast = day < world.day;
      ctx.fillStyle = isToday ? '#2e7d32' : isPast ? '#c9c2ae' : '#fffdf2';
      roundRect(ctx, x, y, cell, cell, 4);
      ctx.fill();
      ctx.strokeStyle = seasonColours[season];
      ctx.lineWidth = isToday ? 2.5 : 1;
      roundRect(ctx, x, y, cell, cell, 4);
      ctx.stroke();
      text(ctx, String(d + 1), x + cell / 2, y + cell / 2 + 0.5, FONT(9, 600), isToday ? '#fff' : '#5d4037', 'center');
    }
  }
  const season = seasonOf(world.day);
  const weatherIcon = world.weather === 'rainy' ? '🌧' : world.weather === 'cloudy' ? '⛅' : '☀️';
  text(ctx, `${weatherIcon} Day ${world.day} · ${season} ${dayInSeason(world.day)}/7`, calX, 66, FONT(15), '#37474f');
}

// ---- right panel: seed pouch, harvest basket, shop ----

function drawPanel(ctx, world, ui) {
  const p = PANEL;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.95)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9b98a';
  ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.stroke();
  let y = p.y + 22;
  text(ctx, '🎒 Seed Pouch — click a seed to plant it', p.x + 14, y, FONT(14), '#2e7d32');
  y += 26;
  const season = seasonOf(world.day);
  for (const crop of CROPS) {
    const count = world.seeds[crop.id] ?? 0;
    const selected = world.selectedCrop === crop.id && world.tool === 'seed';
    const inSeason = crop.seasons.includes(season);
    ctx.fillStyle = selected ? '#e3f2d5' : '#fffdf2';
    roundRect(ctx, p.x + 10, y - 13, p.w - 20, 30, 8);
    ctx.fill();
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.arc(p.x + 28, y + 2, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, p.x + 44, y + 2, FONT(13), '#3d2b12');
    if (inSeason) text(ctx, '★', p.x + 158, y + 2, FONT(13), '#e8823a');
    text(ctx, `×${count}`, p.x + 196, y + 2, FONT(13), '#37474f', 'center');
    // Buy button.
    ctx.fillStyle = world.coins >= crop.seedPrice ? '#2e7d32' : '#b0a892';
    roundRect(ctx, p.x + p.w - 62, y - 11, 48, 22, 6);
    ctx.fill();
    text(ctx, `+${crop.seedPrice}c`, p.x + p.w - 38, y + 1, FONT(11), '#fff', 'center');
    y += 36;
  }
  y += 4;
  text(ctx, '🧺 Harvest Basket', p.x + 14, y, FONT(14), '#2e7d32');
  y += 24;
  let totalValue = 0;
  let totalCount = 0;
  for (const crop of CROPS) {
    const n = world.harvest[crop.id] ?? 0;
    const value = n * harvestValue(crop, season);
    totalValue += value;
    totalCount += n;
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.arc(p.x + 28, y + 2, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name}`, p.x + 44, y + 2, FONT(13), '#3d2b12');
    text(ctx, `×${n}`, p.x + 196, y + 2, FONT(13), '#37474f', 'center');
    text(ctx, n ? `${value}c` : '', p.x + p.w - 30, y + 2, FONT(12), '#8a6d00', 'center');
    y += 26;
  }
  y += 6;
  const canSell = totalCount > 0;
  ctx.fillStyle = canSell ? '#e8823a' : '#b0a892';
  roundRect(ctx, p.x + 10, y - 12, p.w - 20, 30, 8);
  ctx.fill();
  text(ctx, canSell ? `Sell all harvest — ${totalValue} coins` : 'Basket empty — harvest ripe crops!', p.x + p.w / 2, y + 3, FONT(13), '#fff', 'center');
  ui.sellRect = { x: p.x + 10, y: y - 12, w: p.w - 20, h: 30 };
  ui.seedRows = CROPS.map((crop, i) => ({
    crop: crop.id,
    rect: { x: p.x + 10, y: p.y + 48 + i * 36 - 13, w: p.w - 20, h: 30 },
    buyRect: { x: p.x + p.w - 62, y: p.y + 48 + i * 36 - 11, w: 48, h: 22 },
  }));
  y += 34;
  text(ctx, `Planted ${world.stats.planted} · Watered ${world.stats.watered}`, p.x + 14, y, FONT(12), '#6d5c3f');
  y += 20;
  text(ctx, `Harvested ${world.stats.harvested} · Sold ${world.stats.sold}`, p.x + 14, y, FONT(12), '#6d5c3f');
}

// ---- bottom belt: tools, end day, messages ----

function drawBelt(ctx, world, ui) {
  const tools = [
    { id: 'hoe', label: '1 · Hoe', icon: '⛏️', hint: 'till & weed' },
    { id: 'can', label: '2 · Watering Can', icon: '🚿', hint: 'water a bed' },
    { id: 'basket', label: '3 · Basket', icon: '🧺', hint: 'harvest ripe crops' },
    { id: 'seed', label: '4–8 · Seeds', icon: '🌱', hint: 'plant the chosen seed' },
  ];
  let x = BELT.x;
  for (const t of tools) {
    const active = world.tool === t.id;
    const w = 190;
    ctx.fillStyle = active ? '#2e7d32' : '#fffdf2';
    roundRect(ctx, x, BELT.y, w, BELT.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#1b5e20' : '#c9b98a';
    ctx.lineWidth = active ? 3 : 1.5;
    roundRect(ctx, x, BELT.y, w, BELT.h, 10);
    ctx.stroke();
    text(ctx, `${t.icon} ${t.label}`, x + 12, BELT.y + 24, FONT(14), active ? '#fff' : '#3d2b12');
    text(ctx, t.hint, x + 12, BELT.y + 46, FONT(11, 500), active ? '#dcedc8' : '#8a7a5a');
    x += w + 10;
  }
  // End Day button.
  const e = END_DAY_RECT;
  ctx.fillStyle = world.over ? '#b0a892' : '#1565c0';
  roundRect(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  text(ctx, '🌙 End Day (Space)', e.x + e.w / 2, e.y + e.h / 2, FONT(14), '#fff', 'center');
  const s = SELL_RECT;
  ctx.fillStyle = '#e8823a';
  roundRect(ctx, s.x, s.y, s.w, s.h, 10);
  ctx.fill();
  text(ctx, '💰 Sell Harvest', s.x + s.w / 2, s.y + s.h / 2, FONT(14), '#fff', 'center');
  // Message log.
  let my = 540;
  for (const line of world.log) {
    text(ctx, line, 300, my, FONT(13, 500), '#4e342e');
    my += 20;
  }
}

// ---- the tool in hand follows the mouse ----

function drawCursorTool(ctx, world, ui) {
  if (!ui.mouse) return;
  const { x, y } = ui.mouse;
  ctx.save();
  ctx.translate(x, y);
  if (world.tool === 'can') {
    // A watering can in hand, tipped over the bed, with a drip when it just watered.
    ctx.rotate(-0.25);
    ctx.fillStyle = '#3f8fd0';
    roundRect(ctx, -6, -8, 34, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#2f6db3';
    ctx.beginPath();
    ctx.moveTo(28, 2);
    ctx.lineTo(52, 10);
    ctx.lineTo(28, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2f6db3';
    ctx.beginPath();
    ctx.arc(52, 12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f6db3';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-8, 2, 10, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    if (ui.justWatered > 0) {
      ctx.fillStyle = 'rgba(90, 160, 255, 0.9)';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(54 + i * 5, 22 + i * 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (world.tool === 'hoe') {
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(26, -26);
    ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath();
    ctx.moveTo(26, -26);
    ctx.lineTo(40, -18);
    ctx.lineTo(32, -10);
    ctx.closePath();
    ctx.fill();
  } else if (world.tool === 'basket') {
    ctx.fillStyle = '#b07a3a';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(10, 16);
    ctx.lineTo(-10, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 12, Math.PI, 0);
    ctx.stroke();
  } else {
    const crop = cropById(world.selectedCrop);
    ctx.fillStyle = '#f5e6c8';
    roundRect(ctx, -12, -8, 24, 28, 4);
    ctx.fill();
    ctx.strokeStyle = '#c9b98a';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -12, -8, 24, 28, 4);
    ctx.stroke();
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.arc(0, 4, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, 16, 6, FONT(12), '#3d2b12');
  }
  ctx.restore();
}

// ---- screens ----

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(30, 60, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255, 251, 235, 0.97)';
  roundRect(ctx, 290, 130, 700, 440, 18);
  ctx.fill();
  ctx.strokeStyle = '#3f9e4d';
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 130, 700, 440, 18);
  ctx.stroke();
  text(ctx, '🌻 Sunnypatch Garden', 640, 190, FONT(38), '#2e7d32', 'center');
  text(ctx, 'Till the beds. Plant the seeds. Water, harvest, sell.', 640, 236, FONT(17), '#5d4037', 'center');
  text(ctx, 'Earn 200 coins before Autumn ends to win the Harvest Festival.', 640, 264, FONT(15), '#5d4037', 'center');
  const lines = [
    '⛏️  1 — Hoe: till grass, pull weeds',
    '🚿  2 — Watering can: water a tilled bed (refill at the well)',
    '🌱  4–8 — Seeds: pick a crop, click a tilled bed to plant it',
    '🧺  3 — Basket: harvest ripe crops, then sell them for coins',
    '☀️  Seasons change every 7 days — crops pay +50% in their season',
    '🌧  Rain waters every bed for free. Aphids nibble crops — click them!',
  ];
  let y = 312;
  for (const line of lines) {
    text(ctx, line, 640, y, FONT(15, 500), '#37474f', 'center');
    y += 30;
  }
  text(ctx, 'Click anywhere to start gardening', 640, 522, FONT(18), '#1565c0', 'center');
}

function drawEnd(ctx, world) {
  ctx.fillStyle = 'rgba(30, 60, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255, 251, 235, 0.97)';
  roundRect(ctx, 340, 170, 600, 360, 18);
  ctx.fill();
  ctx.strokeStyle = world.won ? '#f7c948' : '#8a7a5a';
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 170, 600, 360, 18);
  ctx.stroke();
  text(ctx, world.won ? '🎉 Harvest Festival!' : '🍂 The season ends', 640, 230, FONT(34), world.won ? '#2e7d32' : '#5d4037', 'center');
  text(ctx, world.won
    ? `You earned ${world.earned + world.coins} coins — the garden fed the village!`
    : `You earned ${world.earned + world.coins} of ${GOAL_COINS} coins. Plant earlier, water daily!`,
  640, 276, FONT(16), '#5d4037', 'center');
  text(ctx, `Planted ${world.stats.planted} · Watered ${world.stats.watered} · Harvested ${world.stats.harvested} · Sold ${world.stats.sold}`, 640, 330, FONT(15, 500), '#37474f', 'center');
  text(ctx, `Weeds pulled ${world.stats.weedsPulled} · Aphids shooed ${world.stats.aphidsShooed}`, 640, 360, FONT(15, 500), '#37474f', 'center');
  text(ctx, 'Press R to plant a new season', 640, 470, FONT(18), '#1565c0', 'center');
}

function drawBanner(ctx, ui) {
  if (!ui.banner || ui.bannerT <= 0) return;
  const alpha = Math.min(1, ui.bannerT / 30);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(46, 125, 50, 0.92)';
  roundRect(ctx, 440, 300, 400, 64, 12);
  ctx.fill();
  text(ctx, ui.banner, 640, 332, FONT(22), '#fff', 'center');
  ctx.restore();
}

// ---- the frame ----

export function drawGame(ctx, world, ui, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world, time);
  drawGarden(ctx, world, ui, time);
  drawTopBar(ctx, world);
  drawPanel(ctx, world, ui);
  drawBelt(ctx, world, ui);
  if (ui.screen !== SCREEN_OVER) drawCursorTool(ctx, world, ui);
  drawBanner(ctx, ui);
  if (ui.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (ui.screen === SCREEN_OVER) drawEnd(ctx, world);
  if (ui.paused && ui.screen === SCREEN_PLAY) {
    text(ctx, 'Paused — press P to continue', 640, 360, FONT(26), '#fff', 'center');
  }
}
