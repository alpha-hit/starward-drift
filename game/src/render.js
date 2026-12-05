// Starward Drift — all drawing. The camera follows the ship through a
// 4200x3000 chart; HUD panels frame the view: resources top-left, the
// system minimap top-right, the discovery log down the right side, and
// the current objective along the bottom. Everything is canvas shapes
// and gradients — no images, so the game is fully self-contained.

import { FONT, MONO, PALETTE, SHIP, VIEW, WORLD } from './config.js';
import { isSiteVisible, SITE_KIND } from './starmap.js';
import { clamp } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_OVER = 'over';

function distance2d(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

function wrapText(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (context.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  // Engine trail: recent exhaust points in world space, fading as they age.
  // Kept here, not in the world, because it is pure decoration.
  const trail = [];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, font) {
    context.font = `${size}px ${font || FONT}`;
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'top';
    context.fillText(value, x, y);
  }

  function panel(x, y, w, h) {
    context.fillStyle = PALETTE.hudPanel;
    context.beginPath();
    context.roundRect(x, y, w, h, 10);
    context.fill();
    context.strokeStyle = PALETTE.hudLine;
    context.lineWidth = 1;
    context.stroke();
  }

  function bar(x, y, w, h, fraction, color) {
    context.fillStyle = 'rgba(255,255,255,0.12)';
    context.beginPath(); context.roundRect(x, y, w, h, h / 2); context.fill();
    context.fillStyle = color;
    const fw = Math.max(h, w * clamp(fraction, 0, 1));
    context.beginPath(); context.roundRect(x, y, fw, h, h / 2); context.fill();
  }

  function cameraFor(ship) {
    return {
      x: clamp(ship.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
      y: clamp(ship.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
    };
  }

  function drawBackground(cam, time) {
    context.fillStyle = PALETTE.space;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    const stateNebula = [
      { x: 300, y: 500, r: 480, c: PALETTE.nebulaViolet },
      { x: 980, y: 140, r: 420, c: PALETTE.nebulaTeal },
      { x: 700, y: 640, r: 380, c: PALETTE.nebulaRose },
    ];
    // Nebulae are world-anchored soft glows, drawn from the map data in world space below;
    // this screen-space wash keeps deep space from ever reading as flat black.
    for (const n of stateNebula) {
      const g = context.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = g;
      context.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    void cam; void time;
  }

  function drawWorld(state, cam, time) {
    const { map, ship } = state;
    for (const n of map.nebulae) {
      const x = n.x - cam.x; const y = n.y - cam.y;
      if (x + n.r < 0 || y + n.r < 0 || x - n.r > VIEW.width || y - n.r > VIEW.height) continue;
      const g = context.createRadialGradient(x, y, 0, x, y, n.r);
      g.addColorStop(0, PALETTE[n.style]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = g;
      context.fillRect(x - n.r, y - n.r, n.r * 2, n.r * 2);
    }
    map.starLayers.forEach((layer, layerIndex) => {
      const parallax = 0.25 + layerIndex * 0.3;
      for (const star of layer) {
        const x = star.x - cam.x * parallax;
        const y = star.y - cam.y * parallax;
        const wrappedX = ((x % VIEW.width) + VIEW.width) % VIEW.width;
        const wrappedY = ((y % VIEW.height) + VIEW.height) % VIEW.height;
        const tw = 0.65 + 0.35 * Math.sin(time * 1.7 + star.twinkle);
        context.globalAlpha = tw;
        context.fillStyle = '#dfeaff';
        context.beginPath();
        context.arc(wrappedX, wrappedY, star.size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    });

    // Sites — planets read as places: shaded spheres, bands, rings, glow.
    for (const site of map.sites) {
      if (!isSiteVisible(state, site)) continue;
      const x = site.x - cam.x; const y = site.y - cam.y;
      if (x + site.radius * 2 < -80 || y + site.radius * 2 < -80 || x - site.radius * 2 > VIEW.width + 80 || y - site.radius * 2 > VIEW.height + 80) continue;
      const glow = context.createRadialGradient(x, y, site.radius * 0.4, x, y, site.radius * 2.1);
      glow.addColorStop(0, site.color + '55');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = glow;
      context.fillRect(x - site.radius * 2.1, y - site.radius * 2.1, site.radius * 4.2, site.radius * 4.2);

      if (site.kind === SITE_KIND.STAR) {
        const pulse = 1 + Math.sin(time * 2.2) * 0.03;
        const g = context.createRadialGradient(x - site.radius * 0.3, y - site.radius * 0.3, site.radius * 0.1, x, y, site.radius * pulse);
        g.addColorStop(0, site.colorLight); g.addColorStop(0.55, site.color); g.addColorStop(1, site.colorDark);
        context.fillStyle = g;
        context.beginPath(); context.arc(x, y, site.radius * pulse, 0, Math.PI * 2); context.fill();
      } else if (site.kind === SITE_KIND.STATION) {
        context.save();
        context.translate(x, y);
        context.rotate(time * 0.25);
        context.strokeStyle = site.color; context.lineWidth = 7;
        context.beginPath(); context.arc(0, 0, site.radius, 0, Math.PI * 2); context.stroke();
        context.fillStyle = site.colorLight;
        context.fillRect(-4, -site.radius - 8, 8, 16);
        context.fillRect(-4, site.radius - 8, 8, 16);
        context.fillRect(-site.radius - 8, -4, 16, 8);
        context.fillRect(site.radius - 8, -4, 16, 8);
        context.restore();
        context.fillStyle = site.colorLight;
        context.beginPath(); context.arc(x, y, 11, 0, Math.PI * 2); context.fill();
      } else if (site.kind === SITE_KIND.ANOMALY || site.kind === SITE_KIND.GATE) {
        context.save();
        context.translate(x, y);
        context.rotate(time * (site.kind === SITE_KIND.GATE ? 0.18 : 0.6));
        context.strokeStyle = site.color;
        context.lineWidth = site.kind === SITE_KIND.GATE ? 10 : 5;
        context.setLineDash([26, 14]);
        context.beginPath(); context.arc(0, 0, site.radius, 0, Math.PI * 2); context.stroke();
        context.setLineDash([]);
        context.restore();
        const core = context.createRadialGradient(x, y, 0, x, y, site.radius * 0.55);
        core.addColorStop(0, site.colorLight); core.addColorStop(1, 'rgba(0,0,0,0)');
        context.fillStyle = core;
        context.beginPath(); context.arc(x, y, site.radius * 0.55, 0, Math.PI * 2); context.fill();
      } else {
        const g = context.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.35, site.radius * 0.15, x, y, site.radius);
        g.addColorStop(0, site.colorLight); g.addColorStop(0.6, site.color); g.addColorStop(1, site.colorDark);
        context.fillStyle = g;
        context.beginPath(); context.arc(x, y, site.radius, 0, Math.PI * 2); context.fill();
        context.save();
        context.beginPath(); context.arc(x, y, site.radius, 0, Math.PI * 2); context.clip();
        context.globalAlpha = 0.18;
        context.fillStyle = site.colorDark;
        for (let band = -2; band <= 2; band += 1) {
          context.fillRect(x - site.radius, y + band * site.radius * 0.34 - 5, site.radius * 2, 10);
        }
        context.globalAlpha = 1;
        context.restore();
        if (site.ring) {
          context.save();
          context.translate(x, y); context.rotate(-0.32);
          context.strokeStyle = 'rgba(230,240,255,0.75)'; context.lineWidth = 5;
          context.beginPath(); context.ellipse(0, 0, site.radius * 1.55, site.radius * 0.42, 0, 0, Math.PI * 2); context.stroke();
          context.restore();
        }
      }
      if (site.pulse > 0) {
        context.globalAlpha = site.pulse;
        context.strokeStyle = PALETTE.accent; context.lineWidth = 3;
        context.beginPath(); context.arc(x, y, site.radius + (1 - site.pulse) * 60, 0, Math.PI * 2); context.stroke();
        context.globalAlpha = 1;
      }
      // A moon for the worlds that have one — places, not icons.
      if (site.id === 'verdance' || site.id === 'thalassa' || site.id === 'frostmere') {
        const orbit = site.radius + 30;
        const ma = time * 0.22 + site.x * 0.01;
        const mx2 = x + Math.cos(ma) * orbit;
        const my2 = y + Math.sin(ma) * orbit * 0.62;
        context.fillStyle = '#cfd8e6';
        context.beginPath(); context.arc(mx2, my2, 8, 0, Math.PI * 2); context.fill();
        context.fillStyle = 'rgba(90,105,135,0.55)';
        context.beginPath(); context.arc(mx2 + 3, my2 - 2, 6.5, 0, Math.PI * 2); context.fill();
      }
      // Name plate — always readable, this is a chart, not a guessing game.
      const label = site.scanned ? `${site.name} ✓` : site.name;
      text(label, x, y + site.radius + 12, 17, site.scanned ? PALETTE.good : PALETTE.text, 'center');
      if (!site.scanned) text(site.headline, x, y + site.radius + 32, 12.5, PALETTE.muted, 'center');
    }

    // Asteroids: irregular grey polygons.
    for (const rock of map.asteroids) {
      const x = rock.x - cam.x; const y = rock.y - cam.y;
      if (x < -60 || y < -60 || x > VIEW.width + 60 || y > VIEW.height + 60) continue;
      context.save();
      context.translate(x, y);
      context.rotate(rock.angle);
      context.fillStyle = '#8b8378';
      context.strokeStyle = '#5d554e'; context.lineWidth = 2;
      context.beginPath();
      for (let v = 0; v < 7; v += 1) {
        const a = (v / 7) * Math.PI * 2;
        const r = rock.radius * (0.72 + ((Math.sin(rock.seed * 40 + v * 2.7) + 1) / 2) * 0.45);
        if (v === 0) context.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else context.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      context.closePath(); context.fill(); context.stroke();
      context.restore();
    }

    // Survey caches: small bright canisters drifting off the main routes.
    for (const cache of map.caches) {
      if (cache.taken) continue;
      const x = cache.x - cam.x; const y = cache.y - cam.y;
      if (x < -40 || y < -40 || x > VIEW.width + 40 || y > VIEW.height + 40) continue;
      const pulse = 0.7 + 0.3 * Math.sin(time * 2.4 + cache.phase);
      context.save();
      context.translate(x, y);
      context.rotate(time * cache.spin);
      context.globalAlpha = pulse;
      context.fillStyle = PALETTE.accent;
      context.beginPath();
      context.moveTo(0, -9); context.lineTo(7, 0); context.lineTo(0, 9); context.lineTo(-7, 0); context.closePath(); context.fill();
      context.restore();
      context.globalAlpha = 1;
      context.strokeStyle = 'rgba(110,231,255,0.5)';
      context.beginPath(); context.arc(x, y, 14 + Math.sin(time * 2.4 + cache.phase) * 3, 0, Math.PI * 2); context.stroke();
      if (distance2d(x, y, ship.x - cam.x, ship.y - cam.y) < 300) {
        text('SURVEY CACHE', x, y + 18, 10.5, PALETTE.muted, 'center', MONO);
      }
    }

    // Engine trail behind a thrusting ship.
    if (ship.thrusting) {
      trail.push({ x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16, life: 1 });
      if (trail.length > 42) trail.shift();
    }
    for (let i = trail.length - 1; i >= 0; i -= 1) {
      const p = trail[i];
      p.life -= 0.035;
      if (p.life <= 0) { trail.splice(i, 1); continue; }
      context.globalAlpha = p.life * 0.4;
      context.fillStyle = '#ffb454';
      context.beginPath(); context.arc(p.x - cam.x, p.y - cam.y, 2 + p.life * 4, 0, Math.PI * 2); context.fill();
    }
    context.globalAlpha = 1;

    // Scan pulse expanding from the ship.
    if (ship.scanPulse > 0) {
      const sx = ship.x - cam.x; const sy = ship.y - cam.y;
      const r = (1 - ship.scanPulse) * SHIP.scanRange + 18;
      context.globalAlpha = ship.scanPulse * 0.9;
      context.strokeStyle = PALETTE.accent; context.lineWidth = 3;
      context.beginPath(); context.arc(sx, sy, r, 0, Math.PI * 2); context.stroke();
      context.globalAlpha = ship.scanPulse * 0.25;
      context.beginPath(); context.arc(sx, sy, SHIP.scanRange, 0, Math.PI * 2); context.stroke();
      context.globalAlpha = 1;
    }

    drawShip(ship, cam, time);
  }

  function drawShip(ship, cam, time) {
    const x = ship.x - cam.x; const y = ship.y - cam.y;
    context.save();
    context.translate(x, y);
    context.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 16 + Math.sin(time * 42) * 5 + (ship.boosting ? 12 : 0);
      const flame = context.createLinearGradient(-12, 0, -12 - flicker, 0);
      flame.addColorStop(0, '#fff3c4'); flame.addColorStop(0.4, '#ffb454'); flame.addColorStop(1, 'rgba(255,90,40,0)');
      context.fillStyle = flame;
      context.beginPath();
      context.moveTo(-11, -6); context.lineTo(-12 - flicker, 0); context.lineTo(-11, 6); context.closePath(); context.fill();
    }
    const blink = ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    context.globalAlpha = blink ? 0.35 : 1;
    // The Lumen Kestrel: a white dart with teal wings — recognisable at a glance.
    context.fillStyle = '#eef5ff';
    context.beginPath();
    context.moveTo(20, 0); context.lineTo(-8, -8); context.lineTo(-14, -18); context.lineTo(-10, 0); context.lineTo(-14, 18); context.lineTo(-8, 8); context.closePath(); context.fill();
    context.fillStyle = PALETTE.accent;
    context.beginPath(); context.arc(6, 0, 4.5, 0, Math.PI * 2); context.fill();
    context.strokeStyle = 'rgba(110,231,255,0.8)'; context.lineWidth = 1.5;
    context.beginPath(); context.moveTo(-8, -8); context.lineTo(-14, -18); context.moveTo(-8, 8); context.lineTo(-14, 18); context.stroke();
    context.restore();
    context.globalAlpha = 1;
  }

  function drawHud(state, score) {
    panel(16, 14, 338, 148);
    text('STARWARD DRIFT', 30, 24, 21, PALETTE.text, 'left');
    text(`Sol ${state.sol}  ·  Survey score ${score}`, 30, 50, 14, PALETTE.muted, 'left', MONO);
    text('FUEL', 30, 76, 12, PALETTE.muted, 'left');
    bar(78, 76, 150, 11, state.fuel / 100, state.fuel < 25 ? PALETTE.danger : PALETTE.fuel);
    text(`${Math.round(state.fuel)}%`, 236, 73, 14, PALETTE.text, 'left', MONO);
    text('HULL', 30, 98, 12, PALETTE.muted, 'left');
    bar(78, 98, 150, 11, state.hull / 100, state.hull < 30 ? PALETTE.danger : PALETTE.hull);
    text(`${Math.round(state.hull)}%`, 236, 95, 14, PALETTE.text, 'left', MONO);
    text(`◆ Data ${state.data}`, 30, 124, 14, PALETTE.data, 'left', MONO);
    text(`⬢ Keys ${state.keys.length} / 3`, 138, 124, 14, PALETTE.key, 'left', MONO);
    const totalSites = state.map.sites.filter((s) => s.discovery && s.kind !== SITE_KIND.STAR && s.kind !== SITE_KIND.GATE).length;
    text(`◎ Found ${state.discoveries} / ${totalSites}`, 252, 124, 14, PALETTE.good, 'left', MONO);
    text(`▸ Caches ${state.cachesFound} / ${state.map.caches.length}`, 30, 143, 12.5, PALETTE.muted, 'left', MONO);
    text(`Feats ${state.featsEarned || 0} / 6`, 196, 143, 12.5, PALETTE.muted, 'left', MONO);

    // Minimap
    const mx = VIEW.width - 246; const my = 14; const mw = 230; const mh = 132;
    panel(mx, my, mw, mh);
    text('VEIL CHART', mx + 12, my + 8, 12, PALETTE.muted, 'left');
    const innerX = mx + 12; const innerY = my + 28; const innerW = mw - 24; const innerH = mh - 38;
    context.fillStyle = 'rgba(20,32,64,0.7)';
    context.fillRect(innerX, innerY, innerW, innerH);
    for (const site of state.map.sites) {
      if (!isSiteVisible(state, site)) continue;
      const px = innerX + (site.x / WORLD.width) * innerW;
      const py = innerY + (site.y / WORLD.height) * innerH;
      context.fillStyle = site.scanned ? PALETTE.good : site.color;
      context.beginPath(); context.arc(px, py, site.kind === SITE_KIND.STAR ? 5 : 3.5, 0, Math.PI * 2); context.fill();
    }
    const sx = innerX + (state.ship.x / WORLD.width) * innerW;
    const sy = innerY + (state.ship.y / WORLD.height) * innerH;
    context.fillStyle = '#ffffff';
    context.beginPath(); context.arc(sx, sy, 3, 0, Math.PI * 2); context.fill();
    context.strokeStyle = PALETTE.accent;
    context.beginPath(); context.arc(sx, sy, 6.5, 0, Math.PI * 2); context.stroke();

    // Discovery log — the right rail.
    const lx = VIEW.width - 386; const ly = 158; const lw = 370; const lh = 402;
    panel(lx, ly, lw, lh);
    text('DISCOVERY LOG — LUMEN KESTREL', lx + 14, ly + 10, 13, PALETTE.accent, 'left');
    let cursorY = ly + 34;
    const tones = { info: PALETTE.text, hint: PALETTE.warn, good: PALETTE.good, key: PALETTE.key, danger: PALETTE.danger, win: PALETTE.good };
    for (const entry of state.log.slice(0, 5)) {
      context.font = `13.5px ${FONT}`;
      const lines = wrapText(context, entry.text, lw - 28).slice(0, 4);
      for (const line of lines) {
        text(line, lx + 14, cursorY, 13.5, tones[entry.tone] || PALETTE.text, 'left');
        cursorY += 17;
      }
      cursorY += 9;
      if (cursorY > ly + lh - 24) break;
    }
    if (state.log.length === 0) text('No discoveries yet. Fly, and scan.', lx + 14, cursorY, 13.5, PALETTE.muted, 'left');

    // Objective strip along the bottom.
    panel(16, VIEW.height - 58, 830, 44);
    let objective = 'Objective: scan Verdance for the first Veil Key.  [WASD / Arrows] thrust · [Shift] boost · [E / Space] scan · [P] pause';
    if (state.keys.length === 1) objective = 'Objective: follow the carvings — find the song beneath Thalassa Deep.  Dock at Haven Dock if fuel runs low.';
    if (state.keys.length === 2) objective = 'Objective: chase the Cold Echo in the far north-east. Its key wakes the Umbral Gate.';
    if (state.keys.length >= 3) objective = 'Objective: all three keys held — fly to the Umbral Gate in the far south-east and scan it open.';
    if (state.nearestSite && state.nearestDistance < SHIP.scanRange && !state.nearestSite.scanned) {
      objective = `In scan range: ${state.nearestSite.name} — press E to scan.  ${state.nearestSite.hint}`;
    } else if (state.message) {
      objective = state.message;
    }
    text(objective, 28, VIEW.height - 45, 14.5, PALETTE.text, 'left');
    if (state.nearestSite) {
      text(`Nearest: ${state.nearestSite.name} · ${Math.max(0, Math.round(state.nearestDistance))}m`, 28, VIEW.height - 25, 12.5, PALETTE.muted, 'left', MONO);
    }
  }

  function drawCentrePanel(title, lines, prompt, accent) {
    const w = 680; const h = 150 + lines.length * 26 + 70;
    const x = (VIEW.width - w) / 2; const y = (VIEW.height - h) / 2;
    panel(x, y, w, h);
    text(title, VIEW.width / 2, y + 30, 40, accent || PALETTE.text, 'center');
    let cy = y + 92;
    for (const line of lines) { text(line, VIEW.width / 2, cy, 17.5, PALETTE.muted, 'center'); cy += 26; }
    text(prompt, VIEW.width / 2, y + h - 42, 19, PALETTE.warn, 'center');
  }

  function draw(state, screen, score, time, feats) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.spaceDeep;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const cam = cameraFor(state.ship);
    drawBackground(cam, time);
    drawWorld(state, cam, time);
    drawHud(state, score);
    // Discovery banner: the moment a find lands, it fills the top centre —
    // in play it fades after a few seconds; a screenshot catches it full.
    if (state.bannerText && state.elapsed <= state.bannerUntil && screen === SCREEN_PLAY) {
      const bw = 560; const bh = 44;
      const bx = (VIEW.width - bw) / 2; const by = 16;
      panel(bx, by, bw, bh);
      text(state.bannerText, VIEW.width / 2, by + 12, 19, PALETTE.key, 'center');
    }
    if (screen === SCREEN_TITLE) {
      drawCentrePanel('STARWARD DRIFT', [
        'Chart the Veil of Aora in the survey ship Lumen Kestrel.',
        'Nine sites, three Veil Keys, twelve survey caches — one locked gate.',
        'Fly with thrust and drift. Fuel makes every route a decision.',
        'Scan planets, follow their clues, recover the keys,',
        'and open the Umbral Gate. Watch the log — it remembers everything.',
      ], 'Press Enter or click to begin the survey');
    } else if (screen === SCREEN_PAUSED) {
      drawCentrePanel('PAUSED', ['The Veil waits, patient as ever.'], 'Press P to resume');
    } else if (screen === SCREEN_VICTORY) {
      const earned = (feats || []).filter((f) => f.earned).map((f) => f.name);
      const grade = score >= 1300 ? 'S' : score >= 1100 ? 'A' : score >= 900 ? 'B' : score >= 700 ? 'C' : 'D';
      const featLines = earned.length
        ? [`Feats earned (${earned.length} of 6):`, earned.slice(0, 3).join(' · ') + (earned.length > 3 ? ' ·' : ''), ...(earned.length > 3 ? [earned.slice(3).join(' · ')] : [])]
        : ['No feats earned — the Veil rewards the thorough.'];
      drawCentrePanel('THE GATE IS OPEN', [
        `Survey grade ${grade} — score ${score} · ${state.discoveries} discoveries, ${state.data} data, ${state.keys.length} keys, Sol ${state.sol}.`,
        ...featLines,
        'Beyond the Umbral Gate: a sky no chart has ever held.',
        'The Kestrel flies on. The Veil is charted, and it is beautiful.',
      ], 'Press Enter to survey a new Veil', PALETTE.good);
    } else if (screen === SCREEN_OVER) {
      drawCentrePanel('THE KESTREL IS LOST', [
        state.overReason,
        `Final survey: score ${score} — ${state.discoveries} discoveries, ${state.keys.length} keys, Sol ${state.sol}.`,
      ], 'Press Enter to fly again', PALETTE.danger);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
