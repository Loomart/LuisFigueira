import Phaser from 'phaser';
import { VIEW_W, VIEW_H, RES } from './levels';
import Boot from './scenes/Boot';
import Menu from './scenes/Menu';
import Level from './scenes/Level';
import Settings from './scenes/Settings';
import End from './scenes/End';

/**
 * Crea el juego Phaser dentro de `parent`.
 * `assets`: { clave: url } de los sprites; `tx`: textos ya traducidos; `settings`: ajustes del panel admin.
 * Hay que llamar a game.destroy(true) al desmontar.
 */
export const createGame = ({ parent, assets, tx, settings, prefsStore = null, dev = false }) => new Phaser.Game({
  type: Phaser.AUTO,
  parent,
  width: VIEW_W * RES,
  height: VIEW_H * RES,
  backgroundColor: '#2b5d34',
  banner: false,
  audio: { noAudio: true },
  // La CSP solo permite connect-src 'self': cargar imágenes como <img>, no por XHR/blob.
  loader: { imageLoadType: 'HTMLImageElement' },
  input: { activePointers: 3 },
  // fps 240: evita el efecto fantasma en pantallas de alta frecuencia (ver GAME.md de polarGangsters).
  physics: { default: 'arcade', arcade: { gravity: { y: 1200 }, debug: false, fps: 240 } },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Menu, Level, Settings, End],
  callbacks: {
    // `dev`: null, o { level, god } (modo desarrollo: selector de nivel y GOD en el menú).
    preBoot: (game) => { game.registry.set({ assets, tx, settings, prefsStore, dev: dev ? { level: 0, god: false } : null }); },
  },
});
