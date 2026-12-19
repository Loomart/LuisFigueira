import Phaser from 'phaser';
import { FONT, VILLAINS } from './Menu';

export default class End extends Phaser.Scene {
  constructor() { super('End'); }

  init(data) { this.d = data; }

  create() {
    const tx = this.registry.get('tx');
    const speak = this.registry.get('speak');
    const { width: W, height: H } = this.scale;
    const { win, hero, coins, reason, level } = this.d;
    this.registry.get('music')?.stop();
    this.add.image(0, 0, 'bg').setOrigin(0);

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const sfx = this.registry.get('sfx');
    if (win) this.celebrate(W, H, reduced, sfx);

    const key = win ? hero : VILLAINS[Math.floor(Math.random() * VILLAINS.length)];
    const img = this.add.image(W / 2, 128, key);
    img.setScale(150 / img.height);
    img.setDepth(5);
    if (win) {
      this.tweens.add({ targets: img, y: 113, yoyo: true, repeat: -1, duration: 450 });
      if (!reduced) this.tweens.add({ targets: img, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 300 });
      // Corona dorada sobre el héroe
      const cr = this.add.graphics().setDepth(6);
      cr.fillStyle(0xffd84a, 1).fillPoints([{ x: -26, y: 0 }, { x: -26, y: -30 }, { x: -13, y: -14 }, { x: 0, y: -38 }, { x: 13, y: -14 }, { x: 26, y: -30 }, { x: 26, y: 0 }], true);
      cr.lineStyle(3, 0xb8860b, 1).strokePoints([{ x: -26, y: 0 }, { x: -26, y: -30 }, { x: -13, y: -14 }, { x: 0, y: -38 }, { x: 13, y: -14 }, { x: 26, y: -30 }, { x: 26, y: 0 }], true);
      cr.fillStyle(0xd6294f, 1).fillCircle(0, -8, 5);
      cr.setPosition(W / 2, 128 - 75);
      this.tweens.add({ targets: cr, y: 113 - 75, yoyo: true, repeat: -1, duration: 450 });
      this.tweens.add({ targets: cr, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 300 });
    }

    const msg = win ? tx.win : (reason === 'time' ? tx.timeUp : tx.lose);
    const title = this.add.text(W / 2, 250, msg, { ...FONT, fontSize: win ? '44px' : '34px', color: win ? '#ffd84a' : '#fff', stroke: '#d6294f', strokeThickness: 8 }).setOrigin(0.5).setDepth(5);
    if (win && !reduced) this.tweens.add({ targets: title, scale: { from: 0.2, to: 1 }, duration: 700, ease: 'Back.easeOut', onComplete: () => this.tweens.add({ targets: title, scale: 1.08, yoyo: true, repeat: -1, duration: 600 }) });
    const coin = this.add.sprite(W / 2 - 46, 298, 'coin1').play('coinSpin').setDepth(5);
    coin.setScale(30 / coin.height);
    this.add.text(W / 2 - 24, 298, String(coins), { ...FONT, fontSize: '26px', color: '#ffd84a' }).setOrigin(0, 0.5).setDepth(5);

    const button = (x, w, label, color, onTap) => {
      const b = this.add.rectangle(x, H - 40, w, 46, color).setStrokeStyle(3, 0xffffff).setInteractive({ useHandCursor: true }).setDepth(5);
      this.add.text(x, H - 40, label, { ...FONT, fontSize: '20px', color: '#fff' }).setOrigin(0.5).setDepth(6);
      b.on('pointerup', onTap);
    };
    let go = () => this.scene.start(win ? 'Credits' : 'Menu'); // tras ganar: créditos
    if (win || !Number.isInteger(level)) {
      button(W / 2, 220, win ? tx.credits : tx.again, 0xd6294f, () => go());
    } else {
      // Derrota: se puede repetir el mismo nivel (vidas nuevas, monedas a cero) en vez de volver al nivel 1.
      go = () => this.scene.start('Level', { level, hero, coins: 0, lives: this.registry.get('settings').lives });
      button(W / 2 - 84, 300, tx.retryLevel.replace('{{n}}', level + 1), 0xd6294f, () => go());
      button(W / 2 + 160, 150, tx.menu, 0x17304a, () => this.scene.start('Menu'));
    }
    this.input.keyboard.once('keydown-ENTER', () => go());
    this.input.keyboard?.once('keydown-SPACE', () => go()); // botón A del mando (src/lib/gamepad.js)

    speak?.(msg);
  }

  /** Celebración del final: rayos dorados, fuegos artificiales, confeti y fanfarria repetida. */
  celebrate(W, H, reduced, sfx) {
    this.add.rectangle(0, 0, W, H, 0xffc400, 0.22).setOrigin(0).setDepth(1);
    const rays = this.add.graphics().setPosition(W / 2, 128).setDepth(2).setAlpha(0.35);
    rays.fillStyle(0xfff3a0, 1);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      rays.fillTriangle(0, 0, Math.cos(a) * 700, Math.sin(a) * 700, Math.cos(a + 0.18) * 700, Math.sin(a + 0.18) * 700);
    }
    if (reduced) { sfx?.play('win'); return; }
    this.tweens.add({ targets: rays, angle: 360, duration: 14000, repeat: -1 });
    this.tweens.add({ targets: this.cameras.main, zoom: { from: 1.06, to: 1 }, duration: 900, ease: 'Cubic.easeOut' });
    this.cameras.main.flash(500, 255, 240, 160);
    // Fanfarria en bucle
    sfx?.play('win');
    this.time.addEvent({ delay: 1500, repeat: 4, callback: () => sfx?.play('win') });
    // Fuegos artificiales
    const COLORS = [0xff4f6d, 0xffd84a, 0x4fd8ff, 0x7dffb0, 0xffffff, 0xc77dff];
    const burst = () => {
      const x = Phaser.Math.Between(70, W - 70);
      const y = Phaser.Math.Between(40, 200);
      const col = Phaser.Utils.Array.GetRandom(COLORS);
      sfx?.play('boom');
      for (let i = 0; i < 22; i += 1) {
        const a = (i / 22) * Math.PI * 2;
        const d = Phaser.Math.Between(50, 95);
        const dot = this.add.circle(x, y, 4, col).setDepth(3);
        this.tweens.add({ targets: dot, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 24, alpha: 0, scale: 0.3, duration: 900, ease: 'Cubic.easeOut', onComplete: () => dot.destroy() });
      }
    };
    burst();
    this.time.addEvent({ delay: 550, loop: true, callback: burst });
    // Confeti que cae sin parar
    const drop = () => {
      const r = this.add.rectangle(Phaser.Math.Between(0, W), -10, Phaser.Math.Between(6, 11), Phaser.Math.Between(10, 16), Phaser.Utils.Array.GetRandom(COLORS)).setDepth(4);
      this.tweens.add({ targets: r, y: H + 20, x: r.x + Phaser.Math.Between(-80, 80), angle: Phaser.Math.Between(-540, 540), duration: Phaser.Math.Between(2200, 4200), onComplete: () => r.destroy() });
    };
    for (let i = 0; i < 40; i += 1) this.time.delayedCall(i * 30, drop);
    this.time.addEvent({ delay: 70, loop: true, callback: drop });
  }
}
