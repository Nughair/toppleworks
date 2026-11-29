// Toppleworks hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ — plain files a desktop
// browser opens offline. This program's whole job is the hand-in: copy
// game/ and screenshots/ from beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR anywhere else) and write the
// dossier the judge reads, built by the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts   # then open http://localhost:8080 to play

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the two payload trees. Screenshots are copied file-for-file so the
// dossier the library builds from /output describes exactly what shipped.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's caps, mirrored from the competition's gate configuration:
// at most 4 screenshots of 256 KiB each, at most 993 entries and 48 MiB
// under game/, no game path over 1000 bytes, and 160 KiB of source text
// in the dossier the judge reads.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: handed in game/ and screenshots/ with a ${dossier.length}-byte dossier.json`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader discards this output, so a refusal is only readable locally:
  // say plainly what was refused and fail the run.
  console.error(`main.ts: no dossier.json written — ${err.message}`);
  process.exitCode = 1;
}
