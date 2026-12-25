import Phaser from 'phaser';
import {
  PLOT_COUNT, PEN_COUNT, TREE_COUNT, DECOR_COUNT, HOUSE_PARTS, plotPrice, cropById, animalById, decorById, treeById,
} from './catalog.js';
import { plotProgress, penProgress, treeView, pondView, removeInfo, decorProgress } from './model.js';

// Medidas del lienzo en píxeles lógicos (Phaser lo escala para que quepa).
export const WIDTH = 1000;
export const HEIGHT = 700;

// Huertos (izquierda).
const COLS = 4;
const PLOT_W = 104;
const PLOT_H = 84;
const PLOT_GAP = 12;
const FIELD_X = 44;
const FIELD_Y = 182;
// Columna derecha: corral (arriba), frutales (en medio) y lago (abajo).
const RIGHT_X = 572;
const PEN_Y = 168;
const PEN_W = 92;
const PEN_H = 108;
const PEN_GAP = 8;
const TREE_Y = 300;
const TREE_W = 128;
const TREE_H = 178;
const TREE_GAP = 6;
const POND = { x: 768, y: 600, w: 390, h: 150 };
// Granero (arriba a la izquierda): sus ventanas y su portón se ensucian.
const HX = 40;
const HY = 6;
const HOUSE_SPOTS = {
  windowLeft: { x: HX + 46, y: HY + 100, w: 34, h: 32 },
  windowRight: { x: HX + 154, y: HY + 100, w: 34, h: 32 },
  door: { x: HX + 100, y: HY + 125, w: 56, h: 66 },
};

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const DECOR_SPOTS = [[300, 132], [410, 132], [515, 132], [90, 650], [270, 655], [450, 650]];

// Arrastrar el dedo: hasta moverse esto (en píxeles de pantalla) sigue siendo un toque normal.
const DRAG_START = 10;
// Al arrastrar, el borde de cada sitio no cuenta (rozar al vecino no lo toca) y se mira
// el camino cada pocos píxeles para no saltarse ninguno si el dedo va rápido.
const DRAG_INSET = 12;
const DRAG_STEP = 12;

export const plotRect = (i) => {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  return { x: FIELD_X + c * (PLOT_W + PLOT_GAP), y: FIELD_Y + r * (PLOT_H + PLOT_GAP), w: PLOT_W, h: PLOT_H };
};
export const penRect = (i) => ({ x: RIGHT_X + i * (PEN_W + PEN_GAP), y: PEN_Y, w: PEN_W, h: PEN_H });
export const treeRect = (i) => ({ x: RIGHT_X + i * (TREE_W + TREE_GAP), y: TREE_Y, w: TREE_W, h: TREE_H });

const emoji = (scene, x, y, text, size) => scene.add.text(x, y, text, {
  fontFamily: EMOJI_FONT, fontSize: `${size}px`, padding: { x: 4, y: 6 },
}).setOrigin(0.5);

// Posiciones fijas (respecto a la copa) para flores y frutas.
const FRUIT_SPOTS = [[-26, -6], [22, -14], [0, -34], [-12, 14], [28, 12]];
const FLOWER_SPOTS = [[-30, -14], [-10, -38], [14, -30], [32, -4], [-18, 8], [8, 6], [24, 20], [-34, 16], [0, -12]];

/**
 * Escena única: dibuja la granja a partir del estado que le da React y avisa de los toques.
 * Comunicación con React (registry `bridge`): onTap({ type: 'plot'|'pen'|'tree'|'decor'|'pond'|'house', index, drag }).
 * `drag` es true cuando el dedo pasa por encima arrastrando (no en el primer toque).
 * Comandos desde React: setFarm(state, speed, season), effect(type, index, fx), shake(type, index).
 */
export default class Field extends Phaser.Scene {
  constructor() {
    super('Field');
  }

  create() {
    this.bridge = this.registry.get('bridge');
    this.farm = null;
    this.speed = 1;
    this.snowy = false;
    this.targets = []; // sitios que se pueden tocar, para el arrastre
    this.stroke = null; // arrastre en curso: { id, x, y, active, done }
    this.drawScenery();
    this.makeHouse();

    this.plots = Array.from({ length: PLOT_COUNT }, (_, i) => this.makePlot(i));
    this.pens = Array.from({ length: PEN_COUNT }, (_, i) => this.makePen(i));
    this.trees = Array.from({ length: TREE_COUNT }, (_, i) => this.makeTree(i));
    this.makePond();
    this.decor = DECOR_SPOTS.slice(0, DECOR_COUNT).map(([x, y]) => ({ x, y, sprite: null, id: null }));
    this.decor.forEach((d, k) => {
      this.zone(d.x, d.y, 84, 76, 'decor', k);
      // Moneditas que junta el adorno: barra mientras tanto y 🪙 que salta cuando están listas.
      d.bar = this.add.graphics().setDepth(3);
      d.coin = emoji(this, d.x + 26, d.y - 30, '🪙', 26).setDepth(4).setVisible(false);
      this.tweens.add({ targets: d.coin, y: d.y - 40, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    // Modo «tirar»: una 🗑️ encima de cada cosa que se puede quitar.
    this.removeMode = false;
    this.marks = {};

    this.listenDrag();
    this.time.addEvent({ delay: 200, loop: true, callback: () => this.refresh() });
    this.bridge.ready(this);
  }

  zone(x, y, w, h, type, index) {
    const z = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    z.on('pointerdown', () => this.bridge.onTap({ type, index, drag: false }));
    this.targets.push({ type, index, left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 });
    return z;
  }

  // ---------- Arrastrar el dedo ----------
  targetAt(x, y, inset = 0) {
    return this.targets.find((a) => x >= a.left + inset && x <= a.right - inset && y >= a.top + inset && y <= a.bottom - inset);
  }

  /** Con el dedo apretado, cada sitio por el que pasa recibe un toque (uno solo por arrastre). */
  listenDrag() {
    const end = () => { this.stroke = null; };
    this.input.on('pointerdown', (p) => {
      // El primer sitio ya lo ha tocado su zona.
      this.stroke = { id: p.id, x: p.worldX, y: p.worldY, active: false, done: new Set([this.targetAt(p.worldX, p.worldY)]) };
    });
    this.input.on('pointerup', end);
    this.input.on('pointerupoutside', end);
    this.input.on('pointermove', (p) => {
      const s = this.stroke;
      if (!s || s.id !== p.id) return;
      // Ratón soltado fuera del lienzo: Phaser no se entera, pero el evento dice que no hay botón.
      if (!p.isDown || p.event?.buttons === 0) { end(); return; }
      const dist = Math.hypot(p.worldX - s.x, p.worldY - s.y);
      if (!s.active && dist < DRAG_START * this.scale.displayScale.x) return;
      s.active = true;
      const steps = Math.max(1, Math.ceil(dist / DRAG_STEP));
      const { x, y } = s;
      s.x = p.worldX;
      s.y = p.worldY;
      for (let k = 1; k <= steps; k += 1) {
        const a = this.targetAt(x + ((p.worldX - x) * k) / steps, y + ((p.worldY - y) * k) / steps, DRAG_INSET);
        if (a && !s.done.has(a)) {
          s.done.add(a);
          // El lago va aparte: pescar es tocar en el momento justo.
          if (a.type !== 'pond') this.bridge.onTap({ type: a.type, index: a.index, drag: true });
        }
      }
    });
  }

  // ---------- Paisaje fijo ----------
  drawScenery() {
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0x7dd3fc, 0x7dd3fc, 0xbae6fd, 0xbae6fd, 1).fillRect(0, 0, WIDTH, 130);
    g.fillStyle(0x86c66b, 1).fillEllipse(300, 138, 700, 120).fillEllipse(820, 140, 640, 130);
    g.fillStyle(0x74b95a, 1).fillRect(0, 126, WIDTH, HEIGHT - 126);
    g.fillStyle(0x6dad53, 1);
    for (let y = 160; y < HEIGHT; y += 48) g.fillRect(0, y, WIDTH, 22);
    g.fillStyle(0xfde047, 0.35).fillCircle(935, 46, 44);
    g.fillStyle(0xfacc15, 1).fillCircle(935, 46, 28);

    [[330, 36, 0.9], [560, 24, 0.8], [760, 62, 0.9]].forEach(([x, y, s], k) => {
      const c = this.add.graphics().setDepth(0.5);
      c.fillStyle(0xffffff, 0.95).fillCircle(0, 0, 18 * s).fillCircle(22 * s, -8 * s, 22 * s).fillCircle(46 * s, 0, 17 * s);
      c.fillRect(0, 0, 46 * s, 17 * s);
      c.setPosition(x, y);
      this.tweens.add({ targets: c, x: x + 60 + k * 20, duration: 9000 + k * 2500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    // Marco del huerto, valla del corral y tierra de los árboles: por encima del color de la estación.
    const f = this.add.graphics().setDepth(0.7);
    const fw = COLS * PLOT_W + (COLS - 1) * PLOT_GAP;
    const fh = 4 * PLOT_H + 3 * PLOT_GAP;
    f.fillStyle(0x8b5a2b, 1).fillRoundedRect(FIELD_X - 14, FIELD_Y - 14, fw + 28, fh + 28, 18);
    f.fillStyle(0x6b4423, 1).fillRoundedRect(FIELD_X - 8, FIELD_Y - 8, fw + 16, fh + 16, 14);

    // Corral: una fila de cuatro sitios con valla.
    const pw = PEN_COUNT * PEN_W + (PEN_COUNT - 1) * PEN_GAP;
    f.fillStyle(0x9ad27f, 1).fillRoundedRect(RIGHT_X - 10, PEN_Y - 10, pw + 20, PEN_H + 20, 16);
    f.lineStyle(5, 0xf5f0e1, 1).strokeRoundedRect(RIGHT_X - 10, PEN_Y - 10, pw + 20, PEN_H + 20, 16);
    f.lineStyle(3, 0xd6cdb4, 1);
    for (let x = RIGHT_X; x <= RIGHT_X + pw; x += 32) g.lineBetween(x, PEN_Y - 18, x, PEN_Y - 4);

    // Frutales: tierra bajo cada árbol.
    for (let i = 0; i < TREE_COUNT; i += 1) {
      const r = treeRect(i);
      f.fillStyle(0x8a6a3c, 0.55).fillEllipse(r.x + r.w / 2, r.y + r.h - 16, 104, 26);
    }
  }

  // ---------- Granero ----------
  makeHouse() {
    const g = this.add.graphics().setDepth(1);
    // Granero: paredes rojas con tablas, tejado a dos aguas quebrado, ribetes blancos y pajar.
    g.fillStyle(0xd6b98c, 1).fillEllipse(HX + 100, HY + 164, 90, 14);
    g.fillStyle(0xb91c1c, 1).fillRect(HX + 14, HY + 66, 172, 92);
    g.lineStyle(1, 0x991b1b, 1);
    for (let x = HX + 26; x < HX + 186; x += 12) g.lineBetween(x, HY + 66, x, HY + 158);
    // Tejado (gambrel) con borde blanco.
    const roof = [
      [HX + 4, HY + 70], [HX + 30, HY + 30], [HX + 100, HY + 6], [HX + 170, HY + 30], [HX + 196, HY + 70],
    ];
    g.fillStyle(0x7f1d1d, 1);
    g.fillTriangle(roof[0][0], roof[0][1], roof[1][0], roof[1][1], roof[4][0], roof[4][1]);
    g.fillTriangle(roof[1][0], roof[1][1], roof[3][0], roof[3][1], roof[4][0], roof[4][1]);
    g.fillTriangle(roof[1][0], roof[1][1], roof[2][0], roof[2][1], roof[3][0], roof[3][1]);
    g.lineStyle(5, 0xffffff, 1);
    for (let k = 0; k < roof.length - 1; k += 1) g.lineBetween(roof[k][0], roof[k][1], roof[k + 1][0], roof[k + 1][1]);
    g.lineStyle(4, 0xffffff, 1).strokeRect(HX + 14, HY + 66, 172, 92);
    // Pajar: ventana redonda con paja.
    g.fillStyle(0xffffff, 1).fillCircle(HX + 100, HY + 40, 15);
    g.fillStyle(0x451a03, 1).fillCircle(HX + 100, HY + 40, 11);
    g.fillStyle(0xfacc15, 1).fillTriangle(HX + 90, HY + 48, HX + 100, HY + 34, HX + 110, HY + 48);
    // Ventanas con marco blanco.
    ['windowLeft', 'windowRight'].forEach((id) => {
      const w = HOUSE_SPOTS[id];
      g.fillStyle(0xffffff, 1).fillRect(w.x - w.w / 2 - 4, w.y - w.h / 2 - 4, w.w + 8, w.h + 8);
      g.fillStyle(0xbfe6ff, 1).fillRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
      g.fillStyle(0xffffff, 0.6).fillTriangle(w.x - w.w / 2, w.y - w.h / 2, w.x - 2, w.y - w.h / 2, w.x - w.w / 2, w.y + 2);
      g.lineStyle(3, 0xffffff, 1).lineBetween(w.x, w.y - w.h / 2, w.x, w.y + w.h / 2).lineBetween(w.x - w.w / 2, w.y, w.x + w.w / 2, w.y);
    });
    // Portón doble con la X blanca.
    const d = HOUSE_SPOTS.door;
    const dl = d.x - d.w / 2; const dt = d.y - d.h / 2;
    g.fillStyle(0x7f1d1d, 1).fillRect(dl, dt, d.w, d.h);
    g.lineStyle(3, 0xffffff, 1).strokeRect(dl, dt, d.w, d.h).lineBetween(d.x, dt, d.x, dt + d.h);
    g.lineBetween(dl, dt, d.x, dt + d.h).lineBetween(d.x, dt, dl, dt + d.h);
    g.lineBetween(d.x, dt, dl + d.w, dt + d.h).lineBetween(dl + d.w, dt, d.x, dt + d.h);
    // Fardos de paja al lado.
    g.fillStyle(0xeab308, 1).fillRoundedRect(HX + 186, HY + 132, 26, 26, 4);
    g.lineStyle(2, 0xa16207, 1).lineBetween(HX + 186, HY + 141, HX + 212, HY + 141).lineBetween(HX + 186, HY + 149, HX + 212, HY + 149);

    // Nieve en el tejado (solo en Navidad).
    this.roofSnow = this.add.graphics().setDepth(1.3);
    this.roofSnow.lineStyle(9, 0xffffff, 1);
    for (let k = 0; k < roof.length - 1; k += 1) this.roofSnow.lineBetween(roof[k][0], roof[k][1] - 3, roof[k + 1][0], roof[k + 1][1] - 3);
    this.roofSnow.fillStyle(0xffffff, 1).fillEllipse(HX + 30, HY + 30, 14, 10).fillEllipse(HX + 170, HY + 30, 14, 10).fillEllipse(HX + 100, HY + 4, 16, 10);
    this.roofSnow.setVisible(false);

    this.house = HOUSE_PARTS.map((id, k) => {
      const s = HOUSE_SPOTS[id];
      const dirt = this.add.graphics().setDepth(1.5);
      const hint = emoji(this, s.x + s.w / 2 + 2, s.y - s.h / 2 - 6, '', 20).setDepth(4);
      this.tweens.add({ targets: hint, scale: 1.2, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.zone(s.x, s.y, s.w + 16, s.h + 16, 'house', k);
      return { id, s, dirt, hint, key: '' };
    });
  }

  updateHouse() {
    const { dirt, snow } = this.farm.house;
    this.roofSnow.setVisible(this.snowy);
    this.house.forEach((p, k) => {
      const snowed = p.id === 'door' && snow;
      const key = `${dirt[k]}:${snowed}`;
      if (key === p.key) return;
      p.key = key;
      const { s } = p;
      p.dirt.clear();
      if (dirt[k]) {
        p.dirt.fillStyle(0x6b4f2a, 0.75);
        p.dirt.fillEllipse(s.x - 8, s.y - 6, 18, 12).fillEllipse(s.x + 10, s.y + 8, 16, 10).fillEllipse(s.x + 6, s.y - 12, 9, 7);
        p.dirt.fillStyle(0x6b4f2a, 0.5).fillCircle(s.x - 12, s.y + 12, 4).fillCircle(s.x + 14, s.y - 4, 3);
      }
      if (snowed) {
        p.dirt.fillStyle(0xffffff, 1);
        p.dirt.fillEllipse(s.x, s.y + s.h / 2 - 6, s.w + 26, 30).fillEllipse(s.x - 14, s.y + s.h / 2 - 16, 24, 20).fillEllipse(s.x + 12, s.y + s.h / 2 - 14, 22, 18);
        p.dirt.fillStyle(0xdbeafe, 1).fillEllipse(s.x + 4, s.y + s.h / 2 - 2, s.w, 8);
      }
      p.hint.setText(snowed ? '❄️' : dirt[k] ? '🧽' : '');
    });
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
    // Etiqueta con lo que se ha plantado, para saberlo mientras aún es un brote.
    const tagBg = this.add.graphics().setDepth(3.5);
    tagBg.fillStyle(0xffffff, 0.92).fillCircle(r.x + 17, r.y + 17, 15);
    tagBg.lineStyle(2, 0x7f5530, 1).strokeCircle(r.x + 17, r.y + 17, 15);
    tagBg.setVisible(false);
    const tag = emoji(this, r.x + 17, r.y + 17, '', 18).setDepth(4);
    const label = this.add.text(cx, cy + 22, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '17px', fontStyle: 'bold', color: '#fff8e1',
      stroke: '#3f2a12', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(4);
    this.zone(cx, cy, r.w, r.h, 'plot', i);
    this.tweens.add({ targets: bubble, scale: 1.18, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return { i, r, cx, cy, soil, plant, bar, fruit, bubble, label, tag, tagBg, key: '' };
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
    if (stage >= 1) plant.fillStyle(0x43a047, 1).fillEllipse(cx - 13, base - 10, 22, 10).fillEllipse(cx + 13, base - 12, 22, 10);
    if (stage >= 2) plant.fillStyle(0x388e3c, 1).fillCircle(cx, base - h - 2, 16);
  }

  // Mala hierba dibujada: matojo de hojas puntiagudas.
  drawWeed(p) {
    const { plant, cx, cy } = p;
    plant.clear();
    [[-22, 6, 0.8], [0, 0, 1], [24, 8, 0.7]].forEach(([dx, dy, s]) => {
      const x = cx + dx;
      const y = cy + 22 + dy;
      plant.fillStyle(0x3f6212, 1);
      plant.fillTriangle(x - 10 * s, y, x - 2 * s, y - 34 * s, x + 2 * s, y);
      plant.fillTriangle(x - 3 * s, y, x + 6 * s, y - 40 * s, x + 8 * s, y);
      plant.fillStyle(0x65a30d, 1);
      plant.fillTriangle(x + 2 * s, y, x + 14 * s, y - 28 * s, x + 10 * s, y);
      plant.fillStyle(0xfde047, 1).fillCircle(x + 6 * s, y - 40 * s, 3 * s);
    });
  }

  updatePlot(p, now) {
    const farm = this.farm;
    const data = farm.plots[p.i];
    const locked = p.i >= farm.unlocked;
    let key;
    let progress = 0;
    let stage = 0;
    if (locked) key = p.i === farm.unlocked ? `next:${farm.unlocked}` : 'locked';
    else if (!data) key = 'empty';
    else if (data.weed) key = 'weed';
    else {
      progress = plotProgress(data, now, this.speed);
      stage = progress >= 1 ? 3 : progress >= 0.75 ? 2 : progress >= 0.35 ? 1 : 0;
      key = `${data.crop}:${stage}:${data.wateredAt != null}`;
    }

    if (key !== p.key) {
      p.key = key;
      p.label.setText('');
      p.fruit.setVisible(false);
      this.tweens.killTweensOf(p.fruit);
      p.fruit.setScale(1).setAngle(0).setAlpha(1);
      p.bubble.setVisible(false);
      p.tag.setText('');
      p.tagBg.setVisible(false);
      if (locked) {
        this.drawSoil(p, 'locked');
        this.drawSprout(p, -1);
        p.fruit.setText('🔒').setFontSize(30).setPosition(p.cx, p.cy - 10).setVisible(true).setAlpha(p.i === farm.unlocked ? 1 : 0.45);
        if (p.i === farm.unlocked) p.label.setText(`🪙 ${plotPrice(farm.unlocked)}`);
      } else if (!data) {
        this.drawSoil(p, 'dry');
        this.drawSprout(p, -1);
      } else if (data.weed) {
        this.drawSoil(p, 'dry');
        this.drawWeed(p);
        p.bubble.setText('✋').setVisible(true);
      } else {
        const crop = cropById(data.crop);
        this.drawSoil(p, data.wateredAt != null ? 'wet' : 'dry');
        if (stage === 3) {
          this.drawSprout(p, 1);
          p.fruit.setText(crop.emoji).setFontSize(46).setPosition(p.cx, p.cy - 8).setVisible(true);
          this.tweens.add({ targets: p.fruit, y: p.cy - 16, angle: 6, duration: 480, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
          p.bubble.setText('✨').setVisible(true);
        } else {
          this.drawSprout(p, stage);
          p.tag.setText(crop.emoji);
          p.tagBg.setVisible(true);
          if (stage === 2) p.fruit.setText(crop.emoji).setFontSize(22).setPosition(p.cx, p.cy - 18).setVisible(true);
          if (data.wateredAt == null) p.bubble.setText('💧').setVisible(true);
        }
      }
    }

    p.bar.clear();
    if (data && !data.weed && !locked && progress < 1) this.drawBar(p.bar, p.r.x + 12, p.r.y + p.r.h - 14, p.r.w - 24, progress, data.wateredAt != null ? 0x38bdf8 : 0xfacc15);
  }

  drawBar(g, x, y, w, progress, color) {
    g.fillStyle(0x000000, 0.35).fillRoundedRect(x, y, w, 8, 4);
    g.fillStyle(color, 1).fillRoundedRect(x, y, Math.max(8, w * progress), 8, 4);
  }

  // ---------- Corral ----------
  makePen(i) {
    const r = penRect(i);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const ground = this.add.graphics().setDepth(1);
    const bar = this.add.graphics().setDepth(3);
    const animal = emoji(this, cx, cy + 6, '', 50).setDepth(2);
    const bubbleBg = this.add.graphics().setDepth(3);
    const bubble = emoji(this, r.x + r.w - 20, r.y + 20, '', 22).setDepth(4);
    this.zone(cx, cy, r.w, r.h, 'pen', i);
    return { i, r, cx, cy, ground, bar, animal, bubble, bubbleBg, key: '' };
  }

  dashedRect(g, r, inset = 6) {
    g.lineStyle(3, 0xffffff, 0.7);
    const x0 = r.x + inset; const x1 = r.x + r.w - inset; const y0 = r.y + inset; const y1 = r.y + r.h - inset;
    for (let x = x0; x < x1; x += 16) { g.lineBetween(x, y0, Math.min(x + 8, x1), y0); g.lineBetween(x, y1, Math.min(x + 8, x1), y1); }
    for (let y = y0; y < y1; y += 16) { g.lineBetween(x0, y, x0, Math.min(y + 8, y1)); g.lineBetween(x1, y, x1, Math.min(y + 8, y1)); }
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
      p.bubble.setScale(1).setY(r.y + 20);
      p.bubbleBg.clear();
      if (!pen) {
        this.dashedRect(p.ground, r);
        p.animal.setText('➕').setFontSize(30).setAlpha(0.6);
        p.bubble.setText('');
      } else {
        const a = animalById(pen.animal);
        p.ground.fillStyle(0x7fbf62, 1).fillEllipse(p.cx, p.cy + 32, 80, 22);
        p.animal.setText(a.emoji).setFontSize(50).setAlpha(1);
        if (fresh) {
          p.animal.setScale(0.2);
          this.tweens.add({ targets: p.animal, scale: 1, duration: 420, ease: 'Back.out' });
        }
        this.tweens.add({
          targets: p.animal, angle: state === 'ready' ? 8 : 3, duration: state === 'ready' ? 300 : 900,
          yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: p.i * 130,
        });
        const icon = state === 'hungry' ? '🌾' : state === 'ready' ? a.product : '';
        p.bubble.setText(icon);
        if (icon) {
          p.bubbleBg.fillStyle(0xffffff, 0.92).fillCircle(r.x + r.w - 20, r.y + 20, 18);
          this.tweens.add({ targets: p.bubble, y: r.y + 15, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
      }
    }
    p.bar.clear();
    if (state === 'busy') this.drawBar(p.bar, p.r.x + 14, p.r.y + p.r.h - 14, p.r.w - 28, progress, 0xf472b6);
  }

  // ---------- Frutales ----------
  makeTree(i) {
    const r = treeRect(i);
    const cx = r.x + r.w / 2;
    const base = r.y + r.h - 18;
    const g = this.add.graphics().setDepth(2);
    const bar = this.add.graphics().setDepth(3);
    const fruits = FRUIT_SPOTS.map(() => emoji(this, cx, base, '', 24).setDepth(3).setVisible(false));
    const pile = [[-30, 4], [0, 8], [28, 2]].map(([dx, dy]) => emoji(this, cx + dx, base + dy, '🍂', 22).setDepth(3).setVisible(false));
    const bubble = emoji(this, r.x + r.w - 16, r.y + 16, '', 24).setDepth(4);
    this.tweens.add({ targets: bubble, scale: 1.18, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // Etiqueta con el fruto que dará, como en los huertos, para saberlo antes de que salga.
    const tagBg = this.add.graphics().setDepth(3.5);
    tagBg.fillStyle(0xffffff, 0.92).fillCircle(r.x + 17, r.y + 17, 15);
    tagBg.lineStyle(2, 0x7f5530, 1).strokeCircle(r.x + 17, r.y + 17, 15);
    tagBg.setVisible(false);
    const tag = emoji(this, r.x + 17, r.y + 17, '', 18).setDepth(4);
    this.zone(cx, r.y + r.h / 2, r.w, r.h, 'tree', i);
    return { i, r, cx, base, cy: base - 70, g, bar, fruits, pile, bubble, tag, tagBg, key: '' };
  }

  drawTree(p, t, view) {
    const { g, cx, base } = p;
    g.clear();
    const pine = t.tree === 'pine';
    const young = view.stage === 'young';
    const bare = view.stage === 'fallen' && !pine;
    const h = young ? 46 : 70;
    // Tronco.
    g.fillStyle(0x7c4a1e, 1).fillRect(cx - (young ? 3 : 7), base - h, young ? 6 : 14, h);
    if (pine) {
      const s = young ? 0.55 : 1;
      g.fillStyle(0x166534, 1);
      [[0, 0], [1, -30], [2, -58]].forEach(([k, dy]) => {
        const w = (70 - k * 16) * s;
        const y = base - 24 * s + dy * s;
        g.fillTriangle(cx - w, y, cx + w, y, cx, y - 54 * s);
      });
      if (!young) {
        g.fillStyle(0xfacc15, 1).fillCircle(cx, base - 140, 7);
        if (view.stage !== 'fallen') {
          [[-30, -40, 0xef4444], [24, -52, 0x3b82f6], [-14, -78, 0xfacc15], [16, -96, 0xef4444], [-4, -112, 0x3b82f6], [34, -26, 0xfacc15]]
            .forEach(([dx, dy, col]) => g.fillStyle(col, 1).fillCircle(cx + dx, base + dy, 5));
        }
      }
      return;
    }
    if (bare) {
      g.lineStyle(5, 0x7c4a1e, 1);
      g.lineBetween(cx, base - 60, cx - 30, base - 100).lineBetween(cx, base - 54, cx + 34, base - 92).lineBetween(cx, base - 70, cx + 4, base - 118);
      g.lineStyle(3, 0x7c4a1e, 1).lineBetween(cx - 18, base - 82, cx - 34, base - 84).lineBetween(cx + 20, base - 76, cx + 36, base - 72);
      return;
    }
    const top = base - h;
    const s = young ? 0.45 : 1;
    g.fillStyle(0x2f855a, 1).fillCircle(cx - 26 * s, top - 6 * s, 30 * s).fillCircle(cx + 26 * s, top - 8 * s, 30 * s);
    g.fillStyle(0x38a169, 1).fillCircle(cx, top - 30 * s, 36 * s).fillCircle(cx - 8 * s, top + 4 * s, 26 * s);
    g.fillStyle(0x48bb78, 0.8).fillCircle(cx - 12 * s, top - 40 * s, 12 * s);
    if (view.stage === 'bloom' && !view.thirsty) {
      const n = Math.ceil(view.progress * FLOWER_SPOTS.length);
      FLOWER_SPOTS.slice(0, Math.max(2, n)).forEach(([dx, dy]) => {
        g.fillStyle(0xfbcfe8, 1).fillCircle(cx + dx, top - 20 + dy, 6);
        g.fillStyle(0xfde047, 1).fillCircle(cx + dx, top - 20 + dy, 2);
      });
    }
  }

  updateTree(p, now) {
    const t = this.farm.trees[p.i];
    const view = treeView(t, now, this.speed);
    const flowers = view?.stage === 'bloom' && !view.thirsty ? Math.ceil(view.progress * FLOWER_SPOTS.length) : 0;
    const key = t ? `${t.tree}:${view.stage}:${view.thirsty}:${flowers}` : 'empty';
    if (key !== p.key) {
      const fresh = !p.key.startsWith(`${t?.tree}:`);
      p.key = key;
      p.fruits.forEach((f) => { this.tweens.killTweensOf(f); f.setVisible(false).setAngle(0); });
      p.pile.forEach((f) => f.setVisible(false));
      p.bubble.setText('');
      p.tag.setText('');
      p.tagBg.setVisible(false);
      if (!t) {
        p.g.clear();
        this.dashedRect(p.g, { x: p.r.x + 8, y: p.r.y + 20, w: p.r.w - 16, h: p.r.h - 28 });
        p.g.fillStyle(0xffffff, 0.6).fillRect(p.cx - 3, p.r.y + p.r.h / 2 - 2, 6, 26).fillRect(p.cx - 13, p.r.y + p.r.h / 2 + 8, 26, 6);
      } else {
        const tree = treeById(t.tree);
        this.drawTree(p, t, view);
        if (view.stage !== 'fruit') {
          p.tag.setText(tree.emoji);
          p.tagBg.setVisible(true);
        }
        if (fresh) {
          p.g.setScale(1);
        }
        if (view.stage === 'fruit') {
          const top = p.base - 70 - 20;
          p.fruits.forEach((f, k) => {
            const [dx, dy] = FRUIT_SPOTS[k];
            const x = t.tree === 'pine' ? p.cx + (k - 2) * 24 : p.cx + dx;
            const y = t.tree === 'pine' ? p.base + 4 : top + dy;
            f.setText(tree.emoji).setPosition(x, y).setVisible(true);
            this.tweens.add({ targets: f, angle: 10, duration: 600 + k * 70, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
          });
          p.bubble.setText('✨');
        } else if (view.stage === 'fallen') {
          p.pile.forEach((f) => f.setText(t.tree === 'pine' ? '🌿' : '🍂').setVisible(true));
          p.bubble.setText('🧹');
        } else if (view.thirsty) {
          p.bubble.setText('💧');
        }
      }
    }
    p.bar.clear();
    if (view && !view.thirsty && (view.stage === 'young' || view.stage === 'bloom')) {
      this.drawBar(p.bar, p.r.x + 22, p.r.y + p.r.h - 8, p.r.w - 44, view.progress, 0x38bdf8);
    }
  }

  // ---------- Lago ----------
  makePond() {
    const { x, y, w, h } = POND;
    const g = this.add.graphics().setDepth(1);
    g.fillStyle(0x5b8c3e, 1).fillEllipse(x, y + 6, w + 24, h + 22);
    g.fillStyle(0x2563eb, 1).fillEllipse(x, y, w, h);
    g.fillStyle(0x3b82f6, 1).fillEllipse(x + 10, y - 6, w - 50, h - 40);
    g.fillStyle(0x93c5fd, 0.6).fillEllipse(x + 60, y - 30, 90, 14);
    // Nenúfares y juncos.
    [[x + 120, y + 30], [x - 40, y + 44], [x + 150, y - 30]].forEach(([lx, ly]) => {
      g.fillStyle(0x16a34a, 1).fillEllipse(lx, ly, 34, 18);
      g.fillStyle(0xf9a8d4, 1).fillCircle(lx + 4, ly - 4, 5);
    });
    g.fillStyle(0x4d7c0f, 1);
    [x + 176, x + 186, x + 196].forEach((rx, k) => g.fillRect(rx, y - 50 - k * 6, 4, 50 + k * 6));
    g.fillStyle(0x78350f, 1);
    [x + 177, x + 197].forEach((rx) => g.fillEllipse(rx + 1, y - 56, 8, 18));
    // Embarcadero a la izquierda.
    g.fillStyle(0x92400e, 1).fillRect(x - w / 2 - 6, y - 16, 110, 34);
    g.lineStyle(2, 0x78350f, 1);
    for (let k = 1; k < 6; k += 1) g.lineBetween(x - w / 2 - 6 + k * 18, y - 16, x - w / 2 - 6 + k * 18, y + 18);
    this.pondLine = this.add.graphics().setDepth(2);
    this.bobber = this.add.graphics().setDepth(3);
    this.bobber.fillStyle(0xffffff, 1).fillCircle(0, 0, 9);
    this.bobber.fillStyle(0xef4444, 1).slice(0, 0, 9, Math.PI, 0, false).fillPath();
    this.bobber.setPosition(x + 10, y).setVisible(false);
    this.ripple = this.add.graphics().setDepth(2);
    g.fillStyle(0xffffff, 0.85).fillCircle(x - w / 2 + 50, y - 40, 24);
    this.pondHint = emoji(this, x - w / 2 + 50, y - 40, '🎣', 32).setDepth(4);
    this.pondAlert = emoji(this, x + 10, y - 42, '❗', 34).setDepth(5).setVisible(false);
    this.tweens.add({ targets: this.pondHint, angle: -12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.pondAlert, scale: 1.3, duration: 180, yoyo: true, repeat: -1 });
    this.pond = { key: '' };
    this.zone(x, y, w, h, 'pond', 0);
    // De vez en cuando salta un pez (solo adorno).
    this.time.addEvent({
      delay: 4200, loop: true, callback: () => {
        if (this.pond.key === 'bite') return;
        const fx = x - 60 + Math.random() * 180;
        const f = emoji(this, fx, y + 10, '🐟', 24).setDepth(2.5).setAlpha(0.9);
        this.tweens.add({ targets: f, y: y - 30, angle: -40, duration: 420, yoyo: true, ease: 'Sine.out', onComplete: () => f.destroy() });
      },
    });
  }

  updatePond(now) {
    const view = pondView(this.farm.pond, now);
    const key = view;
    if (key === this.pond.key) return;
    this.pond.key = key;
    const { x, y, w } = POND;
    this.tweens.killTweensOf([this.bobber, this.ripple]);
    this.ripple.clear().setScale(1).setAlpha(1);
    this.pondLine.clear();
    this.bobber.setVisible(view !== 'idle').setPosition(x + 10, y).setScale(1);
    this.pondHint.setVisible(view === 'idle');
    this.pondAlert.setVisible(view === 'bite');
    if (view === 'idle') return;
    // Sedal desde el embarcadero.
    this.pondLine.lineStyle(2, 0xf8fafc, 0.9).lineBetween(x - w / 2 + 60, y - 40, x + 10, y);
    this.ripple.lineStyle(2, 0xbfdbfe, 1).strokeEllipse(0, 0, 34, 12);
    this.ripple.setPosition(x + 10, y + 4);
    if (view === 'waiting') {
      this.tweens.add({ targets: this.bobber, y: y + 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: this.ripple, scale: 1.6, alpha: 0, duration: 1600, repeat: -1 });
    } else {
      this.tweens.add({ targets: this.bobber, y: y + 9, duration: 110, yoyo: true, repeat: -1 });
      this.tweens.add({ targets: this.ripple, scale: 2.4, alpha: 0, duration: 500, repeat: -1 });
    }
  }

  // ---------- Decoración ----------
  updateDecor() {
    const now = Date.now();
    this.decor.forEach((d, k) => {
      const id = this.farm.decor[k] || null;
      const progress = id ? decorProgress(this.farm, k, now, this.speed) : 0;
      d.coin.setVisible(!!id && progress >= 1);
      d.bar.clear();
      if (id && progress < 1) this.drawBar(d.bar, d.x - 26, d.y + 30, 52, progress, 0xfacc15);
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
  setFarm(farm, speed = 1, snowy = false, season = 'spring') {
    this.farm = farm;
    this.speed = speed;
    this.snowy = snowy;
    this.setSeason(season);
    this.refresh();
  }

  // ---------- Estaciones ----------
  /** Cambia el color del campo y lo que cae del cielo según la estación. */
  setSeason(id) {
    if (id === this.season) return;
    this.season = id;
    if (!this.seasonG) {
      this.seasonG = this.add.graphics().setDepth(0.6);
      this.time.addEvent({ delay: 900, loop: true, callback: () => this.seasonParticle() });
    }
    const g = this.seasonG;
    g.clear();
    if (id === 'summer') g.fillStyle(0xfde047, 0.1).fillRect(0, 126, WIDTH, HEIGHT - 126);
    if (id === 'autumn') g.fillStyle(0xd97706, 0.22).fillRect(0, 126, WIDTH, HEIGHT - 126);
    if (id === 'winter') {
      g.fillStyle(0xffffff, 0.4).fillRect(0, 126, WIDTH, HEIGHT - 126);
      g.fillStyle(0xffffff, 0.9).fillEllipse(300, 132, 700, 22).fillEllipse(820, 134, 640, 24);
    }
  }

  seasonParticle() {
    const icon = { spring: '🌸', summer: '🦋', autumn: '🍂', winter: '❄️' }[this.season];
    if (!icon || (this.season === 'summer' && Math.random() < 0.6)) return;
    const x = Math.random() * WIDTH;
    const p = emoji(this, x, -20, icon, this.season === 'summer' ? 26 : 20).setDepth(7).setAlpha(0.85);
    if (this.season === 'summer') {
      // La mariposa cruza volando en vez de caer.
      p.setPosition(-20, 160 + Math.random() * 400);
      this.tweens.add({ targets: p, x: WIDTH + 20, duration: 9000, onComplete: () => { this.tweens.killTweensOf(p); p.destroy(); } });
      this.tweens.add({ targets: p, y: p.y - 40, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      return;
    }
    this.tweens.add({
      targets: p, y: HEIGHT + 20, x: x + (Math.random() * 160 - 80), angle: Math.random() * 360,
      duration: 6000 + Math.random() * 3000, ease: 'Linear', onComplete: () => p.destroy(),
    });
  }

  refresh() {
    if (!this.farm) return;
    const now = Date.now();
    this.plots.forEach((p) => this.updatePlot(p, now));
    this.pens.forEach((p) => this.updatePen(p, now));
    this.trees.forEach((p) => this.updateTree(p, now));
    this.updatePond(now);
    this.updateHouse();
    this.updateDecor();
    this.updateMarks();
  }

  setRemoveMode(on) {
    this.removeMode = !!on;
    this.updateMarks();
  }

  /** En modo «tirar», marca con 🗑️ lo que se puede quitar (plantas, animales, árboles y adornos). */
  updateMarks() {
    const want = {};
    if (this.removeMode && this.farm) {
      const spots = [
        ...this.plots.map((p) => ['plot', p.i]),
        ...this.pens.map((p) => ['pen', p.i]),
        ...this.trees.map((p) => ['tree', p.i]),
        ...this.decor.map((_, k) => ['decor', k]),
      ];
      spots.forEach(([type, i]) => { if (removeInfo(this.farm, type, i)) want[`${type}:${i}`] = [type, i]; });
    }
    Object.keys(this.marks).forEach((k) => {
      if (!want[k]) { this.tweens.killTweensOf(this.marks[k]); this.marks[k].destroy(); delete this.marks[k]; }
    });
    Object.entries(want).forEach(([k, [type, i]]) => {
      if (this.marks[k]) return;
      const a = this.anchor(type, i);
      const m = emoji(this, a.x + 24, a.y + 2, '🗑️', 30).setDepth(11);
      this.tweens.add({ targets: m, scale: 1.2, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.marks[k] = m;
    });
  }

  anchor(type, index) {
    if (type === 'plot') { const p = this.plots[index]; return p && { x: p.cx, y: p.cy, top: p.cy - 10 }; }
    if (type === 'pen') { const p = this.pens[index]; return p && { x: p.cx, y: p.cy, top: p.r.y + 24 }; }
    if (type === 'tree') { const p = this.trees[index]; return p && { x: p.cx, y: p.base - 80, top: p.r.y + 20, base: p.base }; }
    if (type === 'pond') return { x: POND.x + 10, y: POND.y, top: POND.y - 40 };
    if (type === 'decor') { const d = this.decor[index]; return d && { x: d.x, y: d.y, top: d.y - 24 }; }
    if (type === 'house') { const s = HOUSE_SPOTS[HOUSE_PARTS[index]]; return s && { x: s.x, y: s.y, top: s.y - 24 }; }
    return null;
  }

  /** Efecto al tocar: texto que sube y, al recoger algo, el objeto que salta. */
  effect(type, index, fx) {
    const a = this.anchor(type, index);
    if (!a || !fx) return;
    if (fx.kind === 'leaves') {
      // Las hojas caen del árbol al suelo.
      for (let k = 0; k < 9; k += 1) {
        const leaf = emoji(this, a.x - 40 + Math.random() * 80, a.y - 30 + Math.random() * 40, '🍂', 20).setDepth(6);
        this.tweens.add({
          targets: leaf, y: a.base + 2, x: leaf.x + (Math.random() * 40 - 20), angle: 200 + Math.random() * 200,
          duration: 900 + Math.random() * 700, delay: k * 60, ease: 'Sine.in', onComplete: () => leaf.destroy(),
        });
      }
      return;
    }
    if (fx.emoji) {
      const e = emoji(this, a.x, a.y, fx.emoji, 44).setDepth(9);
      this.tweens.add({ targets: e, y: a.y - 90, scale: 1.4, alpha: 0, duration: 800, ease: 'Quad.out', onComplete: () => e.destroy() });
    }
    if (fx.kind === 'plant' || fx.kind === 'unlock') {
      const p = type === 'plot' ? this.plots[index] : null;
      if (p) {
        const ring = this.add.graphics().setDepth(8);
        ring.lineStyle(4, 0xfff59d, 1).strokeRoundedRect(p.r.x, p.r.y, p.r.w, p.r.h, 12);
        this.tweens.add({ targets: ring, alpha: 0, duration: 500, onComplete: () => ring.destroy() });
      }
    }
    if (!fx.text) return;
    const txt = this.add.text(a.x, a.top, fx.text, {
      fontFamily: `system-ui, sans-serif, ${EMOJI_FONT}`, fontSize: ['water', 'feed', 'cast'].includes(fx.kind) ? '34px' : '22px',
      fontStyle: 'bold', color: '#ffffff', stroke: '#1f2937', strokeThickness: 5, padding: { x: 4, y: 6 },
    }).setOrigin(0.5).setDepth(10);
    this.tweens.add({ targets: txt, y: a.top - 56, alpha: 0, duration: 1100, ease: 'Quad.out', onComplete: () => txt.destroy() });
  }

  /** Sacude un huerto o un sitio (no se puede). */
  shake(type, index) {
    let targets = [];
    if (type === 'plot') { const p = this.plots[index]; if (p) targets = [p.soil, p.plant, p.fruit]; }
    if (type === 'pen') { const p = this.pens[index]; if (p) targets = [p.animal]; }
    if (type === 'tree') { const p = this.trees[index]; if (p) targets = [p.g]; }
    if (type === 'decor') { const d = this.decor[index]; if (d?.sprite) targets = [d.sprite]; }
    targets.forEach((t) => {
      const x = t.x;
      this.tweens.add({ targets: t, x: x + 6, duration: 50, yoyo: true, repeat: 3, onComplete: () => t.setX(x) });
    });
  }
}
