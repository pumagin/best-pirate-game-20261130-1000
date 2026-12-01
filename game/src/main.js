// main.js — the game itself: the loop, the states (title, sailing, port,
// paused, sunk), the camera, the spawning, and every wire between the
// modules. One file, one job: run the game.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PLAYER, ECONOMY, SPAWN, PORT } from './config.js';
import { clamp, dist, mulberry32, range } from './random.js';
import { buildIslands, createWind, drawSea, drawIslands, drawPort, drawCompassRose, clampToWorld } from './sea.js';
import { makeShip, updateShip, drawShip } from './ship.js';
import { makeBalls, fireBroadside, updateBalls, drawBalls, drawCannonArc } from './cannon.js';
import { spawnEnemy, updateEnemy, pickEnemyName } from './enemy.js';
import { makePickups, spawnPickup, dropLoot, collectPickups, portActions, nearPort, drawPickups, randomSeaPoint } from './cargo.js';
import { drawHud, drawPortPanel, drawTitle, drawGameOver, drawPaused } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 20261130);

function newGame() {
  const rng = mulberry32(seed + Math.floor(Math.random() * 100000));
  const world = buildIslands(seed);
  const g = {
    rng,
    world,
    wind: createWind(seed),
    player: makeShip({
      x: world.port.x + 40, y: world.port.y + 220,
      heading: -Math.PI / 2, hull: PLAYER.hullMax,
      crew: ECONOMY.startCrew, cannons: ECONOMY.startCannons,
      gold: ECONOMY.startGold, name: PLAYER.name, isPlayer: true,
    }),
    enemies: [],
    balls: makeBalls(),
    pickups: makePickups(),
    messages: [],
    score: 0,
    sunk: 0,
    elapsed: 0,
    state: 'title',
    portOpen: false,
    portRows: [],
    cam: { x: 0, y: 0, w: VIEW_W, h: VIEW_H },
    aim: { x: 0, y: 0 },
    enemyTimer: SPAWN.firstEnemyAt,
    treasureTimer: 6,
    sailCooldown: 0,
    reefCooldown: 0,
    time: 0,
    shotMode: null,
  };
  g.player.gold = ECONOMY.startGold;
  return g;
}

let g = newGame();

function say(text) {
  g.messages.push({ text, life: 5 });
  if (g.messages.length > 4) g.messages.shift();
}

function resetGame() {
  g = newGame();
  g.state = 'playing';
  say('A new run — the sea is yours, captain.');
}

function screenToWorld(sx, sy) {
  return { x: g.cam.x + sx, y: g.cam.y + sy };
}

function update(dt) {
  const pressed = input.consume();

  // Paused: only P / Enter unpause; the sea waits.
  if (g.state === 'paused') {
    if (pressed.pause || pressed.enter) g.state = 'playing';
    return;
  }

  g.time += dt;
  g.elapsed += dt;
  g.wind.update(dt);
  for (const m of g.messages) m.life -= dt;
  g.messages = g.messages.filter((m) => m.life > 0);

  const p = g.player;

  if (pressed.mute) {
    const muted = audio.toggleMute();
    say(muted ? 'Sound off' : 'Sound on');
  }

  if (g.state === 'title') {
    if (pressed.enter || pressed.click || pressed.space) {
      g.state = 'playing';
      audio.ensure();
      say('Set sail! W/S sails, A/D helm, click to fire.');
    }
    return;
  }
  if (g.state === 'gameover') {
    if (pressed.r || pressed.enter || pressed.click) resetGame();
    return;
  }
  if (g.state === 'port') {
    if (pressed.e) {
      g.state = 'playing';
      g.portOpen = false;
      say('Weigh anchor — back to the hunt.');
    }
    if (pressed.click) {
      const m = input.mouse;
      for (const row of g.portRows) {
        if (m.x >= row.x && m.x <= row.x + row.w && m.y >= row.y && m.y <= row.y + row.h) {
          if (!row.can) { say('Not now — check your purse.'); break; }
          const msg = row.run();
          say(msg);
          audio.clink();
          if (row.id === 'leave') { g.state = 'playing'; g.portOpen = false; }
          break;
        }
      }
    }
    return;
  }

  // --- Sailing state.
  if (pressed.pause) { g.state = 'paused'; return; }

  // Aim: the mouse on the water, in world coordinates.
  if (!g.shotMode) {
    const w = screenToWorld(input.mouse.x, input.mouse.y);
    g.aim.x = w.x;
    g.aim.y = w.y;
  }

  // Sail trim: W raises, S lowers, one step per press-paced beat.
  g.sailCooldown -= dt;
  const sailDir = input.sailChange();
  if (sailDir !== 0 && g.sailCooldown <= 0) {
    p.sailStep = clamp(p.sailStep + sailDir, 0, 3);
    g.sailCooldown = 0.22;
  }

  // Helm: keys, or drag a finger across the water to steer toward it.
  let rudder = input.steer();
  if (input.touch.active) {
    const w = screenToWorld(input.touch.x, input.touch.y);
    const want = Math.atan2(w.y - p.y, w.x - p.x);
    const d = want - p.heading;
    const norm = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    rudder = clamp(norm * 1.5, -1, 1);
    if (p.sailStep < 2) p.sailStep = 2;
  }

  updateShip(p, g.wind, dt, rudder, g.time);
  const clamped = clampToWorld(p.x, p.y, 40);
  p.x = clamped.x;
  p.y = clamped.y;

  // Grounding: islands push a ship off; reefs scrape her.
  for (const is of g.world.islands) {
    const d = dist(p.x, p.y, is.x, is.y);
    if (d < is.r + 16) {
      const a = Math.atan2(p.y - is.y, p.x - is.x);
      p.x = is.x + Math.cos(a) * (is.r + 16);
      p.y = is.y + Math.sin(a) * (is.r + 16);
      p.speed *= 0.4;
      if (is.treasure && d < is.r * 0.62) {
        is.treasure = false;
        p.gold += 100;
        g.score += 100;
        say('Treasure dug up! +100 gold');
        audio.clink();
      }
    }
  }
  g.reefCooldown -= dt;
  for (const rf of g.world.reefs) {
    const d = dist(p.x, p.y, rf.x, rf.y);
    if (d < rf.r + 10) {
      const a = Math.atan2(p.y - rf.y, p.x - rf.x);
      p.x = rf.x + Math.cos(a) * (rf.r + 10);
      p.y = rf.y + Math.sin(a) * (rf.r + 10);
      p.speed *= 0.5;
      if (g.reefCooldown <= 0) {
        p.hull -= 4;
        g.reefCooldown = 1;
        say('Reef! The hull scrapes — 4 damage');
        audio.thud();
      }
    }
  }

  // Fire: click or Space, toward the aim.
  if ((pressed.click || pressed.space) && !g.shotMode) {
    if (fireBroadside(g.balls, p, g.aim.x, g.aim.y, g.time)) audio.boom();
  } else if (pressed.click || pressed.space) {
    if (fireBroadside(g.balls, p, g.aim.x, g.aim.y, g.time)) audio.boom();
  }

  // Dock: E near Havenport opens the trading board.
  if (pressed.e && nearPort(p, g.world) && Math.abs(p.speed) < 120) {
    g.state = 'port';
    g.portOpen = true;
    audio.clink();
  }

  // Spawning: enemies from the horizon, treasure from the deep.
  g.enemyTimer -= dt;
  if (g.enemyTimer <= 0 && g.enemies.filter((e) => !e.sunk).length < SPAWN.maxEnemies) {
    const e = spawnEnemy(g.rng, p, g.elapsed);
    e.name = pickEnemyName(g.rng);
    g.enemies.push(e);
    say(`Sail ho! ${e.name} on the horizon`);
    g.enemyTimer = Math.max(SPAWN.enemyEveryMin, SPAWN.enemyEvery - g.elapsed * 0.03);
  }
  g.treasureTimer -= dt;
  if (g.treasureTimer <= 0) {
    const pt = randomSeaPoint(g.rng);
    spawnPickup(g.rng, g.pickups, pt.x, pt.y, g.rng() < 0.6 ? 'gold' : 'barrel', g.rng() < 0.5 ? 'rum' : 'spice');
    g.treasureTimer = SPAWN.treasureEvery;
  }

  // Enemies think, sail and shoot.
  for (const e of g.enemies) {
    if (e.sunk) { e.sinkT += dt; continue; }
    updateEnemy(e, p, g.balls, dt, g.rng);
    updateShip(e, g.wind, dt, e.rudder ?? 0, g.time);
    const c = clampToWorld(e.x, e.y, 40);
    e.x = c.x;
    e.y = c.y;
    for (const is of g.world.islands) {
      const d = dist(e.x, e.y, is.x, is.y);
      if (d < is.r + 14) {
        const a = Math.atan2(e.y - is.y, e.x - is.x);
        e.x = is.x + Math.cos(a) * (is.r + 14);
        e.y = is.y + Math.sin(a) * (is.r + 14);
      }
    }
  }

  // Cannonballs fly; hits hurt.
  const before = g.enemies.map((e) => e.hull);
  g.balls = updateBalls(g.balls, [p, ...g.enemies], dt, (ship, ball) => {
    if (!ship.isPlayer) {
      audio.thud();
      if (ship.hull <= 0 && !ship.sunk) {
        ship.sunk = true;
        ship.sinkT = 0;
        g.sunk += 1;
        g.score += 50 + ship.goldValue;
        dropLoot(g.rng, g.pickups, ship);
        say(`${ship.name} goes down! +${50 + ship.goldValue} score`);
      }
    } else {
      audio.thud();
      if (ship.hull <= 0) {
        ship.sunk = true;
        ship.sinkT = 0;
      }
    }
  });
  g.enemies = g.enemies.filter((e) => !e.sunk || e.sinkT < 2.4);

  // Pickups drift in.
  g.pickups = collectPickups(g.pickups, p, (msg) => {
    say(msg);
    audio.clink();
    const m = msg.match(/\+(\d+) gold/);
    if (m) g.score += Number(m[1]);
  });

  // The Gull goes down: game over.
  if (p.hull <= 0 && !p.sunk) {
    p.sunk = true;
    p.sinkT = 0;
  }
  if (p.sunk) {
    p.sinkT += dt;
    if (p.sinkT > 2.4) g.state = 'gameover';
  }

  // Camera follows the Gull, clamped to the chart.
  const tx = clamp(p.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  const ty = clamp(p.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
  g.cam.x += (tx - g.cam.x) * Math.min(1, dt * 4);
  g.cam.y += (ty - g.cam.y) * Math.min(1, dt * 4);
}

function render() {
  const p = g.player;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-Math.round(g.cam.x), -Math.round(g.cam.y));
  const cam = { x: g.cam.x, y: g.cam.y, w: VIEW_W, h: VIEW_H };
  drawSea(ctx, cam, g.time, g.wind);
  drawIslands(ctx, cam, g.world);
  drawPort(ctx, cam, g.world, g.time);
  drawPickups(ctx, g.pickups, g.time);
  // Cannon arc on the water, under the ships.
  if (g.state === 'playing') drawCannonArc(ctx, p, g.aim.x, g.aim.y);
  for (const e of g.enemies) drawShip(ctx, e, g.time);
  drawShip(ctx, p, g.time);
  drawBalls(ctx, g.balls, g.time);
  ctx.restore();

  // Enemy hull bars, in screen space above their sails.
  if (g.state === 'playing' || g.state === 'port') {
    for (const e of g.enemies) {
      if (e.sunk) continue;
      const sx = e.x - g.cam.x;
      const sy = e.y - g.cam.y - 52 * e.scale;
      if (sx < -60 || sx > VIEW_W + 60 || sy < -20 || sy > VIEW_H + 20) continue;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(sx - 26, sy, 52, 6);
      ctx.fillStyle = '#e05a4e';
      ctx.fillRect(sx - 26, sy, 52 * clamp(e.hull / e.hullMax, 0, 1), 6);
      ctx.fillStyle = '#f2e8c9';
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(e.name, sx, sy - 5);
    }
  }

  drawHud(ctx, g);
  if (g.state === 'title') drawTitle(ctx, g);
  if (g.state === 'port') {
    g.portRows = drawPortPanel(ctx, g, portActions(p), input.mouse);
  }
  if (g.state === 'paused') drawPaused(ctx);
  if (g.state === 'gameover') drawGameOver(ctx, g);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// Screenshot scenes start straight in the game, no title screen.
if (shotName) {
  applyShot(g, shotName, seed);
  if (shotName === 'port') {
    g.state = 'port';
    g.portOpen = true;
  }
  render();
}

requestAnimationFrame(frame);
