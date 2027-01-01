// Reglas puras del creador de ritmos (sin audio ni React; las comprueba scripts/music/verify.mjs).
//
// Todo se mide en pulsos (beats), así que al cambiar el tempo el ritmo sigue cuadrado. La canción dura
// `seconds` segundos redondeados hacia abajo a pulsos enteros, para que al repetirla no pierda el compás.
//  - pad:  { sound, mode: 'shot' | 'loop', every, vol }. `every` = cada cuántos pulsos se repite en bucle:
//          null = automático, 0 = lo que dure el sonido.
//  - clip: { id, sound, track, start, len, loop, every, vol }. `len` null = el sonido entero.

export const MIN_SECONDS = 5;
export const MAX_SECONDS = 60; // para permitir canciones más largas basta con subir este número
export const MIN_BPM = 60;
export const MAX_BPM = 180;
export const PAD_COUNT = 25;
export const TRACK_COUNT = 8;
export const MAX_CLIPS = 600;
export const MIN_LEN = 0.125;
export const EVERY = [0.25, 0.5, 1, 2, 4, 8];
export const SNAPS = [4, 1, 0.5, 0.25, 0];

/** Los 25 sonidos incluidos, en el orden del tablero (una fila por familia). */
export const BUILTIN = [
  ['drums', ['kick', 'snare', 'clap', 'hatClosed', 'hatOpen']],
  ['perc', ['tomLow', 'tomHigh', 'rim', 'cowbell', 'shaker']],
  ['bass', ['bassC', 'bassEb', 'bassF', 'bassG', 'bassBb']],
  ['keys', ['keyC', 'keyEb', 'keyF', 'keyG', 'keyBb']],
  ['fx', ['chordCm', 'chordAb', 'chordBb', 'crash', 'riser']],
].flatMap(([group, ids]) => ids.map((id) => ({ id, group })));

const BUILTIN_IDS = new Set(BUILTIN.map((s) => s.id));
export const isBuiltin = (id) => BUILTIN_IDS.has(id);
export const isUploadId = (id) => typeof id === 'string' && /^u-[a-z0-9]{4,40}$/.test(id);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
export const newId = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

export const defaultPads = () => BUILTIN.map(({ id }) => ({ sound: id, mode: 'shot', every: null, vol: 0.8 }));
export const emptyProject = () => ({
  v: 1,
  bpm: 96,
  seconds: 30,
  pads: defaultPads(),
  tracks: Array.from({ length: TRACK_COUNT }, () => ({ vol: 0.8, mute: false, solo: false })),
  clips: [],
});

export const songBeats = ({ seconds, bpm }) => Math.max(1, Math.floor((seconds * bpm) / 60 + 1e-6));
export const songSeconds = (p) => (songBeats(p) * 60) / p.bpm;
export const toBeats = (secs, bpm) => (secs * bpm) / 60;
export const snapBeat = (beat, snap) => (snap ? Math.round(beat / snap) * snap : beat);
export const floorBeat = (beat, snap) => (snap ? Math.floor(beat / snap + 1e-6) * snap : beat);

/** Repetición natural de un sonido: el múltiplo de pulsos que lo cubre (con un 3 % de margen) o su duración. */
export const autoEvery = (secs, bpm) => [1, 2, 4, 8].find((n) => toBeats(secs, bpm) <= n * 1.03) ?? 0;
export const resolveEvery = (every, secs, bpm) => every ?? autoEvery(secs, bpm);
/** Pulsos entre dos repeticiones. */
export const stepBeats = (every, secs, bpm) => (every > 0 ? every : Math.max(MIN_LEN, toBeats(secs, bpm)));

export const clipLen = (clip, secs, bpm) => {
  const natural = Math.max(MIN_LEN, toBeats(secs, bpm));
  if (clip.loop) return clip.len ?? natural;
  return Math.min(clip.len ?? natural, natural);
};

/** Golpes de un clip: [{ beat, beats }], cortados al final del clip y de la canción. */
export const clipHits = (clip, secs, bpm, endBeat) => {
  const natural = toBeats(secs, bpm);
  const end = Math.min(endBeat, clip.start + clipLen(clip, secs, bpm));
  const step = clip.loop ? stepBeats(clip.every, secs, bpm) : Infinity;
  const hits = [];
  for (let k = 0; ; k += 1) {
    const beat = k === 0 ? clip.start : clip.start + k * step;
    if (beat >= end - 1e-6) break;
    hits.push({ beat, beats: Math.min(natural, step, end - beat) });
  }
  return hits;
};

/** Cambia el largo: acortar recorta el sonido; estirarlo más allá de su duración lo pone a repetir. */
export const resizeClip = (clip, len, secs, bpm) => {
  const next = Math.max(MIN_LEN, len);
  if (clip.loop) return { ...clip, len: next };
  const natural = toBeats(secs, bpm);
  if (next > natural + 0.01) return { ...clip, loop: true, every: autoEvery(secs, bpm), len: next };
  return { ...clip, len: next };
};

/** Pista libre para un sonido en ese sitio: la preferida, la primera libre o, si no hay, la preferida. */
export const freeTrack = (project, start, len, preferred, secsOf) => {
  const busy = (track) => project.clips.some((c) => c.track === track
    && c.start < start + len - 0.01 && c.start + clipLen(c, secsOf(c.sound), project.bpm) > start + 0.01);
  if (!busy(preferred)) return preferred;
  const free = Array.from({ length: TRACK_COUNT }, (_, i) => i).find((i) => !busy(i));
  return free ?? preferred;
};

/** Volumen real de una pista con silencio y «solo». */
export const trackGain = (tracks, i) => {
  const t = tracks[i];
  if (!t || t.mute || (tracks.some((x) => x.solo) && !t.solo)) return 0;
  return t.vol;
};

export const usedSounds = (p) => new Set([...p.pads, ...p.clips].map((x) => x.sound));

/** Deja un proyecto leído de fuera (navegador o archivo) en un estado válido, o null si no lo es. */
export const sanitizeProject = (raw, hasSound) => {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.pads) || !Array.isArray(raw.clips)) return null;
  const base = emptyProject();
  const ok = (id) => isBuiltin(id) || (isUploadId(id) && hasSound(id));
  const every = (v) => (v === 0 || EVERY.includes(v) ? v : null);
  const tracks = Array.isArray(raw.tracks) ? raw.tracks : [];
  return {
    v: 1,
    bpm: Math.round(clamp(num(raw.bpm, base.bpm), MIN_BPM, MAX_BPM)),
    seconds: Math.round(clamp(num(raw.seconds, base.seconds), MIN_SECONDS, MAX_SECONDS)),
    pads: base.pads.map((d, i) => {
      const p = raw.pads[i];
      if (!p || !ok(p.sound)) return d;
      return { sound: p.sound, mode: p.mode === 'loop' ? 'loop' : 'shot', every: every(p.every), vol: clamp(num(p.vol, 0.8), 0, 1) };
    }),
    tracks: base.tracks.map((d, i) => ({
      vol: clamp(num(tracks[i]?.vol, d.vol), 0, 1), mute: tracks[i]?.mute === true, solo: tracks[i]?.solo === true,
    })),
    clips: raw.clips.filter((c) => c && ok(c.sound)).slice(0, MAX_CLIPS).map((c) => ({
      id: newId('c'),
      sound: c.sound,
      track: Math.round(clamp(num(c.track, 0), 0, TRACK_COUNT - 1)),
      start: clamp(num(c.start, 0), 0, (MAX_SECONDS * MAX_BPM) / 60),
      len: c.len === null ? null : clamp(num(c.len, 1), MIN_LEN, (MAX_SECONDS * MAX_BPM) / 60),
      loop: c.loop === true,
      every: every(c.every) ?? 1,
      vol: clamp(num(c.vol, 0.8), 0, 1),
    })),
  };
};

/** Ritmo de ejemplo (20 s a 96 pulsos por minuto = 32 pulsos). */
export const exampleProject = (pads) => {
  const loop = (track, sound, start, len, every, vol = 0.8) => ({ id: newId('c'), track, sound, start, len, loop: true, every, vol });
  const bass = [['bassC', 8], ['bassEb', 12], ['bassF', 16], ['bassG', 20], ['bassC', 24], ['bassBb', 28]];
  const chords = [['chordCm', 8], ['chordAb', 16], ['chordCm', 24], ['chordBb', 28]];
  const tune = [['keyG', 16], ['keyF', 17], ['keyEb', 18.5], ['keyC', 20], ['keyG', 24], ['keyBb', 25], ['keyG', 26.5], ['keyF', 28], ['keyEb', 29]];
  const shot = (track, vol) => ([sound, start]) => ({ id: newId('c'), track, sound, start, len: null, loop: false, every: 1, vol });
  return {
    ...emptyProject(),
    pads,
    seconds: 20,
    clips: [
      loop(0, 'kick', 0, 32, 2), loop(1, 'kick', 2.5, 29, 4, 0.6),
      loop(2, 'clap', 5, 27, 2, 0.6), loop(3, 'hatClosed', 4, 28, 0.5, 0.45),
      ...bass.map(([s, at]) => loop(4, s, at, 4, 1, 0.7)),
      ...chords.map(shot(5, 0.45)),
      // Cada nota se corta al empezar la siguiente.
      ...tune.map(([sound, at], i) => ({ ...shot(6, 0.6)([sound, at]), len: Math.min(1.5, (tune[i + 1]?.[1] ?? 32) - at) })),
      shot(7, 0.5)(['riser', 4]), shot(7, 0.45)(['crash', 8]),
    ],
  };
};
