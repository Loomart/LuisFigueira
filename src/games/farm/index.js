import Phaser from 'phaser';
import Field, { WIDTH, HEIGHT } from './Field';

/**
 * Crea el dibujo de «Mi granja» dentro de `parent`.
 * `onTap({ type, index, drag })` avisa a React de cada toque en el campo (`drag`: el dedo pasa arrastrando).
 * Devuelve { setFarm(state, speed, snowy, season), effect(type, index, fx), shake(type, index), destroy() };
 * las órdenes que llegan antes de que la escena esté lista se guardan y se ejecutan al arrancar.
 */
export function createFarm({ parent, onTap }) {
  let scene = null;
  const queue = [];
  // Un div propio por partida (StrictMode monta y desmonta enseguida).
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
    backgroundColor: '#74b95a',
    banner: false,
    // Tablero de puzles/granja: 30 fps bastan y ahorran batería (en móvil, 60 fps constantes la gastan).
    fps: { limit: 30 },
    render: { powerPreference: 'low-power' },
    audio: { noAudio: true },
    // Sin esto Phaser también escucha los toques en toda la ventana: un toque en la tienda
    // u otro panel encima del campo llegaba al huerto o al corral de debajo.
    input: { windowEvents: false },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Field],
    callbacks: {
      preBoot: (g) => {
        g.registry.set('bridge', {
          ready: (s) => { scene = s; queue.splice(0).forEach((fn) => fn(s)); },
          onTap: (tap) => onTap?.(tap),
        });
      },
    },
  });
  return {
    setFarm: (state, speed, snowy, season) => run((s) => s.setFarm(state, speed, snowy, season)),
    effect: (type, index, fx) => run((s) => s.effect(type, index, fx)),
    shake: (type, index) => run((s) => s.shake(type, index)),
    setRemoveMode: (on) => run((s) => s.setRemoveMode(on)),
    destroy: () => { scene = null; game.destroy(true); host.remove(); },
  };
}

export { WIDTH, HEIGHT };
