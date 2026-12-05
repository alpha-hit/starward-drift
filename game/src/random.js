// Seeded randomness for Starward Drift.
// One seed builds one star system, so a screenshot staged from a seed is
// always the same system, and a player can replay a favourite chart.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, low, high) {
  return low + random() * (high - low);
}

export function randomPick(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function distanceBetween(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleLerp(from, to, amount) {
  let delta = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return from + delta * amount;
}
