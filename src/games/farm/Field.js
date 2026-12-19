import Phaser from 'phaser';
import { PLOT_COUNT, PEN_COUNT, DECOR_COUNT, plotPrice, cropById, animalById, decorById } from './catalog.js';
import { plotProgress, penProgress } from './model.js';

// Medidas del lienzo en píxeles lógicos (Phaser lo escala para que quepa).
export const WIDTH = 1000;
export const HEIGHT = 640;

const COLS = 4;
const PLOT_W = 104;
const PLOT_H = 84;
const PLOT_GAP = 12;
const FIELD_X = 44;
const FIELD_Y = 168;
const PEN_X = 572;
const PEN_Y = 168;
const PEN_W = 180;
const PEN_H = 176;
const PEN_GAP = 12;
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const DECOR_SPOTS = [[300, 128], [410, 128], [515, 128], [130, 600], [500, 604], [880, 600]];

export const plotRect = (i) => {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  return { x: FIELD_X + c * (PLOT_W + PLOT_GAP), y: FIELD_Y + r * (PLOT_H + PLOT_GAP), w: PLOT_W, h: PLOT_H };
};
export const penRect = (i) => {
  const c = i % 2;
  const r = Math.floor(i / 2);
  return { x: PEN_X + c * (PEN_W + PEN_GAP), y: PEN_Y + r * (PEN_H + PEN_GAP), w: PEN_W, h: PEN_H };
};

const emoji = (scene, x, y, text, size) => scene.add.text(x, y, text, {
  fontFamily: EMOJI_FONT, fontSize: `${size}px`, padding: { x: 4, y: 6 },
}).setOrigin(0.5);

/**
 * Escena única: dibuja la granja a partir del estado que le da React y avisa de los toques.
 * Comunicación con React (registry `bridge`): onTap({ type: 'plot'|'pen', index }).
 * Comandos desde React: setFarm(state, speed), effect(type, index, fx).
 */
export default class Field extends Phaser.Scene {
  constructor() {
    super('Field');
  }

  create() {
    this.bridge = this.registry.get('bridge');
    this.farm = null;
    this.speed = 1;
    this.drawScenery();

    this.plots = Array.from({ length: PLOT_COUNT }, (_, i) => this.makePlot(i));
    this.pens = Array.from({ length: PEN_COUNT }, (_, i) => this.makePen(i));
    this.decor = DECOR_SPOTS.slice(0, DECOR_COUNT).map(([x, y]) => ({ x, y, sprite: null, id: null }));

    this.time.addEvent({ delay: 200, loop: true, callback: () => this.refresh() });
    this.bridge.ready(this);
  }

  // ---------- Paisaje fijo ----------
  drawScenery() {
    const g = this.add.graphics().setDepth(0);
    // Cielo y colinas.
    g.fillGradientStyle(0x7dd3fc, 0x7dd3fc, 0xbae6fd, 0xbae6fd, 1).fillRect(0, 0, WIDTH, 120);
    g.fillStyle(0x86c66b, 1).fillEllipse(220, 128, 620, 120).fillEllipse(780, 132, 700, 130);
    g.fillStyle(0x74b95a, 1).fillRect(0, 118, WIDTH, HEIGHT - 118);
    // Rayas de césped cortado.
    g.fillStyle(0x6dad53, 1);
    for (let y = 150; y < HEIGHT; y += 48) g.fillRect(0, y, WIDTH, 22);
    // Sol.
    g.fillStyle(0xfde047, 0.35).fillCircle(930, 48, 46);
    g.fillStyle(0xfacc15, 1).fillCircle(930, 48, 30);

    // Nubes que se mueven despacio.
    [[120, 40, 1], [520, 26, 0.8], [760, 64, 0.9]].forEach(([x, y, s], k) => {
      const c = this.add.graphics().setDepth(0.5);
      c.fillStyle(0xffffff, 0.95).fillCircle(0, 0, 18 * s).fillCircle(22 * s, -8 * s, 22 * s).fillCircle(46 * s, 0, 17 * s);
      c.fillRect(0, 0, 46 * s, 17 * s);
      c.setPosition(x, y);
      this.tweens.add({ targets: c, x: x + 60 + k * 20, duration: 9000 + k * 2500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    this.drawBarn(g, 40, 22);

    // Marco del huerto: tierra con borde de madera.
    const fw = COLS * PLOT_W + (COLS - 1) * PLOT_GAP;
    const fh = 4 * PLOT_H + 3 * PLOT_GAP;
    g.fillStyle(0x8b5a2b, 1).fillRoundedRect(FIELD_X - 14, FIELD_Y - 14, fw + 28, fh + 28, 18);
    g.fillStyle(0x6b4423, 1).fillRoundedRect(FIELD_X - 8, FIELD_Y - 8, fw + 16, fh + 16, 14);

    // Corral: hierba más clara y valla.
    const pw = 2 * PEN_W + PEN_GAP;
    const ph = 2 * PEN_H + PEN_GAP;
    g.fillStyle(0x9ad27f, 1).fillRoundedRect(PEN_X - 14, PEN_Y - 14, pw + 28, ph + 28, 18);
    g.lineStyle(6, 0xf5f0e1, 1).strokeRoundedRect(PEN_X - 14, PEN_Y - 14, pw + 28, ph + 28, 18);
    g.lineStyle(3, 0xd6cdb4, 1);
    for (let x = PEN_X; x <= PEN_X + pw; x += 36) g.lineBetween(x, PEN_Y - 22, x, PEN_Y - 6);
    for (let x = PEN_X; x <= PEN_X + pw; x += 36) g.lineBetween(x, PEN_Y + ph + 6, x, PEN_Y + ph + 22);
  }

  // Granero rojo sencillo (dibujo propio).
  drawBarn(g, x, y) {
    g.fillStyle(0x7f1d1d, 1).fillTriangle(x - 8, y + 52, x + 90, y - 6, x + 188, y + 52);
    g.fillStyle(0xdc2626, 1).fillRect(x + 6, y + 50, 168, 84);
    g.fillStyle(0xfef3c7, 1).fillRect(x + 62, y + 76, 56, 58);
    g.lineStyle(4, 0xdc2626, 1).lineBetween(x + 62, y + 76, x + 118, y + 134).lineBetween(x + 118, y + 76, x + 62, y + 134);
    g.fillStyle(0xfef3c7, 1).fillRect(x + 76, y + 24, 28, 22);
    g.fillStyle(0x7f1d1d, 1).fillRect(x + 88, y + 24, 4, 22);
  }

  // ---------- Huertos ----------
  makePlot(i) {
    const r = plotRect(i);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const soil = this.add.graphics().setDepth(1);
    const plant = this.add.graphics().setDepth(2);
    const bar = this.add.graphics().setDepth(3);
    const fruit = emoji(this, cx, cy - 4, '', 40).setDepth(3).setVisible(false);
    const bubble = emoji(this, r.x + r.w - 14, r.y + 10, '💧', 24).setDepth(4).setVisible(false);
    const label = this.add.text(cx, cy + 22, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '17px', fontStyle: 'bold', color: '#fff8e1',
      stroke: '#3f2a12', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(4);
    const zone = this.add.zone(cx, cy, r.w, r.h).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.bridge.onTap({ type: 'plot', index: i }));
    this.tweens.add({ targets: bubble, scale: 1.18, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return { i, r, cx, cy, soil, plant, bar, fruit, bubble, label, key: '' };
  }

  drawSoil(p, kind) {
    const { r, soil } = p;
    soil.clear();
    if (kind === 'locked') {
      soil.fillStyle(0x5f8f47, 1).fillRoundedRect(r.x, r.y, r.w, r.h, 12);
      soil.lineStyle(2, 0x4d7a39, 1).strokeRoundedRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
      return;
    }
    soil.fillStyle(kind === 'wet' ? 0x5a3a1e : 0x9a6a3c, 1).fillRoundedRect(r.x, r.y, r.w, r.h, 12);
    soil.fillStyle(kind === 'wet' ? 0x4a2f17 : 0x7f5530, 1);
    for (let k = 0; k < 3; k += 1) soil.fillRoundedRect(r.x + 10, r.y + 14 + k * 24, r.w - 20, 8, 4);
  }

  drawSprout(p, stage) {
    const { plant, cx, cy } = p;
    plant.clear();
    if (stage < 0) return;
    const base = cy + 18;
    const h = stage === 0 ? 14 : 30;
    plant.lineStyle(4, 0x2f7d32, 1).lineBetween(cx, base, cx, base - h);
    plant.fillStyle(0x4caf50, 1);
    plant.fillEllipse(cx - 9, base - h + 4, 18, 9).fillEllipse(cx + 9, base - h + 2, 18, 9);
    if (stage >= 1) {
      plant.fillStyle(0x43a047, 1).fillEllipse(cx - 13, base - 10, 22, 10).fillEllipse(cx + 13, base - 12, 22, 10);
    }
    if (stage >= 2) {
      plant.fillStyle(0x388e3c, 1).fillCircle(cx, base - h - 2, 16);
    }
  }

  updatePlot(p, now) {
    const farm = this.farm;
    const data = farm.plots[p.i];
    const locked = p.i >= farm.unlocked;
    let key;
    let progress = 0;
    if (locked) key = p.i === farm.unlocked ? `next:${farm.unlocked}` : 'locked';
    else if (!data) key = 'empty';
    else {
      progress = plotProgress(data, now, this.speed);
      const stage = progress >= 1 ? 3 : progress >= 0.75 ? 2 : progress >= 0.35 ? 1 : 0;
      key = `${data.crop}:${stage}:${data.wateredAt != null}`;
    }

    if (key !== p.key) {
      p.key = key;
      p.label.setText('');
      p.fruit.setVisible(false);
      this.tweens.killTweensOf(p.fruit);
      p.fruit.setScale(1).setAngle(0);
      p.bubble.setVisible(false);
      if (locked) {
        this.drawSoil(p, 'locked');
        this.drawSprout(p, -1);
        p.fruit.setText('🔒').setFontSize(30).setPosition(p.cx, p.cy - 10).setVisible(true).setAlpha(p.i === farm.unlocked ? 1 : 0.45);
        if (p.i === farm.unlocked) p.label.setText(`🪙 ${plotPrice(farm.unlocked)}`);
      } else if (!data) {
        this.drawSoil(p, 'dry');
        this.drawSprout(p, -1);
      } else {
        const crop = cropById(data.crop);
        const stage = progress >= 1 ? 3 : progress >= 0.75 ? 2 : progress >= 0.35 ? 1 : 0;
        this.drawSoil(p, data.wateredAt != null ? 'wet' : 'dry');
        p.fruit.setAlpha(1);
        if (stage === 3) {
          this.drawSprout(p, 1);
          p.fruit.setText(crop.emoji).setFontSize(46).setPosition(p.cx, p.cy - 8).setVisible(true);
          this.tweens.add({ targets: p.fruit, y: p.cy - 16, angle: 6, duration: 480, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
          p.bubble.setText('✨').setVisible(true);
        } else {
          this.drawSprout(p, stage);
          if (stage === 2) p.fruit.setText(crop.emoji).setFontSize(22).setPosition(p.cx, p.cy - 18).setVisible(true);
          if (data.wateredAt == null) p.bubble.setText('💧').setVisible(true);
        }
      }
    }

    // Barra de crecer.
    p.bar.clear();
    if (data && !locked && progress < 1) {
      const { r } = p;
      p.bar.fillStyle(0x000000, 0.35).fillRoundedRect(r.x + 12, r.y + r.h - 14, r.w - 24, 8, 4);
      p.bar.fillStyle(data.wateredAt != null ? 0x38bdf8 : 0xfacc15, 1)
        .fillRoundedRect(r.x + 12, r.y + r.h - 14, Math.max(8, (r.w - 24) * progress), 8, 4);
    }
  }

  // ---------- Corral ----------
  makePen(i) {
    const r = penRect(i);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const ground = this.add.graphics().setDepth(1);
    const bar = this.add.graphics().setDepth(3);
    const animal = emoji(this, cx, cy + 6, '', 70).setDepth(2);
    const bubbleBg = this.add.graphics().setDepth(3);
    const bubble = emoji(this, r.x + r.w - 34, r.y + 34, '', 30).setDepth(4);
    const zone = this.add.zone(cx, cy, r.w, r.h).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.bridge.onTap({ type: 'pen', index: i }));
    return { i, r, cx, cy, ground, bar, animal, bubble, bubbleBg, key: '' };
  }

  updatePen(p, now) {
    const pen = this.farm.pens[p.i];
    const progress = penProgress(pen, now, this.speed);
    const state = !pen ? 'empty' : pen.fedAt == null ? 'hungry' : progress >= 1 ? 'ready' : 'busy';
    const key = `${pen?.animal}:${state}`;
    if (key !== p.key) {
      const fresh = !p.key.startsWith(`${pen?.animal}:`);
      p.key = key;
      const { r } = p;
      p.ground.clear();
      this.tweens.killTweensOf([p.animal, p.bubble]);
      p.animal.setScale(1).setAngle(0).setY(p.cy + 6);
      p.bubble.setScale(1).setY(r.y + 34);
      p.bubbleBg.clear();
      if (!pen) {
        p.ground.lineStyle(3, 0xffffff, 0.7);
        for (let x = r.x + 10; x < r.x + r.w - 10; x += 18) {
          p.ground.lineBetween(x, r.y + 8, Math.min(x + 9, r.x + r.w - 10), r.y + 8);
          p.ground.lineBetween(x, r.y + r.h - 8, Math.min(x + 9, r.x + r.w - 10), r.y + r.h - 8);
        }
        for (let y = r.y + 10; y < r.y + r.h - 10; y += 18) {
          p.ground.lineBetween(r.x + 8, y, r.x + 8, Math.min(y + 9, r.y + r.h - 10));
          p.ground.lineBetween(r.x + r.w - 8, y, r.x + r.w - 8, Math.min(y + 9, r.y + r.h - 10));
        }
        p.animal.setText('➕').setFontSize(40).setAlpha(0.6);
        p.bubble.setText('');
      } else {
        const a = animalById(pen.animal);
        p.ground.fillStyle(0x7fbf62, 1).fillEllipse(p.cx, p.cy + 44, 120, 34);
        p.animal.setText(a.emoji).setFontSize(70).setAlpha(1);
        if (fresh) {
          p.animal.setScale(0.2);
          this.tweens.add({ targets: p.animal, scale: 1, duration: 420, ease: 'Back.out' });
        }
        // El animal se balancea un poco; más cuando tiene algo para dar.
        this.tweens.add({
          targets: p.animal, angle: state === 'ready' ? 8 : 3, duration: state === 'ready' ? 300 : 900,
          yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: p.i * 130,
        });
        const icon = state === 'hungry' ? '🌾' : state === 'ready' ? a.product : '';
        p.bubble.setText(icon);
        if (icon) {
          p.bubbleBg.fillStyle(0xffffff, 0.92).fillCircle(r.x + r.w - 34, r.y + 34, 26);
          p.bubbleBg.fillTriangle(r.x + r.w - 52, r.y + 50, r.x + r.w - 40, r.y + 56, r.x + r.w - 62, r.y + 64);
          this.tweens.add({ targets: p.bubble, y: r.y + 28, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
      }
    }
    p.bar.clear();
    if (state === 'busy') {
      const { r } = p;
      p.bar.fillStyle(0x000000, 0.3).fillRoundedRect(r.x + 30, r.y + r.h - 20, r.w - 60, 10, 5);
      p.bar.fillStyle(0xf472b6, 1).fillRoundedRect(r.x + 30, r.y + r.h - 20, Math.max(10, (r.w - 60) * progress), 10, 5);
    }
  }

  // ---------- Decoración ----------
  updateDecor() {
    this.decor.forEach((d, k) => {
      const id = this.farm.decor[k] || null;
      if (id === d.id) return;
      d.sprite?.destroy();
      d.id = id;
      d.sprite = null;
      if (!id) return;
      const item = decorById(id);
      const big = id === 'tree' || id === 'fountain';
      d.sprite = emoji(this, d.x, d.y - (big ? 12 : 0), item.emoji, big ? 58 : 42).setDepth(1.5).setScale(0.2);
      this.tweens.add({ targets: d.sprite, scale: 1, duration: 420, ease: 'Back.out' });
      if (id === 'dog' || id === 'cat') {
        this.tweens.add({ targets: d.sprite, x: d.x + 34, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut', flipX: true });
      }
    });
  }

  // ---------- Órdenes desde React ----------
  setFarm(farm, speed = 1) {
    this.farm = farm;
    this.speed = speed;
    this.refresh();
  }

  refresh() {
    if (!this.farm) return;
    const now = Date.now();
    this.plots.forEach((p) => this.updatePlot(p, now));
    this.pens.forEach((p) => this.updatePen(p, now));
    this.updateDecor();
  }

  /** Efecto al tocar: texto que sube y, al cosechar, el fruto que salta. */
  effect(type, index, fx) {
    const p = type === 'plot' ? this.plots[index] : this.pens[index];
    if (!p || !fx) return;
    const y0 = type === 'plot' ? p.cy - 10 : p.r.y + 40;
    if (fx.emoji) {
      const e = emoji(this, p.cx, p.cy, fx.emoji, 44).setDepth(9);
      this.tweens.add({ targets: e, y: p.cy - 90, scale: 1.4, alpha: 0, duration: 800, ease: 'Quad.out', onComplete: () => e.destroy() });
    }
    if (fx.kind === 'plant' || fx.kind === 'unlock') {
      const ring = this.add.graphics().setDepth(8);
      ring.lineStyle(4, 0xfff59d, 1).strokeRoundedRect(p.r.x, p.r.y, p.r.w, p.r.h, 12);
      this.tweens.add({ targets: ring, alpha: 0, duration: 500, onComplete: () => ring.destroy() });
    }
    const txt = this.add.text(p.cx, y0, fx.text || '', {
      fontFamily: `system-ui, sans-serif, ${EMOJI_FONT}`, fontSize: fx.kind === 'water' || fx.kind === 'feed' ? '34px' : '22px',
      fontStyle: 'bold', color: '#ffffff', stroke: '#1f2937', strokeThickness: 5, padding: { x: 4, y: 6 },
    }).setOrigin(0.5).setDepth(10);
    this.tweens.add({ targets: txt, y: y0 - 56, alpha: 0, duration: 1100, ease: 'Quad.out', onComplete: () => txt.destroy() });
  }

  /** Sacude un huerto o un sitio del corral (no se puede). */
  shake(type, index) {
    const p = type === 'plot' ? this.plots[index] : this.pens[index];
    if (!p) return;
    const targets = type === 'plot' ? [p.soil, p.plant, p.fruit] : [p.animal];
    targets.forEach((t) => {
      const x = t.x;
      this.tweens.add({ targets: t, x: x + 6, duration: 50, yoyo: true, repeat: 3, onComplete: () => t.setX(x) });
    });
  }
}
