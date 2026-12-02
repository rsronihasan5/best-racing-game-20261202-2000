// weather.js — monsoon weather: rain intensity, grip, and the rain
// particles the renderer draws. Rain is a race condition, not just art:
// wetter track = less grip, more puddles matter, the dry line pays.

import { makeRng, range, clamp } from './rng.js';

export function makeWeather(circuit, seed) {
  const rng = makeRng(seed);
  const drops = [];
  for (let i = 0; i < 220; i++) {
    drops.push({ x: rng(), y: rng(), len: range(rng, 10, 26), speed: range(rng, 620, 980) });
  }
  return {
    rain: circuit.rain, // 0..1
    drops,
    // Grip multiplier from rain: monsoon costs a quarter of your grip.
    gripScale: 1 - 0.28 * circuit.rain,
    splash: [],
    rng,
  };
}

export function stepWeather(w, dt, camX, camY, viewW, viewH) {
  for (const d of w.drops) {
    d.y += (d.speed * dt) / viewH;
    d.x += (d.speed * 0.22 * dt) / viewW;
    if (d.y > 1.02) { d.y = -0.02; d.x = Math.random(); }
    if (d.x > 1.02) d.x = -0.02;
  }
  // Splashes where cars hit puddles — spawned by race.js, aged here.
  for (let i = w.splash.length - 1; i >= 0; i--) {
    const s = w.splash[i];
    s.life -= dt;
    s.r += 90 * dt;
    if (s.life <= 0) w.splash.splice(i, 1);
  }
}

export function addSplash(w, x, y) {
  if (w.splash.length > 40) return;
  w.splash.push({ x, y, r: 8, life: 0.45 });
}
