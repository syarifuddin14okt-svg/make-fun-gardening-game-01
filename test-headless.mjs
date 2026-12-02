// SUNNYPATCH GARDEN — headless play-test and screenshot runner.
// Serves game/, drives it in headless Chrome with real mouse and keyboard input,
// plays the whole loop (title -> till -> plant -> water -> end day -> refill),
// takes the 4 screenshots from shots.json, then runs main.ts twice and compares
// the dossiers byte for byte.
//
//   node test-headless.mjs
// Exits 0 when every check passes, 1 otherwise.

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/home/hatch/workspace/chromium-cdp/package.json');
const puppeteer = require('puppeteer-core');

const here = fileURLToPath(new URL('.', import.meta.url));
const PORT = 8905;
const BASE = `http://localhost:${PORT}`;
const SHOTS = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const CHROME_PATHS = [
  '/home/hatch/workspace/chromium-cdp/chrome-extract/opt/google/chrome/chrome',
  '/usr/bin/google-chrome-stable',
];
const CHROME = CHROME_PATHS.find((p) => existsSync(p));

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function plotCentre(bed, index) {
  return { x: 36 + index * (96 + 18) + 48, y: 150 + bed * (74 + 26 + 22) + 22 + 37 };
}

async function main() {
  if (!CHROME) throw new Error('no Chrome binary found');
  const server = spawn('node', [join(here, 'serve.ts'), '--port', String(PORT)], {
    cwd: here,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverLog = '';
  server.stdout.on('data', (d) => { serverLog += d; });
  server.stderr.on('data', (d) => { serverLog += d; });
  await sleep(1200);

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--window-size=1280,720'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    const errors = [];
    const failedRequests = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('requestfailed', (r) => failedRequests.push(r.url()));

    // ---- live play: title -> till -> plant -> water -> end day -> refill ----
    await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
    await sleep(600);
    const titleSeen = await page.evaluate(() => window.__sunnypatch?.ui.screen === 'title');
    check('title screen shows', titleSeen);
    await page.mouse.click(640, 360);
    await sleep(300);
    const playing = await page.evaluate(() => window.__sunnypatch?.ui.screen === 'play');
    check('click starts the game', playing);

    await page.keyboard.press('1'); // hoe
    const p0 = plotCentre(2, 0);
    await page.mouse.click(p0.x, p0.y);
    await sleep(150);
    const tilled = await page.evaluate(() => window.__sunnypatch.world.plots[16].soil === 'tilled');
    check('hoe tills a grass plot', tilled);

    await page.keyboard.press('4'); // sunpetal seed
    await page.mouse.click(p0.x, p0.y);
    await sleep(150);
    const planted = await page.evaluate(() => {
      const w = window.__sunnypatch.world;
      return w.plots[16].crop === 'sunpetal' && w.seeds.sunpetal === 3 && w.stats.planted === 1;
    });
    check('seed plants on a tilled bed', planted, 'pouch 4 -> 3');

    await page.keyboard.press('2'); // watering can
    await page.mouse.click(p0.x, p0.y);
    await sleep(150);
    const watered = await page.evaluate(() => {
      const w = window.__sunnypatch.world;
      return w.plots[16].wet === true && w.water === 11 && w.stats.watered === 1;
    });
    check('can waters the bed', watered, 'can 12 -> 11');

    // The well refills the can.
    await page.mouse.click(95, 568);
    await sleep(150);
    const refilled = await page.evaluate(() => window.__sunnypatch.world.water === 12);
    check('well refills the can', refilled);

    // End the day: the watered sunpetal grows (Spring bonus: +2).
    await page.keyboard.press('Space');
    await sleep(300);
    const day2 = await page.evaluate(() => {
      const w = window.__sunnypatch.world;
      return w.day === 2 && w.plots[16].grown === 2;
    });
    check('end day grows a watered crop', day2, 'day 1 -> 2, grown 0 -> 2');

    // ---- staged shots: real renders, real state, real screenshots ----
    mkdirSync(join(here, 'screenshots'), { recursive: true });
    for (const shot of SHOTS) {
      await page.goto(`${BASE}/${shot.query}`, { waitUntil: 'networkidle0' });
      await sleep(500);
      const file = join(here, 'screenshots', shot.name);
      await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
      const size = statSync(file).size;
      check(`screenshot ${shot.name} under 256 KiB`, size < 262144, `${size} bytes`);
      const state = await page.evaluate(() => {
        const w = window.__sunnypatch.world;
        const stages = new Set(w.plots.filter((p) => p.crop).map((p) => {
          const crop = { sunpetal: 2, starcarrot: 3, emberpepper: 3, moonmelon: 4, cloudberry: 5 }[p.crop];
          if (p.grown <= 0) return 0;
          if (p.grown >= crop) return 3;
          return p.grown / crop < 0.45 ? 1 : 2;
        }));
        return {
          day: w.day,
          stages: [...stages].sort().join(','),
          planted: w.plots.filter((p) => p.crop).length,
          harvest: Object.values(w.harvest).reduce((a, b) => a + b, 0),
          season: ['Spring', 'Summer', 'Autumn', 'Winter'][Math.min(3, Math.floor((w.day - 1) / 7))],
        };
      });
      console.log(`      shot ${shot.name}: day ${state.day} ${state.season}, ${state.planted} crops, stages [${state.stages}], basket ${state.harvest}`);
      if (shot.name === '1-start.jpg') check('start shot: day 1, 8 crops planted', state.day === 1 && state.planted === 8, `planted ${state.planted}`);
      if (shot.name === '2-play.jpg') check('play shot: crops at 3+ stages', state.stages.split(',').length >= 3, `stages [${state.stages}]`);
      if (shot.name === '3-harvest.jpg') check('harvest shot: basket holds 2, ripe crops left', state.harvest === 2 && state.planted >= 8, `basket ${state.harvest}, planted ${state.planted}`);
      if (shot.name === '4-season.jpg') check('season shot: day 8, Summer', state.day === 8 && state.season === 'Summer', `day ${state.day} ${state.season}`);
    }

    check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
    check('no failed requests', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
    server.kill();
  }

  // ---- main.ts twice: the dossier must reproduce byte for byte ----
  const { execFileSync } = await import('node:child_process');
  for (const dir of ['out1', 'out2']) {
    rmSync(join(here, dir), { recursive: true, force: true });
    mkdirSync(join(here, dir), { recursive: true });
    execFileSync('node', ['main.ts'], {
      cwd: here,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: join(here, dir) },
      stdio: 'pipe',
    });
  }
  const d1 = readFileSync(join(here, 'out1', 'dossier.json'));
  const d2 = readFileSync(join(here, 'out2', 'dossier.json'));
  check('dossier reproduces byte for byte', d1.equals(d2), `${d1.length} bytes`);
  check('dossier.json exists in output', existsSync(join(here, 'out1', 'dossier.json')));
  check('game/index.html handed in', existsSync(join(here, 'out1', 'game', 'index.html')));
  const shotFiles = ['1-start.jpg', '2-play.jpg', '3-harvest.jpg', '4-season.jpg'];
  check('all 4 screenshots handed in', shotFiles.every((f) => existsSync(join(here, 'out1', 'screenshots', f))));

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exitCode = 1;
});
