// Feather Fury — a turkey escape arena for make.fun's turkey-run-game-01.
// Node 22, standard library only. This program hands the game in: it copies
// game/ and screenshots/ from beside this file into /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
// The game itself is a top-down arena survival: a turkey dodges the farmer's
// net, the farm dog's charges, blasts of oven steam and knives thrown from
// the cookhouse, grabbing feed sacks across 5 escalating waves. Keyboard and
// mouse, title screen, HUD, caught/escaped end screens, restart, plus a
// deterministic autopilot (?auto=1) and staged screenshot scenes (?shot=).
//
// Run it:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve it: node serve.ts, then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps, checked here first so a bad hand-in fails loudly and
// locally instead of silently at the scorer: at most 4 screenshots, each at
// most 256 KiB; game/ at most 993 entries and 48 MiB, no path over 1000 bytes.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countTree(dir) {
  let files = 0, bytes = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      const sub = countTree(p);
      files += sub.files; bytes += sub.bytes;
    } else if (st.isFile()) {
      files += 1; bytes += st.size;
      if (Buffer.byteLength(p, 'utf8') > CAPS.game_path_max_bytes) {
        throw new Error(`game path too long: ${p}`);
      }
    }
  }
  return { files, bytes };
}

function checkHandIn() {
  const gameDir = join(here, 'game');
  const shotDir = join(here, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) throw new Error('game/index.html is missing');
  const g = countTree(gameDir);
  if (g.files > CAPS.game_max_files) throw new Error(`game/ has ${g.files} files, cap ${CAPS.game_max_files}`);
  if (g.bytes > CAPS.game_max_bytes) throw new Error(`game/ is ${g.bytes} bytes, cap ${CAPS.game_max_bytes}`);
  const shots = existsSync(shotDir) ? readdirSync(shotDir).filter((n) => !n.startsWith('.')) : [];
  if (shots.length < 3 || shots.length > CAPS.screenshots.max) {
    throw new Error(`screenshots/ holds ${shots.length} images, need 3 or 4`);
  }
  for (const s of shots) {
    const st = statSync(join(shotDir, s));
    if (st.size > CAPS.screenshots.max_bytes) throw new Error(`screenshot ${s} is ${st.size} bytes, cap ${CAPS.screenshots.max_bytes}`);
  }
}

checkHandIn();
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
const dossier = buildDossier(out, CAPS);
writeFileSync(join(out, 'dossier.json'), dossier);

// Confirm the hand-in is real before reporting success: the dossier must be
// non-empty and the copied trees must match the sources file for file.
const outGame = countTree(join(out, 'game'));
const srcGame = countTree(join(here, 'game'));
if (dossier.length === 0) throw new Error('dossier.json came out empty');
if (outGame.files !== srcGame.files || outGame.bytes !== srcGame.bytes) {
  throw new Error(`game/ copy mismatch: ${outGame.files} files/${outGame.bytes} bytes vs ${srcGame.files}/${srcGame.bytes}`);
}
console.log(`Feather Fury handed in: ${outGame.files} game files, dossier ${dossier.length} bytes -> ${out}`);
