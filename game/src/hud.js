// hud.js — the race interface, kept off the road: top bar for lap and
// speed, a position ribbon down the right, the live log bottom-left,
// nitro gauge, and the start-light sequence in the middle.

import { LAPS } from './config.js';
import { fmtTime, fmtGap } from './rng.js';
import { drawMinimap } from './minimap.js';
import { recentLog } from './log.js';
import { weatherName } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,20,32,0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
}

export function drawHUD(ctx, race, session, paused) {
  const W = 1280, H = 800;
  const p = race.player;
  const pos = race.positions.findIndex((e) => e.isPlayer) + 1;
  const kmh = Math.round(Math.abs(p.speed) * 0.62);

  // Top-left: lap + circuit.
  panel(ctx, 16, 14, 250, 64);
  ctx.fillStyle = '#f2c200';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP ' + Math.min(p.lap, LAPS) + '/' + LAPS, 30, 44);
  ctx.fillStyle = '#bcd6e8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(race.circuit.name + ' • ' + weatherName(race.weather.rain), 30, 66);

  // Top-centre: position.
  panel(ctx, W / 2 - 90, 14, 180, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P' + pos, W / 2, 46);
  ctx.fillStyle = '#bcd6e8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('of 6  •  ' + fmtTime(race.time), W / 2, 66);

  // Top-right: speed readout.
  panel(ctx, W - 266, 14, 250, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(kmh + ' km/h', W - 30, 46);
  ctx.fillStyle = p.boosting ? '#7dd3fc' : '#bcd6e8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(p.boosting ? 'NITRO!' : p.drifting ? 'DRIFTING +' + Math.round(p.driftScore) : p.offTrack ? 'OFF TRACK' : p.inPuddle ? 'PUDDLE!' : 'grip ' + Math.round(race.weather.gripScale * 100) + '%', W - 30, 66);

  // Bottom-right: nitro gauge + best lap.
  panel(ctx, W - 266, H - 96, 250, 80);
  ctx.fillStyle = '#bcd6e8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NITRO — hold SPACE', W - 252, H - 72);
  ctx.fillStyle = '#12324a';
  ctx.fillRect(W - 252, H - 62, 222, 14);
  ctx.fillStyle = p.boosting ? '#7dd3fc' : '#f2701d';
  ctx.fillRect(W - 252, H - 62, 222 * (p.nitro / 100), 14);
  ctx.fillStyle = '#bcd6e8';
  ctx.fillText('Best lap: ' + fmtTime(race.bestLap), W - 252, H - 28);

  // Right: position ribbon — the whole field, gaps, and who is about
  // to overtake (the closest battle gets a ▲ marker).
  panel(ctx, W - 236, 92, 220, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FIELD', W - 222, 116);
  race.positions.forEach((e, i) => {
    const y = 140 + i * 24;
    ctx.fillStyle = e.isPlayer ? '#f2c200' : e.color;
    ctx.fillRect(W - 222, y - 11, 10, 10);
    ctx.fillStyle = e.isPlayer ? '#f2c200' : '#ffffff';
    ctx.font = (e.isPlayer ? 'bold ' : '') + '15px system-ui, sans-serif';
    ctx.fillText((i + 1) + '  ' + e.name, W - 206, y);
    if (i > 0) {
      const gap = (race.positions[0].car.total - e.car.total) / 300;
      ctx.fillStyle = '#9fc3d8';
      ctx.textAlign = 'right';
      ctx.fillText(fmtGap(gap), W - 30, y);
      ctx.textAlign = 'left';
    }
  });
  if (race.battle && race.battle.gap < 120) {
    ctx.fillStyle = '#f2c200';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('▲ ' + race.battle.behind.name + ' closing on ' + race.battle.ahead.name, W - 222, 300);
  }

  // Minimap, bottom-left above the log.
  drawMinimap(ctx, race, 24, H - 250, 200, 140);

  // Live log, bottom-left.
  const entries = recentLog(race.log, 5);
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  entries.forEach((e, i) => {
    const y = H - 96 + i * 18;
    ctx.fillStyle = e.kind === 'overtake' ? '#f2c200' : e.kind === 'finish' ? '#7dd3fc' : e.kind === 'go' ? '#39d353' : '#dbeafe';
    ctx.fillText(e.text, 24, y);
  });

  // Controls hint.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Arrows / WASD drive • SPACE nitro • R respawn • P pause • M mute', W / 2, H - 12);

  // Countdown / start lights.
  if (race.countdown > 0) {
    const lights = race.countdown > 2.6 ? 1 : race.countdown > 1.6 ? 2 : race.countdown > 0.6 ? 3 : 0;
    ctx.save();
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < lights ? '#e63b2e' : '#334155';
      ctx.beginPath(); ctx.arc(W / 2 - 56 + i * 56, 190, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0b1c2c'; ctx.lineWidth = 4; ctx.stroke();
    }
    if (lights === 0) {
      ctx.fillStyle = '#39d353';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.fillText('GO!', W / 2, 300);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText('GET READY…', W / 2, 300);
    }
    ctx.restore();
  }

  if (paused) {
    ctx.fillStyle = 'rgba(4,12,20,0.66)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#bcd6e8';
    ctx.fillText('Press P to resume — R respawns your car on the track', W / 2, H / 2 + 30);
  }
}
