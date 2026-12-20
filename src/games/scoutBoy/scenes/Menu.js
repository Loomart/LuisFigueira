import Phaser from 'phaser';
import { addBackground, scrollLayers } from '../backgrounds';
import { TILE, VIEW_W, VIEW_H, RES, LEVELS } from '../levels';

/** Doble resolución: la cámara hace zoom RES con origen arriba a la izquierda, así las escenas siguen usando coordenadas lógicas (800×440). */
export const setupView = (scene) => scene.cameras.main.setOrigin(0, 0).setZoom(RES);

export const FONT = { fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'bold', resolution: RES };

/** Botón de ajustes (tres rayas): pausa la escena y abre `Settings` encima. Igual que en Polar Gangsters. */
export const openSettingsButton = (scene, x, y, r, from, fixed = false) => {
  const objs = [
    scene.add.circle(x, y, r, 0x4a2210, 0.75).setStrokeStyle(2, 0xffe9a8, 0.7).setInteractive({ useHandCursor: true }),
    ...[-6, 0, 6].map((dy) => scene.add.rectangle(x, y + dy * (r / 22 + 0.2), r * 0.9, 3, 0xffe9a8)),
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
    const music = this.registry.get('music');
    const prefs = this.registry.get('prefs');
    setupView(this);
    const W = VIEW_W;
    const H = VIEW_H;
    scrollLayers(addBackground(this, H), 0);
    // Suelo de desierto con los tiles del juego.
    for (let c = 0; c * TILE < W; c += 1) {
      this.add.image(c * TILE, H - 80, 'world', 'top').setOrigin(0).setScale(1 / RES);
      this.add.image(c * TILE, H - 40, 'world', 'dirt').setOrigin(0).setScale(1 / RES);
    }

    this.add.text(W / 2, 50, tx.title, { ...FONT, fontSize: '46px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 9 }).setOrigin(0.5);

    // Música de fondo (el navegador puede bloquearla hasta el primer gesto). Al volver de una partida sigue la de nivel.
    if (!this.resuming) {
      music.start('menu');
      this.input.once('pointerdown', () => music.start('menu'));
    }
    // ♪ silencia SOLO la música (los efectos se ajustan en ajustes); ⚙ abre los ajustes.
    const noteBtn = this.add.circle(W - 34, 30, 20, 0x4a2210, 0.75).setStrokeStyle(2, 0xffe9a8, 0.7).setInteractive({ useHandCursor: true });
    const note = this.add.text(W - 34, 30, '♪', { ...FONT, fontSize: '26px', color: '#fff' }).setOrigin(0.5);
    const strike = this.add.rectangle(W - 34, 30, 32, 4, 0xb32a1e).setAngle(-45);
    const paint = () => { strike.setVisible(prefs.get('musicMuted')); note.setAlpha(prefs.get('musicMuted') ? 0.5 : 1); };
    paint();
    noteBtn.on('pointerup', () => {
      prefs.set('musicMuted', !prefs.get('musicMuted'));
      if (!prefs.get('musicMuted')) music.start(this.resuming ? 'game' : 'menu');
      paint();
    });
    openSettingsButton(this, W - 76, 30, 20, 'Menu');

    // Scout de pie, con su respiración suave.
    const boy = this.add.sprite(W / 2, H - 80, 'idle').setOrigin(0.5, 1);
    boy.setScale(170 / boy.height);
    this.tweens.add({ targets: boy, scaleY: boy.scaleY * 1.03, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const dev = this.registry.get('dev');
    if (dev) this.buildDev(dev);

    if (this.resuming) {
      this.button(W / 2, 125, `▶ ${tx.resume}`, 0x2e7d4a, () => this.resumeGame());
      this.button(W / 2, 172, tx.newGame, 0x6b2f14, () => this.newGame());
      this.input.keyboard?.once('keydown-ENTER', () => this.resumeGame());
      this.input.keyboard?.once('keydown-SPACE', () => this.resumeGame()); // botón A del mando (src/lib/gamepad.js)
    } else if (this.savedRun()) {
      // Partida guardada (se cerró el juego a medias): «Continuar partida» o «Nueva partida».
      this.button(W / 2, 125, `▶ ${tx.resume}`, 0x2e7d4a, () => this.continueRun());
      this.button(W / 2, 172, tx.newGame, 0x6b2f14, () => this.newGame());
      this.input.keyboard?.once('keydown-ENTER', () => this.continueRun());
      this.input.keyboard?.once('keydown-SPACE', () => this.continueRun()); // botón A del mando (src/lib/gamepad.js)
    } else {
      this.button(W / 2, 125, `▶ ${tx.play}`, 0x6b2f14, () => this.newGame());
      this.input.keyboard?.once('keydown-ENTER', () => this.newGame());
      this.input.keyboard?.once('keydown-SPACE', () => this.newGame()); // botón A del mando (src/lib/gamepad.js)
      this.add.text(W / 2, 172, (window.matchMedia?.('(pointer: coarse)').matches ? tx.controlsTouch : tx.controls), { ...FONT, fontSize: '14px', color: '#4a2210', align: 'center', wordWrap: { width: 640 } }).setOrigin(0.5);
    }
  }

  button(x, y, label, fill, onTap) {
    const b = this.add.text(x, y, label, { ...FONT, fontSize: '26px', color: '#ffe9a8', backgroundColor: `#${fill.toString(16).padStart(6, '0')}`, padding: { x: 22, y: 8 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    b.on('pointerup', onTap);
    return b;
  }

  /** Modo desarrollo (solo inglés a propósito, no es texto de usuario): elegir el nivel de salida y GOD (inmortal). */
  buildDev(dev) {
    const y = VIEW_H - 20;
    this.add.text(14, y, 'DEV', { ...FONT, fontSize: '14px', color: '#ffd84a' }).setOrigin(0, 0.5);
    const boxes = LEVELS.map((_, i) => {
      const x = 84 + i * 30; // 20 niveles caben en una fila
      const box = this.add.rectangle(x, y, 26, 24, 0x4a2210, 0.9).setStrokeStyle(2, 0xffe9a8, 0.6).setInteractive({ useHandCursor: true });
      this.add.text(x, y, String(i + 1), { ...FONT, fontSize: '11px', color: '#fff' }).setOrigin(0.5);
      box.on('pointerup', () => { dev.level = i; paint(); });
      return box;
    });
    const gx = 84 + LEVELS.length * 30 + 22;
    const god = this.add.rectangle(gx, y, 70, 24, 0x4a2210, 0.9).setStrokeStyle(2, 0xffe9a8, 0.6).setInteractive({ useHandCursor: true });
    const godText = this.add.text(gx, y, '', { ...FONT, fontSize: '12px', color: '#fff' }).setOrigin(0.5);
    god.on('pointerup', () => { dev.god = !dev.god; paint(); });
    const paint = () => {
      boxes.forEach((b, i) => b.setFillStyle(dev.level === i ? 0xd6294f : 0x4a2210, 0.9));
      god.setFillStyle(dev.god ? 0x2e7d4a : 0x4a2210, 0.9);
      godText.setText(dev.god ? 'GOD: ON' : 'GOD: off');
    };
    paint();
  }

  /** Empieza una partida nueva (descarta la pausada, si la había). */
  newGame() {
    this.registry.get('sfx').play('select');
    this.scene.stop('Level');
    this.scene.start('Level', { level: this.registry.get('dev')?.level ?? 0 });
  }

  /** Partida guardada al cerrar el juego, si vale para seguir (no en modo dev). */
  savedRun() {
    if (this.registry.get('dev')) return null;
    const run = this.registry.get('prefs').get('run');
    if (!run || run.level < 0 || run.level >= LEVELS.length) return null;
    if (run.level === 0 && !run.cp) return null; // al principio del todo: basta con «Jugar»
    return run;
  }

  /** Sigue la partida guardada: mismo nivel, monedas, vidas y punto de control. */
  continueRun() {
    const run = this.savedRun();
    if (!run) { this.newGame(); return; }
    this.registry.get('sfx').play('select');
    this.scene.stop('Level');
    this.scene.start('Level', { level: run.level, coins: run.coins || 0, lives: Math.max(1, run.lives || 0), cp: run.cp || null });
  }

  /** Reanuda la partida pausada justo donde estaba. */
  resumeGame() {
    this.registry.get('music').start('game');
    this.scene.stop();
    this.scene.resume('Level');
  }
}
