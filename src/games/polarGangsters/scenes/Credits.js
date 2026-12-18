import Phaser from 'phaser';
import { FONT } from './Menu';

// Créditos: se ven tras la pantalla de victoria. Desplazamiento automático (tocar acelera; la ✕ salta).
export default class Credits extends Phaser.Scene {
  constructor() { super('Credits'); }

  init(data) { this.d = data; }

  create() {
    const tx = this.registry.get('tx');
    const { width: W, height: H } = this.scale;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.tweens.timeScale = 1; // el toque para acelerar no debe quedarse puesto para la próxima vez
    this.registry.get('music')?.start('menu');
    this.add.rectangle(0, 0, W, H, 0x0a1f33).setOrigin(0);
    // Estrellas
    for (let i = 0; i < 60; i += 1) {
      const st = this.add.circle(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), Phaser.Math.Between(1, 2), 0xffffff, Phaser.Math.FloatBetween(0.3, 0.9));
      if (!reduced) this.tweens.add({ targets: st, alpha: 0.1, yoyo: true, repeat: -1, duration: Phaser.Math.Between(700, 1800), delay: Phaser.Math.Between(0, 1000) });
    }

    // Bloques: [rol, nombre/es]
    const blocks = [
      [tx.creditsDesign, 'Luis Figueira'],
      [tx.creditsArt, 'Polar Gangsters'],
      [tx.creditsSound, tx.creditsSynth],
      ['Engine', 'Phaser 4'],
    ];
    const items = [];
    let y = 0;
    const title = this.add.text(W / 2, y, 'Polar Gangsters: Adventure', { ...FONT, fontSize: '38px', color: '#ffd84a', stroke: '#d6294f', strokeThickness: 7 }).setOrigin(0.5);
    items.push(title);
    y += 54;
    items.push(this.add.text(W / 2, y, tx.credits, { ...FONT, fontSize: '22px', color: '#9fe7ff' }).setOrigin(0.5));
    y += 80;
    blocks.forEach(([role, who]) => {
      items.push(this.add.text(W / 2, y, role, { ...FONT, fontSize: '18px', color: '#9fe7ff' }).setOrigin(0.5));
      items.push(this.add.text(W / 2, y + 30, who, { ...FONT, fontSize: '26px', color: '#fff' }).setOrigin(0.5));
      y += 100;
    });
    // Pingüinos
    ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].forEach((k, i) => {
      const im = this.add.image(W / 2 + (i - 2.5) * 90, y + 40, k);
      im.setScale(70 / im.height);
      items.push(im);
    });
    y += 120;
    items.push(this.add.text(W / 2, y, tx.creditsThanks, { ...FONT, fontSize: '24px', color: '#ffd84a', align: 'center', wordWrap: { width: W - 120 } }).setOrigin(0.5));
    y += 70;

    const root = this.add.container(0, H + 20, items);
    const total = y + H + 20;
    let done = false;
    const finish = () => { if (done) return; done = true; this.scene.start('Menu'); };
    const run = () => {
      this.tweens.add({ targets: root, y: -y + H * 0.35, duration: reduced ? 1 : total * 20, ease: 'Linear', onComplete: () => this.time.delayedCall(2500, finish) });
    };
    run();
    this.input.on('pointerdown', () => { this.tweens.timeScale = this.tweens.timeScale > 1 ? 1 : 5; }); // toque: acelera
    const skip = this.add.text(W - 14, H - 12, '✕', { ...FONT, fontSize: '22px', color: '#fff' }).setOrigin(1).setAlpha(0.7).setInteractive({ useHandCursor: true });
    skip.on('pointerdown', (p, lx, ly, e) => { e.stopPropagation(); finish(); });
  }
}
