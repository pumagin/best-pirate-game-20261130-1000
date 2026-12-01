// cargo.js — what the sea gives up and what the port pays for: drifting
// treasure, barrels off a wreck, the X on a treasure island, and the dock
// at Havenport where cargo turns into gold and gold turns into repairs,
// crew and guns.

import { CARGO_TYPES, PORT, WORLD_W, WORLD_H } from './config.js';
import { dist, pick, range } from './random.js';

export function makePickups() {
  return [];
}

export function spawnPickup(rng, pickups, x, y, kind, cargoId) {
  const max = kind === 'gold' ? 120 : 1;
  pickups.push({
    x, y,
    kind, // 'gold' (coins), 'barrel' (a cargo slot), 'chest' (a big prize)
    cargoId: cargoId ?? null,
    amount: kind === 'gold' ? Math.floor(range(rng, 8, 22)) : kind === 'chest' ? Math.floor(range(rng, 60, 120)) : 0,
    bob: rng() * Math.PI * 2,
    life: 60,
  });
  return pickups[pickups.length - 1];
}

export function dropLoot(rng, pickups, ship) {
  // A sinking ship spills her gold and part of her hold.
  spawnPickup(rng, pickups, ship.x, ship.y, 'gold');
  const n = Math.min(ship.cargoValue ?? 2, 3);
  for (let i = 0; i < n; i += 1) {
    const a = rng() * Math.PI * 2;
    spawnPickup(
      rng, pickups,
      ship.x + Math.cos(a) * 40, ship.y + Math.sin(a) * 40,
      'barrel', pick(rng, CARGO_TYPES).id,
    );
  }
  if ((ship.cargoValue ?? 0) >= 5) {
    spawnPickup(rng, pickups, ship.x + 30, ship.y - 20, 'chest');
  }
}

export function cargoOf(id) {
  return CARGO_TYPES.find((c) => c.id === id) ?? CARGO_TYPES[0];
}

export function cargoWeight(hold) {
  return hold.reduce((n, c) => n + c.weight, 0);
}

export function cargoValue(hold) {
  return hold.reduce((n, c) => n + c.value, 0);
}

// The player sails over a pickup to take it. Gold goes straight to the
// purse; barrels go into the hold if there is room.
export function collectPickups(pickups, player, onCollect) {
  const kept = [];
  for (const p of pickups) {
    p.life -= 1 / 60;
    if (p.life <= 0) continue;
    if (dist(p.x, p.y, player.x, player.y) < 44) {
      if (p.kind === 'gold' || p.kind === 'chest') {
        player.gold += p.amount;
        onCollect(p.kind === 'chest' ? `Treasure chest! +${p.amount} gold` : `+${p.amount} gold`);
      } else if (p.kind === 'barrel') {
        if (player.cargo.length < 12) {
          player.cargo.push(cargoOf(p.cargoId));
          onCollect(`Picked up ${cargoOf(p.cargoId).name} — sell it at Havenport`);
        } else {
          onCollect('Hold full! Sell cargo at Havenport');
          kept.push(p);
        }
      }
      continue;
    }
    kept.push(p);
  }
  return kept;
}

// Havenport's price list. Repairs cost by the hull point, crew by the hand,
// guns by the cannon — and selling the hold empties it in one go.
export function portActions(player) {
  const hullMissing = player.hullMax - player.hull;
  return [
    {
      id: 'sell', label: `Sell cargo (${player.cargo.length} lots, ${cargoValue(player.cargo)} gold)`,
      can: player.cargo.length > 0,
      run() { const v = cargoValue(player.cargo); player.gold += v; player.cargo = []; return `Sold the hold for ${v} gold`; },
    },
    {
      id: 'repair', label: `Repair hull (${hullMissing} pts, ${hullMissing * PORT.repairCostPerHull} gold)`,
      can: hullMissing > 0 && player.gold >= hullMissing * PORT.repairCostPerHull,
      run() { const c = hullMissing * PORT.repairCostPerHull; player.gold -= c; player.hull = player.hullMax; return `Hull patched for ${c} gold`; },
    },
    {
      id: 'crew', label: `Hire crew (${PORT.crewCost} gold, ${player.crew}/${PORT.crewMax})`,
      can: player.crew < PORT.crewMax && player.gold >= PORT.crewCost,
      run() { player.gold -= PORT.crewCost; player.crew += 1; return `A new hand signs on — guns load faster now`; },
    },
    {
      id: 'cannon', label: `Fit a cannon (${PORT.cannonCost} gold, ${player.cannons}/${PORT.cannonsMax} a side)`,
      can: player.cannons < PORT.cannonsMax && player.gold >= PORT.cannonCost,
      run() { player.gold -= PORT.cannonCost; player.cannons += 1; return `Another gun on each broadside — she sits lower in the water now`; },
    },
    { id: 'leave', label: 'Weigh anchor — back to sea', can: true, run() { return 'Back to the hunt'; } },
  ];
}

export function nearPort(player, world) {
  return dist(player.x, player.y, world.port.x, world.port.y) < world.port.r + 90;
}

export function drawPickups(ctx, pickups, time) {
  for (const p of pickups) {
    const bob = Math.sin(time * 2 + p.bob) * 3;
    const pulse = 0.55 + 0.35 * Math.sin(time * 3 + p.bob);
    if (p.kind === 'gold') {
      ctx.fillStyle = `rgba(245, 197, 66, ${pulse})`;
      ctx.beginPath(); ctx.arc(p.x, p.y + bob, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a6d1f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#8a6d1f';
      ctx.font = 'bold 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('G', p.x, p.y + bob + 3.5);
    } else if (p.kind === 'chest') {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(p.x - 12, p.y - 9 + bob, 24, 18);
      ctx.fillStyle = '#f5c542';
      ctx.fillRect(p.x - 12, p.y - 9 + bob, 24, 5);
      ctx.fillRect(p.x - 2, p.y - 9 + bob, 4, 18);
    } else {
      ctx.fillStyle = '#7a5a34';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + bob, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a3018';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + bob, 9, 12, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 4 + bob); ctx.lineTo(p.x + 8, p.y - 4 + bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x - 8, p.y + 4 + bob); ctx.lineTo(p.x + 8, p.y + 4 + bob); ctx.stroke();
    }
  }
}

export function randomSeaPoint(rng) {
  return { x: range(rng, 200, WORLD_W - 200), y: range(rng, 200, WORLD_H - 200) };
}
