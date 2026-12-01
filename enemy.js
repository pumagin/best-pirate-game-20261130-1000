// enemy.js — the sails on the horizon: what the enemy captains want, how
// they chase, and how they fight back. Three kinds, each with its own
// silhouette, speed and temper.

import { ENEMY_TYPES, WORLD_W, WORLD_H } from './config.js';
import { angleDelta, clamp, dist, pick } from './random.js';
import { makeShip } from './ship.js';
import { fireBroadside } from './cannon.js';

export function spawnEnemy(rng, player, elapsed) {
  // Later in a run the sea sends heavier ships.
  const roll = rng();
  let type = 'raider';
  if (elapsed > 150 && roll > 0.82) type = 'manowar';
  else if (elapsed > 60 && roll > 0.55) type = 'brig';
  const t = ENEMY_TYPES[type];
  // Appear just off the player's view, on a random bearing.
  const a = rng() * Math.PI * 2;
  const d = 900 + rng() * 350;
  const x = clamp(player.x + Math.cos(a) * d, 120, WORLD_W - 120);
  const y = clamp(player.y + Math.sin(a) * d, 120, WORLD_H - 120);
  const ship = makeShip({
    x, y,
    heading: Math.atan2(player.y - y, player.x - x),
    hull: t.hull,
    crew: type === 'manowar' ? 10 : type === 'brig' ? 7 : 4,
    cannons: t.guns,
    name: type === 'manowar' ? 'Man-o\'-War' : type === 'brig' ? 'Brig' : 'Raider',
    scale: t.scale,
    sailColor: t.color,
    hullColor: '#4a2c33',
    isPlayer: false,
  });
  ship.kind = type;
  ship.goldValue = t.gold;
  ship.cargoValue = t.cargo;
  // A mind of its own: how close it likes to fight, and how bold it is.
  ship.wantRange = type === 'manowar' ? 300 : type === 'brig' ? 260 : 210;
  ship.boldness = 0.6 + rng() * 0.4;
  ship.state = 'hunt';
  ship.stateT = 0;
  return ship;
}

// An enemy captain thinks in simple rules: close to cannon range, hold a
// firing line across the player's bow, and run when the hull is breaking.
export function updateEnemy(ship, player, balls, dt, rng) {
  if (ship.sunk) return;
  ship.stateT += dt;
  const d = dist(ship.x, ship.y, player.x, player.y);
  const toPlayer = Math.atan2(player.y - ship.y, player.x - ship.x);
  let rudder = 0;
  let sailStep = 2;

  if (ship.hull < ship.hullMax * 0.25 && ship.state !== 'flee') {
    ship.state = 'flee';
    ship.stateT = 0;
  } else if (ship.state === 'flee' && ship.hull > ship.hullMax * 0.45) {
    ship.state = 'hunt';
    ship.stateT = 0;
  }

  if (ship.state === 'flee') {
    // Run downwind, full sail, away from the player.
    const away = Math.atan2(ship.y - player.y, ship.x - player.x);
    rudder = clamp(angleDelta(ship.heading, away) * 1.4, -1, 1);
    sailStep = 3;
  } else if (d > ship.wantRange + 60) {
    // Too far: come about and close the distance.
    rudder = clamp(angleDelta(ship.heading, toPlayer) * 1.4, -1, 1);
    sailStep = 3;
  } else if (d < ship.wantRange - 90) {
    // Too close: fall off and open the range again.
    rudder = clamp(angleDelta(ship.heading, toPlayer + Math.PI / 2) * 1.2, -1, 1);
    sailStep = 2;
  } else {
    // In the pocket: sail across the player's bow so the broadside bears.
    const across = toPlayer + (Math.PI / 2) * (ship.boldness > 0.8 ? 1 : -1);
    rudder = clamp(angleDelta(ship.heading, across) * 1.4, -1, 1);
    sailStep = 2;
  }
  ship.sailStep = sailStep;
  // The helm is the ship's own update; the caller moves her. Return the
  // rudder so the caller can steer with the same physics as the player.
  ship.rudder = rudder;
  // Fire when the player is inside cannon range and the guns are loaded.
  if (d < 340 && ship.reload <= 0 && Math.random() < 0.9) {
    // Lead the target a touch: aim where the player will be, not where she is.
    const lead = 0.35;
    fireBroadside(
      balls, ship,
      player.x + Math.cos(player.heading) * player.speed * lead,
      player.y + Math.sin(player.heading) * player.speed * lead,
      0,
    );
  }
  return ship;
}

export function pickEnemyName(rng) {
  return pick(rng, [
    'The Widow', 'Black Gull', 'Salt Wraith', 'The Reckoning',
    'Crimson Tide', 'The Undertow', 'Gallows Humour', 'The Sea Hag',
  ]);
}
