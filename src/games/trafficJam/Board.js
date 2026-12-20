import Phaser from 'phaser';
import { SIZE, EXIT_ROW, parseBoard, slideRange } from './solver';
import { drawVehicle, HERO_COLOR, PALETTE } from './vehicles';

// Medidas del lienzo (en píxeles lógicos; Phaser lo escala para que quepa).
export const CELL = 120;
const PAD = 36; // marco de la bandeja
const GAP = 10; // hueco entre vehículo y borde de casilla
const BOARD = CELL * SIZE;
const EXIT_LANE = 70; // carril de salida a la derecha
export const WIDTH = PAD * 2 + BOARD + EXIT_LANE;
export const HEIGHT = PAD * 2 + BOARD;
const TAP_PX = 10; // menos que esto entre pulsar y soltar = toque (no arrastre)
const WIN_COL = SIZE - 2;

const cellX = (c) => PAD + c * CELL;
const cellY = (r) => PAD + r * CELL;

/**
 * Escena única: dibuja el tablero y gestiona arrastrar / tocar para mover.
 * Comunicación con React (registry `bridge`): onChange({ moves, canUndo }), onWin({ moves }).
 * Comandos desde React: scene.loadLevel(board), scene.undo(), scene.reset().
 */
export default class Board extends Phaser.Scene {
  constructor() {
    super('Board');
  }

  create() {
    this.bridge = this.registry.get('bridge');
    this.drawTray();
    this.selectG = this.add.graphics().setDepth(5);
    this.hintG = this.add.graphics().setDepth(1);

    const dot = this.make.graphics({ x: 0, y: 0 }, false);
    dot.fillStyle(0xffffff, 1).fillRect(0, 0, 12, 18);
    dot.generateTexture('confetti', 12, 18);
    dot.destroy();

    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.on('pointermove', (p) => this.onMove(p));
    this.input.on('pointerup', (p) => this.onUp(p));
    this.input.on('pointerupoutside', (p) => this.onUp(p));
    this.input.keyboard?.on('keydown', (e) => this.onKey(e));

    this.vehicles = [];
    this.sprites = [];
    this.bridge.ready(this);
  }

  drawTray() {
    const g = this.add.graphics().setDepth(0);
    // Carril de salida (por debajo del marco) con flechas.
    const ey = cellY(EXIT_ROW);
    g.fillStyle(0x2b3242, 1).fillRoundedRect(PAD + BOARD - 20, ey - 8, EXIT_LANE + PAD + 20, CELL + 16, 18);
    g.fillStyle(0x4b5568, 1).fillRect(PAD + BOARD, ey + 4, EXIT_LANE + PAD, CELL - 8);
    // Bandeja.
    g.fillStyle(0x2b3242, 1).fillRoundedRect(0, 0, PAD * 2 + BOARD, HEIGHT, 34);
    g.fillStyle(0x1e2431, 1).fillRoundedRect(PAD - 8, PAD - 8, BOARD + 16, BOARD + 16, 20);
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        g.fillStyle(0x3a4256, 1).fillRoundedRect(cellX(c) + 4, cellY(r) + 4, CELL - 8, CELL - 8, 14);
      }
    }
    // Hueco de la salida en el marco.
    g.fillStyle(0x4b5568, 1).fillRect(PAD + BOARD - 2, ey + 4, PAD + 4, CELL - 8);
    g.fillStyle(0xfacc15, 1);
    const ax = PAD + BOARD + 20;
    [0, 30].forEach((dx) => {
      g.fillTriangle(ax + dx, ey + CELL / 2 - 18, ax + dx + 20, ey + CELL / 2, ax + dx, ey + CELL / 2 + 18);
    });
    // Bandera a cuadros junto a la salida.
    const fx = PAD + BOARD + 22;
    const fy = ey - 44;
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        g.fillStyle((i + j) % 2 ? 0x111827 : 0xffffff, 1).fillRect(fx + i * 9, fy + j * 9, 9, 9);
      }
    }
  }

  /**
   * Carga un nivel (cadena de 36 caracteres). Sin `history` empieza de cero; con él (lo que mandó
   * `onChange`), rehace esos movimientos para seguir la partida a medias. Si no encajan con el nivel,
   * se ignoran.
   */
  loadLevel(board, history = []) {
    this.tweens.killAll();
    this.sprites.forEach((s) => s.destroy());
    this.sprites = [];
    this.confetti?.destroy();
    this.confetti = null;
    this.board = board;
    this.vehicles = parseBoard(board);
    this.start = this.vehicles.map((v) => (v.horiz ? v.col : v.row));
    this.pos = this.start.slice();
    this.history = [];
    this.replay(history);
    this.selected = -1;
    this.drag = null;
    this.won = false;
    let colorIdx = 0;
    this.sprites = this.vehicles.map((v, i) => {
      const len = v.len * CELL - GAP * 2;
      const thick = CELL - GAP * 2 - 4;
      const g = this.add.graphics();
      const color = i === 0 ? HERO_COLOR : PALETTE[colorIdx++ % PALETTE.length];
      drawVehicle(g, { w: len, h: thick, color, truck: v.len === 3, hero: i === 0 });
      const cont = this.add.container(0, 0, [g]).setDepth(i === 0 ? 3 : 2);
      if (!v.horiz) cont.setRotation(Math.PI / 2);
      const { x, y } = this.centerOf(i, this.pos[i]);
      cont.setPosition(x, y);
      cont.setScale(0.2);
      this.tweens.add({ targets: cont, scale: 1, duration: 260, delay: 30 * i, ease: 'Back.out' });
      return cont;
    });
    this.drawSelection();
    this.emitChange();
  }

  /** Rehace movimientos guardados si son posibles uno a uno; si alguno no lo es, vuelve al principio. */
  replay(history) {
    if (!Array.isArray(history) || !history.length) return;
    const done = [];
    const ok = history.every((h) => {
      const i = h?.i;
      if (!Number.isInteger(i) || !this.vehicles[i] || this.pos[i] !== h.from || !Number.isInteger(h.to)) return false;
      const [min, max] = this.range(i);
      if (h.to < min || h.to > max) return false;
      this.pos[i] = h.to;
      done.push({ i, from: h.from, to: h.to });
      return true;
    });
    // Si algo no encaja, o ya estaba ganado (se cerró durante la celebración), empieza de nuevo.
    if (!ok || this.pos[0] === WIN_COL) { this.pos = this.start.slice(); return; }
    this.history = done;
  }

  /** Centro en píxeles del vehículo i en la posición p. */
  centerOf(i, p) {
    const v = this.vehicles[i];
    if (v.horiz) return { x: cellX(p) + (v.len * CELL) / 2, y: cellY(v.row) + CELL / 2 };
    return { x: cellX(v.col) + CELL / 2, y: cellY(p) + (v.len * CELL) / 2 };
  }

  place(i, p, animate = false) {
    const s = this.sprites[i];
    if (!s) return;
    const { x, y } = this.centerOf(i, p);
    if (animate) this.tweens.add({ targets: s, x, y, duration: 140, ease: 'Quad.out' });
    else s.setPosition(x, y);
  }

  emitChange() {
    this.bridge.onChange({
      moves: this.history.length,
      canUndo: this.history.length > 0 && !this.won,
      history: this.won ? [] : this.history.map((h) => ({ ...h })),
    });
  }

  cellAt(px, py) {
    const c = Math.floor((px - PAD) / CELL);
    const r = Math.floor((py - PAD) / CELL);
    if (c < 0 || r < 0 || c >= SIZE || r >= SIZE) return null;
    return { r, c };
  }

  occupant(r, c) {
    return this.vehicles.findIndex((v, i) => (v.horiz
      ? v.row === r && c >= this.pos[i] && c < this.pos[i] + v.len
      : v.col === c && r >= this.pos[i] && r < this.pos[i] + v.len));
  }

  range(i) {
    return slideRange(this.vehicles, this.pos, i);
  }

  onDown(p) {
    if (this.won || !this.vehicles.length) return;
    const cell = this.cellAt(p.x, p.y);
    if (!cell) return;
    const i = this.occupant(cell.r, cell.c);
    if (i >= 0) {
      const v = this.vehicles[i];
      this.drag = { i, sx: p.x, sy: p.y, from: this.pos[i], range: this.range(i), moved: false, horiz: v.horiz };
      this.sprites[i].setDepth(4);
      return;
    }
    // Casilla vacía: si hay un vehículo elegido en esa línea y puede llegar, se mueve hasta ella.
    this.tapEmpty(cell);
  }

  onMove(p) {
    const d = this.drag;
    if (!d || !p.isDown) return;
    const delta = d.horiz ? p.x - d.sx : p.y - d.sy;
    if (Math.abs(delta) > TAP_PX) d.moved = true;
    if (!d.moved) return;
    const [min, max] = d.range;
    const px = Phaser.Math.Clamp(d.from * CELL + delta, min * CELL, max * CELL);
    const v = this.vehicles[d.i];
    const s = this.sprites[d.i];
    if (v.horiz) s.x = PAD + px + (v.len * CELL) / 2;
    else s.y = PAD + px + (v.len * CELL) / 2;
    if (this.selected !== d.i) { this.selected = d.i; }
    this.selectG.clear();
    this.hintG.clear();
  }

  onUp(p) {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    this.sprites[d.i].setDepth(d.i === 0 ? 3 : 2);
    if (!d.moved) {
      // Toque: elegir (o soltar) el vehículo.
      this.selected = this.selected === d.i ? -1 : d.i;
      this.drawSelection();
      return;
    }
    const v = this.vehicles[d.i];
    const delta = v.horiz ? p.x - d.sx : p.y - d.sy;
    const [min, max] = d.range;
    const to = Phaser.Math.Clamp(Math.round(d.from + delta / CELL), min, max);
    this.moveTo(d.i, to);
  }

  tapEmpty({ r, c }) {
    const i = this.selected;
    if (i < 0) return;
    const v = this.vehicles[i];
    if (v.horiz ? v.row !== r : v.col !== c) { this.selected = -1; this.drawSelection(); return; }
    const target = v.horiz ? c : r;
    const [min, max] = this.range(i);
    const p = this.pos[i];
    let to = p;
    if (target < p && target >= min) to = target;
    else if (target >= p + v.len && target - v.len + 1 <= max) to = target - v.len + 1;
    if (to === p) return;
    this.moveTo(i, to);
  }

  onKey(e) {
    if (this.won || !this.vehicles.length) return;
    const dir = { ArrowLeft: [-1, true], ArrowRight: [1, true], ArrowUp: [-1, false], ArrowDown: [1, false] }[e.key];
    if (!dir) return;
    e.preventDefault?.();
    if (this.selected < 0) { this.selected = 0; this.drawSelection(); return; }
    const i = this.selected;
    const v = this.vehicles[i];
    if (v.horiz !== dir[1]) return;
    const [min, max] = this.range(i);
    const to = Phaser.Math.Clamp(this.pos[i] + dir[0], min, max);
    if (to !== this.pos[i]) this.moveTo(i, to);
  }

  /** Mueve el vehículo i a `to` y lo apunta en el historial (deslizar el mismo vehículo seguido cuenta como 1). */
  moveTo(i, to) {
    const from = this.pos[i];
    if (to === from) { this.place(i, from, true); this.drawSelection(); return; }
    this.pos[i] = to;
    this.place(i, to, true);
    const last = this.history[this.history.length - 1];
    if (last && last.i === i) {
      last.to = to;
      if (last.to === last.from) this.history.pop();
    } else {
      this.history.push({ i, from, to });
    }
    this.selected = i;
    if (i === 0 && to === WIN_COL) { this.win(); return; }
    this.drawSelection();
    this.emitChange();
  }

  undo() {
    if (this.won) return;
    const last = this.history.pop();
    if (!last) return;
    this.pos[last.i] = last.from;
    this.place(last.i, last.from, true);
    this.selected = -1;
    this.drawSelection();
    this.emitChange();
  }

  reset() {
    if (this.board) this.loadLevel(this.board);
  }

  /** Marca el vehículo elegido y dibuja flechas en las casillas libres a las que puede ir. */
  drawSelection() {
    this.selectG.clear();
    this.hintG.clear();
    const i = this.selected;
    if (i < 0 || this.won) return;
    const v = this.vehicles[i];
    const p = this.pos[i];
    const x = v.horiz ? cellX(p) : cellX(v.col);
    const y = v.horiz ? cellY(v.row) : cellY(p);
    const w = v.horiz ? v.len * CELL : CELL;
    const h = v.horiz ? CELL : v.len * CELL;
    this.selectG.lineStyle(6, 0xfde047, 1).strokeRoundedRect(x + 2, y + 2, w - 4, h - 4, 18);
    const [min, max] = this.range(i);
    const arrow = (r, c, dx, dy) => {
      const cx = cellX(c) + CELL / 2;
      const cy = cellY(r) + CELL / 2;
      const s = 22;
      this.hintG.fillStyle(0xfde047, 0.85);
      this.hintG.fillTriangle(cx + dx * s, cy + dy * s, cx - dx * s * 0.6 - dy * s, cy - dy * s * 0.6 - dx * s, cx - dx * s * 0.6 + dy * s, cy - dy * s * 0.6 + dx * s);
    };
    for (let q = min; q < p; q += 1) (v.horiz ? arrow(v.row, q, -1, 0) : arrow(q, v.col, 0, -1));
    for (let q = p + v.len; q < max + v.len; q += 1) (v.horiz ? arrow(v.row, q, 1, 0) : arrow(q, v.col, 0, 1));
  }

  win() {
    this.won = true;
    this.selected = -1;
    this.drawSelection();
    this.emitChange();
    const hero = this.sprites[0];
    const moves = this.history.length;
    this.tweens.add({
      targets: hero,
      x: WIDTH + CELL * 1.5,
      duration: 650,
      delay: 160,
      ease: 'Quad.in',
      onComplete: () => {
        this.celebrate();
        this.bridge.onWin({ moves });
      },
    });
  }

  celebrate() {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.confetti = this.add.particles(WIDTH / 2, HEIGHT * 0.25, 'confetti', {
      speed: { min: 260, max: 620 },
      angle: { min: 200, max: 340 },
      gravityY: 900,
      lifespan: 2200,
      rotate: { start: 0, end: 540 },
      scale: { min: 0.6, max: 1.2 },
      tint: [0xe63946, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7, 0xf472b6, 0xf97316],
      emitting: false,
    }).setDepth(10);
    this.confetti.explode(reduced ? 40 : 140);
  }
}
