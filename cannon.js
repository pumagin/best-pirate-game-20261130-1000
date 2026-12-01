// cannon.js — black powder: cannonballs, the dashed firing arc drawn on
// the water, muzzle smoke, splashes and the damage they do.

import { COLORS, PLAYER } from './config.js';
import { clamp, dist } from './random.js';

export function makeBalls() {
  return [];
}

// A broadside from `ship` toward the aim point. The balls leave from the
// ship's side nearest the aim, fan out a little, and fly the cannon range.
export function fireBroadside(balls, ship, aimX, aimY, now) {
  if (ship.reload > 0 || ship.sunk) return false;
  const dx = aimX - ship.x;
  const dy = aimY - ship.y;
  const aimAngle = Math.atan2(dy, dx);
  // Which side of the ship faces the aim? The broadside leaves from there.
  const side = Math.sin(aimAngle - ship.heading) >= 0 ? 1 : -1;
  const perp = ship.heading + (side * Math.PI) / 2;
  const perSide = Math.max(1, Math.min(ship.cannons, 6));
  for (let i = 0; i < perSide; i += 1) {
    const along = (i - (perSide - 1) / 2) * 12 * ship.scale;
    const sx = ship.x + Math.cos(ship.heading) * along + Math.cos(perp) * 12 * ship.scale;
    const sy = ship.y + Math.sin(ship.heading) * along + Math.sin(perp) * 12 * ship.scale;
    const spread = (i - (perSide - 1) / 2) * 0.045 + (Math.random() - 0.5) * 0.02;
    const a = aimAngle + spread;
    balls.push({
      x: sx, y: sy,
      vx: Math.cos(a) * 420,
      vy: Math.sin(a) * 420,
      fromPlayer: ship.isPlayer,
      damage: PLAYER.cannonDamage,
      life: PLAYER.cannonRange / 420,
      trail: [],
    });
  }
  ship.flash = 0.35;
  ship.reload = reloadTime(ship);
  return true;
}

// A full crew works the guns faster: every hand past the first four trims
// the wait, down to a floor where the guns simply cannot load any quicker.
export function reloadTime(ship) {
  const bonus = Math.max(0, ship.crew - 4) * 0.09;
  return Math.max(1.1, PLAYER.reloadBase - bonus);
}

export function updateBalls(balls, ships, dt, onHit) {
  for (const b of balls) {
    if (b.splash > 0) {
      b.splash -= dt;
      continue;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    b.trail.push({ x: b.x, y: b.y, life: 1 });
    if (b.trail.length > 7) b.trail.shift();
    for (const t of b.trail) t.life -= dt * 3;
    if (b.life <= 0) {
      b.splash = 0.35; // a spent ball rings the water, then it is gone
      continue;
    }
    for (const sh of ships) {
      if (sh.sunk) continue;
      if (b.fromPlayer === sh.isPlayer) continue;
      if (dist(b.x, b.y, sh.x, sh.y) < 26 * sh.scale) {
        sh.hull -= b.damage;
        b.life = 0;
        b.splash = 0.3;
        onHit(sh, b);
        break;
      }
    }
  }
  return balls.filter((b) => b.life > 0 || b.splash > 0);
}

// The cannon arc: a dashed sector on the water from the ship toward the
// aim, showing the range the next broadside will reach. This is the arc
// the bounty asks to see drawn on the water.
export function drawCannonArc(ctx, ship, aimX, aimY) {
  if (ship.sunk) return;
  const dx = aimX - ship.x;
  const dy = aimY - ship.y;
  const aimAngle = Math.atan2(dy, dx);
  const range = PLAYER.cannonRange;
  const spread = 0.42;
  ctx.save();
  ctx.strokeStyle = ship.reload > 0 ? 'rgba(242, 232, 201, 0.28)' : 'rgba(245, 197, 66, 0.55)';
  ctx.fillStyle = ship.reload > 0 ? 'rgba(242, 232, 201, 0.05)' : 'rgba(245, 197, 66, 0.08)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.arc(ship.x, ship.y, range, aimAngle - spread, aimAngle + spread);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  // Range ring and a small marker at the aim point.
  ctx.strokeStyle = 'rgba(242, 232, 201, 0.25)';
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, range, aimAngle - spread, aimAngle + spread);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.8)';
  ctx.beginPath();
  ctx.arc(aimX, aimY, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(aimX - 12, aimY); ctx.lineTo(aimX + 12, aimY);
  ctx.moveTo(aimX, aimY - 12); ctx.lineTo(aimX, aimY + 12);
  ctx.stroke();
  ctx.restore();
}

export function drawBalls(ctx, balls, time) {
  for (const b of balls) {
    for (const t of b.trail) {
      if (t.life <= 0) continue;
      ctx.fillStyle = `rgba(120, 120, 120, ${0.3 * t.life})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.splash > 0) {
      // A spent ball kisses the water: a white ring that fades fast.
      const age = 1 - b.splash / 0.35;
      ctx.strokeStyle = `rgba(207, 238, 242, ${0.7 * (1 - age)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4 + age * 16, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(245, 197, 66, 0.5)';
    ctx.beginPath();
    ctx.arc(b.x - 1.5, b.y - 1.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
