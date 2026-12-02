// minimap.js — the circuit minimap: the whole track shrunk into the
// corner with a dot per car, so the player always knows where the
// field is and what shape the lap has.

import { trackBounds } from './tracks.js';

export function drawMinimap(ctx, race, x, y, w, h) {
  const b = trackBounds(race.track);
  const sx = w / (b.maxX - b.minX), sy = h / (b.maxY - b.minY);
  const s = Math.min(sx, sy);
  const ox = x + (w - (b.maxX - b.minX) * s) / 2;
  const oy = y + (h - (b.maxY - b.minY) * s) / 2;
  const px = (wx) => ox + (wx - b.minX) * s;
  const py = (wy) => oy + (wy - b.minY) * s;

  ctx.save();
  ctx.fillStyle = 'rgba(6,20,32,0.78)';
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, w + 16, h + 16, 10); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  race.track.samples.forEach((p, i) => { i === 0 ? ctx.moveTo(px(p[0]), py(p[1])) : ctx.lineTo(px(p[0]), py(p[1])); });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Start line tick.
  const s0 = race.track.samples[0];
  ctx.fillStyle = '#f2c200';
  ctx.fillRect(px(s0[0]) - 3, py(s0[1]) - 3, 6, 6);
  // Cars.
  for (const r of race.rivals) {
    ctx.fillStyle = r.def.color;
    ctx.beginPath(); ctx.arc(px(r.car.x), py(r.car.y), 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#e63b2e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px(race.player.x), py(race.player.y), 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
