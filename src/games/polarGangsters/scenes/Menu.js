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

  /** `resume`: true si se llega desde una partida en pausa (botón de casa de `Level`): se ofrece «Continuar». */
  init(data) { this.resuming = Boolean(data?.resume); }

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
    // Progreso guardado: se puede empezar en cualquier nivel ya alcanzado (por defecto, el último).
    const reached = Math.min(LEVELS.length - 1, prefs.get('reached'));
    this.startLevel = reached;
    const picker = !dev && reached > 0;
    if (picker) this.buildLevelPicker(tx, reached);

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
        const start = () => {
          this.scene.stop('Level'); // descarta la partida en pausa, si la había
          this.scene.start('Level', { level: dev ? dev.level : this.startLevel, hero: key, coins: 0, lives: settings.lives });
        };
        if (reduced) { start(); return; }
        this.tweens.killTweensOf(img);
        img.setAngle(0).setScale(base).setY(baseY);
        this.tweens.add({ targets: img, y: baseY - 40, scaleX: base * 0.9, scaleY: base * 1.15, duration: 220, yoyo: true, ease: 'Quad.easeOut', onComplete: start });
      });
    });

    if (this.resuming) this.buildResume(tx, music, dev, picker);

    if (!dev && !this.resuming) { // en modo dev el hueco lo ocupa el selector de nivel; con «Continuar» también
      this.add.text(W / 2, picker ? H - 20 : H - 28, tx.controls, {
        ...FONT, fontSize: picker ? '12px' : '14px', color: '#fff', stroke: '#0d3b56', strokeThickness: 3, align: 'center', wordWrap: { width: W - 60 },
      }).setOrigin(0.5);
    }
  }

  /** «◀ Nivel 12 ▶»: nivel en el que empieza la partida, de 1 al más alto alcanzado (`prefs.reached`). */
  buildLevelPicker(tx, reached) {
    const { width: W } = this.scale;
    const y = 387;
    this.add.rectangle(W / 2, y, 250, 28, 0x17304a, 0.85).setStrokeStyle(2, 0xe8fff4, 0.6);
    const label = this.add.text(W / 2, y, '', { ...FONT, fontSize: '16px', color: '#fff' }).setOrigin(0.5);
    const arrows = [-1, 1].map((d) => {
      const hit = this.add.circle(W / 2 + d * 104, y, 18, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      const t = this.add.text(W / 2 + d * 104, y, d < 0 ? '◀' : '▶', { ...FONT, fontSize: '18px', color: '#ffd84a' }).setOrigin(0.5);
      hit.on('pointerup', () => { this.startLevel = Math.min(reached, Math.max(0, this.startLevel + d)); paint(); });
      return { d, t };
    });
    const paint = () => {
      const boss = LEVELS[this.startLevel].boss;
      label.setText(`${boss ? '★ ' : ''}${tx.level.replace('{{n}}', this.startLevel + 1)}`).setColor(boss ? '#ffd84a' : '#fff');
      arrows.forEach(({ d, t }) => t.setAlpha((d < 0 ? this.startLevel > 0 : this.startLevel < reached) ? 1 : 0.3));
    };
    paint();
  }

  /** Botón «Continuar»: cierra el menú y reanuda la partida en pausa justo donde estaba. */
  buildResume(tx, music, dev, picker) {
    const { width: W, height: H } = this.scale;
    const small = dev || picker; // abajo hay menos sitio: selector dev o selector de nivel
    const y = small ? H - 18 : H - 30;
    const h = small ? 26 : 36;
    const cx = dev ? W - 140 : W / 2; // en modo dev el selector ocupa la izquierda
    const btn = this.add.rectangle(cx, y, 260, h, 0x2e9d5a).setStrokeStyle(3, 0xffffff).setInteractive({ useHandCursor: true });
    this.add.text(cx, y, `▶  ${tx.resume}`, { ...FONT, fontSize: small ? '16px' : '20px', color: '#fff' }).setOrigin(0.5);
    btn.on('pointerover', () => btn.setFillStyle(0x38b86a));
    btn.on('pointerout', () => btn.setFillStyle(0x2e9d5a));
    const go = () => {
      music.start('game');
      this.scene.stop();
      this.scene.resume('Level');
    };
    btn.on('pointerup', go);
    this.input.keyboard.once('keydown-ENTER', go);
    this.input.keyboard?.once('keydown-SPACE', go); // botón A del mando (src/lib/gamepad.js)
  }

  /** Modo desarrollo: elegir el nivel de salida (y ser inmortal) para no tener que pasarlos todos. Solo en inglés a propósito.
   *  Con 70 niveles: una fila de decenas (1-10, 11-20…) y otra con los 10 niveles de la decena elegida (`B` = jefe). */
  buildDev(dev) {
    const y1 = 384;
    const y2 = 412;
    this.add.text(14, y1, 'DEV', { ...FONT, fontSize: '14px', color: '#ffd84a' }).setOrigin(0, 0.5);
    const blocks = Math.ceil(LEVELS.length / 10);
    let block = Math.floor(dev.level / 10);
    const paint = [];
    const rows = [];
    const refreshRow = () => {
      rows.forEach((o) => o.destroy());
      rows.length = 0;
      for (let k = 0; k < 10; k += 1) {
        const i = block * 10 + k;
        if (i >= LEVELS.length) break;
        const x = 90 + k * 30;
        const box = this.add.rectangle(x, y2, 28, 24, dev.level === i ? 0xd6294f : 0x17304a, 0.9).setStrokeStyle(2, 0xe8fff4, 0.6).setInteractive({ useHandCursor: true });
        const t = this.add.text(x, y2, LEVELS[i].boss ? 'B' : String(i + 1), { ...FONT, fontSize: '12px', color: '#fff' }).setOrigin(0.5);
        box.on('pointerup', () => { dev.level = i; refreshRow(); });
        rows.push(box, t);
      }
    };
    for (let k = 0; k < blocks; k += 1) {
      const x = 90 + k * 44;
      const box = this.add.rectangle(x, y1, 40, 22, 0x17304a, 0.9).setStrokeStyle(2, 0xe8fff4, 0.6).setInteractive({ useHandCursor: true });
      this.add.text(x, y1, `${k * 10 + 1}+`, { ...FONT, fontSize: '11px', color: '#fff' }).setOrigin(0.5);
      box.on('pointerup', () => { block = k; paint.forEach((f) => f()); refreshRow(); });
      paint.push(() => box.setFillStyle(block === k ? 0xd6294f : 0x17304a, 0.9));
    }
    refreshRow();
    const gx = 90 + blocks * 44 + 40;
    const god = this.add.rectangle(gx, y1, 76, 22, 0x17304a, 0.9).setStrokeStyle(2, 0xe8fff4, 0.6).setInteractive({ useHandCursor: true });
    const godText = this.add.text(gx, y1, '', { ...FONT, fontSize: '12px', color: '#fff' }).setOrigin(0.5);
    const paintGod = () => { god.setFillStyle(dev.god ? 0x2e9d5a : 0x17304a, 0.9); godText.setText(dev.god ? 'GOD: ON' : 'GOD: off'); };
    god.on('pointerup', () => { dev.god = !dev.god; paintGod(); });
    paint.push(paintGod);
    paint.forEach((f) => f());
  }
}
