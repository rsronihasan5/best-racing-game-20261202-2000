// shop.js — the garage: spend race coins on nitro, tyres and engine.
// Upgrades persist for the session and show up in the car's handling
// (see physics.js effectiveStats). Pure logic + garage screen drawing.

import { UPGRADES, CARS } from './config.js';

export function upgradeLevel(session, id) {
  return session.upgrades[id] || 0;
}

export function upgradeCost(id, level) {
  const u = UPGRADES.find((x) => x.id === id);
  return level >= 3 ? null : u.costs[level];
}

export function canBuy(session, id) {
  const lvl = upgradeLevel(session, id);
  const cost = upgradeCost(id, lvl);
  return cost !== null && session.coins >= cost;
}

export function buyUpgrade(session, id) {
  if (!canBuy(session, id)) return false;
  const lvl = upgradeLevel(session, id);
  session.coins -= upgradeCost(id, lvl);
  session.upgrades[id] = lvl + 1;
  return true;
}

// Draw the garage screen. Returns the id of an upgrade bought this frame.
export function drawGarage(ctx, session, input) {
  const W = 1280, H = 800;
  ctx.fillStyle = '#0b1c2c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f2c200';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GARAGE', W / 2, 86);
  ctx.fillStyle = '#bcd6e8';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Spend your race coins — upgrades stay for the whole championship', W / 2, 122);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('COINS: ' + session.coins, W / 2, 164);

  const car = CARS[session.carIdx];
  ctx.fillStyle = '#12324a';
  roundRect(ctx, 90, 196, 300, 380, 14); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(car.name, 116, 232);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#9fc3d8';
  ctx.fillText(car.desc, 116, 258);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui, sans-serif';
  const mods = {
    'Top speed': Math.round(car.topSpeed * (1 + 0.06 * session.upgrades.engine)),
    'Grip': (car.grip * (1 + 0.1 * session.upgrades.tyres)).toFixed(2),
    'Nitro cap': Math.round(100 * car.nitro * (1 + 0.35 * session.upgrades.nitro)),
  };
  let y = 300;
  for (const [k, v] of Object.entries(mods)) {
    ctx.fillText(k + ': ' + v, 116, y); y += 30;
  }
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Championship points so far:', 116, 430);
  y = 458;
  const entries = Object.entries(session.points).sort((a, b) => b[1] - a[1]);
  for (const [name, pts] of entries.slice(0, 6)) {
    ctx.fillStyle = name === 'YOU' ? '#f2c200' : '#ffffff';
    ctx.fillText(name + ' — ' + pts + ' pts', 116, y); y += 24;
  }

  let bought = null;
  UPGRADES.forEach((u, i) => {
    const x = 430, yy = 196 + i * 132, w = 760, h = 112;
    ctx.fillStyle = '#12324a';
    roundRect(ctx, x, yy, w, h, 12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(u.name, x + 22, yy + 34);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#9fc3d8';
    ctx.fillText(u.desc, x + 22, yy + 60);
    const lvl = upgradeLevel(session, u.id);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < lvl ? '#f2c200' : '#2a4a63';
      ctx.fillRect(x + 22 + p * 34, yy + 76, 26, 12);
    }
    const cost = upgradeCost(u.id, lvl);
    const bx = x + w - 190, by = yy + 30, bw = 168, bh = 52;
    const afford = cost !== null && session.coins >= cost;
    ctx.fillStyle = cost === null ? '#334155' : afford ? '#e63b2e' : '#5b7286';
    roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cost === null ? 'MAXED' : 'BUY — ' + cost + ' coins', bx + bw / 2, by + 33);
    if (cost !== null && input.button('buy-' + u.id, bx, by, bw, bh)) bought = u.id;
  });

  // Continue button.
  const cx = W / 2 - 150, cy = 620, cw = 300, ch = 58;
  ctx.fillStyle = '#e63b2e';
  roundRect(ctx, cx, cy, cw, ch, 12); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const next = session.circuitIdx + 1 < 3 ? 'NEXT RACE' : 'SEE CHAMPION';
  ctx.fillText(next + '  →', cx + cw / 2, cy + 38);
  if (input.button('garage-next', cx, cy, cw, ch)) return { next: true, bought };
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Click a BUY button to upgrade, or continue to the next circuit.', W / 2, 710);
  return { next: false, bought };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
