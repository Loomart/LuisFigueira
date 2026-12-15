import Phaser from 'phaser';
import Boot from './scenes/Boot';
import Menu from './scenes/Menu';
import Level from './scenes/Level';
import End from './scenes/End';
import Credits from './scenes/Credits';
import Settings from './scenes/Settings';

/**
 * Crea el juego Phaser dentro de `parent`.
 * `assets`: { clave: url } de los sprites; `tx`: textos ya traducidos;
 * `speak`: función de voz; `settings`: ajustes del panel admin; `dev`: activa el modo desarrollo; `prefsStore`: { load, save } para guardar preferencias.
 * Devuelve la instancia (hay que llamar a game.destroy(true) al desmontar).
 */
export const createGame = ({ parent, assets, tx, speak, settings, dev = false, prefsStore = null }) => new Phaser.Game({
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
    // fps 240 (no 60): con la física a 60 Hz, en pantallas de 120-240 Hz el mundo se movía a saltos al seguirlo la
    // cámara y se veía doble (efecto fantasma). Ver GAME.md.
    physics: { default: 'arcade', arcade: { gravity: { y: 1200 }, debug: false, fps: 240 } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Menu, Level, End, Credits, Settings],
    callbacks: {
      preBoot: (game) => {
        // `dev`: null, o { level, god } (modo desarrollo: ver GAME.md).
        game.registry.set({ assets, tx, speak, settings, prefsStore, dev: dev ? { level: 0, god: false } : null });
      },
    },
   });
