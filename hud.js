// hud.js — everything the captain reads at a glance: hull and sails, the
// purse, the crew and cargo panel, the wind dial, and a little chart of
// the sea with every sail on it. Drawn in screen space, over the water.

import { COLORS, VIEW_W, VIEW_H, CARGO_TYPES } from './config.js';
import { clamp, dist } from './random.js';
import { cargoWeight } from './cargo.js';
import { drawCompassRose } from './sea.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.uiPanel;
  ctx.strokeStyle = COLORS.uiLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = 'rgba(242, 232, 201, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  if (label) {
    ctx.fillStyle = COLORS.uiText;
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 5, y + h - 4);
  }
}

export function drawHud(ctx, g) {
  const p = g.player;
  ctx.textBaseline = 'alphabetic';
  // --- Top-left: ship's state — hull, sails, crew, guns, gold.
  panel(ctx, 12, 12, 300, 118);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`⚓ ${p.name}`, 24, 34);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = COLORS.uiDim;
  ctx.fillText(`Score ${g.score}   ·   Ships sunk ${g.sunk}`, 150, 34);
  bar(ctx, 24, 44, 180, 14, p.hull / p.hullMax, p.hull > 50 ? COLORS.ok : COLORS.danger, `HULL ${Math.ceil(p.hull)}/${p.hullMax}`);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`Sails ${'▲'.repeat(p.sailStep)}${'·'.repeat(3 - p.sailStep)}  (W/S)`, 214, 56);
  ctx.fillText(`Crew ${p.crew}  ·  Guns ${p.cannons} a side`, 24, 76);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`◈ ${p.gold} gold`, 24, 98);
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`Hold ${cargoWeight(p.cargo)}/${12} · ${p.cargo.length} lots`, 150, 98);
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '11px Georgia, serif';
  ctx.fillText('Click / Space: fire  ·  E: dock  ·  P: pause', 24, 118);

  // --- Top-right: the wind dial. The arrow is where the wind blows TO.
  panel(ctx, VIEW_W - 168, 12, 156, 118);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WIND', VIEW_W - 90, 30);
  const cx = VIEW_W - 90;
  const cy = 76;
  ctx.strokeStyle = 'rgba(242, 232, 201, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  const wa = g.wind.angle;
  ctx.strokeStyle = COLORS.gold;
  ctx.fillStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(wa) * 24, cy - Math.sin(wa) * 24);
  ctx.lineTo(cx + Math.cos(wa) * 28, cy + Math.sin(wa) * 28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(wa) * 34, cy + Math.sin(wa) * 34);
  ctx.lineTo(cx + Math.cos(wa + 2.6) * 12, cy + Math.sin(wa + 2.6) * 12);
  ctx.lineTo(cx + Math.cos(wa - 2.6) * 12, cy + Math.sin(wa - 2.6) * 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '12px Georgia, serif';
  ctx.fillText(g.wind.strength > 0.75 ? 'Fresh gale' : g.wind.strength > 0.5 ? 'Fair breeze' : 'Light airs', cx, 122);
  drawCompassRose(ctx, VIEW_W - 40, VIEW_H - 40, 24, 0);

  // --- Bottom-left: the crew and cargo panel.
  panel(ctx, 12, VIEW_H - 168, 300, 156);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CREW & CARGO', 24, VIEW_H - 146);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = COLORS.uiDim;
  ctx.fillText(`Crew ${p.crew} hands — each one loads the guns faster`, 24, VIEW_H - 126);
  ctx.fillText(`Guns ${p.cannons} a side — more guns, slower ship`, 24, VIEW_H - 108);
  let cy2 = VIEW_H - 88;
  if (p.cargo.length === 0) {
    ctx.fillStyle = COLORS.uiDim;
    ctx.fillText('Hold empty — sink ships and pick up their barrels,', 24, cy2);
    ctx.fillText('or dig the X on a treasure island.', 24, cy2 + 16);
  } else {
    const counts = {};
    for (const c of p.cargo) counts[c.id] = (counts[c.id] ?? 0) + 1;
    for (const [id, n] of Object.entries(counts)) {
      const t = CARGO_TYPES.find((c) => c.id === id);
      ctx.fillStyle = t.color;
      ctx.fillRect(24, cy2 - 10, 12, 12);
      ctx.fillStyle = COLORS.uiText;
      ctx.fillText(`${t.name} × ${n} — ${t.value * n} gold at Havenport`, 42, cy2);
      cy2 += 18;
    }
  }

  // --- Bottom-right: the chart — a minimap of the whole sea.
  const mapW = 210;
  const mapH = 150;
  const mx = VIEW_W - mapW - 12;
  const my = VIEW_H - mapH - 12;
  panel(ctx, mx, my, mapW, mapH);
  const sx = mapW / 3600;
  const sy = mapH / 2600;
  const toMap = (x, y) => [mx + x * sx, my + y * sy];
  ctx.fillStyle = 'rgba(15, 90, 125, 0.9)';
  ctx.fillRect(mx + 4, my + 4, mapW - 8, mapH - 8);
  for (const is of g.world.islands) {
    const [ix, iy] = toMap(is.x, is.y);
    ctx.fillStyle = '#d9c08a';
    ctx.beginPath(); ctx.arc(ix, iy, Math.max(3, is.r * sx), 0, Math.PI * 2); ctx.fill();
  }
  const [px, py] = toMap(g.world.port.x, g.world.port.y);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.uiText;
  ctx.font = '10px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('HAVENPORT', px + 7, py + 3);
  for (const e of g.enemies) {
    if (e.sunk) continue;
    const [ex, ey] = toMap(e.x, e.y);
    ctx.fillStyle = '#e05a4e';
    ctx.beginPath(); ctx.arc(ex, ey, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const pk of g.pickups) {
    const [kx, ky] = toMap(pk.x, pk.y);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(kx - 1.5, ky - 1.5, 3, 3);
  }
  const [ux, uy] = toMap(p.x, p.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ux, uy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ux, uy, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('CHART', mx + 8, my + 14);

  // --- Messages: the latest two lines, fading.
  ctx.textAlign = 'center';
  let my2 = VIEW_H - 190;
  for (const m of g.messages.slice(-2)) {
    ctx.globalAlpha = clamp(m.life, 0, 1);
    ctx.fillStyle = COLORS.uiText;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(m.text, VIEW_W / 2, my2);
    my2 += 20;
  }
  ctx.globalAlpha = 1;
}

// The port panel: a full-screen-ish board over the game, with clickable rows.
export function drawPortPanel(ctx, g, actions, mouse) {
  ctx.fillStyle = 'rgba(4, 16, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 420;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚓ HAVENPORT ⚓', VIEW_W / 2, y + 44);
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('The only honest harbour in these waters. Mostly.', VIEW_W / 2, y + 68);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`Your purse: ${g.player.gold} gold   ·   Hull ${Math.ceil(g.player.hull)}/${g.player.hullMax}   ·   Crew ${g.player.crew}   ·   Guns ${g.player.cannons}`, VIEW_W / 2, y + 96);
  const rows = [];
  let ry = y + 122;
  for (const a of actions) {
    const hover = mouse.x >= x + 30 && mouse.x <= x + w - 30 && mouse.y >= ry && mouse.y <= ry + 44;
    ctx.fillStyle = hover ? 'rgba(245, 197, 66, 0.22)' : 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(x + 30, ry, w - 60, 44);
    ctx.strokeStyle = a.can ? COLORS.uiLine : 'rgba(157, 184, 196, 0.35)';
    ctx.strokeRect(x + 30, ry, w - 60, 44);
    ctx.fillStyle = a.can ? COLORS.uiText : COLORS.uiDim;
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(a.label, x + 46, ry + 28);
    rows.push({ ...a, x: x + 30, y: ry, w: w - 60, h: 44 });
    ry += 54;
  }
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a row — or press E to weigh anchor', VIEW_W / 2, y + h - 16);
  return rows;
}

export function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(4, 16, 24, 0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText("DEAD MAN'S WAKE", VIEW_W / 2, 250);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A pirate game of wind, powder and plunder', VIEW_W / 2, 292);
  ctx.font = '16px Georgia, serif';
  const lines = [
    'Sail with the wind — it fills your sails or fights them.',
    'Fire your broadside at the aim: click, or press Space.',
    'Sink enemy sails, pick up their cargo, sell it at Havenport.',
    'Cargo slows you. Guns slow you. Crew loads the guns faster.',
    'W/S raise and lower sail · A/D steer · E dock at the port · P pause',
  ];
  let ly = 350;
  for (const l of lines) {
    ctx.fillText(l, VIEW_W / 2, ly);
    ly += 28;
  }
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('— Click or press Enter to set sail —', VIEW_W / 2, ly + 22);
  ctx.fillStyle = COLORS.uiDim;
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Best played with keyboard and mouse · sound on for the guns', VIEW_W / 2, ly + 52);
}

export function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(10, 8, 8, 0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e05a4e';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE GULL HAS SUNK', VIEW_W / 2, 300);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`Final score ${g.score}  ·  ${g.sunk} ships sent down  ·  ${g.player.gold} gold in the purse`, VIEW_W / 2, 348);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('— Press R to sail again —', VIEW_W / 2, 396);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 16, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BECALMED — PAUSED', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Press P to catch the wind again', VIEW_W / 2, VIEW_H / 2 + 36);
}
