import Phaser from 'phaser';
import { LEVELS } from '../levels';

export const HEROES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
export const VILLAINS = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
export const FONT = { fontFamily: 'system-ui, sans-serif', fontStyle: 'bold' };

/** Botón de ajustes (tres rayas): pausa la escena y abre `Settings` encima. */
export const openSettingsButton = (scene, x, y, r, from, fixed = false) => {
  const objs = [
    scene.add.circle(x, y, r, from === 'Menu' ? 0x17304a : 0x0d3b56, from === 'Menu' ? 0.6 : 0.7).setStrokeStyle(2, 0xe8fff4, 0.6).setInteractive({ useHandCursor: true }),
    ...[-6, 0, 6].map((dy) => scene.add.rectangle(x, y + dy * (r / 22 + 0.2), r * 0.9, 3, 0xffffff)),
  ];
  if (fixed) objs.forEach((o) => o.setScrollFactor(0).setDepth(150));
  objs[0].on('pointerup', () => { scene.scene.pause(); scene.scene.launch('Settings', { from }); });
  return objs;
};

export default class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const tx = this.registry.get('tx');
    const settings = this.registry.get('settings');
    const { width: W, height: H } = this.scale;
    this.add.image(0, 0, 'bg').setOrigin(0);

    this.add.text(W / 2, 34, tx.title, { ...FONT, fontSize: '38px', color: '#fff', stroke: '#d6294f', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(W / 2, 80, tx.pick, { ...FONT, fontSize: '20px', color: '#e8fff4' }).setOrigin(0.5);

    // Música de fondo (el navegador puede bloquearla hasta el primer gesto).
    const music = this.registry.get('music');
    music.start();
    this.input.once('pointerdown', () => music.start());
    // No se para al salir: Level pide la pista 'game' y la cambia con un fundido.
    const prefs = this.registry.get('prefs');
    const btn = this.add.circle(W - 34, 30, 22, 0x17304a, 0.6).setStrokeStyle(2, 0xe8fff4, 0.6).setInteractive({ useHandCursor: true });
    const note = this.add.text(W - 34, 30, '♪', { ...FONT, fontSize: '28px', color: '#fff' }).setOrigin(0.5);
    const strike = this.add.rectangle(W - 34, 30, 34, 4, 0xd6294f).setAngle(-45);
    const paint = () => { strike.setVisible(prefs.get('musicMuted')); note.setAlpha(prefs.get('musicMuted') ? 0.5 : 1); };
    paint();
    btn.on('pointerup', () => { // ♪ silencia SOLO la música (los efectos se ajustan en ajustes)
      prefs.set('musicMuted', !prefs.get('musicMuted'));
      if (!prefs.get('musicMuted')) music.start();
      paint();
    });
    openSettingsButton(this, W - 86, 30, 22, 'Menu');

    const dev = this.registry.get('dev');
    if (dev) this.buildDev(dev);

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    HEROES.forEach((key, i) => {
      const x = W / 2 + ((i % 3) - 1) * 170;
      const y = 175 + Math.floor(i / 3) * 135;
      const card = this.add.rectangle(x, y, 140, 120, 0x17304a, 0.75).setStrokeStyle(3, 0xe8fff4, 0.5).setInteractive({ useHandCursor: true });
      const baseY = y + 24;
      const img = this.add.image(x, baseY, key).setOrigin(0.5, 1); // pivote en los pies
      const base = 70 / img.height;
      img.setScale(base);
      this.add.text(x, y + 46, tx.heroes[key], { ...FONT, fontSize: '13px', color: '#fff' }).setOrigin(0.5);

      // Reposo: respira (estira/encoge) y se balancea, cada uno con su ritmo.
      if (!reduced) {
        this.tweens.add({
          targets: img, scaleY: base * 1.06, scaleX: base * 0.97,
          duration: 700 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 120,
        });
        this.tweens.add({
          targets: img, angle: { from: -2.5, to: 2.5 },
          duration: 1100 + i * 110, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 80,
        });
      }

      // Saltito al pasar el cursor (no se acumula si ya está saltando).
      let hopping = false;
      const hop = () => {
        if (hopping) return;
        hopping = true;
        this.tweens.add({
          targets: img, y: baseY - 14, duration: 160, yoyo: true, ease: 'Quad.easeOut',
          onComplete: () => { hopping = false; },
        });
      };
      card.on('pointerover', () => {
        card.setStrokeStyle(3, 0xd6294f, 1);
        if (!reduced) hop();
      });
      card.on('pointerout', () => card.setStrokeStyle(3, 0xe8fff4, 0.5));
      card.on('pointerup', () => {
        card.disableInteractive();
        this.registry.get('sfx').play('select');
        const start = () => this.scene.start('Level', { level: dev ? dev.level : 0, hero: key, coins: 0, lives: settings.lives });
        if (reduced) { start(); return; }
        this.tweens.killTweensOf(img);
        img.setAngle(0).setScale(base).setY(baseY);
        this.tweens.add({ targets: img, y: baseY - 40, scaleX: base * 0.9, scaleY: base * 1.15, duration: 220, yoyo: true, ease: 'Quad.easeOut', onComplete: start });
      });
    });

    if (!dev) { // en modo dev el hueco lo ocupa el selector de nivel
      this.add.text(W / 2, H - 28, tx.controls, {
        ...FONT, fontSize: '14px', color: '#e8fff4', align: 'center', wordWrap: { width: W - 60 },
      }).setOrigin(0.5);
    }
  }

  /** Modo desarrollo: elegir el nivel de salida (y ser inmortal) para no tener que pasarlos todos. Solo en inglés a propósito. */
  buildDev(dev) {
    const y = 396;
    this.add.text(14, y, 'DEV', { ...FONT, fontSize: '14px', color: '#ffd84a' }).setOrigin(0, 0.5);
    const paint = [];
    LEVELS.forEach((lv, i) => {
      const x = 70 + i * 36;
      const box = this.add.rectangle(x, y, 32, 26, 0x17304a, 0.9).setStrokeStyle(2, 0xe8fff4, 0.6).setInteractive({ useHandCursor: true });
      this.add.text(x, y, lv.boss ? 'B' : String(i + 1), { ...FONT, fontSize: '13px', color: '#fff' }).setOrigin(0.5);
      box.on('pointerup', () => { dev.level = i; paint.forEach((f) => f()); });
      paint.push(() => box.setFillStyle(dev.level === i ? 0xd6294f : 0x17304a, 0.9));
    });
    const gx = 70 + LEVELS.length * 36 + 40;
    const god = this.add.rectangle(gx, y, 76, 26, 0x17304a, 0.9).setStrokeStyle(2, 0xe8fff4, 0.6).setInteractive({ useHandCursor: true });
    const godText = this.add.text(gx, y, '', { ...FONT, fontSize: '12px', color: '#fff' }).setOrigin(0.5);
    const paintGod = () => { god.setFillStyle(dev.god ? 0x2e9d5a : 0x17304a, 0.9); godText.setText(dev.god ? 'GOD: ON' : 'GOD: off'); };
    god.on('pointerup', () => { dev.god = !dev.god; paintGod(); });
    paint.push(paintGod);
    paint.forEach((f) => f());
  }
}
