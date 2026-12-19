import Phaser from 'phaser';
import { FONT } from './Menu';
import { TIME_MIN, TIME_MAX, TIME_STEP } from '../prefs';

// Menú de ajustes del jugador: volumen y silencio de música y efectos, y tiempo base por nivel.
// Se abre encima de Menu o de Level (que quedan en pausa) con `openSettingsButton`; al cerrar los reanuda.
export default class Settings extends Phaser.Scene {
  constructor() { super('Settings'); }

  init(data) { this.from = data.from; }

  create() {
    const tx = this.registry.get('tx');
    const prefs = this.registry.get('prefs');
    const sfx = this.registry.get('sfx');
    const { width: W, height: H } = this.scale;
    const hit = (o) => o.setInteractive({ useHandCursor: true });

    // Fondo oscuro que también bloquea los clics sobre la escena pausada.
    hit(this.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0));
    this.add.rectangle(W / 2, H / 2, 600, 330, 0x17304a, 0.98).setStrokeStyle(3, 0xe8fff4, 0.7);
    this.add.text(W / 2, 74, tx.settings, { ...FONT, fontSize: '28px', color: '#fff' }).setOrigin(0.5);

    const rows = [
      { y: 128, label: tx.music, vol: 'musicVol', mute: 'musicMuted', preview: false },
      { y: 188, label: tx.effects, vol: 'sfxVol', mute: 'sfxMuted', preview: true },
    ];
    rows.forEach((row) => this.volumeRow(row, prefs, sfx));

    // Tiempo base por nivel.
    const ty = 252;
    this.add.text(140, ty, tx.timePerLevel, { ...FONT, fontSize: '18px', color: '#e8fff4' }).setOrigin(0, 0.5);
    const val = this.add.text(500, ty, '', { ...FONT, fontSize: '22px', color: '#ffd84a' }).setOrigin(0.5);
    const paintTime = () => val.setText(`${prefs.timeBase()} ${tx.seconds}`);
    const step = (d) => {
      prefs.set('timeBase', Math.min(TIME_MAX, Math.max(TIME_MIN, prefs.timeBase() + d)));
      paintTime();
    };
    this.stepButton(410, ty, '−', () => step(-TIME_STEP));
    this.stepButton(590, ty, '+', () => step(TIME_STEP));
    paintTime();
    this.add.text(W / 2, 292, tx.timeHint, { ...FONT, fontSize: '13px', color: '#bdeedd', align: 'center', wordWrap: { width: 520 } }).setOrigin(0.5);

    const done = hit(this.add.rectangle(W / 2, 346, 200, 44, 0xd6294f).setStrokeStyle(3, 0xffffff));
    this.add.text(W / 2, 346, tx.done, { ...FONT, fontSize: '20px', color: '#fff' }).setOrigin(0.5);
    done.on('pointerup', () => this.close());
    this.input.keyboard.once('keydown-ENTER', () => this.close());
    this.input.keyboard?.once('keydown-SPACE', () => this.close()); // botón A del mando (src/lib/gamepad.js)
  }

  close() {
    this.scene.stop();
    this.scene.resume(this.from);
  }

  stepButton(x, y, label, onTap) {
    const b = this.add.circle(x, y, 20, 0x0d3b56).setStrokeStyle(2, 0xe8fff4, 0.8).setInteractive({ useHandCursor: true });
    this.add.text(x, y - 1, label, { ...FONT, fontSize: '26px', color: '#fff' }).setOrigin(0.5);
    b.on('pointerup', onTap);
  }

  /** Fila: etiqueta, botón de silencio y deslizador de volumen. */
  volumeRow({ y, label, vol, mute, preview }, prefs, sfx) {
    this.add.text(140, y, label, { ...FONT, fontSize: '18px', color: '#e8fff4' }).setOrigin(0, 0.5);

    // Silencio (♪ con raya roja cuando está silenciado).
    const btn = this.add.circle(320, y, 20, 0x0d3b56).setStrokeStyle(2, 0xe8fff4, 0.8).setInteractive({ useHandCursor: true });
    const note = this.add.text(320, y, '♪', { ...FONT, fontSize: '24px', color: '#fff' }).setOrigin(0.5);
    const strike = this.add.rectangle(320, y, 30, 4, 0xd6294f).setAngle(-45);

    // Deslizador.
    const x0 = 380;
    const x1 = 600;
    this.add.rectangle(x0, y, x1 - x0, 8, 0x0d3b56).setOrigin(0, 0.5).setStrokeStyle(1, 0xe8fff4, 0.5);
    const fill = this.add.rectangle(x0, y, 0, 8, 0xe8fff4).setOrigin(0, 0.5);
    const knob = this.add.circle(x0, y, 13, 0xd6294f).setStrokeStyle(3, 0xffffff);
    const pct = this.add.text(640, y, '', { ...FONT, fontSize: '16px', color: '#fff' }).setOrigin(0, 0.5);
    const zone = this.add.rectangle((x0 + x1) / 2, y, x1 - x0 + 40, 46, 0xffffff, 0.001).setInteractive({ useHandCursor: true });

    const paint = () => {
      const m = prefs.get(mute);
      const v = prefs.get(vol);
      strike.setVisible(m);
      note.setAlpha(m ? 0.5 : 1);
      fill.width = (x1 - x0) * v;
      knob.x = x0 + (x1 - x0) * v;
      knob.setAlpha(m ? 0.45 : 1);
      fill.setAlpha(m ? 0.4 : 1);
      pct.setText(`${Math.round(v * 100)}%`);
    };
    const setFromPointer = (p) => {
      const v = Math.min(1, Math.max(0, (p.x - x0) / (x1 - x0)));
      prefs.set(vol, Math.round(v * 20) / 20); // pasos del 5 %
      if (prefs.get(mute) && v > 0) prefs.set(mute, false); // mover el deslizador reactiva el sonido
      paint();
    };
    let dragging = false;
    zone.on('pointerdown', (p) => { dragging = true; setFromPointer(p); });
    this.input.on('pointermove', (p) => { if (dragging && p.isDown) setFromPointer(p); });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      if (preview) sfx.play('coin'); // para oír el volumen de los efectos
    };
    this.input.on('pointerup', release);
    btn.on('pointerup', () => {
      prefs.set(mute, !prefs.get(mute));
      if (!prefs.get(mute) && prefs.get(vol) === 0) prefs.set(vol, 0.5);
      if (preview && !prefs.get(mute)) sfx.play('coin');
      paint();
    });
    paint();
  }
}
