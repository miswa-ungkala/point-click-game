// The Clockmaker's Fox — hand-in program (Node 22, standard library only).
// The game is plain static files in game/ (index.html + ES modules, no
// library, no network request) and 3–4 screenshots in screenshots/. This
// program copies both into /output and writes /output/dossier.json, the
// summary the judge reads, using the vendored make.fun library. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';

// The scorer's own caps (from the kit's gate): only text_max_bytes shapes
// the dossier's bytes; the rest refuse an entry the scorer would refuse.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function countTree(dir) {
  // Every file and directory under dir, with the files' sizes summed.
  let entries = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      entries += 1;
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) bytes += lstatSync(path).size;
      else throw new Error(`${path} is not a plain file or directory`);
    }
  }
  return { entries, bytes };
}

function checkEntry() {
  // A short pre-flight of the things buildDossier would refuse, so a local
  // run prints every problem at once instead of stopping at the first.
  const problems = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  } else if (lstatSync(join(gameDir, 'index.html')).size > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  }
  const tree = countTree(gameDir);
  if (tree.entries > CAPS.game_max_files) problems.push(`game/ has ${tree.entries} entries (max ${CAPS.game_max_files})`);
  if (tree.bytes > CAPS.game_max_bytes) problems.push(`game/ is ${tree.bytes} bytes (max ${CAPS.game_max_bytes})`);
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > CAPS.screenshots.max) problems.push(`screenshots/ has ${shots.length} images (max ${CAPS.screenshots.max})`);
  for (const name of shots) {
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (size > CAPS.screenshots.max_bytes) problems.push(`screenshots/${name} is ${size} bytes (max ${CAPS.screenshots.max_bytes})`);
    const head = readFileSync(path).subarray(0, 8);
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return problems;
}

const problems = checkEntry();
if (problems.length > 0) {
  console.error('main.ts: entry refused before the dossier was built:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
  console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${CAPS.screenshots.max} screenshots max, ${CAPS.game_max_files} game entries max)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: buildDossier refused the entry: ${err.message}`);
    process.exit(1);
  }
  throw err;
}

// Keep the unused import honest: the cap constants above are the same ones
// buildDossier enforces, and these two are the dossier's own hard limits.
void DOSSIER_MAX_BYTES;
void DOSSIER_MAX_IMAGES;
