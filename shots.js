// shots.js — the screenshot scenes. `?shot=cover&seed=1` (and battle,
// port, chart) starts the game straight into a fixed, seeded scene with
// no title screen, so a screenshot shows the game at its best every time.
// Nothing here is random at run time: the seed decides it all.

import { WORLD_W, WORLD_H } from './config.js';
import { mulberry32, range } from './random.js';
import { makeShip } from './ship.js';
import { spawnEnemy } from './enemy.js';
import { spawnPickup } from './cargo.js';
import { fireBroadside } from './cannon.js';

function placePlayer(g, x, y, heading) {
  g.player.x = x;
  g.player.y = y;
  g.player.heading = heading;
  g.player.speed = 90;
  g.player.sailStep = 3;
}

export function applyShot(g, shot, seed) {
  const rng = mulberry32(seed);
  g.shotMode = shot;
  g.state = 'playing';
  g.elapsed = 60;
  if (shot === 'cover') {
    // The cover: the Gull under full sail mid-sea, an enemy sail on the
    // horizon, the cannon arc drawn on the water toward her, treasure
    // glinting nearby and the chart showing the whole sea.
    placePlayer(g, 1500, 1300, -0.5);
    g.wind.angle = 2.4;
    g.wind.strength = 0.8;
    const e1 = spawnEnemy(rng, g.player, 60);
    e1.x = 1980; e1.y = 1010; e1.heading = 2.6;
    e1.name = 'The Widow';
    g.enemies.push(e1);
    const e2 = spawnEnemy(rng, g.player, 60);
    e2.x = 1150; e2.y = 1750; e2.heading = -2.2;
    e2.name = 'Black Gull';
    g.enemies.push(e2);
    spawnPickup(rng, g.pickups, 1620, 1180, 'gold');
    spawnPickup(rng, g.pickups, 1420, 1480, 'barrel', 'rum');
    g.player.cargo.push({ id: 'rum', name: 'Rum', value: 18, weight: 1, color: '#b5762a' });
    g.player.cargo.push({ id: 'spice', name: 'Spices', value: 30, weight: 1, color: '#c96a3b' });
    g.player.cargo.push({ id: 'silk', name: 'Silk', value: 45, weight: 2, color: '#7fb3d5' });
    g.player.gold = 132;
    g.score = 245;
    g.sunk = 2;
    g.aim.x = 1980; g.aim.y = 1010; // the arc points at the enemy
    g.messages.push({ text: 'Enemy sail on the horizon!', life: 6 });
  } else if (shot === 'battle') {
    // Close action: broadsides already flying, hulls smoking.
    placePlayer(g, 1500, 1300, -0.9);
    g.wind.angle = 0.6;
    g.wind.strength = 0.9;
    const e1 = spawnEnemy(rng, g.player, 120);
    e1.x = 1760; e1.y = 1150; e1.heading = 2.4; e1.hull = 34;
    e1.name = 'The Widow';
    g.enemies.push(e1);
    const e2 = spawnEnemy(rng, g.player, 120);
    e2.x = 1330; e2.y = 1520; e2.heading = -0.4; e2.hull = 22;
    e2.name = 'Salt Wraith';
    g.enemies.push(e2);
    fireBroadside(g.balls, g.player, 1760, 1150, 0);
    fireBroadside(g.balls, e1, g.player.x, g.player.y, 0);
    g.player.hull = 74;
    g.player.gold = 96;
    g.score = 410;
    g.sunk = 4;
    g.aim.x = 1760; g.aim.y = 1150;
    g.messages.push({ text: 'Broadside away!', life: 6 });
  } else if (shot === 'port') {
    // Docked at Havenport with the trading board open and a full hold.
    placePlayer(g, 420, 620, -Math.PI / 2);
    g.player.speed = 0;
    g.player.sailStep = 0;
    g.wind.angle = 1.2;
    g.wind.strength = 0.45;
    g.player.hull = 62;
    g.player.gold = 210;
    g.player.crew = 6;
    g.player.cannons = 3;
    g.player.cargo.push({ id: 'rum', name: 'Rum', value: 18, weight: 1, color: '#b5762a' });
    g.player.cargo.push({ id: 'rum', name: 'Rum', value: 18, weight: 1, color: '#b5762a' });
    g.player.cargo.push({ id: 'spice', name: 'Spices', value: 30, weight: 1, color: '#c96a3b' });
    g.player.cargo.push({ id: 'silk', name: 'Silk', value: 45, weight: 2, color: '#7fb3d5' });
    g.player.cargo.push({ id: 'gold', name: 'Gold bars', value: 80, weight: 2, color: '#f5c542' });
    g.score = 520;
    g.sunk = 5;
    g.portOpen = true;
    g.messages.push({ text: 'Welcome to Havenport — sell the hold!', life: 6 });
  } else if (shot === 'chart') {
    // Open-sea exploration: a treasure island with its X, a drifting chest,
    // and the chart crowded with sails.
    placePlayer(g, 2100, 900, 2.6);
    g.wind.angle = 4.2;
    g.wind.strength = 0.7;
    const isle = g.world.islands.find((i) => i.treasure) ?? g.world.islands[0];
    g.player.x = isle.x - 260;
    g.player.y = isle.y + 120;
    g.player.heading = Math.atan2(isle.y - g.player.y, isle.x - g.player.x);
    spawnPickup(rng, g.pickups, isle.x + 60, isle.y + 40, 'chest');
    spawnPickup(rng, g.pickups, g.player.x + 180, g.player.y - 90, 'gold');
    const e1 = spawnEnemy(rng, g.player, 90);
    e1.x = g.player.x + 520; e1.y = g.player.y - 260; e1.heading = 2.9;
    g.enemies.push(e1);
    g.player.gold = 58;
    g.score = 180;
    g.sunk = 1;
    g.aim.x = isle.x; g.aim.y = isle.y;
    g.messages.push({ text: 'An X on the chart — treasure ahead!', life: 6 });
  }
  // Keep the camera centred on the player for the still.
  g.cam.x = g.player.x - 640;
  g.cam.y = g.player.y - 400;
}
