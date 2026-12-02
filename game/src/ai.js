// ai.js — the five rivals. Each follows the centreline with its own
// lane, brakes for corners it can see coming, and telegraphs its next
// move: a marker above the car and a plain-language intent the HUD and
// the render layer show, so the player can read the field like a race.

import { clamp, angleDiff } from './rng.js';
import { pointAt, curveAhead, nearestOnTrack } from './tracks.js';
import { stepCar } from './physics.js';

export function makeRival(rivalDef, carDef, track, startS, lane) {
  const p = pointAt(track, startS);
  const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
  const car = {
    def: carDef, x: p.x + nx * lane, y: p.y + ny * lane, angle: p.angle,
    speed: 0, steer: 0, along: startS, total: startS, lap: 1, lapStart: 0,
    lapTime: 0, checkpoints: [false, false, false], finished: false, finishTime: 0,
    nitro: 100, nitroMax: 100, boosting: false, drifting: false, driftTime: 0,
    driftScore: 0, offTrack: false, inPuddle: false, onBoost: false, spin: 0,
    bestLap: Infinity, lastLap: 0,
  };
  return {
    def: rivalDef, car, lane, baseLane: lane,
    intent: 'HOLD LINE', intentTimer: 0,
    targetLane: lane, laneTimer: 0,
    // Rubber-band state: how far ahead/behind the player, in metres.
    gapToPlayer: 0,
  };
}

// One AI tick. `playerTotal` is the player's total progress; the field
// rubber-bands around it so the race stays close for all three laps.
export function stepRival(rival, dt, track, playerTotal, gripScale, raceTime) {
  const car = rival.car;
  const near = nearestOnTrack(track, car.x, car.y);
  rival.gapToPlayer = playerTotal - car.total;

  // Look ahead: how sharp is the corner coming up?
  const look = 150 + Math.abs(car.speed) * 0.55;
  const curve = curveAhead(track, car.along, look);
  const cornerSharp = Math.abs(curve);
  // The track always curves (it is a loop), so the penalty must be
  // gentle: near top speed on the sweeps, only the sharpest bends
  // cost real pace. Over-braking here is what strung the field out.
  const cornerSpeed = clamp(360 - cornerSharp * 260, 220, 360);

  // Rubber-banding: behind the player the rival finds pace, ahead it
  // eases off — the field never strings out by more than a few seconds.
  const band = clamp(rival.gapToPlayer / 1400, -0.09, 0.13);
  let targetSpeed = cornerSpeed * rival.def.skill * (1 + band);

  // Puddle avoidance: steer around standing water when there is room.
  let lane = rival.targetLane;
  for (const p of track.puddles) {
    const dx = p.x - car.x, dy = p.y - car.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 200 && dist > 40) {
      const ahead = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
      if (ahead > 0) {
        const side = -dx * Math.sin(car.angle) + dy * Math.cos(car.angle);
        lane = side > 0 ? -55 : 55;
      }
    }
  }

  // Telegraphed intent: pick a visible next move every couple of seconds.
  rival.intentTimer -= dt;
  rival.laneTimer -= dt;
  if (rival.intentTimer <= 0) {
    rival.intentTimer = 1.6; // deterministic cadence
    const ahead = rival.gapToPlayer < -60; // rival is ahead of player
    const behind = rival.gapToPlayer > 60;
    if (cornerSharp > 0.55) {
      rival.intent = 'BRAKE FOR CORNER';
      targetSpeed *= 0.82;
    } else if (behind && rival.def.aggression > 0.6 && Math.abs(car.speed) > 200) {
      rival.intent = 'OVERTAKE ' + (lane >= 0 ? 'LEFT' : 'RIGHT');
      rival.targetLane = lane >= 0 ? -60 : 60;
      rival.laneTimer = 2.2;
    } else if (ahead && raceTime > 20 && car.nitro > 60) {
      rival.intent = 'NITRO!';
    } else if (rival.laneTimer <= 0) {
      rival.intent = 'HOLD LINE';
      rival.targetLane = rival.baseLane;
    }
  }
  if (rival.laneTimer <= 0 && rival.intent.startsWith('OVERTAKE')) {
    rival.intent = 'HOLD LINE';
    rival.targetLane = rival.baseLane;
  }
  if (rival.intent === 'NITRO!') targetSpeed *= 1.18;

  // Steer toward a point ahead on the centreline, offset by the lane.
  const target = pointAt(track, car.along + look);
  const nx = Math.cos(target.angle + Math.PI / 2), ny = Math.sin(target.angle + Math.PI / 2);
  const tx = target.x + nx * lane, ty = target.y + ny * lane;
  const wantAngle = Math.atan2(ty - car.y, tx - car.x);
  const steer = clamp(angleDiff(car.angle, wantAngle) * 2.2, -1, 1);
  const throttle = car.speed < targetSpeed ? 1 : (car.speed > targetSpeed + 25 ? -0.7 : 0);
  const nitro = rival.intent === 'NITRO!' && car.nitro > 20;

  stepCar(car, { throttle, steer, nitro }, dt, track, gripScale, { top: 1, grip: 1, nitroCap: 1 }, null);
  return near;
}

// Who is about to overtake whom: the ribbon shows the closest battle.
export function battlePair(racers) {
  const sorted = [...racers].sort((a, b) => b.car.total - a.car.total);
  let best = null, bestGap = Infinity;
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = sorted[i].car.total - sorted[i + 1].car.total;
    if (gap < bestGap) { bestGap = gap; best = { ahead: sorted[i], behind: sorted[i + 1], gap }; }
  }
  return best;
}
