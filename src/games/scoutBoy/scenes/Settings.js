import Phaser from 'phaser';
import { FONT, setupView } from './Menu';
import { VIEW_W, VIEW_H } from '../levels';

// Menú de ajustes del jugador: volumen y silencio de música y efectos (prefs.js).
// Se abre encima de Menu o de Level (que quedan en pausa) con `openSettingsButton`; al cerrar los reanuda.
const INK = '#ffe9a8';
const W_LEFT = 130; // margen izquierdo de las etiquetas

export default class Settings extends Phaser.Scene {
  constructor() { super('Settings'); }

  init(data) { this.from = data.from; }

  create() {
    const tx = this.registry.get('tx');
    const prefs = this.registry.get('prefs');
    const sfx = this.registry.get('sfx');
    setupView(this); // mismo zoom y coordenadas lógicas (800×440) que el resto de escenas
    const W = VIEW_W;
    const H = VIEW_H;
    const hit = (o) => o.setInteractive({ useHandCursor: true });

    // Fondo oscuro que también bloquea los clics sobre la escena pausada.
    hit(this.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0));
    this.add.rectangle(W / 2, H / 2, 560, 250, 0x3a2214, 0.98).setStrokeStyle(3, 0xffe9a8, 0.7);
    this.add.text(W / 2, H / 2 - 92, tx.settings, { ...FONT, fontSize: '26px', color: INK, stroke: '#4a2210', strokeThickness: 5 }).setOrigin(0.5);

    const rows = [
      { y: H / 2 - 26, label: tx.music, vol: 'musicVol', mute: 'musicMuted', preview: false },
      { y: H / 2 + 40, label: tx.effects, vol: 'sfxVol', mute: 'sfxMuted', preview: true },
    ];
    rows.forEach((row) => this.volumeRow(row, prefs, sfx));

    const done = hit(this.add.rectangle(W / 2, H / 2 + 94, 200, 44, 0xb32a1e).setStrokeStyle(3, 0xffe9a8));
    this.add.text(W / 2, H / 2 + 94, tx.done, { ...FONT, fontSize: '20px', color: '#fff' }).setOrigin(0.5);
    done.on('pointerup', () => this.close());
    this.input.keyboard.once('keydown-ENTER', () => this.close());
    this.input.keyboard?.once('keydown-SPACE', () => this.close()); // botón A del mando (src/lib/gamepad.js)
  }

  close() {
    this.scene.stop();
    this.scene.resume(this.from);
  }

  /** Fila: etiqueta, botón de silencio y deslizador de volumen. */
  volumeRow({ y, label, vol, mute, preview }, prefs, sfx) {
    const x0 = 300;
    const x1 = 560;
    this.add.text(W_LEFT, y, label, { ...FONT, fontSize: '18px', color: INK }).setOrigin(0, 0.5);

    // Silencio (♪ con raya roja cuando está silenciado).
    const btn = this.add.circle(230, y, 20, 0x4a2210).setStrokeStyle(2, 0xffe9a8, 0.8).setInteractive({ useHandCursor: true });
    const note = this.add.text(230, y, '♪', { ...FONT, fontSize: '24px', color: '#fff' }).setOrigin(0.5);
    const strike = this.add.rectangle(230, y, 30, 4, 0xb32a1e).setAngle(-45);

    // Deslizador.
    this.add.rectangle(x0, y, x1 - x0, 8, 0x4a2210).setOrigin(0, 0.5).setStrokeStyle(1, 0xffe9a8, 0.5);
    const fill = this.add.rectangle(x0, y, 0, 8, 0xffe9a8).setOrigin(0, 0.5);
    const knob = this.add.circle(x0, y, 13, 0xc9a43a).setStrokeStyle(3, 0xffffff);
    const pct = this.add.text(x1 + 22, y, '', { ...FONT, fontSize: '16px', color: '#fff' }).setOrigin(0, 0.5);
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
      // worldX: coordenadas lógicas (el puntero llega en píxeles del lienzo, que van ×RES por el zoom de la cámara)
      const v = Math.min(1, Math.max(0, (p.worldX - x0) / (x1 - x0)));
      prefs.set(vol, Math.round(v * 20) / 20); // pasos del 5 %
      if (prefs.get(mute) && v > 0) prefs.set(mute, false); // mover el deslizador reactiva el sonido
      paint();
    };
    let dragging = false;
    zone.on('pointerdown', (p) => { dragging = true; setFromPointer(p); });
    this.input.on('pointermove', (p) => { if (dragging && p.isDown) setFromPointer(p); });
    this.input.on('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      if (preview) sfx.play('coin'); // para oír el volumen de los efectos
    });
    btn.on('pointerup', () => {
      prefs.set(mute, !prefs.get(mute));
      if (!prefs.get(mute) && prefs.get(vol) === 0) prefs.set(vol, 0.5);
      if (preview && !prefs.get(mute)) sfx.play('coin');
      paint();
    });
    paint();
  }
}
