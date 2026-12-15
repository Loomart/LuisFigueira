import Phaser from 'phaser';
import { ROWS, TILE, TILE_PX } from '../levels';
import { makeDesert } from '../backgrounds';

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

// Frames de la hoja `tiles` (rejilla de 80 px, reducida de Platform-Tiles160): [columna, fila].
export const TILE_FRAMES = {
  top: [1, 0], dirt: [1, 1], spikes: [6, 1], crate: [7, 1], ladder: [9, 2], chest: [6, 3], chestOpen: [7, 3], key: [8, 3], star: [6, 4],
  coin0: [0, 4], coin1: [1, 4], coin2: [2, 4], coin3: [3, 4], coin4: [4, 4], coin5: [5, 4],
  heart: [0, 5], heartHalf: [7, 5], heartEmpty: [8, 5],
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
    // Hoja `tiles` (Platform Tiles 64 px recoloreada a desierto): se definen sus frames por nombre [columna, fila].
    const tiles = this.textures.get('tiles');
    Object.entries(TILE_FRAMES).forEach(([name, [c, r]]) => tiles.add(name, 0, c * TILE_PX, r * TILE_PX, TILE_PX, TILE_PX));
    makeDesert(this, ROWS * TILE);
    this.anims.create({ key: 'coin', frames: ['coin0', 'coin1', 'coin2', 'coin3', 'coin4', 'coin5'].map((frame) => ({ key: 'tiles', frame })), frameRate: 10, repeat: -1 });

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
