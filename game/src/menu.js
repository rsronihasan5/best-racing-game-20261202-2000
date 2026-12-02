// menu.js — every screen that is not the race: title, car picker,
// circuit picker, results with the score breakdown, and the champion
// screen. All buttons are mouse-clickable and keyboard friendly.

import { CARS, CIRCUITS, LAPS } from './config.js';
import { weatherName } from './config.js';
import { fmtTime } from './rng.js';
import { roundRect } from './shop.js';

const W = 1280, H = 800;

function title(ctx, text, y) {
  ctx.fillStyle = '#f2c200';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, y);
}

function button(ctx, input, id, x, y, w, h, label, active) {
  const hover = input.hover(x, y, w, h);
  ctx.fillStyle = active ? '#f2c200' : hover ? '#ff5a45' : '#e63b2e';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = active ? '#111111' : '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  return input.button(id, x, y, w, h);
}

function bg(ctx) {
  ctx.fillStyle = '#0b1c2c';
  ctx.fillRect(0, 0, W, H);
  // Rain streaks on the title for atmosphere.
  ctx.strokeStyle = 'rgba(150,190,230,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % W, y = (i * 97) % H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 34); ctx.stroke();
  }
}

export function drawTitle(ctx, input, session) {
  bg(ctx);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BANGLADESH  •  MONSOON SEASON', W / 2, 150);
  title(ctx, 'HAOR MONSOON GP', 230);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Rain-slicked causeway circuits across the haors.', W / 2, 280);
  ctx.fillText('Three circuits. Six cars. Five rivals who show their next move.', W / 2, 312);
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Brake early for corners • ride the dry line • dodge the puddles • spend nitro on the bridge', W / 2, 352);
  if (button(ctx, input, 'title-start', W / 2 - 170, 420, 340, 62, 'CHOOSE YOUR CAR  →')) return 'carselect';
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Arrows / WASD to drive • SPACE nitro • P pause • M mute • click to choose', W / 2, 540);
  ctx.fillText('Championship: 3 circuits, points for the top 6, coins buy garage upgrades.', W / 2, 566);
  return null;
}

export function drawCarSelect(ctx, input, session) {
  bg(ctx);
  title(ctx, 'CHOOSE YOUR CAR', 100);
  ctx.fillStyle = '#bcd6e8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Every car handles differently — top speed, launch and wet grip all trade off.', W / 2, 138);
  let picked = null;
  CARS.forEach((car, i) => {
    const x = 90 + (i % 3) * 390, y = 180 + Math.floor(i / 3) * 250;
    const sel = session.carIdx === i;
    ctx.fillStyle = sel ? '#1d4a68' : '#12324a';
    roundRect(ctx, x, y, 360, 220, 14); ctx.fill();
    if (sel) { ctx.strokeStyle = '#f2c200'; ctx.lineWidth = 3; roundRect(ctx, x, y, 360, 220, 14); ctx.stroke(); }
    // Car silhouette, drawn big.
    ctx.save();
    ctx.translate(x + 180, y + 78);
    ctx.scale(2.4, 2.4);
    ctx.rotate(0);
    ctx.fillStyle = car.dark;
    ctx.beginPath(); ctx.roundRect(-car.length / 2, -car.width / 2, car.length, car.width, 6); ctx.fill();
    ctx.fillStyle = car.color;
    ctx.beginPath(); ctx.roundRect(-car.length / 2 + 2, -car.width / 2 + 2, car.length - 4, car.width - 4, 5); ctx.fill();
    ctx.fillStyle = '#101c26';
    ctx.beginPath(); ctx.roundRect(-6, -car.width / 2 + 5, 16, car.width - 10, 4); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(car.name, x + 180, y + 150);
    ctx.fillStyle = '#9fc3d8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(car.desc, x + 180, y + 176);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Top ' + car.topSpeed + '  •  Launch ' + car.accel + '  •  Grip ' + car.grip.toFixed(2), x + 180, y + 200);
    if (input.button('car-' + i, x, y, 360, 220)) picked = i;
  });
  if (picked !== null) session.carIdx = picked;
  if (button(ctx, input, 'car-next', W / 2 - 170, 700, 340, 58, 'PICK A CIRCUIT  →')) return 'circuit';
  return null;
}

export function drawCircuitSelect(ctx, input, session) {
  bg(ctx);
  title(ctx, 'PICK A CIRCUIT', 100);
  ctx.fillStyle = '#bcd6e8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Race them in order for the championship — or jump straight in.', W / 2, 138);
  let picked = null;
  CIRCUITS.forEach((c, i) => {
    const x = 90 + i * 390, y = 190;
    const sel = session.circuitIdx === i;
    ctx.fillStyle = sel ? '#1d4a68' : '#12324a';
    roundRect(ctx, x, y, 360, 330, 14); ctx.fill();
    if (sel) { ctx.strokeStyle = '#f2c200'; ctx.lineWidth = 3; roundRect(ctx, x, y, 360, 330, 14); ctx.stroke(); }
    // Mini track shape: the circuit's own centreline, shrunk.
    ctx.save();
    ctx.translate(x + 180, y + 120);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of c.points) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    const s = Math.min(300 / (maxX - minX), 160 / (maxY - minY));
    ctx.scale(s, s);
    ctx.translate(-(minX + maxX) / 2, -(minY + maxY) / 2);
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 22;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    c.points.forEach((p, j) => { j === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); });
    ctx.closePath(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.name, x + 180, y + 260);
    ctx.fillStyle = '#9fc3d8';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(c.place + '  •  ' + weatherName(c.rain), x + 180, y + 288);
    ctx.fillStyle = '#dbeafe';
    ctx.font = '15px system-ui, sans-serif';
    wrapText(ctx, c.blurb, x + 180, y + 316, 320, 20);
    if (input.button('circuit-' + i, x, y, 360, 330)) picked = i;
  });
  if (picked !== null) session.circuitIdx = picked;
  if (button(ctx, input, 'circuit-start', W / 2 - 170, 620, 340, 62, 'START THE RACE  →')) return 'race';
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Car: ' + CARS[session.carIdx].name + '  •  ' + LAPS + ' laps  •  6 cars on the grid', W / 2, 716);
  return null;
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, cx, y); y += lh; line = w; }
    else line = test;
  }
  ctx.fillText(line, cx, y);
}

// Results screen with the full score breakdown.
export function drawResults(ctx, input, session, race, award) {
  bg(ctx);
  title(ctx, award.player.place === 1 ? 'YOU WIN THE RACE!' : 'RACE COMPLETE', 96);
  const c = race.circuit;
  ctx.fillStyle = '#bcd6e8';
  ctx.font = '19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.name + '  •  ' + c.place + '  •  ' + fmtTime(race.player.finishTime), W / 2, 134);

  // Finishing order.
  ctx.fillStyle = '#12324a';
  roundRect(ctx, 140, 170, 500, 300, 14); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FINISHING ORDER', 166, 204);
  award.order.forEach((e, i) => {
    const y = 238 + i * 36;
    ctx.fillStyle = e.isPlayer ? '#f2c200' : '#ffffff';
    ctx.font = (e.isPlayer ? 'bold ' : '') + '19px system-ui, sans-serif';
    ctx.fillText((i + 1) + '.  ' + e.name, 166, y);
    ctx.fillStyle = '#9fc3d8';
    ctx.textAlign = 'right';
    ctx.fillText(i === 0 ? fmtTime(e.car.finishTime) : '+' + ((e.car.finishTime - award.order[0].car.finishTime).toFixed(1)) + 's', 614, y);
    ctx.textAlign = 'left';
  });

  // Score breakdown.
  ctx.fillStyle = '#12324a';
  roundRect(ctx, 680, 170, 460, 300, 14); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('YOUR SCORE', 706, 204);
  const rows = [
    ['Finish P' + award.player.place, '+' + award.player.points + ' pts'],
    ['Race coins', '+' + award.player.coins + ' coins'],
    ['Best lap', fmtTime(race.bestLap)],
    ['Drift score', Math.round(race.player.driftScore) + ' pts'],
    ['Nitro used', Math.round(100 - race.player.nitro) + '% of tank'],
    ['Championship total', (session.points.YOU || 0) + ' pts'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 238 + i * 36;
    ctx.fillStyle = '#dbeafe';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(k, 706, y);
    ctx.fillStyle = '#f2c200';
    ctx.textAlign = 'right';
    ctx.fillText(v, 1114, y);
    ctx.textAlign = 'left';
  });

  if (button(ctx, input, 'results-next', W / 2 - 170, 540, 340, 60, session.circuitIdx + 1 < 3 ? 'GARAGE  →' : 'CHAMPIONSHIP  →')) return 'next';
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Spend coins in the garage before the next circuit.', W / 2, 640);
  return null;
}

export function drawChampion(ctx, input, session) {
  bg(ctx);
  const standings = Object.entries(session.points).sort((a, b) => b[1] - a[1]);
  const champ = standings[0];
  const youWon = champ && champ[0] === 'YOU';
  title(ctx, youWon ? 'CHAMPION OF THE HAOR!' : 'CHAMPIONSHIP OVER', 110);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(youWon
    ? 'You took the monsoon crown — ' + champ[1] + ' points across three circuits.'
    : champ[0] + ' takes the crown with ' + champ[1] + ' points. You finished P' + (standings.findIndex(([n]) => n === 'YOU') + 1) + '.',
    W / 2, 152);
  ctx.fillStyle = '#12324a';
  roundRect(ctx, 390, 190, 500, 300, 14); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FINAL STANDINGS', 420, 226);
  standings.forEach(([name, pts], i) => {
    const y = 262 + i * 38;
    ctx.fillStyle = name === 'YOU' ? '#f2c200' : '#ffffff';
    ctx.font = (name === 'YOU' ? 'bold ' : '') + '20px system-ui, sans-serif';
    ctx.fillText((i + 1) + '.  ' + name, 420, y);
    ctx.fillStyle = '#9fc3d8';
    ctx.textAlign = 'right';
    ctx.fillText(pts + ' pts', 860, y);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#bcd6e8';
  ctx.font = '17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Races won: ' + session.wins + '  •  Coins banked: ' + session.coins, W / 2, 530);
  if (button(ctx, input, 'champ-again', W / 2 - 170, 580, 340, 60, 'RACE AGAIN  ↻')) return 'again';
  return null;
}
