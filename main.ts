// main.ts — hands Haor Monsoon GP in: copies game/ and screenshots/
// into the output directory and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22, stdlib only.
//
// Deterministic: the same repo writes the same bytes every run — no
// timestamps, no randomness. The output directory itself is never
// deleted; only its contents are cleared before copying.
import { mkdirSync, readdirSync, rmSync, cpSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

mkdirSync(outDir, { recursive: true });

// Clear only the contents of the output directory, never the dir itself.
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
if (existsSync(shotsDir)) cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('Haor Monsoon GP handed in: game/ + screenshots/ + dossier.json written to ' + outDir);
