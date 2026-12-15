import Phaser from 'phaser';
import Boot from './scenes/Boot';
import Menu from './scenes/Menu';
import Level from './scenes/Level';
import End from './scenes/End';

/**
 * Crea el juego Phaser dentro de `parent`.
 * `assets`: { clave: url } de los sprites; `tx`: textos ya traducidos;
 * `speak`: función de voz; `settings`: ajustes del panel admin; `dev`: activa el modo desarrollo.
 * Devuelve la instancia (hay que llamar a game.destroy(true) al desmontar).
 */
export const createGame = ({ parent, assets, tx, speak, settings, dev = false }) => new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 800,
    height: 440,
    backgroundColor: '#17304a',
    banner: false,
    audio: { noAudio: true },
    // La CSP solo permite connect-src 'self': cargar imágenes como <img>, no por XHR/blob.
    loader: { imageLoadType: 'HTMLImageElement' },
    input: { activePointers: 3 },
    physics: { default: 'arcade', arcade: { gravity: { y: 1200 }, debug: false } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Menu, Level, End],
    callbacks: {
      preBoot: (game) => {
        // `dev`: null, o { level, god } (modo desarrollo: ver GAME.md).
        game.registry.set({ assets, tx, speak, settings, dev: dev ? { level: 0, god: false } : null });
      },
    },
   });
