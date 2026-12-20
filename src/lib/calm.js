// «Modo calma»: pone data-calm en <html> mientras haya un motivo para no gastar batería en adornos
// (un juego abierto que tapa la página, o varios segundos sin tocar nada). El CSS pausa entonces las
// animaciones decorativas (frasco de mel, hucha, árbol de Navidad…) y la nieve para su canvas.
const reasons = new Set();

const apply = () => {
  if (typeof document === 'undefined') return;
  document.documentElement.toggleAttribute('data-calm', reasons.size > 0);
};

export const holdCalm = (reason) => { reasons.add(reason); apply(); };
export const releaseCalm = (reason) => { reasons.delete(reason); apply(); };

/** Tras `ms` sin tocar, mover el ratón, hacer scroll ni teclear, entra en calma; cualquier gesto la quita. */
export const watchIdle = (ms = 20000) => {
  let timer = 0;
  const wake = () => {
    releaseCalm('idle');
    clearTimeout(timer);
    timer = setTimeout(() => holdCalm('idle'), ms);
  };
  const events = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart', 'wheel'];
  events.forEach((e) => window.addEventListener(e, wake, { passive: true, capture: true }));
  wake();
  return () => {
    clearTimeout(timer);
    events.forEach((e) => window.removeEventListener(e, wake, { capture: true }));
    releaseCalm('idle');
  };
};
