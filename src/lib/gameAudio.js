// Aviso compartido de "un juego está sonando", para que la música de fondo de la web (backgroundMusic.js)
// se pause mientras suenan efectos, música o voz de un juego y vuelva después donde se quedó.
//  - Efectos cortos: pingGameSound(segundos) en cada sonido (tapTheFly, scoutBoy, polarGangsters...).
//  - Música propia de un juego: holdGameAudio(clave) al empezar y releaseGameAudio(clave) al parar.
//  - Voz: los audios pregrabados (lib/voice/player.js) hacen holdGameAudio('voice'); la del navegador
//    (Web Speech) se detecta sola consultando speechSynthesis.speaking.
// Un juego nuevo con sonido solo tiene que llamar a pingGameSound o holdGameAudio.

const holds = new Set();
const listeners = new Set();
let busyUntil = 0; // performance.now() hasta el que suena algún efecto

const notify = () => listeners.forEach((fn) => { try { fn(); } catch { /* noop */ } });

/** Un efecto que dura `seconds` empieza ahora (incluye su retardo si lo tiene). */
export const pingGameSound = (seconds = 0.3) => {
  const until = performance.now() + Math.max(0.05, seconds) * 1000;
  const wasBusy = isGameAudioBusy();
  if (until > busyUntil) busyUntil = until;
  if (!wasBusy) notify();
};

/** Sonido largo sin final conocido (p. ej. la música de un juego). */
export const holdGameAudio = (key) => {
  if (holds.has(key)) return;
  holds.add(key);
  notify();
};

export const releaseGameAudio = (key) => {
  if (holds.delete(key)) notify();
};

const speaking = () => {
  try {
    const s = window.speechSynthesis;
    return !!s && (s.speaking || s.pending);
  } catch {
    return false;
  }
};

/** ¿Suena ahora mismo algo de un juego? */
export const isGameAudioBusy = () => holds.size > 0 || performance.now() < busyUntil || speaking();

/** ¿Habla ahora la voz (audio pregrabado o del navegador)? La música de un juego solo se baja con esto. */
export const isVoiceBusy = () => holds.has('voice') || speaking();

/** Avisa al empezar a sonar algo (el final se detecta consultando isGameAudioBusy). */
export const subscribeGameAudio = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
