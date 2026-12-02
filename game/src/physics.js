// physics.js — one car's motion: throttle, braking, steering, drift,
// off-track drag, puddles, boost pads and nitro. No rendering here.

import { clamp, angleDiff } from './rng.js';
import { nearestOnTrack, pointAt } from './tracks.js';

export function makeCar(def, x, y, angle) {
  return {
    def, x, y, angle, speed: 0, steer: 0,
    // Race progress: `along` is distance along the centreline (0..length),
    // `total` never wraps, so positions and lap counts read off it.
    along: 0, total: 0, lap: 1, lapStart: 0, lapTime: 0,
    checkpoints: [false, false, false],
    finished: false, finishTime: 0,
    nitro: 100, nitroMax: 100, boosting: false,
    drifting: false, driftTime: 0, driftScore: 0,
    offTrack: false, inPuddle: false, onBoost: false,
    spin: 0, // visual slide angle when drifting
    bestLap: Infinity, lastLap: 0,
  };
}

// Effective stats after garage upgrades (multipliers, all >= 1).
export function effectiveStats(car, mods) {
  return {
    topSpeed: car.def.topSpeed * (mods.top || 1),
    accel: car.def.accel,
    grip: car.def.grip * (mods.grip || 1),
    nitroCap: car.def.nitro * (mods.nitroCap || 1),
  };
}

// `drive` is { throttle: -1..1, steer: -1..1, nitro: bool }.
// `gripScale` is the weather grip multiplier (1 = dry, lower = wet).
// Returns nothing; mutates the car. `dt` in seconds.
export function stepCar(car, drive, dt, track, gripScale, mods, weather) {
  const st = effectiveStats(car, mods);
  const near = nearestOnTrack(track, car.x, car.y);
  car.offTrack = Math.abs(near.lat) > track.halfWidth;
  car.inPuddle = false;
  for (const p of track.puddles) {
    const dx = car.x - p.x, dy = car.y - p.y;
    if (dx * dx + dy * dy < (p.r + 14) * (p.r + 14)) { car.inPuddle = true; break; }
  }
  car.onBoost = false;
  for (const b of track.boosts) {
    const dx = car.x - b.x, dy = car.y - b.y;
    if (Math.abs(dx * Math.cos(b.angle) + dy * Math.sin(b.angle)) < 26 &&
        Math.abs(-dx * Math.sin(b.angle) + dy * Math.cos(b.angle)) < track.halfWidth) {
      car.onBoost = true; break;
    }
  }

  // Grip: wet weather hurts, the dry racing line (|lat| < 55) helps,
  // grass hurts a lot, puddles drag. Braking early for corners pays.
  let grip = st.grip * gripScale;
  if (Math.abs(near.lat) < 55) grip *= 1.08; // the dry line rewards line choice
  if (car.offTrack) grip *= 0.45;
  if (car.inPuddle) grip *= 0.55;

  const top = st.topSpeed * (car.offTrack ? 0.55 : 1) * (car.inPuddle ? 0.72 : 1);
  const wantNitro = drive.nitro && car.nitro > 1 && car.speed > 40;
  car.boosting = wantNitro;
  if (wantNitro) {
    car.nitro = Math.max(0, car.nitro - 34 * dt);
  } else if (!car.onBoost) {
    car.nitro = Math.min(car.nitroMax * st.nitroCap, car.nitro + 4.5 * dt);
  }
  if (car.onBoost) {
    car.nitro = Math.min(car.nitroMax * st.nitroCap, car.nitro + 40 * dt);
    car.speed += 260 * dt; // boost pad shove
  }

  let accel = 0;
  if (drive.throttle > 0) accel = st.accel * drive.throttle * (wantNitro ? 1.85 : 1);
  else if (drive.throttle < 0) accel = car.speed > 12 ? -260 : -70; // brake, then reverse
  // Drag grows with speed; top speed is where accel meets drag.
  const drag = 0.00042 * car.speed * Math.abs(car.speed);
  car.speed += (accel - drag * Math.sign(car.speed) - (car.inPuddle ? 60 : 0)) * dt;
  if (car.speed > top * (wantNitro ? 1.22 : 1)) car.speed = top * (wantNitro ? 1.22 : 1);
  if (car.speed < -70) car.speed = -70;

  // Steering: sharper at low speed, and a hard steer at speed drifts.
  // The authority floor stays high enough that a committed full-lock
  // steer at racing speed can still break the rear loose — that is
  // what makes drifting possible at all.
  const steerAuthority = clamp(1 - Math.abs(car.speed) / (top * 1.6), 0.55, 1);
  const targetSteer = drive.steer * steerAuthority;
  car.steer += (targetSteer - car.steer) * Math.min(1, dt * 9);
  const hardTurn = Math.abs(drive.steer) > 0.72 && Math.abs(car.speed) > 170;
  car.drifting = hardTurn && grip < 1.15;
  const turnRate = car.steer * 2.35 * grip * (car.speed >= 0 ? 1 : -1) * clamp(Math.abs(car.speed) / 130, 0, 1);
  car.angle += turnRate * dt * (car.drifting ? 1.25 : 1);
  if (car.drifting) {
    car.driftTime += dt;
    car.driftScore += dt * 10;
    car.spin += angleDiff(car.spin, car.steer * 0.35) * Math.min(1, dt * 6);
    car.speed *= (1 - 0.12 * dt); // drift scrubs a little speed — the trade-off
  } else {
    car.driftTime = 0;
    car.spin += (0 - car.spin) * Math.min(1, dt * 8);
  }

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Progress along the track, with wrap handling so `total` grows forever.
  const prev = car.along;
  let along = near.s;
  let delta = along - prev;
  const L = track.length;
  if (delta < -L / 2) delta += L;
  if (delta > L / 2) delta -= L;
  if (Math.abs(delta) > 220) delta = 0; // teleport guard (respawn jumps)
  car.along = along;
  car.total += delta;

  // Checkpoints at 25/50/75% of the lap must be passed before a lap counts.
  const frac = along / L;
  if (frac > 0.2 && frac < 0.45) car.checkpoints[0] = true;
  if (frac > 0.45 && frac < 0.7) car.checkpoints[1] = true;
  if (frac > 0.7 && frac < 0.95) car.checkpoints[2] = true;
  const lapLen = L;
  const lapsDone = Math.floor(car.total / lapLen);
  if (lapsDone >= car.lap && car.checkpoints.every(Boolean)) {
    car.lastLap = car.lapTime;
    if (car.lapTime > 0 && car.lapTime < car.bestLap) car.bestLap = car.lapTime;
    car.lap++;
    car.lapStart = car.total;
    car.lapTime = 0;
    car.checkpoints = [false, false, false];
  }
  car.lapTime += dt;
  return near;
}

// Put a car back on the centreline just behind where it went off.
export function respawn(car, track) {
  const s = Math.max(0, car.along - 60);
  const p = pointAt(track, s);
  car.x = p.x; car.y = p.y; car.angle = p.angle;
  car.speed = 0; car.total = Math.max(0, car.total - 60);
  car.along = s;
}
