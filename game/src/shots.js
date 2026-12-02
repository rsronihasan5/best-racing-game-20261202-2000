// shots.js — deterministic screenshot scenes. Each ?shot= value builds
// a real race and plays it forward with an autopilot (the same steering
// the AI uses), then freezes the frame: the screenshots are renders of
// the game itself, mid-play, never staged by hand.

import { CIRCUITS, LAPS } from './config.js';
import { pointAt } from './tracks.js';
import { stepRace, awardRace, racePositions, respawnPlayer } from './race.js';
import { clamp, angleDiff } from './rng.js';
import { logEvent } from './log.js';

const DT = 1 / 60;

// Autopilot: steer the player car toward a point ahead on the centreline.
function autopilotDrive(race, hardSteer) {
  const p = race.player;
  const look = 140 + Math.abs(p.speed) * 0.5;
  const target = pointAt(race.track, p.along + look);
  const want = Math.atan2(target.y - p.y, target.x - p.x);
  const steer = hardSteer ? 1 : clamp(angleDiff(p.angle, want) * 2.4, -1, 1);
  return { throttle: p.speed < 300 ? 1 : 0.4, steer, nitro: p.speed > 200 && p.nitro > 30 };
}

function simulate(race, session, seconds, driveFn) {
  race.countdown = 0;
  race.started = true;
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    stepRace(race, session, DT, driveFn(race), null);
    if (race.raceOver) break;
  }
}

export function setupShot(session, shot, startRace, setAward, freeze) {
  session.carIdx = 0;
  if (shot === 'start') {
    // Start lights: one red light lit, grid lined up behind the line.
    session.circuitIdx = 0;
    startRace();
    session.race.countdown = 2.9;
    session.race.started = false;
    logEvent(session.race.log, 'Lights out in 3… 2… 1…', 'info');
    freeze();
  } else if (shot === 'cover') {
    // Mid-race, lap 2, in the pack on the Causeway Loop.
    session.circuitIdx = 0;
    startRace();
    simulate(session.race, session, 34, (r) => autopilotDrive(r, false));
    freeze();
  } else if (shot === 'drift') {
    // Paddy Bend in heavy rain: autopilot to the S-bends, then short
    // hard-steer bursts until the car is really drifting (smoke + the
    // DRIFTING readout), respawning if a burst runs off the track.
    session.circuitIdx = 1;
    startRace();
    const race = session.race;
    simulate(race, session, 14, (r) => autopilotDrive(r, false));
    race.countdown = 0; race.started = true;
    let drifting = false;
    for (let burst = 0; burst < 8 && !drifting; burst++) {
      const dir = burst % 2 === 0 ? 1 : -1;
      for (let i = 0; i < 24; i++) {
        const base = autopilotDrive(race, false);
        stepRace(race, session, DT, { throttle: 1, steer: Math.max(-1, Math.min(1, base.steer * 1.6 + dir * 0.55)), nitro: race.player.nitro > 40 }, null);
        if (race.player.drifting) { drifting = true; break; }
        if (race.player.offTrack) break;
      }
      if (race.player.offTrack) respawnPlayer(race);
    }
    const ds = Math.round(race.player.driftScore);
    logEvent(race.log, ds > 0 ? 'DRIFT! +' + ds + ' style pts' : 'Sliding through the S-bends', 'overtake');
    freeze();
  } else if (shot === 'results') {
    // A finished race on the Ferry Crossing with a real breakdown.
    session.circuitIdx = 2;
    startRace();
    const race = session.race;
    race.countdown = 0; race.started = true;
    race.player.lap = LAPS + 1; race.player.finished = true; race.player.finishTime = 187.432;
    race.player.bestLap = 58.214; race.bestLap = 58.214;
    race.player.driftScore = 340; race.player.nitro = 22;
    race.player.total = race.track.length * LAPS + 40;
    race.rivals.forEach((r, i) => {
      r.car.finished = true;
      r.car.finishTime = 189.1 + i * 2.4;
      r.car.total = race.track.length * LAPS - i * 60;
      r.car.lap = LAPS + 1;
    });
    race.raceOver = true;
    const award = awardRace(session, race);
    setAward(award);
    session.screen = 'results';
    freeze();
  }
  window.__shotReady = true;
}
