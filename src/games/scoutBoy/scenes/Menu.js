import Phaser from 'phaser';

export const FONT = { fontFamily: 'system-ui, sans-serif', fontStyle: 'bold' };

export default class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const tx = this.registry.get('tx');
    const { width: W, height: H } = this.scale;
    this.add.rectangle(0, 0, W, H, 0x2b5d34).setOrigin(0);
    this.add.rectangle(0, H - 70, W, 70, 0x7a4e2d).setOrigin(0);
    this.add.rectangle(0, H - 70, W, 10, 0x4fa83d).setOrigin(0);

    this.add.text(W / 2, 50, tx.title, { ...FONT, fontSize: '40px', color: '#fff', stroke: '#8a2a1a', strokeThickness: 8 }).setOrigin(0.5);
    const boy = this.add.sprite(W / 2, H - 70, 'idle').setOrigin(0.5, 1);
    boy.setScale(190 / boy.height);
    this.tweens.add({ targets: boy, scaleY: boy.scaleY * 1.03, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const play = this.add.text(W / 2, 270, `▶ ${tx.play}`, { ...FONT, fontSize: '30px', color: '#fff', backgroundColor: '#8a2a1a', padding: { x: 22, y: 10 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    play.on('pointerup', () => this.scene.start('Level', { level: 0 }));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Level', { level: 0 }));
    this.add.text(W / 2, 330, tx.controls, { ...FONT, fontSize: '15px', color: '#fff2c4', align: 'center', wordWrap: { width: 600 } }).setOrigin(0.5);
  }
}
