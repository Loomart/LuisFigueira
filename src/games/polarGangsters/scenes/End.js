import Phaser from 'phaser';
import { FONT, VILLAINS } from './Menu';

export default class End extends Phaser.Scene {
  constructor() { super('End'); }

  init(data) { this.d = data; }

  create() {
    const tx = this.registry.get('tx');
    const speak = this.registry.get('speak');
    const { width: W, height: H } = this.scale;
    const { win, hero, coins } = this.d;
    this.add.image(0, 0, 'bg').setOrigin(0);

    const key = win ? hero : VILLAINS[Math.floor(Math.random() * VILLAINS.length)];
    const img = this.add.image(W / 2, 150, key);
    img.setScale(150 / img.height);
    if (win) this.tweens.add({ targets: img, y: 135, yoyo: true, repeat: -1, duration: 450 });

    const msg = win ? tx.win : tx.lose;
    this.add.text(W / 2, 270, msg, { ...FONT, fontSize: '34px', color: '#fff', stroke: '#d6294f', strokeThickness: 7 }).setOrigin(0.5);
    const coin = this.add.image(W / 2 - 46, 318, 'coin');
    coin.setScale(30 / coin.height);
    this.add.text(W / 2 - 24, 318, String(coins), { ...FONT, fontSize: '26px', color: '#ffd84a' }).setOrigin(0, 0.5);

    const btn = this.add.rectangle(W / 2, H - 52, 220, 46, 0xd6294f).setStrokeStyle(3, 0xffffff).setInteractive({ useHandCursor: true });
    this.add.text(W / 2, H - 52, tx.again, { ...FONT, fontSize: '20px', color: '#fff' }).setOrigin(0.5);
    btn.on('pointerup', () => this.scene.start('Menu'));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Menu'));

    speak?.(msg);
  }
}
