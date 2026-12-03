// Vowel Famine hand-in: this program is the whole delivery step for the entry.
// It stages the playable game and its four screenshots into the output folder,
// then asks the kit's dossier builder to describe them in dossier.json.
// The caps passed to the builder mirror the gate's published limits, so the
// dossier the grader rebuilds from these files matches byte for byte.
// Local rehearsal: MAKEFUN_OUTPUT_DIR=out node main.ts (after mkdir -p out).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

// The grader mounts a writable /output; a local run points MAKEFUN_OUTPUT_DIR
// at a scratch folder instead. Either way the staged tree is the same.
function resolveOutputDir(env: NodeJS.ProcessEnv): string {
  const requested = env.MAKEFUN_OUTPUT_DIR?.trim();
  return requested ? requested : '/output';
}

const out = resolveOutputDir(process.env);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const dossierText = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossierText);

// One-line receipt for whoever runs this by hand; the grader reads files only.
console.log(`vowel-famine: staged game + screenshots, dossier ${dossierText.length} chars -> ${out}`);
