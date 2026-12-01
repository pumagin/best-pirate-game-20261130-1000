// config.js — every tuning number and colour of Dead Man's Wake in one place.
// The game is a top-down 2D pirate sailing game: one sloop, a shifting wind,
// enemy sails, treasure, and a friendly port that buys cargo and sells repairs.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The sea is bigger than the screen; the camera follows the player's ship.
export const WORLD_W = 3600;
export const WORLD_H = 2600;

export const COLORS = {
  seaDeep: '#0b3d5c',
  seaMid: '#0f5a7d',
  seaShallow: '#2a8aa0',
  foam: '#cfeef2',
  sand: '#d9c08a',
  palm: '#2f7d4f',
  rock: '#5d5a52',
  wood: '#6b4a2b',
  woodDark: '#4a3018',
  sailCream: '#f2e8c9',
  sailPlayer: '#f2e8c9',
  sailEnemy: '#8c2f2f',
  sailBrig: '#3d2c5e',
  hullPlayer: '#7a4a22',
  hullEnemy: '#4a2c33',
  gold: '#f5c542',
  uiPanel: 'rgba(8, 28, 40, 0.82)',
  uiLine: '#c9a86a',
  uiText: '#f2e8c9',
  uiDim: '#9db8c4',
  danger: '#e05a4e',
  ok: '#7dc98a',
};

export const PLAYER = {
  name: 'The Gull',
  hullMax: 100,
  turnRate: 1.9, // radians per second at full speed
  accel: 26, // px/s^2 while sails are up
  drag: 0.55, // per-second velocity damping
  maxSpeed: 175, // px/s with full sails and a fair wind
  sailSteps: 4, // 0 = bare poles .. 3 = full sail
  cannonRange: 330,
  cannonDamage: 14,
  reloadBase: 2.4, // seconds per broadside, before crew bonus
  cargoMax: 12, // hold slots
};

export const WIND = {
  changeEvery: 14, // seconds between slow drifts of direction
  minStrength: 0.35,
  maxStrength: 1.0,
  // Sailing straight into the wind is slow; a beam reach is fast.
  intoWindFactor: 0.25,
  downwindFactor: 1.25,
};

export const ENEMY_TYPES = {
  raider: { hull: 40, speed: 150, guns: 2, gold: 35, cargo: 2, color: '#8c2f2f', scale: 0.9 },
  brig: { hull: 70, speed: 120, guns: 4, gold: 70, cargo: 4, color: '#3d2c5e', scale: 1.1 },
  manowar: { hull: 130, speed: 90, guns: 6, gold: 160, cargo: 6, color: '#22242e', scale: 1.45 },
};

export const CARGO_TYPES = [
  { id: 'rum', name: 'Rum', value: 18, weight: 1, color: '#b5762a' },
  { id: 'spice', name: 'Spices', value: 30, weight: 1, color: '#c96a3b' },
  { id: 'silk', name: 'Silk', value: 45, weight: 2, color: '#7fb3d5' },
  { id: 'gold', name: 'Gold bars', value: 80, weight: 2, color: '#f5c542' },
];

export const PORT = {
  repairCostPerHull: 1, // gold per hull point repaired
  crewCost: 25, // gold per crew hand
  cannonCost: 60, // gold per extra cannon (max 6 per side)
  crewMax: 12,
  cannonsMax: 6,
};

export const ECONOMY = {
  startGold: 40,
  startCrew: 4,
  startCannons: 2,
  // A full crew reloads noticeably faster; every hand past 4 trims the wait.
  reloadPerCrew: 0.09,
  // Every cargo slot aboard trims top speed a little: cargo trades against speed.
  speedPerCargo: 0.022,
  // Every cannon past the first pair trims top speed a little: guns trade against speed.
  speedPerCannon: 0.02,
};

export const SPAWN = {
  firstEnemyAt: 12, // seconds
  enemyEvery: 16, // seconds between spawns, shrinking as the run goes on
  enemyEveryMin: 8,
  maxEnemies: 6,
  treasureEvery: 9,
};
