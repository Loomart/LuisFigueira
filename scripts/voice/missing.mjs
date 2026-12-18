#!/usr/bin/env node
// Un solo comando para poner las voces al día: npm run voice:missing
//  1. Actualiza el inventario (phrases.json e INVENTARIO.md), como `npm run voice:inventory`.
//  2. Lanza generate.py con --prune: graba solo los audios que faltan (mp3 mono a 32 kbps,
//     como los que ya hay) y borra los de frases que ya no existen.
// Usa el Python del entorno .venv-voice del repositorio (ver scripts/voice/README.md);
// si está en otro sitio, indícalo con la variable VOICE_PYTHON.
// Lo que pongas detrás de `--` va a generate.py, p. ej.:
//   npm run voice:missing -- --dry-run          solo cuenta lo que falta
//   npm run voice:missing -- --lang es --device cpu

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const extra = process.argv.slice(2);

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
  if (r.error) return { ok: false, error: r.error };
  return { ok: r.status === 0, status: r.status };
}

function findPython() {
  if (process.env.VOICE_PYTHON) return process.env.VOICE_PYTHON;
  const candidates = [
    path.join(ROOT, '.venv-voice', 'Scripts', 'python.exe'), // Windows
    path.join(ROOT, '.venv-voice', 'bin', 'python'), // Linux, macOS, WSL
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

console.log('1/2 Inventario de frases…');
const inv = run(process.execPath, [path.join(ROOT, 'scripts/voice/inventory.mjs')]);
if (!inv.ok) process.exit(inv.status || 1);

const python = findPython();
if (!python) {
  console.error(
    '\nNo encuentro el entorno de Python de las voces (.venv-voice).\n' +
      'Créalo una vez siguiendo scripts/voice/README.md ("Generar los audios", pasos 1 a 3),\n' +
      'o indica otro Python con la variable VOICE_PYTHON.',
  );
  process.exit(1);
}

console.log('\n2/2 Audios que faltan (mp3 32 kbps)…');
const gen = run(python, [path.join(ROOT, 'scripts/voice/generate.py'), '--prune', '--bitrate', '32', ...extra]);
if (gen.error) {
  console.error(`No se pudo lanzar ${python}: ${gen.error.message}`);
  process.exit(1);
}
if (!gen.ok) process.exit(gen.status || 1);

console.log('\nListo. Revisa los audios nuevos con `git status public/voice` y súbelos (git add public/voice).');
