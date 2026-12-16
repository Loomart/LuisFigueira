import Phaser from 'phaser';
import { ROWS, TILE } from '../levels';
import { WORLD_FRAMES } from '../worldFrames';
import { makeDesert } from '../backgrounds';
import { createMusic } from '../music';
import { createSfx } from '../sfx';
import { createPrefs } from '../prefs';
import { makeProps } from '../props';
import { makeBossArt } from '../boss';

// Fotogramas por animación (nombre-000N.png) y su velocidad. Los sueltos (idle, jump, hurt, slide) llevan un solo frame.
const ANIMS = {
  walk: { n: 8, fps: 11, loop: true },
  run: { n: 8, fps: 18, loop: true },
  attack: { n: 4, fps: 14, loop: false },
  climb: { n: 6, fps: 10, loop: true },
  die: { n: 4, fps: 8, loop: false },
  dizzy: { n: 3, fps: 6, loop: true },
  fall: { n: 3, fps: 10, loop: true },
};

export default class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  /**
   * Mide, para cada fotograma de `key`, la altura de la cabeza sobre el borde inferior del lienzo y el hueco bajo los pies, y devuelve
   * los datos con los que `Level` calcula el desplazamiento vertical que mantiene la cabeza casi quieta (`BOB_STRENGTH`)
   * y apoya el pie más bajo en el suelo. Los lienzos de cada animación miden igual y se anclan por abajo, así que el vaivén
   * viene de que el propio ciclo sube/baja el cuerpo (fases con los pies en el aire).
   */
  measureBob(key, n) {
    const rows = Array.from({ length: n }, (_, i) => {
      const img = this.textures.get(`${key}-${String(i + 1).padStart(4, '0')}`).getSourceImage();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const a = ctx.getImageData(0, 0, c.width, c.height).data;
      const rowHas = (y) => { for (let x = 0; x < c.width; x += 1) if (a[(y * c.width + x) * 4 + 3] > 40) return true; return false; };
      let top = 0;
      while (top < c.height && !rowHas(top)) top += 1;
      let bottom = c.height - 1;
      while (bottom > top && !rowHas(bottom)) bottom -= 1;
      return { head: c.height - top, gap: c.height - 1 - bottom };
    });
    const mean = rows.reduce((s, r) => s + r.head, 0) / n;
    return { rows, mean };
  }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 100, height / 2, 0, 12, 0xfff2c4).setOrigin(0, 0.5);
    this.load.on('progress', (p) => { bar.width = 200 * p; });
    Object.entries(this.registry.get('assets')).forEach(([key, url]) => this.load.image(key, url));
  }

  create() {
    // Atlas `world` (suelo, plataformas, props, monedas, HUD): sus frames están en worldFrames.js.
    const world = this.textures.get('world');
    Object.entries(WORLD_FRAMES).forEach(([name, [x, y, w, h]]) => world.add(name, 0, x, y, w, h));
    makeDesert(this, ROWS * TILE);
    makeProps(this);
    makeBossArt(this);
    this.anims.create({ key: 'coin', frames: ['coin0', 'coin1', 'coin2', 'coin3', 'coin4', 'coin5'].map((frame) => ({ key: 'world', frame })), frameRate: 10, repeat: -1 });
    // Música y efectos viven en el registro (el silencio se conserva entre escenas) y se cierran con el juego.
    const music = createMusic();
    const sfx = createSfx();
    this.registry.set({ music, sfx });
    this.registry.set('prefs', createPrefs({ store: this.registry.get('prefsStore'), music, sfx }));
    this.game.events.once('destroy', () => { music.destroy(); sfx.destroy(); });

    // Compensación del vaivén vertical de las animaciones (ver `measureBob`): el ciclo de correr sube y baja la cabeza ~5 u.
    this.registry.set('bob', { walk: this.measureBob('walk', ANIMS.walk.n), run: this.measureBob('run', ANIMS.run.n) });

    Object.entries(ANIMS).forEach(([key, { n, fps, loop }]) => {
      this.anims.create({
        key,
        frames: Array.from({ length: n }, (_, i) => ({ key: `${key}-${String(i + 1).padStart(4, '0')}` })),
        frameRate: fps,
        repeat: loop ? -1 : 0,
      });
    });
    this.scene.start('Menu');
  }
}
