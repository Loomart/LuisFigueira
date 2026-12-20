import Phaser from 'phaser';
import Board, { WIDTH, HEIGHT } from './Board';

export { WIDTH, HEIGHT };

/**
 * Crea la mesa de "Tornillos" dentro de `parent`.
 * `onChange({ left, total, canUndo, stuck, canFinish, finishing, moves })`, `onWin()` y `onNotice('nobox')` avisan a React.
 * Devuelve { load(level, { autoFinish, moves }), undo(), reset(), finish(), destroy() }; las órdenes que llegan antes de que
 * la escena esté lista se guardan y se ejecutan al arrancar.
 */
export function createBoard({ parent, onChange, onWin, onNotice }) {
  let scene = null;
  const queue = [];
  // Un div propio por partida (ver trafficJam/index.js: evita lienzos huérfanos con StrictMode).
  const host = document.createElement('div');
  host.style.width = '100%';
  host.style.height = '100%';
  parent.appendChild(host);
  const run = (fn) => (scene ? fn(scene) : queue.push(fn));
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: host,
    width: WIDTH,
    height: HEIGHT,
    transparent: true,
    banner: false,
    // Tablero de puzles/granja: 30 fps bastan y ahorran batería (en móvil, 60 fps constantes la gastan).
    fps: { limit: 30 },
    render: { powerPreference: 'low-power' },
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Board],
    callbacks: {
      preBoot: (g) => {
        g.registry.set('bridge', {
          ready: (s) => { scene = s; queue.splice(0).forEach((fn) => fn(s)); },
          onChange: (state) => onChange?.(state),
          onWin: () => onWin?.(),
          onNotice: (kind) => onNotice?.(kind),
        });
      },
    },
  });
  return {
    load: (level, opts) => run((s) => s.loadLevel(level, opts)),
    undo: () => run((s) => s.undo()),
    reset: () => run((s) => s.reset()),
    finish: () => run((s) => s.finish()),
    destroy: () => { scene = null; game.destroy(true); host.remove(); },
  };
}
