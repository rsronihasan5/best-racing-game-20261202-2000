// render.js — draws the world: haor water and paddies, the causeway
// track with its finish line, puddles, boost pads, cars (each with its
// own silhouette), drift smoke and rain. No game logic here.

import { CANVAS_W, CANVAS_H } from './config.js';
import { pointAt } from './tracks.js';

function drawCarShape(ctx, def, color, dark, boosting) {
  const L = def.length, W = def.width;
  ctx.save();
  // Body by silhouette: long cars get a pointed nose, wide cars a
  // broad stance, compact cars a short tail.
  ctx.fillStyle = dark;
  ctx.beginPath();
  if (def.body === 'long') {
    ctx.moveTo(-L / 2, -W / 2 + 3); ctx.lineTo(L / 2 - 12, -W / 2);
    ctx.lineTo(L / 2 + 4, 0); ctx.lineTo(L / 2 - 12, W / 2);
    ctx.lineTo(-L / 2, W / 2 - 3); ctx.closePath();
  } else if (def.body === 'wide') {
    ctx.moveTo(-L / 2 + 4, -W / 2); ctx.lineTo(L / 2 - 6, -W / 2);
    ctx.quadraticCurveTo(L / 2, 0, L / 2 - 6, W / 2);
    ctx.lineTo(-L / 2 + 4, W / 2); ctx.quadraticCurveTo(-L / 2 - 4, 0, -L / 2 + 4, -W / 2);
  } else {
    ctx.moveTo(-L / 2 + 6, -W / 2); ctx.lineTo(L / 2 - 8, -W / 2);
    ctx.lineTo(L / 2, -W / 4); ctx.lineTo(L / 2, W / 4);
    ctx.lineTo(L / 2 - 8, W / 2); ctx.lineTo(-L / 2 + 6, W / 2);
    ctx.lineTo(-L / 2, 0); ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-L / 2 + 2, -W / 2 + 2, L - 6, W - 4, 5);
  ctx.fill();
  // Cockpit + roof stripe so cars read apart even at speed.
  ctx.fillStyle = '#101c26';
  ctx.beginPath();
  ctx.roundRect(-6, -W / 2 + 5, 16, W - 10, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(L / 2 - 16, -2, 8, 4);
  // Headlights.
  ctx.fillStyle = '#fff7c0';
  ctx.fillRect(L / 2 - 2, -W / 2 + 3, 3, 5);
  ctx.fillRect(L / 2 - 2, W / 2 - 8, 3, 5);
  if (boosting) {
    // Nitro flame out the back.
    ctx.fillStyle = '#ff9d00';
    ctx.beginPath();
    ctx.moveTo(-L / 2, -6); ctx.lineTo(-L / 2 - 18 - Math.random() * 8, 0); ctx.lineTo(-L / 2, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(-L / 2, -3); ctx.lineTo(-L / 2 - 10, 0); ctx.lineTo(-L / 2, 3);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawCar(ctx, car, color, dark, opts) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle + (car.spin || 0));
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(2, 4, car.def.length / 2 + 2, car.def.width / 2 + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  drawCarShape(ctx, car.def, color, dark, car.boosting);
  ctx.restore();
  if (opts && opts.label) {
    ctx.save();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const w = ctx.measureText(opts.label).width + 12;
    ctx.fillRect(car.x - w / 2, car.y - car.def.width / 2 - 34, w, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(opts.label, car.x, car.y - car.def.width / 2 - 21);
    ctx.restore();
  }
}

// Telegraphed intent: a marker above the rival showing its next move.
export function drawIntent(ctx, rival) {
  const car = rival.car;
  const y = car.y - car.def.width / 2 - 44;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px system-ui, sans-serif';
  let arrow = '—';
  let col = '#e8f4ff';
  if (rival.intent.startsWith('OVERTAKE LEFT')) { arrow = '↖ OVERTAKE'; col = '#f2c200'; }
  else if (rival.intent.startsWith('OVERTAKE RIGHT')) { arrow = '↗ OVERTAKE'; col = '#f2c200'; }
  else if (rival.intent === 'BRAKE FOR CORNER') { arrow = '▼ BRAKE'; col = '#ff8a7a'; }
  else if (rival.intent === 'NITRO!') { arrow = '▲ NITRO'; col = '#7dd3fc'; }
  else { arrow = '→ HOLD LINE'; }
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  const w = ctx.measureText(arrow).width + 14;
  ctx.beginPath();
  ctx.roundRect(car.x - w / 2, y - 13, w, 17, 8);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.fillText(arrow, car.x, y);
  ctx.restore();
}

function drawTrack(ctx, track, camX, camY, zoom) {
  const pts = track.samples;
  // Asphalt: wide dark stroke, then edge lines, then dashed centre.
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => { i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); });
  ctx.closePath();
  ctx.strokeStyle = '#2b2f36';
  ctx.lineWidth = track.halfWidth * 2;
  ctx.stroke();
  ctx.strokeStyle = '#e8e8e8';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = '#3a3f47';
  ctx.lineWidth = track.halfWidth * 2 - 10;
  ctx.stroke();
  // Centre dashes.
  ctx.setLineDash([26, 30]);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  // Boost pads: orange chevrons across the track.
  for (const b of track.boosts) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.fillStyle = '#ff7a00';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(-14 + k * 0, -70 + k * 0);
      ctx.moveTo(-14, -70); ctx.lineTo(2, -70); ctx.lineTo(14, -58); ctx.lineTo(2, -58); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-14, 70); ctx.lineTo(2, 70); ctx.lineTo(14, 58); ctx.lineTo(2, 58); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  // Puddles: glossy standing water.
  for (const p of track.puddles) {
    ctx.fillStyle = 'rgba(90,160,220,0.75)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x - p.r * 0.25, p.y - p.r * 0.2, p.r * 0.4, p.r * 0.18, 0.3, 0, Math.PI * 2); ctx.fill();
  }
  // Start / finish line: checkers across the track at s = 0.
  const s0 = pointAt(track, 0);
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(s0.angle + Math.PI / 2);
  const half = track.halfWidth;
  const cell = 14;
  for (let x = -half; x < half; x += cell) {
    for (let y = -10; y < 10; y += cell) {
      const on = ((x / cell + y / cell) % 2 + 2) % 2 === 0;
      ctx.fillStyle = on ? '#111111' : '#ffffff';
      ctx.fillRect(x, y, cell, cell);
    }
  }
  ctx.restore();
}

function drawBackground(ctx, camX, camY, zoom, circuit) {
  // Haor: open water with paddy-field patches, drawn as a big tiled
  // pattern in world space so the camera can roam anywhere.
  const W = CANVAS_W / zoom, H = CANVAS_H / zoom;
  const x0 = camX - W / 2 - 200, y0 = camY - H / 2 - 200;
  ctx.fillStyle = '#2f7d6b'; // haor water green
  ctx.fillRect(x0, y0, W + 400, H + 400);
  // Paddy patches.
  ctx.fillStyle = '#3d9b57';
  const cell = 420;
  for (let gx = Math.floor(x0 / cell); gx * cell < x0 + W + 400; gx++) {
    for (let gy = Math.floor(y0 / cell); gy * cell < y0 + H + 400; gy++) {
      if ((gx * 7 + gy * 13) % 5 === 0) {
        ctx.fillRect(gx * cell + 40, gy * cell + 60, 300, 260);
      }
      if ((gx * 3 + gy * 11) % 7 === 0) {
        ctx.fillStyle = '#57b06a';
        ctx.fillRect(gx * cell + 90, gy * cell + 120, 180, 140);
        ctx.fillStyle = '#3d9b57';
      }
    }
  }
  // Water shimmer lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const wx = x0 + ((i * 317) % (W + 400));
    const wy = y0 + ((i * 191) % (H + 400));
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 70, wy + 4); ctx.stroke();
  }
}

export function renderRace(ctx, race, session) {
  const zoom = 0.85;
  const cam = race.camera;
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(CANVAS_W / 2 / zoom - cam.x, CANVAS_H / 2 / zoom - cam.y);
  drawBackground(ctx, cam.x, cam.y, zoom, race.circuit);
  drawTrack(ctx, race.track, cam.x, cam.y, zoom);
  // Drift smoke under the cars.
  for (const pt of race.particles) {
    ctx.fillStyle = 'rgba(230,230,230,0.55)';
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  // Splashes.
  for (const s of race.weather.splash) {
    ctx.strokeStyle = 'rgba(180,220,255,' + (s.life * 1.6).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
  }
  // Rivals first, player on top.
  for (const r of race.rivals) {
    drawCar(ctx, r.car, r.def.color, '#101c26', { label: r.def.name });
    drawIntent(ctx, r);
  }
  drawCar(ctx, race.player, '#e63b2e', '#8f1d12', { label: 'YOU' });
  ctx.restore();

  // Rain streaks over everything (screen space).
  if (race.weather.rain > 0.05) {
    ctx.save();
    ctx.strokeStyle = 'rgba(200,220,255,' + (0.22 * race.weather.rain + 0.06).toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    for (const d of race.weather.drops) {
      const x = d.x * CANVAS_W, y = d.y * CANVAS_H;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x - 6, y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Speed lines at the screen edges when the player is flat out.
  const sp = Math.abs(race.player.speed);
  if (sp > 280) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,' + ((sp - 280) / 400).toFixed(2) + ')';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const y = (i * 83 + race.time * 900) % CANVAS_H;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(46, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CANVAS_W, y); ctx.lineTo(CANVAS_W - 46, y); ctx.stroke();
    }
    ctx.restore();
  }
}
