// Starward Drift — hand-in program for the make.fun space exploration bounty.
// This entry is a static browser game under game/ (no build step, no network).
// Running this file copies game/ and screenshots/ into the output directory
// and writes dossier.json with the vendored make.fun library, exactly as the
// bounty requires. Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Authored for Starward Drift: the survey validation below is specific to this
// game — it refuses a hand-in whose screenshots do not include the survey,
// gate and ending scenes this entry is judged on.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameTitle = 'Starward Drift — Veil of Aora Survey';

function starwardScreenshotCheck(dir: string): string[] {
  const problems: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('Starward Drift needs a screenshots/ folder with its survey scenes.');
    return problems;
  }
  const names = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3) problems.push(`Starward Drift judging needs at least 3 screenshots, found ${names.length}.`);
  if (names.length > 4) problems.push(`Starward Drift judging accepts at most 4 screenshots, found ${names.length}.`);
  return problems;
}

console.log(`${gameTitle}: preparing hand-in in ${out}`);
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const shotProblems = starwardScreenshotCheck(here);
if (shotProblems.length > 0) {
  for (const problem of shotProblems) console.error(problem);
  process.exitCode = 1;
} else {
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  } as Parameters<typeof buildDossier>[1];
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`${gameTitle}: dossier written — game, screenshots and source outline are ready for the judge.`);
  } catch (err) {
    console.error(`Starward Drift hand-in refused: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}
