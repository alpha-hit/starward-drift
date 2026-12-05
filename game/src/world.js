// Starward Drift — the living simulation.
// Ship physics with real drift, fuel that makes every route a decision,
// scanning, the discovery chain, hazards, and the win / loss conditions.
// No drawing and no DOM live here; main.js feeds input in and render.js
// paints what this module holds.

import { SHIP, SURVEY, WORLD } from './config.js';
import { buildStarMap, isSiteVisible, SITE_KIND, siteById } from './starmap.js';
import { angleLerp, clamp, distanceBetween } from './random.js';

export const EVENT_SCAN = 1;
export const EVENT_DISCOVERY = 2;
export const EVENT_HURT = 4;
export const EVENT_REFUEL = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;
export const EVENT_BOOST = 64;

export function createWorld(random) {
  const map = buildStarMap(random);
  const ship = {
    x: 520, y: 1180, vx: 0, vy: 0,
    angle: -0.5, thrusting: false, boosting: false,
    scanPulse: 0, scanCooldown: 0, invulnerable: 0,
  };
  const state = {
    map, ship,
    fuel: SHIP.startFuel,
    hull: SHIP.startHull,
    data: 0,
    keys: [],
    sol: 1,
    elapsed: 0,
    discoveries: 0,
    sitesFound: 0,
    nearestSite: null,
    nearestDistance: Infinity,
    bannerText: '',
    bannerUntil: 0,
    cachesFound: 0,
    featsEarned: 0,
    message: '',
    won: false,
    over: false,
    overReason: '',
    log: [],
  };

  function log(text, tone) {
    state.log.unshift({ text, tone: tone || 'info', at: state.elapsed });
    if (state.log.length > 9) state.log.length = 9;
  }

  function reset() {
    const fresh = buildStarMap(random);
    state.map = fresh;
    ship.x = 520; ship.y = 1180; ship.vx = 0; ship.vy = 0;
    ship.angle = -0.5; ship.scanPulse = 0; ship.scanCooldown = 0; ship.invulnerable = 0;
    state.fuel = SHIP.startFuel;
    state.hull = SHIP.startHull;
    state.data = 0;
    state.keys = [];
    state.sol = 1;
    state.elapsed = 0;
    state.discoveries = 0;
    state.sitesFound = 0;
    state.won = false;
    state.over = false;
    state.overReason = '';
    state.bannerText = '';
    state.bannerUntil = 0;
    state.cachesFound = 0;
    state.featsEarned = 0;
    state.log = [];
    log('Survey begun. The Lumen Kestrel leaves Haven orbit with full tanks.', 'info');
    log('Chart the Veil: scan planets, follow their clues, find three Veil Keys.', 'hint');
  }

  function surveyScore() {
    return state.data + state.discoveries * 40 + state.keys.length * 150 + (state.won ? 500 : 0);
  }

  // Survey feats: named milestones a run can earn, computed from the
  // state alone so the victory screen can honour a real voyage — and a
  // pilot who only beelines the keys earns fewer of them.
  function surveyFeats() {
    return [
      { name: 'First Light', earned: state.discoveries >= 1 },
      { name: 'Cartographer', earned: state.discoveries >= 5 },
      { name: 'Cache Hunter', earned: state.cachesFound >= 4 },
      { name: 'Deep Drift', earned: state.data >= 100 },
      { name: 'Star-Skimmer', earned: state.fuel >= 90 && state.discoveries >= 2 },
      { name: 'Gate Opener', earned: state.won },
    ];
  }

  function nearestVisibleSite() {
    let best = null;
    let bestDist = Infinity;
    for (const site of state.map.sites) {
      if (!isSiteVisible(state, site)) continue;
      const d = distanceBetween(ship.x, ship.y, site.x, site.y) - site.radius;
      if (d < bestDist) { bestDist = d; best = site; }
    }
    return { site: best, distance: bestDist };
  }

  function tryScan() {
    if (ship.scanCooldown > 0 || state.won || state.over) return 0;
    ship.scanCooldown = SHIP.scanCooldownSeconds;
    ship.scanPulse = 1;
    let events = EVENT_SCAN;
    const { site, distance } = nearestVisibleSite();
    if (!site || distance > SHIP.scanRange) {
      state.message = 'Scan pulse sent — nothing in range answers.';
      return events;
    }
    if (site.kind === SITE_KIND.GATE) {
      if (state.keys.length >= SURVEY.keysNeeded) {
        site.discovered = true;
        state.won = true;
        state.data += 60;
        log('THE UMBRAL GATE OPENS. A new sky unfolds beyond it. Survey complete!', 'win');
        events |= EVENT_WIN | EVENT_DISCOVERY;
      } else {
        state.message = `The Gate is silent. It needs ${SURVEY.keysNeeded} Veil Keys — you hold ${state.keys.length}.`;
        log(`Scanned the Umbral Gate: locked. ${state.keys.length} of ${SURVEY.keysNeeded} keys held.`, 'hint');
      }
      return events;
    }
    if (site.scanned) {
      if (site.fuelYield > 0 && state.fuel < 100) {
        const gain = Math.min(site.fuelYield, 100 - state.fuel);
        state.fuel += gain;
        state.message = `${site.name}: gathered +${Math.round(gain)} fuel.`;
        log(`${site.name}: resource skim, +${Math.round(gain)} fuel.`, 'good');
        events |= EVENT_REFUEL;
      } else if (site.hullYield > 0 && state.hull < 100) {
        const gain = Math.min(site.hullYield, 100 - state.hull);
        state.hull += gain;
        state.message = `${site.name}: hull patched +${Math.round(gain)}.`;
        log(`${site.name}: dock crews patch the hull (+${Math.round(gain)}).`, 'good');
        events |= EVENT_REFUEL;
      } else {
        state.message = `${site.name}: already charted. ${site.headline}.`;
      }
      return events;
    }
    site.scanned = true;
    site.discovered = true;
    site.pulse = 1;
    state.discoveries += 1;
    state.sitesFound += 1;
    state.data += SURVEY.dataPerScan;
    if (site.givesKey) {
      state.keys.push(site.givesKey);
      state.data += SURVEY.relicDataBonus;
      log(`KEY RECOVERED — ${site.givesKey} (${state.keys.length} of ${SURVEY.keysNeeded}). ${site.discovery}`, 'key');
    } else {
      log(`Discovered ${site.name}. ${site.discovery}`, 'good');
    }
    if (site.fuelYield > 0) {
      const gain = Math.min(site.fuelYield, 100 - state.fuel);
      state.fuel += gain;
      if (gain > 1) log(`${site.name} yields +${Math.round(gain)} fuel.`, 'good');
    }
    if (site.hullYield > 0) {
      const gain = Math.min(site.hullYield, 100 - state.hull);
      state.hull += gain;
      if (gain > 1) log(`Haven Dock patches the hull (+${Math.round(gain)}).`, 'good');
    }
    state.message = `Discovery logged: ${site.name}.`;
    state.bannerText = site.givesKey ? `Veil Key Recovered — ${site.givesKey}` : `Discovery — ${site.name}`;
    state.bannerUntil = state.elapsed + 4;
    events |= EVENT_DISCOVERY;
    const hidden = state.map.sites.find((s) => s.hiddenUntil === site.id && !s.discovered);
    if (hidden) log(`New chart mark: something now answers near ${hidden.name === 'The Umbral Gate' ? 'the far corner of the Veil' : 'a cold corner of the Veil'}.`, 'hint');
    return events;
  }

  function damage(amount, cause) {
    if (ship.invulnerable > 0 || state.over || state.won) return 0;
    state.hull = clamp(state.hull - amount, 0, 100);
    ship.invulnerable = 1.1;
    log(`Hull damage — ${cause} (-${amount}). Hull at ${Math.round(state.hull)}%.`, 'danger');
    if (state.hull <= 0) {
      state.over = true;
      state.overReason = 'The Kestrel broke apart. The Veil keeps her log — and her chart will guide the next survey.';
      return EVENT_OVER | EVENT_HURT;
    }
    return EVENT_HURT;
  }

  function step(dt, control) {
    if (state.over || state.won) {
      state.featsEarned = surveyFeats().filter((f) => f.earned).length;
      return 0;
    }
    let events = 0;
    state.elapsed += dt;
    state.sol = 1 + Math.floor(state.elapsed / 90);
    ship.scanCooldown = Math.max(0, ship.scanCooldown - dt);
    ship.scanPulse = Math.max(0, ship.scanPulse - dt * 1.4);
    ship.invulnerable = Math.max(0, ship.invulnerable - dt);
    for (const site of state.map.sites) site.pulse = Math.max(0, site.pulse - dt * 0.8);

    // Thrust and drift: the ship keeps the velocity she is given.
    const thrustX = control.x || 0;
    const thrustY = control.y || 0;
    const thrusting = (thrustX !== 0 || thrustY !== 0) && state.fuel > 0;
    ship.thrusting = thrusting;
    ship.boosting = Boolean(thrusting && control.boost);
    if (thrusting) {
      const len = Math.sqrt(thrustX * thrustX + thrustY * thrustY) || 1;
      const power = SHIP.thrust * (ship.boosting ? SHIP.boostMultiplier : 1);
      ship.vx += (thrustX / len) * power * dt;
      ship.vy += (thrustY / len) * power * dt;
      const burn = ship.boosting ? SHIP.fuelPerBoostSecond : SHIP.fuelPerThrustSecond;
      state.fuel = clamp(state.fuel - burn * dt, 0, 100);
      const facing = Math.atan2(thrustY, thrustX);
      ship.angle = angleLerp(ship.angle, facing, clamp(SHIP.turnBlend * dt, 0, 1));
      if (ship.boosting) events |= EVENT_BOOST;
    }
    const damp = Math.max(0, 1 - SHIP.damping * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    const cap = ship.boosting ? SHIP.boostMaxSpeed : SHIP.maxSpeed;
    if (speed > cap) {
      ship.vx = (ship.vx / speed) * cap;
      ship.vy = (ship.vy / speed) * cap;
    }
    ship.x = clamp(ship.x + ship.vx * dt, 30, WORLD.width - 30);
    ship.y = clamp(ship.y + ship.vy * dt, 30, WORLD.height - 30);
    if (speed > 12) ship.angle = angleLerp(ship.angle, Math.atan2(ship.vy, ship.vx), clamp(6 * dt, 0, 1));

    // Sunlight is fuel, if you dare to fly close to the fire.
    const star = siteById(state.map, 'aora');
    const starDist = distanceBetween(ship.x, ship.y, star.x, star.y);
    if (starDist < SHIP.solarRange && state.fuel < 100) {
      state.fuel = clamp(state.fuel + SHIP.solarRechargePerSecond * dt, 0, 100);
    }
    if (starDist < star.radius + 26) {
      events |= damage(9, 'solar flare off Aora Prime');
      // The flare shoves the ship straight outward at a steady burn-off
      // acceleration — strong enough to escape, never a teleport.
      const nx = (ship.x - star.x) / (starDist || 1);
      const ny = (ship.y - star.y) / (starDist || 1);
      ship.vx += nx * 300 * dt;
      ship.vy += ny * 300 * dt;
    }

    // Asteroids drift, spin, and punish careless lines.
    for (const rock of state.map.asteroids) {
      rock.x += rock.driftX * dt;
      rock.y += rock.driftY * dt;
      rock.angle += rock.spin * dt;
      rock.hitCooldown = Math.max(0, rock.hitCooldown - dt);
      if (rock.x < 20 || rock.x > WORLD.width - 20) rock.driftX *= -1;
      if (rock.y < 20 || rock.y > WORLD.height - 20) rock.driftY *= -1;
      const d = distanceBetween(ship.x, ship.y, rock.x, rock.y);
      if (d < rock.radius + SHIP.radius - 2 && rock.hitCooldown === 0) {
        rock.hitCooldown = 1.2;
        events |= damage(7, 'asteroid impact in the drift');
        const nx = (ship.x - rock.x) / (d || 1);
        const ny = (ship.y - rock.y) / (d || 1);
        ship.vx = nx * 170;
        ship.vy = ny * 170;
      }
    }

    // Survey caches reward leaving the direct line between planets.
    for (const cache of state.map.caches) {
      if (cache.taken) continue;
      if (distanceBetween(ship.x, ship.y, cache.x, cache.y) < 34) {
        cache.taken = true;
        state.cachesFound += 1;
        state.data += 8;
        state.fuel = clamp(state.fuel + 6, 0, 100);
        state.bannerText = 'Survey Cache Recovered — +8 Data, +6 Fuel';
        state.bannerUntil = state.elapsed + 2.5;
        log(`Survey cache recovered in the drift (+8 data, +6 fuel). ${state.cachesFound} of ${state.map.caches.length} found.`, 'good');
        events |= EVENT_REFUEL;
      }
    }

    if (control.scan) events |= tryScan();

    const near = nearestVisibleSite();
    state.nearestSite = near.site;
    state.nearestDistance = near.distance;

    state.featsEarned = surveyFeats().filter((f) => f.earned).length;

    if (state.fuel <= 0 && speed < 8) {
      state.over = true;
      state.overReason = 'Out of fuel and out of drift, the Kestrel goes quiet. Her beacon will burn for a hundred years.';
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, tryScan, surveyScore, surveyFeats, log };
}
