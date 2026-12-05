// Starward Drift — boot and the main loop.
// Fixed-step simulation (60 steps a second) fed by keyboard and mouse,
// sound on real events, four screens: title, play, paused, and the two
// endings. ?seed=N fixes the chart; ?shot=start|survey|gate|end stages
// a screenshot scene and sets window.__shotReady when it has painted.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DISCOVERY, EVENT_HURT, EVENT_OVER, EVENT_REFUEL, EVENT_SCAN, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261204;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window: session only */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.surveyScore(), 2.4, world.surveyFeats());
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) { status.textContent = message; }
  function startSurvey() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Survey begun. Fly with WASD or arrow keys. Press E to scan.');
  }
  function finishIfNeeded(events) {
    if (events & EVENT_SCAN) audio.scan();
    if (events & EVENT_DISCOVERY) audio.discovery();
    if (events & EVENT_REFUEL) audio.refuel();
    if (events & EVENT_HURT) audio.hurt();
    if (events & EVENT_WIN) {
      audio.win();
      screen = SCREEN_VICTORY;
      const score = world.surveyScore();
      if (score > best) { best = score; saveBest(best); }
      announce(`The Umbral Gate is open. Survey score ${score}.`);
    } else if (events & EVENT_OVER) {
      screen = SCREEN_OVER;
      const score = world.surveyScore();
      if (score > best) { best = score; saveBest(best); }
      announce(`The Kestrel is lost. Survey score ${score}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += elapsed;

    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_VICTORY) startSurvey();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Survey resumed.'); }
    }

    if (screen === SCREEN_PLAY) {
      const control = input.control();
      if (actions & ACTION_SCAN) control.scan = true;
      while (accumulator >= STEP) {
        const events = world.step(STEP, control);
        control.scan = false;
        finishIfNeeded(events);
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) { accumulator = 0; break; }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, Math.max(world.surveyScore(), screen === SCREEN_TITLE ? best : 0), now / 1000, world.surveyFeats());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused — the tab was hidden.');
    }
  });
  canvas.addEventListener('pointerdown', () => audio.unlock());
  announce('Starward Drift. Press Enter or click to begin the survey.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
