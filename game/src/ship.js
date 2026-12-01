// ship.js — a ship: its sailing physics and its silhouette. The player and
// the enemy types share this hull; what sets them apart is size, sail
// colour, guns and how they answer the helm.

import { COLORS, PLAYER, ECONOMY } from './config.js';
import { angleDelta, clamp } from './random.js';
import { windFactor } from './sea.js';

export function makeShip(opts) {
  return {
    x: opts.x,
    y: opts.y,
    heading: opts.heading ?? -Math.PI / 2,
    speed: 0,
    sailStep: opts.sailStep ?? 2,
    hull: opts.hull,
    hullMax: opts.hull,
    crew: opts.crew ?? 4,
    cannons: opts.cannons ?? 2,
    cargo: [],
    gold: opts.gold ?? 0,
    name: opts.name ?? 'Sloop',
    scale: opts.scale ?? 1,
    sailColor: opts.sailColor ?? COLORS.sailPlayer,
    hullColor: opts.hullColor ?? COLORS.hullPlayer,
    isPlayer: !!opts.isPlayer,
    reload: 0,
    flash: 0, // muzzle flash timer, for the draw
    bobPhase: Math.random() * Math.PI * 2,
    wake: [], // fading foam points behind the stern
    sunk: false,
    sinkT: 0,
  };
}

// Top speed after every trade-off: cargo weighs the hold down, extra guns
// weigh it down too, and a full crew trims a little drag off the turn.
export function topSpeed(ship, wind) {
  const cargoCount = ship.cargo.reduce((n, c) => n + c.weight, 0);
  const gunPenalty = 1 - Math.max(0, ship.cannons - 2) * ECONOMY.speedPerCannon;
  const cargoPenalty = 1 - cargoCount * ECONOMY.speedPerCargo;
  const windBoost = windFactor(wind, ship.heading);
  return PLAYER.maxSpeed * windBoost * gunPenalty * cargoPenalty;
}

export function updateShip(ship, wind, dt, rudder, time) {
  if (ship.sunk) {
    ship.sinkT += dt;
    return;
  }
  // The helm answers at once: the rudder bites harder the faster she goes,
  // but never so hard the swell takes the ship away.
  const speedRatio = clamp(Math.abs(ship.speed) / PLAYER.maxSpeed, 0.15, 1);
  ship.heading += rudder * PLAYER.turnRate * speedRatio * dt;
  const target = ship.sailStep === 0 ? 0 : topSpeed(ship, wind) * (ship.sailStep / 3);
  const rate = ship.speed < target ? PLAYER.accel : PLAYER.accel * 1.6;
  ship.speed += clamp(target - ship.speed, -rate * dt, rate * dt);
  ship.speed *= 1 - PLAYER.drag * 0.12 * dt;
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  ship.reload = Math.max(0, ship.reload - dt);
  ship.flash = Math.max(0, ship.flash - dt);
  // Wake: a foam point at the stern every few frames while under way.
  if (Math.abs(ship.speed) > 30 && Math.random() < 0.5) {
    const bx = ship.x - Math.cos(ship.heading) * 26 * ship.scale;
    const by = ship.y - Math.sin(ship.heading) * 26 * ship.scale;
    ship.wake.push({ x: bx, y: by, life: 1 });
  }
  for (const w of ship.wake) w.life -= dt * 0.5;
  ship.wake = ship.wake.filter((w) => w.life > 0).slice(-40);
}

// A ship drawn from above: long hull, bowsprit, two masts with billowing
// sails, a stern castle, and a flag that tells her apart at a glance.
export function drawShip(ctx, ship, time) {
  const s = ship.scale;
  const bob = Math.sin(time * 1.4 + ship.bobPhase) * 1.5 * s;
  // Wake foam first (under the hull), in world space.
  for (const w of ship.wake) {
    ctx.fillStyle = `rgba(207, 238, 242, ${0.25 * w.life})`;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 3 + (1 - w.life) * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(ship.x, ship.y + bob);
  ctx.rotate(ship.heading + Math.PI / 2);
  if (ship.sunk) {
    const k = clamp(ship.sinkT / 2.2, 0, 1);
    ctx.globalAlpha = 1 - k;
    ctx.rotate(k * 0.5);
    ctx.translate(0, k * 14);
  }
  const L = 46 * s; // hull length
  const W = 15 * s; // hull beam
  // Hull with a lighter deck stripe and a dark waterline.
  ctx.fillStyle = ship.hullColor;
  ctx.beginPath();
  ctx.moveTo(0, -L / 2);
  ctx.quadraticCurveTo(W * 0.9, -L * 0.28, W / 2, 0);
  ctx.quadraticCurveTo(W * 0.55, L * 0.3, 0, L / 2);
  ctx.quadraticCurveTo(-W * 0.55, L * 0.3, -W / 2, 0);
  ctx.quadraticCurveTo(-W * 0.9, -L * 0.28, 0, -L / 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(242, 232, 201, 0.25)';
  ctx.fillRect(-W * 0.32, -L * 0.32, W * 0.64, L * 0.62);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Bowsprit.
  ctx.strokeStyle = '#4a3018';
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(0, -L / 2); ctx.lineTo(0, -L / 2 - 12 * s); ctx.stroke();
  // Masts and sails: the fore sail smaller than the main, both bellied
  // by the wind (the belly leans downwind of the ship's heading).
  const belly = 4 * s;
  drawSail(ctx, 0, -L * 0.18, W * 1.5, L * 0.42, ship.sailColor, belly);
  drawSail(ctx, 0, L * 0.16, W * 1.3, L * 0.34, ship.sailColor, belly);
  // Stern castle.
  ctx.fillStyle = ship.hullColor;
  ctx.fillRect(-W * 0.42, L * 0.28, W * 0.84, L * 0.16);
  // Flag: the player's is gold on black, enemies fly their house colour.
  const fy = -L / 2 - 12 * s;
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath(); ctx.moveTo(0, -L * 0.18); ctx.lineTo(0, -L * 0.18 - 16 * s); ctx.stroke();
  ctx.fillStyle = ship.isPlayer ? '#1d2733' : ship.sailColor;
  ctx.beginPath();
  ctx.moveTo(0, -L * 0.18 - 16 * s);
  ctx.lineTo(11 * s, -L * 0.18 - 12 * s);
  ctx.lineTo(0, -L * 0.18 - 8 * s);
  ctx.closePath(); ctx.fill();
  if (ship.isPlayer) {
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath(); ctx.arc(3.5 * s, -L * 0.18 - 12 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
  }
  // Muzzle flash when she has just fired.
  if (ship.flash > 0) {
    ctx.fillStyle = `rgba(245, 197, 66, ${ship.flash * 2.2})`;
    ctx.beginPath(); ctx.arc(W * 0.8, 0, 12 * s * ship.flash, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-W * 0.8, 0, 12 * s * ship.flash, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSail(ctx, x, y, w, h, color, belly) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h / 2);
  ctx.quadraticCurveTo(x + belly, y, x - w / 2, y + h / 2);
  ctx.quadraticCurveTo(x, y + h / 2 + 3, x + w / 2, y + h / 2);
  ctx.quadraticCurveTo(x + belly, y, x + w / 2, y - h / 2);
  ctx.quadraticCurveTo(x, y - h / 2 - 3, x - w / 2, y - h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 60, 30, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Yard lines across the sail.
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 2, y - h / 4);
  ctx.lineTo(x + w / 2 - 2, y - h / 4);
  ctx.moveTo(x - w / 2 + 2, y + h / 4);
  ctx.lineTo(x + w / 2 - 2, y + h / 4);
  ctx.stroke();
}
