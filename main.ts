// Word Chain Rush — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file into /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json with
// buildDossier from the vendored make.fun library, so the judge reads exactly
// the game and screenshots the repository holds.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps, from the kit: the dossier text cap shapes the bytes;
// the rest refuse an entry the gate scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error(listRefusals(out));
    process.exitCode = 1;
  } else {
    throw err;
  }
}

/**
 * Every cap the copied tree breaks, one line each, so a local run names the fix
 * instead of stopping at buildDossier's first refusal. Reads listings and sizes
 * only; it never opens a game file.
 */
function listRefusals(dir: string): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
        found.push(`dossier cap: game/${childRel} is over ${caps.game_path_max_bytes} bytes of path`);
      }
      const child = join(path, entry.name);
      if (entry.isDirectory()) walk(child, childRel);
      else if (entry.isFile()) bytes += lstatSync(child).size;
      else found.push(`dossier: game/${childRel} is not a plain file or directory`);
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    found.push('dossier: game/ cannot be read');
  }
  if (entries > caps.game_max_files) {
    found.push(`dossier cap: game/ has ${entries} entries (max ${caps.game_max_files})`);
  }
  if (bytes > caps.game_max_bytes) {
    found.push(`dossier cap: game/ is ${bytes} bytes (max ${caps.game_max_bytes})`);
  }
  const indexSize = (() => {
    try {
      return lstatSync(join(gameDir, 'index.html')).size;
    } catch {
      return -1;
    }
  })();
  if (indexSize === -1) found.push('dossier: game/index.html is missing');
  else if (indexSize > 1024 * 1024) found.push(`dossier cap: game/index.html is ${indexSize} bytes (max 1048576)`);

  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
    }
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  return found.length === 0 ? '(no further detail)' : found.map((line) => `  ${line}`).join('\n');
}
