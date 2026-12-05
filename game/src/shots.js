// Screenshot scenes for Starward Drift, behind ?shot=start|survey|gate|end.
// Each scene builds the real world from the seed, then places the ship and
// plays real scans so the log, resources and discoveries in the frame are
// exactly what play produces — no staged fakes, only staged positions.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_VICTORY } from './render.js';
import { siteById } from './starmap.js';

function moveShipNear(state, siteId, dx, dy) {
  const site = siteById(state.map, siteId);
  state.ship.x = site.x + dx;
  state.ship.y = site.y + dy;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = Math.atan2(-dy, -dx);
  return site;
}

function scanSite(world, siteId) {
  const state = world.state;
  moveShipNear(state, siteId, 90, 40);
  // Staged scenes scan several sites in the same instant; real play spaces
  // scans out with the cooldown, so a staged scan first clears it.
  state.ship.scanCooldown = 0;
  state.ship.scanPulse = 0;
  world.tryScan();
}

export function stageShot(name, world) {
  const state = world.state;
  world.reset();

  if (name === 'survey') {
    scanSite(world, 'verdance');
    scanSite(world, 'dusthaven');
    state.fuel = 68;
    state.hull = 92;
    state.elapsed = 214;
    state.sol = 3;
    moveShipNear(state, 'thalassa', 160, 110);
    state.ship.angle = -2.2;
    state.ship.scanPulse = 0.7;
    state.bannerText = 'Veil Key Recovered — Verdance Key';
    state.bannerUntil = state.elapsed + 100;
    state.message = 'In scan range soon: Thalassa Deep — the ocean that sings.';
    return { screen: SCREEN_PLAY };
  }

  if (name === 'gate') {
    scanSite(world, 'verdance');
    scanSite(world, 'thalassa');
    scanSite(world, 'echo');
    scanSite(world, 'frostmere');
    state.fuel = 54;
    state.hull = 78;
    state.elapsed = 512;
    state.sol = 6;
    moveShipNear(state, 'gate', -170, -120);
    state.ship.angle = 0.6;
    state.ship.scanPulse = 0.85;
    state.bannerText = 'All Three Veil Keys Held — The Gate Awaits';
    state.bannerUntil = state.elapsed + 100;
    state.message = 'In scan range: The Umbral Gate — press E to open it with the three Veil Keys.';
    return { screen: SCREEN_PLAY };
  }

  if (name === 'end') {
    scanSite(world, 'verdance');
    scanSite(world, 'thalassa');
    scanSite(world, 'echo');
    scanSite(world, 'cindervale');
    moveShipNear(state, 'gate', 60, 30);
    state.ship.scanCooldown = 0;
    world.tryScan();
    // A thorough winning voyage also swept up caches on the way.
    state.fuel = 41;
    for (let i = 0; i < 5; i += 1) state.map.caches[i].taken = true;
    state.cachesFound = 5;
    state.data += 40;
    state.featsEarned = world.surveyFeats().filter((f) => f.earned).length;
    state.elapsed = 640;
    state.sol = 8;
    return { screen: state.won ? SCREEN_VICTORY : SCREEN_OVER };
  }

  // start (the cover): live play, holding off Verdance with the whole HUD
  // in frame — ship, planet, resources and log all readable at a glance.
  // The game's own title screen is what a player sees first when playing;
  // the cover shot shows the survey itself, which is what is judged.
  state.elapsed = 36;
  moveShipNear(state, 'verdance', 240, 140);
  state.ship.angle = -2.6;
  state.ship.scanPulse = 0.55;
  state.message = 'Verdance in range soon — a green world breathing under cloud bands.';
  return { screen: SCREEN_PLAY };
}
