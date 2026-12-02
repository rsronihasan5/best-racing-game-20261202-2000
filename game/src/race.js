// race.js — the race itself: building a race, stepping it, positions,
// finishes, championship points and coins. Rendering lives elsewhere.

import { CARS, RIVALS, CIRCUITS, LAPS, POINTS_TABLE, COIN_BASE, COIN_PER_PLACE } from './config.js';
import { buildTrack, pointAt } from './tracks.js';
import { makeCar, stepCar, respawn } from './physics.js';
import { makeRival, stepRival, battlePair } from './ai.js';
import { makeWeather, stepWeather, addSplash } from './weather.js';
import { makeLog, logEvent } from './log.js';
import { clamp, fmtTime } from './rng.js';

export function createSession() {
  return {
    screen: 'title',
    carIdx: 0,
    circuitIdx: 0,
    coins: 0,
    points: {}, // driver name -> championship points
    wins: 0,
    upgrades: { nitro: 0, tyres: 0, engine: 0 },
    raceHistory: [],
    muted: false,
    race: null,
  };
}

export function modsOf(session) {
  return {
    nitroCap: 1 + 0.35 * session.upgrades.nitro,
    grip: 1 + 0.1 * session.upgrades.tyres,
    top: 1 + 0.06 * session.upgrades.engine,
  };
}

export function buildRace(session, circuitIdx) {
  const circuit = CIRCUITS[circuitIdx];
  const seed = 20261202 + circuitIdx * 7919;
  const track = buildTrack(circuit, seed);
  const weather = makeWeather(circuit, seed + 13);
  const start = pointAt(track, 0);
  const lanes = [0, -52, 52, -26, 26, -78];
  const mk = (def, s, lane) => {
    const nx = Math.cos(start.angle + Math.PI / 2), ny = Math.sin(start.angle + Math.PI / 2);
    const p = pointAt(track, s);
    const car = makeCar(def, p.x + nx * lane, p.y + ny * lane, p.angle);
    car.along = s; car.total = s;
    return car;
  };
  const player = mk(CARS[session.carIdx], -40 * 3, lanes[3]);
  const rivalSlots = [0, 1, 2, 4, 5]; // player holds slot 3
  const rivals = RIVALS.map((r, i) => {
    const slot = rivalSlots[i];
    return makeRival(r, CARS[r.car], track, -40 * slot, lanes[slot]);
  });
  const race = {
    circuit, circuitIdx, track, weather,
    player, rivals, log: makeLog(),
    time: 0, countdown: 3.6, started: false,
    particles: [], // drift smoke + spray
    positions: [],
    finishOrder: [],
    finished: false,
    bestLap: Infinity,
    raceOver: false,
    overTimer: 0,
    lastPos: 4,
    battle: null,
    camera: { x: player.x, y: player.y },
  };
  // Positions exist from the grid, so the HUD never shows P0 / an empty field.
  race.positions = racePositions(race);
  return race;
}

// Positions sorted by total progress (finished cars first, by finish time).
export function racePositions(race) {
  const all = [
    { name: 'YOU', color: '#ffffff', car: race.player, isPlayer: true },
    ...race.rivals.map((r) => ({ name: r.def.name, color: r.def.color, car: r.car, isPlayer: false, rival: r })),
  ];
  all.sort((a, b) => {
    if (a.car.finished && b.car.finished) return a.car.finishTime - b.car.finishTime;
    if (a.car.finished) return -1;
    if (b.car.finished) return 1;
    return b.car.total - a.car.total;
  });
  return all;
}

export function stepRace(race, session, dt, drive, audio) {
  const track = race.track;
  if (race.countdown > 0) {
    race.countdown -= dt;
    race.positions = racePositions(race); // grid order during the lights
    const prev = Math.ceil(race.countdown + dt);
    const now = Math.ceil(race.countdown);
    if (now !== prev && race.countdown > 0.6 && audio) audio.beep(440, 0.12);
    if (race.countdown <= 0) {
      race.started = true;
      logEvent(race.log, 'GREEN LIGHT — GO!', 'go');
      if (audio) audio.beep(880, 0.35);
    }
    return;
  }
  race.time += dt;
  const mods = modsOf(session);
  const grip = race.weather.gripScale;

  // Player.
  const p = race.player;
  if (!p.finished) {
    stepCar(p, drive, dt, track, grip, mods, race.weather);
    if (p.inPuddle && Math.abs(p.speed) > 60) addSplash(race.weather, p.x, p.y);
    if (p.drifting) spawnSmoke(race, p);
    if (p.lap > LAPS) {
      p.finished = true; p.finishTime = race.time;
      race.finishOrder.push('YOU');
      logEvent(race.log, 'YOU finished! ' + fmtTime(race.time), 'finish');
      if (audio) audio.cheer();
    }
  }

  // Rivals.
  for (const r of race.rivals) {
    if (r.car.finished) continue;
    stepRival(r, dt, track, p.total, grip, race.time);
    if (r.car.inPuddle && Math.abs(r.car.speed) > 60) addSplash(race.weather, r.car.x, r.car.y);
    if (r.car.drifting) spawnSmoke(race, r.car);
    if (r.car.lap > LAPS) {
      r.car.finished = true; r.car.finishTime = race.time;
      race.finishOrder.push(r.def.name);
      logEvent(race.log, r.def.name + ' finished ' + fmtTime(race.time), 'finish');
    }
  }

  // Lap events for the player.
  if (p.lastLap > 0 && p.lapTime < dt * 2 && p.lap <= LAPS) {
    logEvent(race.log, 'Lap ' + (p.lap - 1) + ' done — ' + fmtTime(p.lastLap), 'lap');
    if (p.lastLap < race.bestLap) race.bestLap = p.lastLap;
  }

  // Position changes worth announcing.
  race.positions = racePositions(race);
  const pos = race.positions.findIndex((e) => e.isPlayer) + 1;
  if (pos !== race.lastPos) {
    if (pos < race.lastPos) logEvent(race.log, 'P' + pos + ' — you passed ' + race.positions[pos].name + '!', 'overtake');
    else logEvent(race.log, 'P' + pos + ' — ' + race.positions[pos - 2].name + ' got past you', 'info');
    race.lastPos = pos;
  }
  race.battle = battlePair(race.positions);

  // Particles age.
  for (let i = race.particles.length - 1; i >= 0; i--) {
    const pt = race.particles[i];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.r += 26 * dt;
    if (pt.life <= 0) race.particles.splice(i, 1);
  }
  stepWeather(race.weather, dt);

  // Camera follows the player, eased.
  race.camera.x += (p.x - race.camera.x) * Math.min(1, dt * 5);
  race.camera.y += (p.y - race.camera.y) * Math.min(1, dt * 5);

  // Race ends when the player finishes and the field is in (or 12s pass).
  if (p.finished && !race.raceOver) {
    race.overTimer += dt;
    const allIn = race.rivals.every((r) => r.car.finished);
    if (allIn || race.overTimer > 12) {
      race.raceOver = true;
      for (const r of race.rivals) if (!r.car.finished) { r.car.finished = true; r.car.finishTime = race.time + 30; }
    }
  }
  if (audio) audio.engine(Math.abs(p.speed), 365, p.drifting, p.boosting);
}

function spawnSmoke(race, car) {
  if (race.particles.length > 160) return;
  const back = car.angle + Math.PI;
  race.particles.push({
    x: car.x + Math.cos(back) * 22 + (Math.random() - 0.5) * 10,
    y: car.y + Math.sin(back) * 22 + (Math.random() - 0.5) * 10,
    vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30,
    r: 7, life: 0.7, kind: 'smoke',
  });
}

// Points and coins for a finished race; returns the breakdown.
export function awardRace(session, race) {
  const order = racePositions(race);
  const breakdown = [];
  order.forEach((entry, i) => {
    const pts = POINTS_TABLE[i] ?? 0;
    session.points[entry.name] = (session.points[entry.name] || 0) + pts;
    if (entry.isPlayer) {
      const coins = COIN_BASE + (COIN_PER_PLACE[i] ?? 0);
      session.coins += coins;
      breakdown.push({ place: i + 1, points: pts, coins });
      if (i === 0) session.wins++;
    }
  });
  session.raceHistory.push({
    circuit: race.circuit.name,
    place: breakdown[0].place,
    points: breakdown[0].points,
    coins: breakdown[0].coins,
    bestLap: race.bestLap,
    time: race.player.finishTime,
  });
  return { order, player: breakdown[0] };
}

export function respawnPlayer(race) {
  respawn(race.player, race.track);
}
