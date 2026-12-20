// Voz de la web: reproduce audios pregrabados (Kokoro / Piper, ver scripts/voice/) y, si una frase
// no tiene audio, la dice la voz del navegador (Web Speech). Así la web funciona igual antes de
// generar los audios, y una frase nueva sin grabar nunca se queda muda.
//
//  - Audios en public/voice/<idioma>/<female|male>/<clave>.mp3, con un index.json por idioma y voz
//    (lista de claves). Se descarga el índice del idioma y la voz en uso la primera vez que hace
//    falta, y cada audio solo cuando se dice: nada más.
//  - Una frase se busca entera, luego por oraciones y luego por trozos (src/lib/voice/text.js).
//  - Una frase `full` (explicaciones, finales de ronda) no la corta otra frase normal: solo otra
//    `full` o cerrar el juego. Ver useSpeech.
//  - Mientras habla, la música de fondo baja de volumen sin pararse (holdGameAudio('voice'), src/lib/gameAudio.js).

import { holdGameAudio, releaseGameAudio } from '../gameAudio';
import { voiceKey, normalizeText } from './key';
import { splitSentences } from './text';

export const VOICE_GENDERS = ['female', 'male'];
export const DEFAULT_GENDER = 'female';
const SPEECH_LANG = { es: 'es-ES', en: 'en-US', pt: 'pt-PT', fr: 'fr-FR' };
const INDEX_TIMEOUT_MS = 2500; // si el índice tarda más, esa frase la dice el navegador
const HOLD_KEY = 'voice';
const DEV = import.meta.env?.DEV;
const BASE = `${import.meta.env?.BASE_URL || '/'}voice/`;

/* ------------------------------------------------------------------ preferencia (femenina / masculina) */

let gender = DEFAULT_GENDER;
let enabled = true; // false: la voz de ayuda está silenciada (ni audios ni voz del navegador)
const listeners = new Set();
let snapshot = { gender, enabled };
const emit = () => listeners.forEach((fn) => { try { fn(); } catch { /* noop */ } });

export const voicePreference = {
  subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
  getSnapshot: () => snapshot,
  get: () => gender,
  set: (g) => {
    if (!VOICE_GENDERS.includes(g) || g === gender) return;
    gender = g;
    snapshot = { gender, enabled };
    emit();
  },
  isEnabled: () => enabled,
  // Activa o desactiva la voz de ayuda; al desactivarla corta lo que esté sonando.
  setEnabled: (on) => {
    const next = !!on;
    if (next === enabled) return;
    enabled = next;
    snapshot = { gender, enabled };
    if (!enabled) cancelVoice();
    emit();
  },
};

/* ------------------------------------------------------------------ índices de audios */

const indexes = new Map(); // "es/female" → Promise<{ ext, rev, keys:Set } | null>
const warned = new Set();

const loadIndex = (lang, g) => {
  const id = `${lang}/${g}`;
  if (!indexes.has(id)) {
    indexes.set(id, fetch(`${BASE}${id}/index.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => (data && Array.isArray(data.keys)
        ? { ext: data.ext || 'mp3', rev: data.rev || '', keys: new Set(data.keys) }
        : null))
      .catch(() => null)
      .then((idx) => {
        if (!idx && DEV && !warned.has(id)) {
          warned.add(id);
          console.info(`[voz] no hay audios en public/voice/${id}: habla la voz del navegador.`);
        }
        return idx;
      }));
  }
  return indexes.get(id);
};

const withTimeout = (promise, ms) => Promise.race([promise, new Promise((res) => { setTimeout(() => res(null), ms); })]);

/** Descarga ya el índice del idioma (al abrir un juego), para que la primera frase no espere. */
export const prepareVoice = (lang) => { if (typeof fetch === 'function') loadIndex(lang, gender); };

// Claves de audio para decir `line`, o null si falta alguna pieza.
const resolveClips = (idx, line) => {
  const options = [[line.text], splitSentences(line.text), line.parts || []];
  for (const pieces of options) {
    if (!pieces.length) continue;
    const keys = pieces.map(voiceKey);
    if (keys.every((k) => idx.keys.has(k))) return keys;
  }
  return null;
};

/* ------------------------------------------------------------------ voz del navegador (respaldo) */

// Elige la mejor voz instalada para el idioma (p. ej. pt-PT, si no pt-BR, si no cualquier pt).
function pickVoice(voices, lang) {
  const norm = (l) => (l || '').replace('_', '-').toLowerCase();
  const target = norm(lang);
  const base = target.slice(0, 2);
  const matches = voices.filter((v) => norm(v.lang).slice(0, 2) === base);
  if (!matches.length) return null;
  return (
    matches.find((v) => norm(v.lang) === target && v.localService) ||
    matches.find((v) => norm(v.lang) === target) ||
    matches.find((v) => v.localService) ||
    matches[0]
  );
}

let systemVoices = [];
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const synth = window.speechSynthesis;
  const load = () => { systemVoices = synth.getVoices(); };
  load();
  synth.addEventListener?.('voiceschanged', load);
}

const hasSystemVoice = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/* ------------------------------------------------------------------ reproductor */

let audio = null; // un solo <audio>, reutilizado (iOS solo deja sonar al que se "desbloqueó" con un toque)
let current = null; // frase en curso
let seq = 0;
let systemOwner; // dueño de la última frase dicha por la voz del navegador (puede seguir en cola)

const getAudio = () => {
  if (!audio && typeof Audio !== 'undefined') {
    audio = new Audio();
    audio.preload = 'auto';
  }
  return audio;
};

// iOS/Safari: el primer toque en la página desbloquea el <audio> y la voz del navegador para poder
// hablar después sin toque (al arrastrar, al empezar una ronda...). En pantallas táctiles solo
// cuentan como toque touchend / pointerup / click, no pointerdown, así que se escuchan todos.
// El silencio dura 0,1 s: un WAV sin muestras (el de antes) Safari no lo reproduce, así que el
// <audio> nunca quedaba desbloqueado y cada frase acababa en la voz del navegador.
const silenceWav = () => {
  const n = 800; // 0,1 s a 8000 Hz, 8 bits, mono
  const bytes = new Uint8Array(44 + n);
  const v = new DataView(bytes.buffer);
  const str = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, 'data'); v.setUint32(40, n, true);
  bytes.fill(128, 44);
  let bin = '';
  bytes.forEach((x) => { bin += String.fromCharCode(x); });
  return `data:audio/wav;base64,${btoa(bin)}`;
};
const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
let audioUnlocked = false;
let speechUnlocked = false;
let silence = null;
let armUnlock = () => {};
if (typeof document !== 'undefined') {
  const unlock = (e) => {
    const gesture = e.type !== 'pointerdown' || e.pointerType === 'mouse';
    if (!audioUnlocked) {
      const el = getAudio();
      // Si ya suena un audio de frase, el <audio> está desbloqueado; si no, se toca el silencio.
      if (el && current && !el.paused) audioUnlocked = true;
      else if (el && !(current && current.clips)) {
        try {
          silence = silence || silenceWav();
          el.src = silence;
          const p = el.play();
          p?.then(() => { audioUnlocked = true; if (!current || !current.clips) el.pause(); }).catch(() => {});
        } catch { /* noop */ }
      }
    }
    // Una frase vacía y muda dentro de un toque de verdad desbloquea speechSynthesis en iOS.
    if (!speechUnlocked && gesture && hasSystemVoice()) {
      try {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
        speechUnlocked = true;
      } catch { /* noop */ }
    }
    if ((audioUnlocked || !getAudio()) && (speechUnlocked || !hasSystemVoice())) {
      UNLOCK_EVENTS.forEach((type) => document.removeEventListener(type, unlock, true));
    }
  };
  armUnlock = () => UNLOCK_EVENTS.forEach((type) => document.addEventListener(type, unlock, true));
  armUnlock();
}

const stopAudio = () => {
  const el = audio;
  if (!el) return;
  el.onended = null;
  el.onerror = null;
  try { el.pause(); } catch { /* noop */ }
};

const finish = (job) => {
  if (!job || job.done) return;
  job.done = true;
  clearTimeout(job.watchdog);
  if (current === job) {
    current = null;
    releaseGameAudio(HOLD_KEY);
  }
  if (!job.replaced) job.onEnd?.();
};

// iOS (Safari) a veces no empieza una frase pedida sin toque, o no avisa al terminar: sin un tope,
// la frase se quedaría "sonando" para siempre y bloquearía las siguientes y el juego que espera su final.
const SYSTEM_START_MS = 2500;
const systemMaxMs = (text) => 3000 + text.length * 110;

const speakSystem = (job) => {
  // Sin un toque previo, iOS no dice la frase: la deja en cola y la suelta con el siguiente toque
  // (p. ej. al elegir un color), con otra voz y fuera de lugar. Mejor callar esa frase.
  if (!hasSystemVoice() || !speechUnlocked) { finish(job); return; }
  try {
    const synth = window.speechSynthesis;
    // Safari puede tragarse un speak() justo después de cancel(): solo se cancela si hay algo.
    if (synth.speaking || synth.pending) synth.cancel();
    const lang = SPEECH_LANG[job.lang] || 'en-US';
    const u = new SpeechSynthesisUtterance(job.line.text);
    job.utterance = u; // referencia fuerte: Chrome puede recoger el objeto y perder onend
    u.lang = lang;
    const voice = pickVoice(systemVoices.length ? systemVoices : synth.getVoices(), lang);
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = 0.85;
    const done = () => { clearTimeout(job.watchdog); finish(job); };
    // Si el tope salta antes de que el navegador hable (iOS espera un toque), la frase no puede quedarse
    // en cola: hablaría más tarde, con el siguiente toque y aunque el juego ya esté cerrado.
    const giveUp = () => {
      if (job.done) return;
      try { synth.cancel(); } catch { /* noop */ }
      done();
    };
    u.onend = done;
    u.onerror = done;
    u.onstart = () => {
      clearTimeout(job.watchdog);
      job.watchdog = setTimeout(giveUp, systemMaxMs(job.line.text));
    };
    job.watchdog = setTimeout(giveUp, SYSTEM_START_MS);
    systemOwner = job.owner;
    synth.speak(u);
  } catch {
    finish(job);
  }
};

const playClips = (job, idx, keys) => {
  const el = getAudio();
  if (!el) { speakSystem(job); return; }
  job.clips = true;
  const base = `${BASE}${job.lang}/${job.gender}/`;
  const suffix = idx.rev ? `?v=${idx.rev}` : '';
  let i = 0;
  const playNext = () => {
    if (job.done || job.replaced) return;
    if (i >= keys.length) { finish(job); return; }
    const first = i === 0;
    el.src = `${base}${keys[i]}.${idx.ext}${suffix}`;
    i += 1;
    el.onended = playNext;
    el.onerror = () => {
      // Audio roto o sin red: si aún no ha sonado nada, que lo diga el navegador.
      if (first) speakSystem(job); else finish(job);
    };
    const p = el.play();
    p?.then?.(() => { audioUnlocked = true; }, (err) => {
      if (job.done || job.replaced) return;
      el.onended = null;
      el.onerror = null;
      if (err?.name === 'NotAllowedError') {
        // Sin permiso para sonar (aún no ha habido toque): la voz del navegador tampoco podría
        // (en iOS se quedaría en cola hasta el siguiente toque). Se calla esta frase y el
        // siguiente toque desbloquea el audio.
        audioUnlocked = false;
        armUnlock();
        finish(job);
        return;
      }
      // Formato no soportado u otro fallo: que lo diga el navegador.
      if (first) speakSystem(job); else finish(job);
    });
  };
  playNext();
};

/** Corta lo que esté sonando (sin llamar a su onEnd). Con `owner`, solo si es suyo. */
export const cancelVoice = (owner) => {
  if (!current && owner !== undefined && owner === systemOwner) {
    // Nada "en curso", pero una frase del navegador podría seguir en cola: se descarta.
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
    systemOwner = undefined;
    return;
  }
  if (!current || (owner !== undefined && current.owner !== owner)) return;
  const job = current;
  job.replaced = true;
  stopAudio();
  try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
  finish(job);
};

/** ¿Está sonando una frase que no se debe cortar? */
const busyFull = () => current && current.full && !current.done;

/**
 * Dice una frase: `line` es un texto o { text, parts }.
 * Devuelve false si no se puede hablar (y entonces onEnd no se llamará).
 */
export const speakLine = (line, { lang = 'en', onEnd, full = !!onEnd, owner } = {}) => {
  const norm = typeof line === 'string' ? { text: line } : { ...line };
  norm.text = normalizeText(norm.text);
  if (!norm.text || !enabled) return false;
  if (busyFull() && !full) return false;
  const canAudio = !!getAudio() && typeof fetch === 'function';
  if (!canAudio && !hasSystemVoice()) return false;
  if (current) {
    // Se guarda antes de cortar: Safari (iPad/iPhone) llama al onend/onerror de la frase del navegador
    // DENTRO de cancel(), y ese finish() ya pone `current` a null. Leerlo después daba
    // «null is not an object (evaluating 't.done')» y el error tumbaba el juego (pantalla en blanco/negro).
    const prev = current;
    prev.replaced = true;
    current = null;
    stopAudio();
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
    finish(prev);
  }
  seq += 1;
  const job = { id: seq, line: norm, lang, gender, full, onEnd, owner, replaced: false, done: false };
  current = job;
  holdGameAudio(HOLD_KEY); // la música de fondo se pausa ya, antes de que llegue el audio

  if (!canAudio) { speakSystem(job); return true; }
  withTimeout(loadIndex(lang, job.gender), INDEX_TIMEOUT_MS).then((idx) => {
    if (job.done || job.replaced) return;
    const keys = idx && resolveClips(idx, norm);
    if (keys) { playClips(job, idx, keys); return; }
    if (idx && DEV) console.warn(`[voz] sin audio (${lang}/${job.gender}): ${norm.text}`);
    speakSystem(job);
  });
  return true;
};
