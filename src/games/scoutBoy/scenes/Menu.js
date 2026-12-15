import Phaser from 'phaser';
import { addBackground, scrollLayers } from '../backgrounds';
import { TILE, TILE_PX, VIEW_W, VIEW_H, RES } from '../levels';

/** Doble resolución: la cámara hace zoom RES con origen arriba a la izquierda, así las escenas siguen usando coordenadas lógicas (800×440). */
export const setupView = (scene) => scene.cameras.main.setOrigin(0, 0).setZoom(RES);

export const FONT = { fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'bold', resolution: RES };

export default class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const tx = this.registry.get('tx');
    setupView(this);
    const W = VIEW_W;
    const H = VIEW_H;
    scrollLayers(addBackground(this, H), 0);
    // Suelo de desierto con los tiles del juego.
    for (let c = 0; c * TILE < W; c += 1) {
      this.add.image(c * TILE, H - 80, 'tiles', 'top').setOrigin(0).setScale(TILE / TILE_PX);
      this.add.image(c * TILE, H - 40, 'tiles', 'dirt').setOrigin(0).setScale(TILE / TILE_PX);
    }

    this.add.text(W / 2, 50, tx.title, { ...FONT, fontSize: '46px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 9 }).setOrigin(0.5);
    const boy = this.add.sprite(W / 2, H - 80, 'idle').setOrigin(0.5, 1);
    boy.setScale(170 / boy.height);
    this.tweens.add({ targets: boy, scaleY: boy.scaleY * 1.03, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const play = this.add.text(W / 2, 125, `▶ ${tx.play}`, { ...FONT, fontSize: '30px', color: '#ffe9a8', backgroundColor: '#6b2f14', padding: { x: 22, y: 10 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    play.on('pointerup', () => this.scene.start('Level', { level: 0 }));
    this.input.keyboard?.once('keydown-ENTER', () => this.scene.start('Level', { level: 0 }));
    this.add.text(W / 2, 172, (window.matchMedia?.('(pointer: coarse)').matches ? tx.controlsTouch : tx.controls), { ...FONT, fontSize: '14px', color: '#4a2210', align: 'center', wordWrap: { width: 640 } }).setOrigin(0.5);
  }
}
