// LANTERNFALL — main.ts
// The entrypoint: hands the game in. Copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with
// buildDossier from the kit's vendored library. Node 22 standard library only.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  const src = join(REPO, name);
  const dst = join(OUT, name);
  if (!existsSync(src)) throw new Error(`main.ts: ${name}/ is missing from the repository`);
  cpSync(src, dst, { recursive: true });
}

mkdirSync(OUT, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(OUT, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(OUT, 'dossier.json'), dossier);
console.log(`LANTERNFALL handed in: ${OUT} (dossier.json ${dossier.length} bytes)`);
