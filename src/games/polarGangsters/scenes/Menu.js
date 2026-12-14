import Phaser from 'phaser';

export const HEROES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
export const VILLAINS = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
export const FONT = { fontFamily: 'system-ui, sans-serif', fontStyle: 'bold' };

export default class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const tx = this.registry.get('tx');
    const settings = this.registry.get('settings');
    const { width: W, height: H } = this.scale;
    this.add.image(0, 0, 'bg').setOrigin(0);

    this.add.text(W / 2, 34, tx.title, { ...FONT, fontSize: '38px', color: '#fff', stroke: '#d6294f', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(W / 2, 80, tx.pick, { ...FONT, fontSize: '20px', color: '#e8fff4' }).setOrigin(0.5);

    HEROES.forEach((key, i) => {
      const x = W / 2 + ((i % 3) - 1) * 170;
      const y = 175 + Math.floor(i / 3) * 135;
      const card = this.add.rectangle(x, y, 140, 120, 0x17304a, 0.75).setStrokeStyle(3, 0xe8fff4, 0.5).setInteractive({ useHandCursor: true });
      const img = this.add.image(x, y - 8, key);
      img.setScale(70 / img.height);
      this.add.text(x, y + 46, tx.heroes[key], { ...FONT, fontSize: '13px', color: '#fff' }).setOrigin(0.5);
      card.on('pointerover', () => { card.setStrokeStyle(3, 0xd6294f, 1); this.tweens.add({ targets: img, scale: img.scale * 1.12, duration: 120, yoyo: true }); });
      card.on('pointerout', () => card.setStrokeStyle(3, 0xe8fff4, 0.5));
      card.on('pointerup', () => this.scene.start('Level', { level: 0, hero: key, coins: 0, lives: settings.lives }));
    });

    this.add.text(W / 2, H - 28, tx.controls, {
      ...FONT, fontSize: '14px', color: '#e8fff4', align: 'center', wordWrap: { width: W - 60 },
    }).setOrigin(0.5);
  }
}
