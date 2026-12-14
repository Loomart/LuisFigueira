import Phaser from 'phaser';
import { makeTextures } from '../textures';
import { TILE } from '../levels';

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
    this.scene.start('Menu');
  }
}
