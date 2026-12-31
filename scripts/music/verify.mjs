// Comprueba el creador de ritmos de /musica sin navegador: los 25 sonidos, las cuentas de la línea de
// tiempo, el archivo WAV, la limpieza de proyectos leídos de fuera y que los cuatro idiomas tienen los textos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  autoEvery, BUILTIN, clipHits, clipLen, emptyProject, exampleProject, freeTrack, MAX_BPM, MAX_SECONDS, MIN_BPM, PAD_COUNT,
  resizeClip, sanitizeProject, songBeats, songSeconds, trackGain,
} from '../../src/music/beatMaker/model.js';
import { builtinSamples, peaksOf, RATE } from '../../src/music/beatMaker/sounds.js';
import { encodeWav } from '../../src/music/beatMaker/wav.js';

// Sonidos: 25 distintos, sin valores rotos ni saturados, audibles y que acaban en silencio.
assert.equal(BUILTIN.length, PAD_COUNT);
assert.equal(new Set(BUILTIN.map((s) => s.id)).size, PAD_COUNT);
for (const { id } of BUILTIN) {
  const data = builtinSamples(id);
  let peak = 0;
  for (const v of data) { assert.ok(Number.isFinite(v), id); peak = Math.max(peak, Math.abs(v)); }
  assert.ok(peak > 0.3 && peak <= 1, `${id}: pico ${peak}`);
  assert.ok(Math.abs(data[data.length - 1]) < 1e-3, `${id}: acaba con chasquido`);
  assert.ok(peaksOf(data, 32).every((p) => p >= 0 && p <= 1));
}
const secsOf = (id) => builtinSamples(id).length / RATE;

// La canción nunca pasa del minuto y siempre dura pulsos enteros.
for (let bpm = MIN_BPM; bpm <= MAX_BPM; bpm += 1) {
  const p = { ...emptyProject(), bpm, seconds: MAX_SECONDS };
  assert.ok(songSeconds(p) <= MAX_SECONDS + 1e-9 && songSeconds(p) > MAX_SECONDS - 1.01, `${bpm}`);
}

// Golpes.
const clip = { id: 'c', sound: 'kick', track: 0, start: 1, len: null, loop: false, every: 1, vol: 1 };
assert.deepEqual(clipHits(clip, 0.5, 120, 8), [{ beat: 1, beats: 1 }]);
assert.deepEqual(clipHits({ ...clip, loop: true, len: 3 }, 0.5, 60, 8).map((h) => h.beat), [1, 2, 3]);
assert.equal(clipHits({ ...clip, loop: true, len: 100, every: 0.5 }, 0.5, 60, 4).length, 6); // cortado al final
assert.equal(clipHits({ ...clip, start: 9 }, 0.5, 60, 8).length, 0);
assert.equal(clipHits({ ...clip, start: 7 }, 10, 60, 8)[0].beats, 1);
assert.deepEqual(clipHits({ ...clip, loop: true, len: 6, every: 0 }, 2, 60, 8).map((h) => h.beat), [1, 3, 5]); // lo que dura
for (const every of [0, 0.25, 0.5, 1, 2, 4, 8]) {
  const hits = clipHits({ ...clip, start: 0, loop: true, len: 180, every }, 0.37, 180, 180);
  hits.forEach((h, i) => { assert.ok(h.beats > 0 && h.beat + h.beats <= 180 + 1e-6); if (i) assert.ok(h.beat + 1e-6 >= hits[i - 1].beat + hits[i - 1].beats); });
}

// Estirar repite, acortar recorta.
const longer = resizeClip(clip, 4, 0.5, 120);
assert.ok(longer.loop && longer.every === 1 && clipLen(longer, 0.5, 120) === 4);
assert.ok(!resizeClip(clip, 0.5, 0.5, 120).loop);
assert.equal(autoEvery(2, 60), 2);
assert.equal(autoEvery(20, 60), 0);

// Pistas.
const busy = { ...emptyProject(), clips: [{ ...clip, start: 0, loop: true, len: 8 }] };
assert.equal(freeTrack(busy, 2, 1, 0, secsOf), 1);
assert.equal(freeTrack(busy, 8, 1, 0, secsOf), 0);
const tracks = [{ vol: 0.5, mute: false, solo: false }, { vol: 1, mute: false, solo: true }, { vol: 1, mute: true, solo: true }];
assert.deepEqual([0, 1, 2].map((i) => trackGain(tracks, i)), [0, 1, 0]);

// Proyectos leídos de fuera.
assert.equal(sanitizeProject(null, () => true), null);
assert.equal(sanitizeProject({ pads: 1 }, () => true), null);
const dirty = sanitizeProject({
  bpm: 1e9, seconds: 'x', tracks: [{ vol: 7 }], pads: [{ sound: '<img>' }, { sound: 'u-abcd1234', mode: 'loop' }],
  clips: [{ sound: 'nope' }, null, { sound: 'kick', track: 99, start: -4, len: NaN, vol: 3 }, { sound: 'u-zzzz9999', start: 0 }],
}, (id) => id === 'u-abcd1234');
assert.equal(dirty.bpm, MAX_BPM);
assert.equal(dirty.pads.length, PAD_COUNT);
assert.deepEqual([dirty.pads[0].sound, dirty.pads[1].sound, dirty.pads[1].mode], ['kick', 'u-abcd1234', 'loop']);
assert.equal(dirty.clips.length, 1);
assert.deepEqual([dirty.clips[0].track, dirty.clips[0].start, dirty.clips[0].vol], [7, 0, 1]);

// El ejemplo cabe entero, no se pisa a sí mismo y sobrevive a guardar y abrir.
const example = exampleProject(emptyProject().pads);
const reopened = sanitizeProject(JSON.parse(JSON.stringify(example)), () => false);
assert.equal(reopened.clips.length, example.clips.length);
for (const c of example.clips) {
  assert.ok(c.start < songBeats(example));
  assert.ok(!example.clips.some((o) => o !== c && o.track === c.track && o.start >= c.start
    && o.start < c.start + clipLen(c, secsOf(c.sound), example.bpm) - 0.01), `ejemplo: ${c.sound} en ${c.start}`);
}

// WAV.
const wav = new DataView(encodeWav([new Float32Array([0, 2, -2]), new Float32Array([0, 1, -1])], RATE));
assert.equal(wav.byteLength, 44 + 12);
assert.equal(wav.getUint32(24, true), RATE);
assert.deepEqual([48, 50, 52].map((at) => wav.getInt16(at, true)), [32767, 16384, -32767]);

// Textos.
const load = (l) => JSON.parse(readFileSync(new URL(`../../src/i18n/locales/${l}/translation.json`, import.meta.url), 'utf8')).musicPage;
const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${at}${k}.`) : [[at + k, v]]));
const base = flat(load('es')).map(([k]) => k).sort();
for (const l of ['es', 'en', 'pt', 'fr']) {
  const texts = flat(load(l));
  assert.deepEqual(texts.map(([k]) => k).sort(), base, l);
  assert.ok(texts.every(([, v]) => v.trim()), l);
  BUILTIN.forEach(({ id }) => assert.ok(load(l).sounds[id], `${l}: ${id}`));
}

console.log(`Creador de ritmos: ${BUILTIN.length} sonidos, línea de tiempo, WAV, proyectos y ${base.length} textos en 4 idiomas, todo bien.`);
