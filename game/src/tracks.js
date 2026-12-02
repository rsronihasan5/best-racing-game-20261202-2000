// tracks.js — builds a drivable circuit from hand-placed control points.
// Samples a Catmull-Rom spline into a dense centreline, then precomputes
// cumulative length, curvature and the puddle / boost-pad placements so
// the race loop can ask cheap questions every frame.

import { makeRng, range, clamp } from './rng.js';
import { TRACK_HALF_WIDTH } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack(circuit, seed) {
  const pts = circuit.points;
  const n = pts.length;
  const samples = [];
  const PER_SEG = 36;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let k = 0; k < PER_SEG; k++) samples.push(catmullRom(p0, p1, p2, p3, k / PER_SEG));
  }
  // Cumulative length and per-sample direction.
  const cum = [0];
  for (let i = 1; i <= samples.length; i++) {
    const a = samples[i - 1], b = samples[i % samples.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[samples.length];
  const angle = samples.map((p, i) => {
    const q = samples[(i + 1) % samples.length];
    return Math.atan2(q[1] - p[1], q[0] - p[0]);
  });
  // Curvature: how sharply the centreline turns, sampled a little ahead.
  const curve = samples.map((_, i) => {
    const a0 = angle[i];
    const a1 = angle[(i + 12) % samples.length];
    let d = a1 - a0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  });

  const track = { circuit, samples, cum, length, angle, curve, puddles: [], boosts: [], halfWidth: TRACK_HALF_WIDTH };

  const rng = makeRng(seed);
  // Puddles sit on the track, mostly off the dry racing line so the
  // player can dodge them — standing water slows any car that hits it.
  const puddles = [];
  for (let i = 0; i < circuit.puddles; i++) {
    const s = range(rng, 0.03, 0.98) * length;
    const p = pointAt(track, s);
    const lat = range(rng, -1, 1) * (TRACK_HALF_WIDTH - 34);
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    puddles.push({ x: p.x + nx * lat, y: p.y + ny * lat, r: range(rng, 26, 44) });
  }
  // Boost pads: chevron strips across the track on straights.
  const boosts = [];
  for (let i = 0; i < circuit.boosts; i++) {
    const s = (0.12 + (i + 0.5) * (0.76 / circuit.boosts)) * length;
    const p = pointAt(track, s);
    boosts.push({ x: p.x, y: p.y, angle: p.angle, s });
  }
  track.puddles = puddles;
  track.boosts = boosts;
  return track;
}

export function pointAt(track, s) {
  const len = track.length;
  s = ((s % len) + len) % len;
  const cum = track.cum;
  let lo = 0, hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid; else hi = mid;
  }
  const i = lo % track.samples.length;
  const segLen = cum[i + 1] - cum[i] || 1;
  const t = (s - cum[i]) / segLen;
  const a = track.samples[i], b = track.samples[(i + 1) % track.samples.length];
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, angle: track.angle[i], index: i };
}

// Nearest centreline sample to (x, y): returns along-track distance,
// lateral offset (+ = left of travel), and the nearest point.
export function nearestOnTrack(track, x, y) {
  let best = -1, bestD2 = Infinity;
  const s = track.samples;
  for (let i = 0; i < s.length; i++) {
    const dx = s[i][0] - x, dy = s[i][1] - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) { bestD2 = d2; best = i; }
  }
  const p = s[best];
  const a = track.angle[best];
  const nx = Math.cos(a + Math.PI / 2), ny = Math.sin(a + Math.PI / 2);
  const lat = (x - p[0]) * nx + (y - p[1]) * ny;
  return { s: track.cum[best], index: best, lat, dist: Math.sqrt(bestD2), x: p[0], y: p[1], angle: a };
}

// Curvature a little ahead of along-distance s: positive = left turn.
export function curveAhead(track, s, ahead) {
  const p = pointAt(track, s + ahead);
  return track.curve[p.index];
}

export function trackBounds(track) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of track.samples) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  }
  return { minX: minX - 260, minY: minY - 260, maxX: maxX + 260, maxY: maxY + 260 };
}
