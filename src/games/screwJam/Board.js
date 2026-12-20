import Phaser from 'phaser';
import {
  COLS, ROWS, parseLevel, plateHas, initState, cloneState, coveredBy, slotFor, applyMove, legalMoves, freeScrews, isWon,
  cannotLose, autoMove, stateKey,
} from './model';
import {
  SCREW_COLORS, GLYPHS, PLATE_COLORS, drawScrew, drawPlate, drawShapedPlate, shapeOutline, drawBox, shade,
} from './draw';

// Medidas del lienzo (píxeles lógicos; Phaser lo escala para que quepa).
const U = 100; // lado de una casilla
const X0 = 30;
const Y0 = 30;
const TABLE_H = Y0 * 2 + ROWS * U;
export const WIDTH = X0 * 2 + COLS * U;
export const HEIGHT = TABLE_H + 230;
const BOX_Y = TABLE_H + 78;
const BOX_W = 128;
const BOX_GAP = 12;
const QUEUE_Y = TABLE_H + 180;
const HIT = 60; // radio del toque (los dedos no son precisos)
const FLY_MS = 380;

const wx = (c) => X0 + (c + 0.5) * U;
const wy = (r) => Y0 + (r + 0.5) * U;
const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Escena única: la mesa con las piezas atornilladas y las cajas de abajo.
 * Comunicación con React (registry `bridge`): onChange({ left, total, canUndo, stuck, canFinish, finishing }),
 * onWin(), onNotice('nobox'). Órdenes desde React: loadLevel(raw, { autoFinish }), undo(), reset(), finish().
 * Con `autoFinish`, cuando ya no se puede perder (`cannotLose`) `canFinish` pasa a cierto y `finish()` saca
 * los tornillos que quedan uno a uno, con la misma animación que al tocarlos.
 */
export default class Board extends Phaser.Scene {
  constructor() {
    super('Board');
  }

  create() {
    this.bridge = this.registry.get('bridge');
    this.drawTable();
    this.ringG = this.add.graphics().setDepth(500);

    const dot = this.make.graphics({ x: 0, y: 0 }, false);
    dot.fillStyle(0xffffff, 1).fillRect(0, 0, 12, 18);
    dot.generateTexture('confetti', 12, 18);
    dot.destroy();

    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.keyboard?.on('keydown', (e) => this.onKey(e));

    this.sprites = [];
    this.epoch = 0;
    this.busy = false;
    this.bridge.ready(this);
  }

  drawTable() {
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0x2b3242, 1).fillRoundedRect(0, 0, WIDTH, HEIGHT, 34);
    g.fillStyle(0x232a3a, 1).fillRoundedRect(X0 - 12, Y0 - 12, COLS * U + 24, ROWS * U + 24, 22);
    g.fillStyle(0x2f384c, 1);
    for (let r = 0; r <= ROWS; r += 1) for (let c = 0; c <= COLS; c += 1) g.fillCircle(X0 + c * U, Y0 + r * U, 3);
    g.fillStyle(0x1e2431, 1).fillRoundedRect(X0 - 12, TABLE_H + 4, COLS * U + 24, HEIGHT - TABLE_H - 28, 22);
  }

  // ───────────────────────── Niveles ─────────────────────────

  /**
   * Carga un nivel. Con `moves` (la lista de tornillos sacados que manda `onChange`) los vuelve a sacar
   * para seguir la partida a medias; si alguno no se puede sacar, empieza de cero.
   */
  loadLevel(raw, { autoFinish = this.autoFinish, moves = [] } = {}) {
    this.raw = raw;
    this.autoFinish = !!autoFinish;
    this.L = parseLevel(raw);
    this.st = initState(this.L);
    this.history = [];
    this.moves = [];
    this.replay(moves);
    this.won = false;
    this.focus = -1;
    this.rebuild(true);
  }

  reset() {
    if (this.raw) this.loadLevel(this.raw);
  }

  replay(moves) {
    if (!Array.isArray(moves) || !moves.length) return;
    for (const id of moves) {
      if (!legalMoves(this.L, this.st).includes(id)) {
        this.st = initState(this.L);
        this.history = [];
        this.moves = [];
        return;
      }
      this.history.push(cloneState(this.st));
      this.moves.push(id);
      applyMove(this.L, this.st, id);
    }
    // Ya estaba ganado (se cerró durante la celebración): empieza de nuevo.
    if (isWon(this.L, this.st)) { this.st = initState(this.L); this.history = []; this.moves = []; }
  }

  /** Termina el nivel solo (si ya no se puede perder): un tornillo tras otro, con su animación. */
  finish() {
    if (this.won || !this.L || this.finishing || !this.canFinish()) return;
    this.finishing = true;
    this.focus = -1;
    this.drawRing();
    this.emit();
    if (!this.busy) this.autoStep();
  }

  autoStep() {
    if (!this.finishing || this.won || this.busy) return;
    const id = autoMove(this.L, this.st);
    if (id < 0) { this.finishing = false; this.emit(); return; }
    this.tryUnscrew(id);
  }

  /** ¿Ya no se puede perder? (solo con `autoFinish`; se recuerda por estado porque la búsqueda cuesta) */
  canFinish() {
    if (!this.autoFinish || this.won) return false;
    const key = stateKey(this.st);
    if (this.safeKey !== key) {
      this.safeKey = key;
      this.safe = cannotLose(this.L, this.st);
    }
    return this.safe;
  }

  undo() {
    if (this.won || !this.history.length) return;
    this.st = this.history.pop();
    this.moves.pop();
    this.focus = -1;
    this.rebuild(false);
  }

  /** Vuelve a dibujarlo todo a partir del estado (también tras Deshacer). */
  rebuild(intro) {
    this.epoch += 1;
    this.busy = false;
    this.finishing = false;
    this.tweens.killAll();
    this.sprites.forEach((s) => s.destroy());
    this.sprites = [];
    this.confetti?.destroy();
    this.confetti = null;
    this.plateViews = [];
    this.screwViews = [];
    this.boxViews = [];
    const { L, st } = this;

    L.plates.forEach((p, i) => {
      if (st.left[i] <= 0) { this.plateViews.push(null); return; }
      const w = p.w * U - 10;
      const h = p.h * U - 10;
      const cx = X0 + (p.x + p.w / 2) * U;
      const cy = Y0 + (p.y + p.h / 2) * U;
      const holes = L.screws.filter((s) => s.plate === i).map((s) => [wx(s.cx) - cx, wy(s.cy) - cy]);
      const g = this.add.graphics();
      const color = PLATE_COLORS[i % PLATE_COLORS.length];
      if (p.mask) drawShapedPlate(g, shapeOutline(p.mask.join('/'), U), color, holes);
      else drawPlate(g, w, h, color, holes);
      const cont = this.add.container(cx, cy, [g]).setDepth(i * 10);
      this.sprites.push(cont);
      this.plateViews.push(cont);
      if (intro) {
        cont.setAlpha(0).setScale(0.9);
        this.tweens.add({ targets: cont, alpha: 1, scale: 1, duration: 260, delay: 50 * i });
      }
    });

    L.screws.forEach((s) => {
      if (st.removed[s.id]) { this.screwViews.push(null); return; }
      const g = this.add.graphics();
      drawScrew(g, SCREW_COLORS[s.color], 26, GLYPHS[s.color]);
      const cont = this.add.container(wx(s.cx), wy(s.cy), [g]).setDepth(s.plate * 10 + 1);
      // Sin girar: la marca de la cabeza distingue los colores (girada, la cruz del rojo parece el aspa del verde).
      this.sprites.push(cont);
      this.screwViews.push(cont);
      if (intro) {
        cont.setAlpha(0);
        this.tweens.add({ targets: cont, alpha: 1, duration: 260, delay: 50 * s.plate + 120 });
      }
    });

    st.slots.forEach((b, i) => { this.boxViews.push(b ? this.makeBox(i, b.color, b.n) : null); });
    this.drawQueue();
    this.drawRing();
    this.emit();
  }

  // ───────────────────────── Cajas ─────────────────────────

  boxX(i) {
    const n = this.L.slots;
    const total = n * BOX_W + (n - 1) * BOX_GAP;
    return (WIDTH - total) / 2 + BOX_W / 2 + i * (BOX_W + BOX_GAP);
  }

  holePos(i, n) {
    return { x: this.boxX(i) + (n - 1) * 38, y: BOX_Y - 18 };
  }

  makeBox(i, color, n) {
    const back = this.add.graphics();
    const front = this.add.graphics();
    drawBox(back, front, SCREW_COLORS[color], BOX_W, GLYPHS[color]);
    const fill = this.add.container(0, 0);
    const cont = this.add.container(this.boxX(i), BOX_Y, [back, fill, front]).setDepth(300);
    this.sprites.push(cont);
    const view = { cont, fill, color, n: 0 };
    this.fillBox(view, n);
    return view;
  }

  fillBox(view, n) {
    view.fill.removeAll(true);
    view.n = n;
    for (let k = 0; k < n; k += 1) {
      const g = this.add.graphics();
      drawScrew(g, SCREW_COLORS[view.color], 26, GLYPHS[view.color]);
      const c = this.add.container((k - 1) * 38, -22, [g]).setScale(0.62).setAngle(k * 50);
      view.fill.add(c);
    }
  }

  /** Las próximas cajas que van a llegar, en pequeño. */
  drawQueue() {
    this.queueG?.destroy();
    this.queueText?.destroy();
    const g = this.add.graphics().setDepth(300);
    const rest = this.L.boxes.slice(this.st.next);
    const show = rest.slice(0, 7);
    if (show.length) {
      const total = show.length * 44;
      let x = (WIDTH - total) / 2 + 10;
      g.fillStyle(0xcbd5e1, 0.9).fillTriangle(x - 28, QUEUE_Y - 9, x - 28, QUEUE_Y + 9, x - 12, QUEUE_Y);
      show.forEach((c) => {
        const col = SCREW_COLORS[c];
        g.fillStyle(shade(col, 0.6), 1).fillRoundedRect(x - 15, QUEUE_Y - 13, 34, 28, 7);
        g.fillStyle(col, 1).fillRoundedRect(x - 15, QUEUE_Y - 15, 34, 26, 7);
        x += 44;
      });
      if (rest.length > show.length) {
        this.queueText = this.add.text(x - 14, QUEUE_Y, `+${rest.length - show.length}`, { fontFamily: 'system-ui, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#cbd5e1' })
          .setOrigin(0, 0.5).setDepth(300);
      }
    }
    this.queueG = g;
  }

  // ───────────────────────── Entrada ─────────────────────────

  onDown(p) {
    if (this.won || !this.L || this.busy || this.finishing) return;
    const id = this.screwAt(p.x, p.y);
    if (id >= 0) { this.tryUnscrew(id); return; }
    // Toque sobre una pieza sin acertar en un tornillo: un pequeño meneo.
    const cx = (p.x - X0) / U;
    const cy = (p.y - Y0) / U;
    for (let i = this.L.plates.length - 1; i >= 0; i -= 1) {
      if (this.st.left[i] > 0 && plateHas(this.L.plates[i], Math.floor(cx), Math.floor(cy))) { this.shake(this.plateViews[i], 4); return; }
    }
  }

  /** Tornillo libre (no tapado) más cercano al toque. */
  screwAt(px, py) {
    let best = -1;
    let bd = HIT * HIT;
    this.L.screws.forEach((s) => {
      if (this.st.removed[s.id]) return;
      const d = (wx(s.cx) - px) ** 2 + (wy(s.cy) - py) ** 2;
      if (d < bd && coveredBy(this.L, this.st, s) < 0) { bd = d; best = s.id; }
    });
    return best;
  }

  onKey(e) {
    if (this.won || !this.L || this.busy || this.finishing) return;
    const free = freeScrews(this.L, this.st);
    if (!free.length) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowUp') {
      e.preventDefault?.();
      const at = free.indexOf(this.focus);
      const fwd = k === 'ArrowRight' || k === 'ArrowDown';
      this.focus = free[(at < 0 ? (fwd ? 0 : free.length - 1) : (at + (fwd ? 1 : free.length - 1)) % free.length)];
      this.drawRing();
    } else if ((k === 'Enter' || k === ' ') && this.focus >= 0 && free.includes(this.focus)) {
      e.preventDefault?.();
      this.tryUnscrew(this.focus);
    }
  }

  drawRing() {
    this.ringG.clear();
    const s = this.focus >= 0 ? this.L.screws[this.focus] : null;
    if (!s || this.st.removed[s.id]) return;
    this.ringG.lineStyle(5, 0xfde047, 1).strokeCircle(wx(s.cx), wy(s.cy), 36);
  }

  shake(target, amp = 6) {
    if (!target) return;
    const x = target.x;
    this.tweens.add({ targets: target, x: { from: x - amp, to: x + amp }, duration: 55, yoyo: true, repeat: 2, onComplete: () => { target.x = x; } });
  }

  // ───────────────────────── Jugada ─────────────────────────

  tryUnscrew(id) {
    const s = this.L.screws[id];
    if (slotFor(this.st, s.color) < 0) {
      // Ninguna caja de ese color con hueco: se explica, sin penalizar.
      this.shake(this.screwViews[id], 7);
      this.boxViews.forEach((v) => v && this.shake(v.cont, 4));
      this.bridge.onNotice('nobox');
      return;
    }
    this.history.push(cloneState(this.st));
    this.moves.push(id);
    const epoch = this.epoch;
    const { slot, filled, fell } = applyMove(this.L, this.st, id);
    this.busy = true;
    this.focus = -1;
    this.drawRing();
    this.emit();
    const fast = reduced();
    const view = this.screwViews[id];
    this.screwViews[id] = null;
    const box = this.boxViews[slot];
    const dest = this.holePos(slot, box.n + 1);
    view.setDepth(400);

    // 1) Se desenrosca (sube y gira); 2) vuela a la caja.
    this.tweens.add({ targets: view, scale: 1.3, angle: view.angle + 300, y: view.y - 14, duration: fast ? 60 : 170, ease: 'Quad.out' });
    this.tweens.add({
      targets: view,
      x: dest.x,
      duration: FLY_MS,
      delay: fast ? 60 : 170,
      ease: 'Sine.inOut',
    });
    this.tweens.add({
      targets: view,
      y: dest.y,
      scale: 0.62,
      duration: FLY_MS,
      delay: fast ? 60 : 170,
      ease: 'Quad.in',
      onComplete: () => {
        if (epoch !== this.epoch) return;
        view.destroy();
        this.fillBox(box, box.n + 1);
        this.busy = false;
        if (filled) this.completeBox(slot);
        this.afterMove();
      },
    });
    if (fell >= 0) this.dropPlate(fell, fast ? 80 : 230);
  }

  dropPlate(i, delay) {
    const cont = this.plateViews[i];
    this.plateViews[i] = null;
    if (!cont) return;
    this.tweens.add({
      targets: cont,
      y: cont.y + 520,
      angle: (i % 2 ? 1 : -1) * 14,
      scale: 0.85,
      alpha: 0,
      duration: reduced() ? 200 : 650,
      delay,
      ease: 'Quad.in',
      onComplete: () => cont.destroy(),
    });
  }

  /** La caja llena sale por arriba y entra la siguiente. */
  completeBox(slot) {
    const old = this.boxViews[slot];
    const next = this.st.slots[slot];
    this.tweens.add({
      targets: old.cont,
      y: old.cont.y - 40,
      scale: 1.12,
      duration: 150,
      yoyo: true,
      onComplete: () => {
        this.tweens.add({ targets: old.cont, x: WIDTH + 140, alpha: 0, duration: reduced() ? 100 : 380, ease: 'Quad.in', onComplete: () => old.cont.destroy() });
      },
    });
    this.boxViews[slot] = null;
    if (next) {
      const nb = this.makeBox(slot, next.color, 0);
      const x = nb.cont.x;
      nb.cont.setX(-150);
      this.tweens.add({ targets: nb.cont, x, duration: reduced() ? 100 : 420, delay: reduced() ? 0 : 300, ease: 'Back.out' });
      this.boxViews[slot] = nb;
    }
    this.drawQueue();
  }

  afterMove() {
    if (isWon(this.L, this.st)) { this.win(); return; }
    this.emit();
    // Terminando solo: el siguiente tornillo, con una pausa corta para que se vea cada uno.
    if (this.finishing) {
      const epoch = this.epoch;
      this.time.delayedCall(reduced() ? 40 : 90, () => { if (epoch === this.epoch) this.autoStep(); });
    }
  }

  emit() {
    const total = this.L.screws.length;
    const left = total - this.st.removed.filter(Boolean).length;
    const stuck = !this.won && left > 0 && !legalMoves(this.L, this.st).length;
    const canFinish = !stuck && left > 0 && !this.finishing && this.canFinish();
    this.bridge.onChange({
      left, total, canUndo: this.history.length > 0 && !this.won && !this.finishing, stuck, canFinish, finishing: !!this.finishing,
      moves: this.won ? [] : this.moves.slice(),
    });
  }

  win() {
    this.won = true;
    this.finishing = false;
    this.emit();
    this.time.delayedCall(reduced() ? 100 : 700, () => {
      this.celebrate();
      this.bridge.onWin();
    });
  }

  celebrate() {
    this.confetti = this.add.particles(WIDTH / 2, HEIGHT * 0.3, 'confetti', {
      speed: { min: 260, max: 620 },
      angle: { min: 200, max: 340 },
      gravityY: 900,
      lifespan: 2200,
      rotate: { start: 0, end: 540 },
      scale: { min: 0.6, max: 1.2 },
      tint: [0xe63946, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7, 0xf97316],
      emitting: false,
    }).setDepth(600);
    this.confetti.explode(reduced() ? 40 : 140);
  }
}
