// The Clockmaker's Fox — entrypoint: this program hands the game in. It copies
// game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library. Node 22, standard library only; it runs twice in the grader and both
// runs must write the same bytes, so nothing here reads the clock, the network
// or a random source — the dossier is a pure function of the files.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Guard, written for this entry: the dossier is only built once the tree it
// describes has been checked file by file, so a bad screenshot or a missing
// index.html fails here, loudly, instead of shipping a broken entry.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// This entry's own caps, matching the gate: 4 screenshots at most, each at most
// 256 KiB; game/ at most 993 entries and 48 MiB; the dossier text at most 160 KiB.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The grader reads /output as another user, so everything it holds must be
// readable by everyone: files 0644, directories 0755, from the moment they land.
process.umask(0o022);
function makeReadable(root: string): void {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      makeReadable(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

function checkTree(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  const indexHtml = join(gameDir, 'index.html');
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
    problems.push('game/index.html is missing — the page a browser opens');
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing — the cover and the play moments');
  } else {
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.'))
      .sort();
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} images, need 3 or 4`);
    }
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!statSync(path).isFile()) problems.push(`screenshots/${name} is not a plain file`);
      else if (statSync(path).size > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
      else if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name} has a name the gate will not take`);
    }
  }
  return problems;
}

const problems = checkTree();
if (problems.length > 0) {
  console.error('main.ts: the entry is not ready to hand in:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  makeReadable(out);
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
    chmodSync(join(out, 'dossier.json'), 0o644);
    console.log('main.ts: dossier.json written.');
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error(`(a dossier holds at most ${DOSSIER_MAX_IMAGES} images of ${DOSSIER_MAX_BYTES} bytes; the gate's own report has the rest)`);
    process.exitCode = 1;
  }
}
