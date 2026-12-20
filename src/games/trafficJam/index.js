import Phaser from 'phaser';
import Board, { WIDTH, HEIGHT } from './Board';

/**
 * Crea el tablero de "Atasco" dentro de `parent`.
 * `onChange({ moves, canUndo, history })` y `onWin({ moves })` avisan a React.
 * Devuelve { load(board, history?), undo(), reset(), destroy() } (`history`: el de `onChange`, para seguir); las órdenes que llegan antes de que
 * la escena esté lista se guardan y se ejecutan al arrancar.
 */
export function createBoard({ parent, onChange, onWin }) {
  let scene = null;
  const queue = [];
  // Un div propio por partida: si React monta y desmonta enseguida (StrictMode), el lienzo del juego
  // destruido no se queda dentro del contenedor.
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
          onWin: (state) => onWin?.(state),
        });
      },
    },
  });
  return {
    load: (board, history) => run((s) => s.loadLevel(board, history)),
    undo: () => run((s) => s.undo()),
    reset: () => run((s) => s.reset()),
    destroy: () => { scene = null; game.destroy(true); host.remove(); },
  };
}
