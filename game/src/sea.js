// sea.js — the charted sea itself: the water, the swell, the islands and
// reefs, the wind that pushes every sail, and the chart dressing (compass
// rose, depth shading) that makes the sea look like a pirate's map.

import { COLORS, WORLD_W, WORLD_H, WIND } from './config.js';
import { clamp, lerp, mulberry32, range } from './random.js';

// Islands are placed once per run from the run's seed, clear of the port and
// of each other. Each island is a sand ring, green heart, palms and rocks.
export function buildIslands(seed) {
  const rng = mulberry32(seed);
  const islands = [];
  const port = { x: 420, y: 420, r: 170 };
  let tries = 0;
  while (islands.length < 7 && tries < 400) {
    tries += 1;
    const x = range(rng, 260, WORLD_W - 260);
    const y = range(rng, 260, WORLD_H - 260);
    const r = range(rng, 90, 190);
    if (Math.hypot(x - port.x, y - port.y) < r + port.r + 260) continue;
    if (islands.some((o) => Math.hypot(x - o.x, y - o.y) < r + o.r + 320)) continue;
    const palms = [];
    const palmCount = Math.floor(range(rng, 3, 7));
    for (let i = 0; i < palmCount; i += 1) {
      const a = rng() * Math.PI * 2;
      const d = r * range(rng, 0.25, 0.62);
      palms.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, s: range(rng, 0.8, 1.3) });
    }
    islands.push({
      x, y, r,
      palms,
      treasure: rng() < 0.55, // an X on the chart: sail over it for gold
      name: ['Skull Rock', 'Rum Cay', 'Widow Isle', 'Gull Reef', 'Dead Calm', 'Smuggler Bay', 'Parrot Point'][islands.length],
    });
  }
  // Reefs: shallow hazards that scrape the hull if you run aground on them.
  const reefs = [];
  for (let i = 0; i < 10; i += 1) {
    const x = range(rng, 200, WORLD_W - 200);
    const y = range(rng, 200, WORLD_H - 200);
    const r = range(rng, 34, 70);
    if (Math.hypot(x - port.x, y - port.y) < r + port.r + 120) continue;
    if (islands.some((o) => Math.hypot(x - o.x, y - o.y) < r + o.r + 60)) continue;
    reefs.push({ x, y, r });
  }
  return { islands, reefs, port };
}

export function createWind(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  return {
    angle: rng() * Math.PI * 2,
    strength: range(rng, 0.5, 0.85),
    timer: WIND.changeEvery,
    targetAngle: rng() * Math.PI * 2,
    targetStrength: range(rng, WIND.minStrength, WIND.maxStrength),
    update(dt) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = WIND.changeEvery;
        this.targetAngle = this.angle + range(rng, -1.1, 1.1);
        this.targetStrength = range(rng, WIND.minStrength, WIND.maxStrength);
      }
      const k = 1 - Math.exp(-dt * 0.25);
      let d = (this.targetAngle - this.angle) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      this.angle += d * k;
      this.strength = lerp(this.strength, this.targetStrength, k);
    },
  };
}

// How much of the wind a ship catches on its heading: 1 is a full run
// before the wind, 0 is dead into it. Sailing rewards a beam reach.
export function windFactor(wind, heading) {
  const rel = Math.abs(((heading - wind.angle) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
  // rel = 0 means heading straight downwind, PI means straight into it.
  const t = rel / Math.PI;
  return lerp(WIND.downwindFactor, WIND.intoWindFactor, t) * (0.55 + 0.45 * wind.strength);
}

export function drawSea(ctx, cam, time, wind) {
  const { x: cx, y: cy, w, h } = cam;
  // Deep water, then a slow two-tone swell: long sine bands drifting with
  // the wind, so the sea never sits still.
  const grad = ctx.createLinearGradient(cx, cy, cx, cy + h);
  grad.addColorStop(0, COLORS.seaDeep);
  grad.addColorStop(0.55, COLORS.seaMid);
  grad.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(cx, cy, w, h);

  ctx.save();
  ctx.strokeStyle = 'rgba(207, 238, 242, 0.10)';
  ctx.lineWidth = 2;
  const bandGap = 90;
  const windX = Math.cos(wind.angle);
  const windY = Math.sin(wind.angle);
  for (let i = -2; i < h / bandGap + 3; i += 1) {
    const baseY = cy + i * bandGap + ((time * 12) % bandGap);
    ctx.beginPath();
    for (let x = cx - 40; x <= cx + w + 40; x += 40) {
      const y = baseY + Math.sin((x + time * 30) * 0.008) * 7 + windY * 6;
      if (x === cx - 40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Foam streaks blowing downwind.
  ctx.strokeStyle = 'rgba(207, 238, 242, 0.16)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 26; i += 1) {
    const seedX = ((i * 613) % 1400) + ((time * 26 * wind.strength) % 1400);
    const sx = cx + (seedX % (w + 200)) - 100;
    const sy = cy + ((i * 977) % (h + 100));
    const len = 26 + (i % 4) * 9;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + windX * len, sy + windY * len);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawIslands(ctx, cam, world) {
  for (const is of world.islands) {
    if (is.x + is.r < cam.x - 40 || is.x - is.r > cam.x + cam.w + 40) continue;
    if (is.y + is.r < cam.y - 40 || is.y - is.r > cam.y + cam.h + 40) continue;
    // Shallow ring, then sand, then green.
    ctx.fillStyle = COLORS.seaShallow;
    ctx.beginPath(); ctx.arc(is.x, is.y, is.r + 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.sand;
    ctx.beginPath(); ctx.arc(is.x, is.y, is.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4d8a4a';
    ctx.beginPath(); ctx.arc(is.x, is.y, is.r * 0.62, 0, Math.PI * 2); ctx.fill();
    // Palms: a trunk line and a star of fronds.
    for (const p of is.palms) {
      ctx.strokeStyle = '#5d4023';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 4 * p.s, p.y - 12 * p.s); ctx.stroke();
      ctx.strokeStyle = COLORS.palm;
      ctx.lineWidth = 2.5;
      for (let f = 0; f < 5; f += 1) {
        const a = -Math.PI / 2 + (f - 2) * 0.55;
        ctx.beginPath();
        ctx.moveTo(p.x + 4 * p.s, p.y - 12 * p.s);
        ctx.lineTo(p.x + 4 * p.s + Math.cos(a) * 13 * p.s, p.y - 12 * p.s + Math.sin(a) * 9 * p.s);
        ctx.stroke();
      }
    }
    // Treasure X on the chart.
    if (is.treasure) {
      ctx.strokeStyle = '#e05a4e';
      ctx.lineWidth = 4;
      const s = 13;
      const tx = is.x + is.r * 0.35;
      const ty = is.y - is.r * 0.3;
      ctx.beginPath();
      ctx.moveTo(tx - s, ty - s); ctx.lineTo(tx + s, ty + s);
      ctx.moveTo(tx + s, ty - s); ctx.lineTo(tx - s, ty + s);
      ctx.stroke();
      ctx.fillStyle = '#f2e8c9';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('X', tx, ty + 30);
    }
    ctx.fillStyle = 'rgba(242, 232, 201, 0.85)';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(is.name, is.x, is.y + is.r + 18);
  }
  for (const rf of world.reefs) {
    if (rf.x + rf.r < cam.x - 40 || rf.x - rf.r > cam.x + cam.w + 40) continue;
    if (rf.y + rf.r < cam.y - 40 || rf.y - rf.r > cam.y + cam.h + 40) continue;
    ctx.fillStyle = 'rgba(42, 138, 160, 0.55)';
    ctx.beginPath(); ctx.arc(rf.x, rf.y, rf.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath(); ctx.arc(rf.x - rf.r * 0.25, rf.y, rf.r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(rf.x + rf.r * 0.3, rf.y + rf.r * 0.2, rf.r * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(207, 238, 242, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(rf.x, rf.y, rf.r + 4, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawPort(ctx, cam, world, time) {
  const p = world.port;
  if (p.x + p.r < cam.x - 60 || p.x - p.r > cam.x + cam.w + 60) return;
  if (p.y + p.r < cam.y - 60 || p.y - p.r > cam.y + cam.h + 60) return;
  // Havenport: a round bay with a wooden jetty, warehouses and a lighthouse.
  ctx.fillStyle = COLORS.seaShallow;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d9a55';
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.6, 0, Math.PI * 2); ctx.fill();
  // Jetty reaching into the bay.
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(p.x - 12, p.y + p.r * 0.1, 24, p.r * 0.85);
  ctx.fillStyle = COLORS.woodDark;
  for (let i = 0; i < 6; i += 1) ctx.fillRect(p.x - 16, p.y + p.r * 0.18 + i * 22, 32, 4);
  // Warehouses.
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(p.x - 70, p.y - 46, 52, 34);
  ctx.fillRect(p.x + 18, p.y - 52, 52, 34);
  ctx.fillStyle = '#a34a3a';
  ctx.beginPath();
  ctx.moveTo(p.x - 70, p.y - 46); ctx.lineTo(p.x - 44, p.y - 66); ctx.lineTo(p.x - 18, p.y - 46);
  ctx.moveTo(p.x + 18, p.y - 52); ctx.lineTo(p.x + 44, p.y - 72); ctx.lineTo(p.x + 70, p.y - 52);
  ctx.fill();
  // Lighthouse with a sweeping beam.
  ctx.fillStyle = '#e8e0cc';
  ctx.fillRect(p.x - 9, p.y - 96, 18, 46);
  ctx.fillStyle = '#a34a3a';
  ctx.fillRect(p.x - 9, p.y - 78, 18, 10);
  const beamA = time * 0.7;
  const beamGrad = ctx.createLinearGradient(p.x, p.y - 92, p.x + Math.cos(beamA) * 260, p.y - 92 + Math.sin(beamA) * 260);
  beamGrad.addColorStop(0, 'rgba(245, 197, 66, 0.35)');
  beamGrad.addColorStop(1, 'rgba(245, 197, 66, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 92);
  ctx.lineTo(p.x + Math.cos(beamA - 0.12) * 260, p.y - 92 + Math.sin(beamA - 0.12) * 260);
  ctx.lineTo(p.x + Math.cos(beamA + 0.12) * 260, p.y - 92 + Math.sin(beamA + 0.12) * 260);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HAVENPORT', p.x, p.y + p.r + 22);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('dock here: sell cargo · repair · hire crew', p.x, p.y + p.r + 40);
}

// A compass rose in the corner of the chart, drawn in screen space.
export function drawCompassRose(ctx, x, y, size, northAngle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(201, 168, 106, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + northAngle;
    const long = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * size * 0.62, Math.sin(a) * size * 0.62);
    ctx.lineTo(Math.cos(a) * (long ? size : size * 0.8), Math.sin(a) * (long ? size : size * 0.8));
    ctx.stroke();
  }
  ctx.fillStyle = '#e05a4e';
  ctx.font = `bold ${Math.round(size * 0.42)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -size - 12);
  ctx.restore();
}

export function clampToWorld(x, y, margin = 60) {
  return {
    x: clamp(x, margin, WORLD_W - margin),
    y: clamp(y, margin, WORLD_H - margin),
  };
}
