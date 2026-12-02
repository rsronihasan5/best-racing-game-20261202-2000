// log.js — the live race log: a short scrolling feed of what just
// happened (overtakes, best laps, puddle hits, nitro runs). The HUD
// draws the last five entries; race.js writes them.

export function makeLog() {
  return { entries: [] };
}

export function logEvent(log, text, kind) {
  log.entries.push({ text, kind: kind || 'info', t: performance.now() });
  if (log.entries.length > 24) log.entries.shift();
}

export function recentLog(log, n) {
  return log.entries.slice(-n);
}
