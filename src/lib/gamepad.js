/**
 * Mando de consola (Xbox, PlayStation, Switch Pro…) → teclas.
 *
 * Los juegos ya se manejan con el teclado, así que en vez de enseñarle el mando a cada juego se leen los mandos
 * con la Gamepad API (`navigator.getGamepads()`, mapeo "standard") y se lanzan eventos `keydown`/`keyup` sintéticos
 * en `window`, que es donde escuchan Phaser y los juegos React. No se lanzan en `document`: así `useDialog` no ve el
 * Escape del botón B y no cierra la ventana del juego.
 *
 * Botones (mapeo standard, posición Xbox):
 * - Cruceta y stick izquierdo → flechas.
 * - A → Espacio (saltar, aceptar). Los menús de los juegos aceptan Espacio además de Enter.
 * - B y View/Back → Escape (atrás, pausa en Scout Boy).
 * - X e Y → X (atacar en Scout Boy).
 * - Menu/Start → Enter.
 * - LB/RB → Mayús (andar despacio en Scout Boy).
 *
 * En iPad/iPhone el navegador (también Chrome, que usa WebKit) no muestra el mando a la web hasta que se pulsa un
 * botón con la página delante.
 */

const KEYS = {
  ArrowUp: { key: 'ArrowUp', keyCode: 38 },
  ArrowDown: { key: 'ArrowDown', keyCode: 40 },
  ArrowLeft: { key: 'ArrowLeft', keyCode: 37 },
  ArrowRight: { key: 'ArrowRight', keyCode: 39 },
  Space: { key: ' ', keyCode: 32 },
  Escape: { key: 'Escape', keyCode: 27 },
  KeyX: { key: 'x', keyCode: 88 },
  Enter: { key: 'Enter', keyCode: 13 },
  ShiftLeft: { key: 'Shift', keyCode: 16 },
};

/** Índice de botón (mapeo standard) → código de tecla. */
const BUTTONS = {
  0: 'Space', // A
  1: 'Escape', // B
  2: 'KeyX', // X
  3: 'KeyX', // Y
  4: 'ShiftLeft', // LB
  5: 'ShiftLeft', // RB
  8: 'Escape', // View / Back
  9: 'Enter', // Menu / Start
  12: 'ArrowUp',
  13: 'ArrowDown',
  14: 'ArrowLeft',
  15: 'ArrowRight',
};

// Stick: se pulsa al pasar de ON y se suelta al bajar de OFF (histéresis, para que no tiemble en el borde).
const STICK_ON = 0.5;
const STICK_OFF = 0.35;
// Mantener una dirección repite la tecla (como el teclado) para moverse por cerraduras y tableros.
const REPEAT_DELAY = 400;
const REPEAT_EVERY = 120;
const REPEATS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

const fire = (type, code, repeat = false) => {
  const { key, keyCode } = KEYS[code];
  const ev = new KeyboardEvent(type, { key, code, repeat, bubbles: true, cancelable: true, shiftKey: code === 'ShiftLeft' && type === 'keydown' });
  // Phaser lee `keyCode`, que el constructor de KeyboardEvent no deja fijar.
  Object.defineProperty(ev, 'keyCode', { get: () => keyCode });
  Object.defineProperty(ev, 'which', { get: () => keyCode });
  window.dispatchEvent(ev);
};

const pressed = (b) => Boolean(b && (b.pressed || b.value > 0.5));

/** Teclas que piden ahora todos los mandos juntos. `stick` guarda qué ejes del stick estaban pulsados (histéresis). */
const readPads = (stick) => {
  const want = new Set();
  const pads = navigator.getGamepads?.() || [];
  for (const pad of pads) {
    if (!pad || !pad.connected) continue;
    Object.entries(BUTTONS).forEach(([i, code]) => { if (pressed(pad.buttons[i])) want.add(code); });
    const [x = 0, y = 0] = pad.axes;
    const axis = (v, neg, pos) => {
      const lim = (code) => (stick.has(code) ? STICK_OFF : STICK_ON);
      if (v <= -lim(neg)) want.add(neg);
      if (v >= lim(pos)) want.add(pos);
    };
    axis(x, 'ArrowLeft', 'ArrowRight');
    axis(y, 'ArrowUp', 'ArrowDown');
  }
  stick.clear();
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].forEach((c) => { if (want.has(c)) stick.add(c); });
  return want;
};

/**
 * Empieza a leer los mandos. Devuelve una función que para la lectura y suelta las teclas que quedaban pulsadas.
 * Sin Gamepad API (o fuera del navegador) no hace nada.
 */
export const startGamepadKeys = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.getGamepads) return () => {};
  const held = new Map(); // código → momento de la próxima repetición
  const stick = new Set();
  let raf = 0;

  const releaseAll = () => {
    held.forEach((_, code) => fire('keyup', code));
    held.clear();
    stick.clear();
  };

  const tick = (now) => {
    raf = window.requestAnimationFrame(tick);
    if (document.hidden) { releaseAll(); return; }
    const want = readPads(stick);
    held.forEach((next, code) => {
      if (!want.has(code)) { held.delete(code); fire('keyup', code); }
      else if (REPEATS.has(code) && now >= next) { held.set(code, now + REPEAT_EVERY); fire('keydown', code, true); }
    });
    want.forEach((code) => {
      if (held.has(code)) return;
      held.set(code, now + REPEAT_DELAY);
      fire('keydown', code);
    });
  };
  raf = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(raf);
    releaseAll();
  };
};
