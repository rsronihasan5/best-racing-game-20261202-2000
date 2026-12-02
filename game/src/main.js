// main.js — boots Haor Monsoon GP, runs the frame loop, and moves
// between screens: title → car → circuit → race → results → garage →
// champion. Screenshot mode (?shot=...) is set up by shots.js.

import { CANVAS_W, CANVAS_H, CIRCUITS } from './config.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { createSession, buildRace, stepRace, awardRace, respawnPlayer } from './race.js';
import { renderRace } from './render.js';
import { drawHUD } from './hud.js';
import { drawTitle, drawCarSelect, drawCircuitSelect, drawResults, drawChampion } from './menu.js';
import { drawGarage, buyUpgrade } from './shop.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();
const session = createSession();
let paused = false;
let award = null;
let frozen = false; // screenshot mode: render a frozen moment

function startRace() {
  session.race = buildRace(session, session.circuitIdx);
  session.screen = 'race';
  award = null;
  paused = false;
}

// First user gesture unlocks audio (browsers require it).
window.addEventListener('pointerdown', () => audio.ensure(), { once: false });
window.addEventListener('keydown', () => audio.ensure(), { once: false });

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  if (input.muteToggle) {
    session.muted = audio.toggleMute();
  }

  switch (session.screen) {
    case 'title': {
      const next = drawTitle(ctx, input, session);
      if (next) session.screen = next;
      break;
    }
    case 'carselect': {
      const next = drawCarSelect(ctx, input, session);
      if (next) session.screen = next;
      break;
    }
    case 'circuit': {
      const next = drawCircuitSelect(ctx, input, session);
      if (next === 'race') startRace();
      break;
    }
    case 'race': {
      const race = session.race;
      if (input.pauseToggle) paused = !paused;
      if (input.respawnKey && race.started && !race.player.finished) respawnPlayer(race);
      if (!paused && !frozen) stepRace(race, session, dt, input.drive(), audio);
      renderRace(ctx, race, session);
      drawHUD(ctx, race, session, paused);
      if (race.raceOver && !award) {
        award = awardRace(session, race);
        session.screen = 'results';
      }
      break;
    }
    case 'results': {
      const next = drawResults(ctx, input, session, session.race, award);
      if (next === 'next') {
        session.screen = session.circuitIdx + 1 < CIRCUITS.length ? 'garage' : 'champion';
      }
      break;
    }
    case 'garage': {
      const res = drawGarage(ctx, session, input);
      if (res && res.bought) buyUpgrade(session, res.bought);
      if (res && res.next) {
        session.circuitIdx++;
        startRace();
      }
      break;
    }
    case 'champion': {
      const next = drawChampion(ctx, input, session);
      if (next === 'again') {
        const keepCar = session.carIdx;
        Object.assign(session, createSession());
        session.carIdx = keepCar;
        session.screen = 'carselect';
      }
      break;
    }
  }
  input.endFrame();
}

// Screenshot mode: ?shot=cover|start|drift|results — sets up a real,
// deterministic moment of the game for the maker's screenshots.
// Debug hook for play-testing (read-only state inspection).
window.__game = { session, get race() { return session.race; } };

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  window.__shot = shot;
  setupShot(session, shot, startRace, (a) => { award = a; }, () => { frozen = true; });
}
requestAnimationFrame(frame);
