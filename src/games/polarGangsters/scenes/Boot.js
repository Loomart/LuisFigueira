import Phaser from 'phaser';
import { makeTextures } from '../textures';
import { TILE } from '../levels';
import { createMusic } from '../music';
import { createSfx } from '../sfx';
import { createPrefs } from '../prefs';

export default class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const assets = this.registry.get('assets'); // { nombre: url }
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 100, height / 2, 0, 12, 0xe8fff4).setOrigin(0, 0.5);
    this.load.on('progress', (p) => { bar.width = 200 * p; });
    Object.entries(assets).forEach(([key, url]) => this.load.image(key, url));
  }

  create() {
    makeTextures(this, TILE, this.scale.width, this.scale.height);
    // La música vive en el registry para conservar el silencio entre escenas.
    const music = createMusic();
    this.registry.set('music', music);
    // Animaciones de efectos (fotogramas recortados de la hoja: fire1-3 y exp1-5).
    if (!this.anims.exists('fireball')) {
      this.anims.create({ key: 'fireball', frames: ['fire1', 'fire2', 'fire3'].map((key) => ({ key })), frameRate: 14, repeat: -1 });
      // Giro de la moneda: de frente, girando, de canto, girando al otro lado y de frente (coin1 y coin5 son iguales: el frente se mantiene un instante).
      this.anims.create({ key: 'coinSpin', frames: ['coin1', 'coin2', 'coin3', 'coin4', 'coin5'].map((key) => ({ key })), frameRate: 10, repeat: -1 });
      this.anims.create({ key: 'explode', frames: ['exp1', 'exp2', 'exp3', 'exp4', 'exp5'].map((key) => ({ key })), frameRate: 18, repeat: 0 });
    }
    const sfx = createSfx();
    this.registry.set('sfx', sfx);
    // Volúmenes, silencios y tiempo base: los cambia la escena Settings.
    this.registry.set('prefs', createPrefs({
      store: this.registry.get('prefsStore'),
      music,
      sfx,
      defaultTime: this.registry.get('settings').timeLimit,
    }));
    this.game.events.once('destroy', () => { music.destroy(); sfx.destroy(); });
    this.scene.start('Menu');
  }
}
