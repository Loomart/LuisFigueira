import Phaser from 'phaser';
import { TILE } from '../levels';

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

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 100, height / 2, 0, 12, 0xfff2c4).setOrigin(0, 0.5);
    this.load.on('progress', (p) => { bar.width = 200 * p; });
    Object.entries(this.registry.get('assets')).forEach(([key, url]) => this.load.image(key, url));
  }

  create() {
    // Textura del bloque de tierra con hierba (generada, sin assets).
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x7a4e2d).fillRect(0, 0, TILE, TILE);
    g.fillStyle(0x5d3a20).fillRect(0, TILE - 4, TILE, 4);
    g.fillStyle(0x4fa83d).fillRect(0, 0, TILE, 9);
    g.fillStyle(0x6cc654).fillRect(0, 0, TILE, 4);
    g.generateTexture('tile', TILE, TILE);
    g.destroy();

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
