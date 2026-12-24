// Sundial Reach — make.fun entry packager (Node 22, standard library only).
// Copies game/ and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR) and generates dossier.json
// deterministically via the kit's vendored buildDossier helper.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const PROJECT_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectoryIfPresent(src: string, dest: string): void {
  if (!existsSync(src)) return;
  cpSync(src, dest, { recursive: true });
}

function packageEntry(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyDirectoryIfPresent(join(PROJECT_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
  mkdirSync(join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  copyDirectoryIfPresent(join(PROJECT_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));

  try {
    const dossierPayload = buildDossier(OUTPUT_DIR, GATE_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierPayload);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Sundial Reach dossier refused (${OUTPUT_DIR}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

packageEntry();
