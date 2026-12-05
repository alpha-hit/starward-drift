// The Veil of Aora star system: every place worth flying to, plus the
// drifting rock field and the background stars. Generation is seeded, so
// the chart is stable between visits. Sites carry their own discovery
// text — scanning is where the story of the system is told.

import { WORLD } from './config.js';
import { randomRange } from './random.js';

export const SITE_KIND = {
  STAR: 'star',
  PLANET: 'planet',
  STATION: 'station',
  ANOMALY: 'anomaly',
  GATE: 'gate',
  BELT: 'belt',
};

function makeSite(fields) {
  return {
    id: fields.id,
    name: fields.name,
    kind: fields.kind,
    x: fields.x,
    y: fields.y,
    radius: fields.radius,
    color: fields.color,
    colorDark: fields.colorDark,
    colorLight: fields.colorLight,
    ring: fields.ring || false,
    hazard: fields.hazard || 0,
    fuelYield: fields.fuelYield || 0,
    hullYield: fields.hullYield || 0,
    givesKey: fields.givesKey || '',
    requiresKeyCount: fields.requiresKeyCount || 0,
    hiddenUntil: fields.hiddenUntil || '',
    headline: fields.headline,
    discovery: fields.discovery,
    hint: fields.hint,
    discovered: false,
    scanned: false,
    pulse: 0,
  };
}

export function buildStarMap(random) {
  const sites = [
    makeSite({
      id: 'aora', name: 'Aora Prime', kind: SITE_KIND.STAR,
      x: 760, y: 620, radius: 92,
      color: '#ffd166', colorDark: '#e07b2a', colorLight: '#fff3c4',
      hazard: 5,
      headline: 'A restless yellow star',
      discovery: 'Solar wind is rich and steady. Drifting close recharges the tanks on pure sunlight.',
      hint: 'Fly close (carefully) to recharge fuel from sunlight.',
    }),
    makeSite({
      id: 'verdance', name: 'Verdance', kind: SITE_KIND.PLANET,
      x: 1380, y: 980, radius: 64,
      color: '#3fae6a', colorDark: '#1d6b45', colorLight: '#a8e063',
      givesKey: 'Verdance Key',
      headline: 'A green world breathing under cloud bands',
      discovery: 'Ruined canopy towers hold the Verdance Key. Their carvings point to a song beneath an ocean.',
      hint: 'Scan Verdance to recover the first Veil Key.',
    }),
    makeSite({
      id: 'thalassa', name: 'Thalassa Deep', kind: SITE_KIND.PLANET,
      x: 2450, y: 760, radius: 72,
      color: '#2f7fd1', colorDark: '#174a86', colorLight: '#8fd0ff',
      givesKey: 'Thalassa Key',
      headline: 'An ocean planet with no shore at all',
      discovery: 'A leviathan sings the Thalassa Key upward in a bubble of light. The song ends at a cold echo.',
      hint: 'The canopy carvings spoke of a song under an ocean.',
    }),
    makeSite({
      id: 'cindervale', name: 'Cindervale', kind: SITE_KIND.PLANET,
      x: 1950, y: 1680, radius: 56,
      color: '#d1603a', colorDark: '#7e2f1c', colorLight: '#ffb37a',
      fuelYield: 24,
      headline: 'A volcanic world veined with light',
      discovery: 'Geothermal vents vent refined volatiles. Skimming the vents tops up the fuel tanks.',
      hint: 'Volcanic vents can be skimmed for fuel.',
    }),
    makeSite({
      id: 'frostmere', name: 'Frostmere', kind: SITE_KIND.PLANET,
      x: 3250, y: 1420, radius: 60,
      color: '#cfe9ff', colorDark: '#7aa8cf', colorLight: '#ffffff',
      fuelYield: 30, ring: true,
      headline: 'An ice world wearing a thin bright ring',
      discovery: 'Cryo-ice here is clean enough to crack for fuel. The ring is older than the ice — it was placed.',
      hint: 'Ice worlds can be cracked for fuel.',
    }),
    makeSite({
      id: 'dusthaven', name: 'Haven Dock', kind: SITE_KIND.STATION,
      x: 1020, y: 2050, radius: 42,
      color: '#c9d4e6', colorDark: '#6f819e', colorLight: '#ffffff',
      fuelYield: 45, hullYield: 35,
      headline: 'The last friendly dock in the Veil',
      discovery: 'Haven Dock trades in stories. Docking patches the hull and fills the tanks — and Keeper Ansel marks a cold echo on the chart.',
      hint: 'Dock at Haven for fuel and hull repairs.',
    }),
    makeSite({
      id: 'belt', name: 'The Shattered Ring', kind: SITE_KIND.BELT,
      x: 2820, y: 2180, radius: 88,
      color: '#9a8f85', colorDark: '#5d554e', colorLight: '#d8cfc4',
      hazard: 2, fuelYield: 18,
      headline: 'A planet that never finished forming',
      discovery: 'Survey drones once mined this belt. Their caches still drift here, full of charged cells.',
      hint: 'Rock fields hide caches — and dent hulls.',
    }),
    makeSite({
      id: 'echo', name: 'The Cold Echo', kind: SITE_KIND.ANOMALY,
      x: 3560, y: 420, radius: 48,
      color: '#b78cff', colorDark: '#5f3fa8', colorLight: '#eadcff',
      givesKey: 'Echo Key', hiddenUntil: 'thalassa',
      headline: 'A signal repeating every 47 seconds',
      discovery: 'The Echo is a recording of the gate builders, still counting down. It yields the Echo Key and wakes the Gate.',
      hint: 'Follow the leviathan song to a cold echo.',
    }),
    makeSite({
      id: 'gate', name: 'The Umbral Gate', kind: SITE_KIND.GATE,
      x: 3760, y: 2520, radius: 78,
      color: '#8f6bff', colorDark: '#3d2670', colorLight: '#d9c8ff',
      requiresKeyCount: 3, hiddenUntil: 'echo', ring: true,
      headline: 'A ring of dark stone, waiting for three keys',
      discovery: 'Three keys turn together. The Gate opens onto a sky no chart has ever held.',
      hint: 'Bring all three Veil Keys to the Umbral Gate.',
    }),
  ];

  const asteroids = [];
  const beltCentre = sites.find((s) => s.id === 'belt');
  for (let i = 0; i < 46; i += 1) {
    const angle = random() * Math.PI * 2;
    const dist = randomRange(random, 30, 260);
    asteroids.push({
      x: beltCentre.x + Math.cos(angle) * dist,
      y: beltCentre.y + Math.sin(angle) * dist * 0.72,
      radius: randomRange(random, 9, 26),
      spin: randomRange(random, -0.5, 0.5),
      angle: random() * Math.PI * 2,
      driftX: randomRange(random, -7, 7),
      driftY: randomRange(random, -5, 5),
      seed: random(),
      hitCooldown: 0,
    });
  }
  for (let i = 0; i < 22; i += 1) {
    asteroids.push({
      x: randomRange(random, 140, WORLD.width - 140),
      y: randomRange(random, 140, WORLD.height - 140),
      radius: randomRange(random, 7, 18),
      spin: randomRange(random, -0.4, 0.4),
      angle: random() * Math.PI * 2,
      driftX: randomRange(random, -5, 5),
      driftY: randomRange(random, -4, 4),
      seed: random(),
      hitCooldown: 0,
    });
  }

  const starLayers = [[], [], []];
  const layerCounts = [150, 110, 70];
  for (let layer = 0; layer < 3; layer += 1) {
    for (let i = 0; i < layerCounts[layer]; i += 1) {
      starLayers[layer].push({
        x: random() * WORLD.width,
        y: random() * WORLD.height,
        size: layer === 2 ? randomRange(random, 1.8, 3.0) : randomRange(random, 0.8, 1.8),
        twinkle: random() * Math.PI * 2,
      });
    }
  }

  // Drifting survey caches: small rewards for leaving the direct route
  // between planets. Each holds data and a sip of fuel, so a detour can
  // rescue a tight run — exploration literally pays for exploration.
  const caches = [];
  for (let i = 0; i < 12; i += 1) {
    caches.push({
      x: randomRange(random, 220, WORLD.width - 220),
      y: randomRange(random, 220, WORLD.height - 220),
      taken: false,
      spin: randomRange(random, 0.4, 1.1),
      phase: random() * Math.PI * 2,
    });
  }

  const nebulae = [
    { x: 600, y: 2400, r: 620, style: 'nebulaViolet' },
    { x: 2100, y: 420, r: 540, style: 'nebulaTeal' },
    { x: 3400, y: 1900, r: 680, style: 'nebulaRose' },
    { x: 1500, y: 1500, r: 460, style: 'nebulaTeal' },
    { x: 3900, y: 700, r: 420, style: 'nebulaViolet' },
  ];

  return { sites, asteroids, starLayers, nebulae, caches };
}

export function siteById(map, id) {
  return map.sites.find((s) => s.id === id) || null;
}

export function isSiteVisible(state, site) {
  if (!site.hiddenUntil) return true;
  const gate = siteById(state.map, site.hiddenUntil);
  return Boolean(gate && gate.discovered);
}
