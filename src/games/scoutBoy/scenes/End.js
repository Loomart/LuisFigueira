import Phaser from 'phaser';
import { FONT, setupView } from './Menu';
import { addBackground, scrollLayers } from '../backgrounds';
import { TILE, VIEW_W, VIEW_H, RES } from '../levels';
import { play as sfx } from '../sfx';

/**
 * Pantalla final (como `End` de Polar Gangsters): victoria del nivel o game over.
 * Datos: { win, reason ('lives' | 'time'), coins, lives, next }. `next` es la escena Level a la que
 * lleva el botón principal (siguiente nivel tras ganar, reintentar tras perder), o null.
 */
export default class End extends Phaser.Scene {
  constructor() { super('End'); }

  init(data) { this.d = data; }

  create() {
    const tx = this.registry.get('tx');
    const music = this.registry.get('music');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setupView(this);
    const W = VIEW_W;
    const H = VIEW_H;
    const { win, reason, coins, lives, next } = this.d;
    music?.stop();
    scrollLayers(addBackground(this, H), 0);
    for (let c = 0; c * TILE < W; c += 1) {
      this.add.image(c * TILE, H - 80, 'world', 'top').setOrigin(0).setScale(1 / RES);
      this.add.image(c * TILE, H - 40, 'world', 'dirt').setOrigin(0).setScale(1 / RES);
    }
    if (win && !reduced) this.celebrate(W, H);

    // El scout: sonriente si gana, tumbado (animación de muerte) si pierde.
    const boy = this.add.sprite(W / 2, 250, 'idle').setOrigin(0.5, 1).setScale(1 / RES).setDepth(5);
    if (!win) {
      boy.play('die');
    } else if (!reduced) {
      this.tweens.add({ targets: boy, y: 240, yoyo: true, repeat: -1, duration: 450, ease: 'Sine.inOut' });
    }

    const msg = win ? tx.win : (reason === 'time' ? tx.timeUp : tx.gameOver);
    this.add.text(W / 2, 56, msg, { ...FONT, fontSize: win ? '44px' : '38px', color: win ? '#ffe9a8' : '#fff', stroke: '#4a2210', strokeThickness: 9 })
      .setOrigin(0.5).setDepth(6);

    // Marcador: monedas y vidas que quedan.
    this.add.sprite(W / 2 - 110, 290, 'world', 'coin0').setScale(1 / RES).setDepth(6).play({ key: 'coin', startFrame: 0 });
    this.add.text(W / 2 - 86, 290, String(coins), { ...FONT, fontSize: '28px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 5 }).setOrigin(0, 0.5).setDepth(6);
    this.add.text(W / 2 + 40, 290, `${tx.livesLabel} ${String(lives).padStart(2, '0')}`, { ...FONT, fontSize: '28px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 5 }).setOrigin(0, 0.5).setDepth(6);

    // Botones: principal (siguiente nivel / reintentar / menú) y menú.
    const primaryLabel = next ? (win ? tx.next : tx.retry) : tx.menuBtn;
    const primary = () => (next ? this.scene.start('Level', next) : this.scene.start('Menu'));
    this.button(next ? W / 2 - 120 : W / 2, H - 104, `▶ ${primaryLabel}`, 0x2e7d4a, primary);
    if (next) {
      this.button(W / 2 + 120, H - 104, tx.menuBtn, 0x6b2f14, () => this.scene.start('Menu'));
    }
    this.input.keyboard.once('keydown-ENTER', primary);
    this.input.keyboard?.once('keydown-SPACE', primary); // botón A del mando (src/lib/gamepad.js)

    sfx(win ? 'win' : 'die');
  }

  /** Botón de texto con marco (estilo de los botones del menú). */
  button(x, y, label, color, onClick) {
    const bg = this.add.rectangle(x, y, 230, 44, color).setStrokeStyle(3, 0xffe9a8, 0.9).setDepth(6).setInteractive({ useHandCursor: true });
    this.add.text(x, y, label, { ...FONT, fontSize: '20px', color: '#fff' }).setOrigin(0.5).setDepth(7);
    bg.on('pointerover', () => bg.setAlpha(0.85));
    bg.on('pointerout', () => bg.setAlpha(1));
    bg.on('pointerup', onClick);
    return bg;
  }

  /** Victoria: rayos dorados, confeti y fuegos artificiales (sin reproducir una animación pesada). */
  celebrate(W, H) {
    const COLORS = [0xff4f6d, 0xffd84a, 0x4fd8ff, 0x7dffb0, 0xffffff, 0xc77dff];
    this.add.rectangle(0, 0, W, H, 0xffc400, 0.12).setOrigin(0).setDepth(1);
    const rays = this.add.graphics().setPosition(W / 2, 290).setDepth(2).setAlpha(0.22);
    rays.fillStyle(0xfff3a0, 1);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      rays.fillTriangle(0, 0, Math.cos(a) * 700, Math.sin(a) * 700, Math.cos(a + 0.18) * 700, Math.sin(a + 0.18) * 700);
    }
    this.tweens.add({ targets: rays, angle: 360, duration: 14000, repeat: -1 });
    const burst = () => {
      const x = Phaser.Math.Between(70, W - 70);
      const y = Phaser.Math.Between(40, 170);
      const col = Phaser.Utils.Array.GetRandom(COLORS);
      for (let i = 0; i < 20; i += 1) {
        const a = (i / 20) * Math.PI * 2;
        const d = Phaser.Math.Between(40, 85);
        const dot = this.add.circle(x, y, 4, col).setDepth(3);
        this.tweens.add({ targets: dot, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 20, alpha: 0, scale: 0.3, duration: 900, ease: 'Cubic.easeOut', onComplete: () => dot.destroy() });
      }
    };
    burst();
    this.time.addEvent({ delay: 600, loop: true, callback: burst });
    const drop = () => {
      const r = this.add.rectangle(Phaser.Math.Between(0, W), -10, Phaser.Math.Between(6, 10), Phaser.Math.Between(10, 14), Phaser.Utils.Array.GetRandom(COLORS)).setDepth(4);
      this.tweens.add({ targets: r, y: H + 20, x: r.x + Phaser.Math.Between(-80, 80), angle: Phaser.Math.Between(-540, 540), duration: Phaser.Math.Between(2200, 4000), onComplete: () => r.destroy() });
    };
    for (let i = 0; i < 30; i += 1) this.time.delayedCall(i * 40, drop);
    this.time.addEvent({ delay: 120, loop: true, callback: drop });
  }
}
