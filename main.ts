// Lantern Tide entrypoint: hand the static game and its screenshots to
// the grader. Copies game/ and screenshots/ from this repository into
// /output (MAKEFUN_OUTPUT_DIR outside the grader) and writes the dossier
// with the kit library, exactly as the bounty requires.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Empty the output directory's contents; never remove the directory
// itself, which the grader owns.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

for (const part of ['game', 'screenshots']) {
  const source = join(repoRoot, part);
  if (!existsSync(source)) {
    throw new Error(`missing ${part}/ beside main.ts`);
  }
  cpSync(source, join(outputDir, part), { recursive: true });
}

const shots = readdirSync(join(outputDir, 'screenshots'))
  .filter((name) => /\.(png|jpe?g)$/i.test(name))
  .sort();
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`expected 3 or 4 screenshots, found ${shots.length}`);
}

const dossier = buildDossier(outputDir, { text_max_bytes: 163840 });
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(
  `Lantern Tide handed in: game, ${shots.length} screenshots (cover ${shots[0]}) `
  + `and a ${dossier.length}-byte dossier in ${outputDir}`,
);
