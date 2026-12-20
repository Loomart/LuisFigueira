// Aviso compartido entre los juegos y la música de fondo de la web (backgroundMusic.js).
//  - Efectos cortos (encajar una pieza, una moneda, un golpe...): no avisan de nada. Suenan por encima de
//    la música, que sigue sin cortarse (decisión de Luis, 2026-12-20: los sonidos deben ser independientes).
//  - Voz: los audios pregrabados (lib/voice/player.js) hacen holdGameAudio('voice'); la del navegador
//    (Web Speech) se detecta sola consultando speechSynthesis.speaking. Mientras habla, la música solo
//    baja de volumen para que se entienda, sin pararse.
//  - Lo que sí necesita silencio (la música propia de un juego, la prueba de oído, grabar la voz):
//    holdGameAudio(clave) al empezar y releaseGameAudio(clave) al parar; la música se pausa y vuelve
//    después donde se quedó.

const VOICE = 'voice';
const holds = new Set();
const listeners = new Set();

const notify = () => listeners.forEach((fn) => { try { fn(); } catch { /* noop */ } });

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

/** ¿Pide ahora un juego silencio (su propia música, una prueba de oído, una grabación)? La voz no cuenta. */
export const isGameAudioBusy = () => [...holds].some((k) => k !== VOICE);

/** ¿Habla ahora la voz (audio pregrabado o del navegador)? La música solo se baja con esto. */
export const isVoiceBusy = () => holds.has(VOICE) || speaking();

/** Avisa al empezar a sonar algo (el final se detecta consultando isGameAudioBusy). */
export const subscribeGameAudio = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
