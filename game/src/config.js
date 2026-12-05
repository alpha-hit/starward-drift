// Starward Drift — tuning and palette in one place.
// The view is a fixed 1280x720 logical canvas; the world itself is much
// larger and the camera follows the ship through it.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 4200, height: 3000 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 13,
  thrust: 235,
  boostMultiplier: 1.85,
  turnBlend: 14,
  damping: 0.42,
  maxSpeed: 340,
  boostMaxSpeed: 560,
  startFuel: 100,
  startHull: 100,
  fuelPerThrustSecond: 3.4,
  fuelPerBoostSecond: 8.5,
  solarRechargePerSecond: 2.6,
  solarRange: 620,
  scanRange: 175,
  scanCooldownSeconds: 0.9,
};

export const SURVEY = {
  keysNeeded: 3,
  dataPerScan: 12,
  relicDataBonus: 20,
};

export const PALETTE = {
  space: '#070a18',
  spaceDeep: '#04050e',
  nebulaViolet: 'rgba(109, 74, 196, 0.16)',
  nebulaTeal: 'rgba(38, 166, 178, 0.13)',
  nebulaRose: 'rgba(196, 84, 132, 0.10)',
  star: '#ffe9b0',
  hudPanel: 'rgba(8, 14, 30, 0.82)',
  hudPanelSoft: 'rgba(10, 20, 42, 0.66)',
  hudLine: 'rgba(126, 196, 255, 0.35)',
  text: '#eef5ff',
  muted: '#9db4d4',
  dim: '#64799c',
  accent: '#6ee7ff',
  good: '#7dffb2',
  warn: '#ffd166',
  danger: '#ff7a7a',
  fuel: '#ffb454',
  hull: '#7dffb2',
  data: '#6ee7ff',
  key: '#e8b4ff',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const MONO = '"Cascadia Mono", "Consolas", monospace';
export const BEST_KEY = 'starward-drift.best-survey';
