import Phaser from 'phaser';
import { LEVELS, puzzleCode, TILE, GROUND_ROW, ROWS, VIEW_W, VIEW_H, RES } from '../levels';
import { FONT, setupView, openSettingsButton } from './Menu';
import { addBackground, scrollLayers } from '../backgrounds';
import { CP_H, DOOR_H, DOOR_W, SPIKES_H, SPIKES_W } from '../props';
import { openScroll, openLock, riddleText } from '../puzzle';
import LifeRunners from '../lifeRunner';
import { play as sfx } from '../sfx';
import Enemies, { ENEMY_TYPES } from '../enemies';
import Boss from '../boss';

// Movimiento portado de polarGangsters: velocidad constante al instante (sin rampa) y salto variable por recorte.
const RUN = 210;
const WALK = 110; // solo con Mayús pulsada (paso lento de precisión)
const JUMP_MIN = 0.55; // al soltar el salto subiendo, la velocidad se fija en esta fracción de `jumpPower`: toque = saltito, mantener = salto completo
const CLIMB = 120;
const COYOTE_MS = 110;
const JUMP_BUFFER_MS = 150;
// Los PNG del scout están reducidos a 160 px de alto (619 px originales × 160/619); 80 unidades lógicas = 160 px del lienzo.
const SCALE = 1 / RES; // una única escala para todos los fotogramas (sus lienzos miden distinto)
const BODY_W = 26;
const BODY_H = 76;
const FACE = 36; // lado (px lógicos) de la cara del scout en el HUD
const SLIDE_H = 34; // altura agachada mientras se desliza: cabe por un hueco de 1 tile bajo una repisa
const ATTACK_MS = 300;
const SLIDE_MS = 420;
const SLIDE_COOLDOWN_MS = 450; // pausa tras un slide antes de poder encadenar otro
const HURT_MS = 450;
const INVUL_MS = 1600;

// Compensación del vaivén vertical al andar/correr: 1 = cabeza totalmente quieta, 0 = sin compensar (ver Boot.measureBob).
const BOB_STRENGTH = 0.8;
const bobOffsets = ({ rows, mean }) => {
  const o = rows.map((r) => BOB_STRENGTH * (r.head - mean)); // px de textura, + = bajar (si la cabeza va más alta que la media, se baja)
  const d = Math.min(...rows.map((r, i) => r.gap - o[i])); // el pie más bajo queda justo en el suelo
  return o.map((v) => v + d);
};

// Bloques sólidos de un carácter del mapa → frame del atlas.
const SOLID_BLOCKS = { B: 'crate', R: 'brick', Q: 'qblock', M: 'brickMoss' };
const MAX_LIVES = 99; // tope de vidas (el HUD muestra la cara del scout y el contador 00–99)
const START_LIVES = 5;
const HP_MAX = 3; // energía por vida: corazones (3 impactos); al agotarlos se pierde una vida
const HEARTS_X = 60; // corazones bajo el contador de vidas (fila de abajo de la placa)
const HEART_STEP = 22;
const HEART_SCALE = 0.34; // corazón pequeño: 47 px de atlas × 0.34 ≈ 16 px lógicos (antes 1/RES ≈ 24)
const HUD_TOP_Y = 21; // fila de las vidas
const HUD_MID_Y = 34; // línea central: cara, moneda y contador
const HUD_HEARTS_Y = 47; // fila de los corazones
const HUD_COIN_X = HEARTS_X + HP_MAX * HEART_STEP + 22; // separada de los corazones
const LIFE_DROP_CHANCE = 0.12; // probabilidad de que una caja suelte una vida (si te falta alguna)
const SOLID_CHARS = ['#', ...Object.keys(SOLID_BLOCKS)];

/**
 * El cuerpo físico (`player`, una zona de tamaño fijo) va separado del sprite (`spr`): cada animación tiene un lienzo
 * de tamaño distinto y, si el cuerpo fuera el del sprite, cambiar de fotograma lo movería y rompería las colisiones.
 * El sprite se coloca cada frame con los pies en la base del cuerpo.
 */
export default class Level extends Phaser.Scene {
  constructor() { super('Level'); }

  init(data) { this.d = { level: 0, coins: 0, lives: START_LIVES, ...data }; }

  create() {
    this.settings = this.registry.get('settings');
    this.settingsTx = this.registry.get('tx');
    this.rows = LEVELS[this.d.level].rows;
    this.remaining = (LEVELS[this.d.level].time ?? 90) * 1000; // tiempo del nivel (ms)
    this.coins = this.d.coins;
    this.lives = this.d.lives;
    this.lastGround = 0;
    this.wasOnGround = true;
    this.airSince = -1e9;
    this.stepAt = 0;
    this.climbAt = 0;
    this.jumpAt = -1e9;
    this.jumpCuttable = false;
    this.facing = 1;
    this.climbing = false;
    this.attackUntil = 0;
    this.slideUntil = 0;
    this.slideReadyAt = 0;
    this.slideKeyWas = false;
    this.hurtUntil = 0;
    this.invulUntil = 0;
    this.dead = false;
    this.hp = HP_MAX; // energía de la vida actual: se rellena en cada reinicio
    this.shownHp = HP_MAX;
    this.needsKey = this.rows.some((r) => r.includes('K'));
    this.hasKey = !this.needsKey; // sin llave en el nivel, el cofre abre directo
    this.modal = false; // un panel del puzle está abierto: el scout queda quieto
    this.touching = null;
    this.lockedOn = null;
    this.doors = [];
    this.won = false;
    this.hintUntil = 0;
    this.ladders = [];
    this.curAnim = '';
    this.bobY = 0; // desplazamiento objetivo del sprite (px de textura) según el fotograma
    this.bobCur = 0; // el que se aplica este frame

    const W = this.rows[0].length * TILE;
    const H = ROWS * TILE;
    this.layers = addBackground(this, H);
    this.physics.world.setBounds(0, -200, W, H + 600);
    this.physics.world.setBoundsCollision(true, true, false, false);

    this.ground = this.physics.add.staticGroup();
    this.blocks = []; // bloques R, M (rompibles) y Q (recompensa): { spr, kind, used, broken }
    this.coinsGrp = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.ladderTops = this.physics.add.staticGroup();
    this.keyGrp = this.physics.add.staticGroup();
    this.puzzleGrp = this.physics.add.staticGroup();
    this.goalGrp = this.physics.add.staticGroup();
    this.enemies = new Enemies(this);
    this.runners = new LifeRunners(this, {
      solid: (c, r) => SOLID_CHARS.includes(this.rows[r]?.[c]),
      hazard: (c, r) => this.rows[r]?.[c] === 'S',
      onCollect: () => this.gainLife(),
    });
    let start = { x: 80, y: 360 };
    this.checkpoints = [];
    this.boss = null;
    this.checkpoint = this.d.cp || null; // punto de control activado (sobrevive a las muertes dentro del nivel)
    // Progreso que se guarda con el punto de control: llave cogida y puerta abierta (no vuelven a aparecer/cerrarse).
    this.progress = { key: !!this.checkpoint?.key, door: !!this.checkpoint?.door };
    this.rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const x = c * TILE + TILE / 2;
      const y = r * TILE + TILE / 2;
      if (ch === '#') this.ground.create(x, y, 'world', this.groundFrame(r, c)).setScale(1 / RES).refreshBody();
      else if (SOLID_BLOCKS[ch]) {
        const spr = this.ground.create(x, y, 'world', SOLID_BLOCKS[ch]).setScale(1 / RES).refreshBody();
        if ('RMQ'.includes(ch)) this.blocks.push({ spr, kind: ch, used: false, broken: false });
      }
      else if (ch === 'c') this.coinsGrp.create(x, y, 'world', 'coin0').setScale(1 / RES).refreshBody().anims.play({ key: 'coin', startFrame: (c * 2) % 6 });
      else if (ch === 'P') start = { x, y: (r + 1) * TILE };
      else if (ch === 'S') this.addSpikes(x, (r + 1) * TILE);
      else if (ENEMY_TYPES[ch]) this.enemies.add(ch, x, (r + 1) * TILE);
      else if (ch === 'H') this.addLadderCell(c, r);
      else if (ch === 'V') this.runners.add(x, (r + 1) * TILE);
      else if (ch === 'L') this.addScroll(x, (r + 1) * TILE);
      else if (ch === 'D') { if (!this.progress.door) this.addDoor(x, (r + 1) * TILE); }
      else if (ch === 'K') { if (!this.progress.key) this.addKey(x, (r + 1) * TILE); }
      else if (ch === 'G') this.addGoal(x, (r + 1) * TILE);
      else if (ch === 'X') this.boss = new Boss(this, x, (r + 1) * TILE);
      else if (ch === 'F') this.addCheckpoint(x, (r + 1) * TILE);
    }));
    this.addDecor(LEVELS[this.d.level].decor || []);
    if (this.checkpoint) start = this.checkpoint; // tras morir se vuelve al último punto de control
    this.coinsGrp.refresh();
    this.hazards.refresh();
    this.ladderTops.refresh();
    this.keyGrp.refresh();
    this.puzzleGrp.refresh();
    this.goalGrp.refresh();

    // Cuerpo físico invisible + sprite visual.
    const p = this.add.zone(start.x, start.y - BODY_H / 2, BODY_W, BODY_H);
    this.physics.add.existing(p);
    p.body.setCollideWorldBounds(true);
    this.player = p;
    this.spr = this.add.sprite(p.x, start.y, 'idle').setOrigin(0.5, 1).setScale(SCALE).setDepth(10);
    const bob = this.registry.get('bob');
    this.bobTable = { walk: bobOffsets(bob.walk), run: bobOffsets(bob.run) };
    const setBob = (anim, frame) => { this.bobY = this.bobTable[anim.key]?.[frame.index - 1] ?? 0; };
    this.spr.on(Phaser.Animations.Events.ANIMATION_START, (anim, frame) => setBob(anim, frame));
    this.spr.on(Phaser.Animations.Events.ANIMATION_UPDATE, (anim, frame) => setBob(anim, frame));

    this.physics.add.collider(p, this.ground);
    // Cima de las escaleras: solo se pisa desde arriba y si no se está trepando.
    this.physics.add.collider(p, this.ladderTops, null, (pl, top) => !this.climbing && pl.body.velocity.y >= 0 && pl.body.bottom <= top.body.top + 10);
    this.physics.add.overlap(p, this.coinsGrp, (_, c) => { c.destroy(); this.coins += 1; sfx('coin'); this.paintHud(); });
    this.physics.add.overlap(p, this.puzzleGrp, (_, z) => { this.touching = z; });
    this.physics.add.overlap(p, this.keyGrp, (_, k) => this.takeKey(k));
    this.physics.add.overlap(p, this.goalGrp, () => this.reachGoal());
    this.physics.add.overlap(p, this.hazards, (pl, h) => this.hurt(Math.sign(pl.x - h.x) || -this.facing));

    setupView(this);
    this.viewW = W;
    this.buildHud();
    this.paintHud();
    // Icono de la llave (objetivo): apagado hasta recogerla.
    this.buildKeySlot();
    if (this.progress.key) { this.hasKey = true; this.keyIcon.setAlpha(1); }
    this.hintBg = this.add.graphics().setScrollFactor(0).setDepth(149);
    this.hint = this.add.text(VIEW_W / 2, 70, '', { ...FONT, fontSize: '20px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 5 }).setOrigin(0.5).setScrollFactor(0).setDepth(150).setAlpha(0);
    this.buildTouch();
    this.buildMenuButtons();
    // Música de nivel (si ya suena, no se corta; al cambiar de pista hay fundido).
    this.registry.get('music').start('game');
    // Al reanudar desde el menú, descarta teclas y botones «pegados».
    this.events.on('resume', () => { this.jumpKeys.clear(); this.touch && Object.keys(this.touch).forEach((k) => { this.touch[k] = false; }); });

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,J,X,SHIFT');
    // El salto se registra por evento: un toque rápido dura menos de un frame.
    const JUMP_CODES = ['ArrowUp', 'Space', 'KeyW'];
    this.jumpKeys = new Set();
    this.input.keyboard.on('keydown', (e) => {
      if (JUMP_CODES.includes(e.code)) {
        this.jumpKeys.add(e.code);
        if (!e.repeat) this.jumpAt = this.time.now;
      }
      if ((e.code === 'KeyJ' || e.code === 'KeyX') && !e.repeat) this.attack();
      if (e.code === 'Escape' && !e.repeat) this.goMenu();
    });
    this.input.keyboard.on('keyup', (e) => this.jumpKeys.delete(e.code));
    const clearKeys = () => this.jumpKeys.clear(); // evita teclas «pegadas» al cambiar de ventana
    this.game.events.on('blur', clearKeys);
    this.events.once('shutdown', () => this.game.events.off('blur', clearKeys));
  }

  /** Botones arriba a la derecha (bajo la llave): casa (vuelve al menú pausando la partida) y ⚙ (ajustes). */
  buildMenuButtons() {
    const y = 26; // misma línea que la ranura de la llave (que ocupa la esquina), a su izquierda
    const x = VIEW_W - 100;
    const btn = this.add.circle(x, y, 16, 0x4a2210, 0.75).setStrokeStyle(2, 0xffe9a8, 0.7).setScrollFactor(0).setDepth(150).setInteractive({ useHandCursor: true });
    const g = this.add.graphics().setScrollFactor(0).setDepth(151); // icono de casa: tejado y cuerpo
    g.fillStyle(0xffe9a8, 1);
    g.fillTriangle(x - 9, y - 1, x, y - 9, x + 9, y - 1);
    g.fillRect(x - 6, y - 1, 12, 9);
    btn.on('pointerup', () => this.goMenu());
    openSettingsButton(this, VIEW_W - 144, y, 16, 'Level', true);
  }

  /** Pausa la partida y abre el menú principal con «Continuar» (ver `Menu.resumeGame`). No hace nada tras ganar o morir. */
  goMenu() {
    if (this.won || this.dead || this.modal) return;
    this.scene.pause();
    this.scene.launch('Menu', { resume: true });
    this.scene.bringToTop('Menu');
  }

  /**
   * Controles táctiles (solo con puntero "grueso"), como un mando de consola: un **stick virtual** fijo a la izquierda
   * (el pomo sigue al pulgar en cualquier dirección) y, a la derecha, ✊ atacar y ⤒ saltar.
   * Stick → izquierda/derecha (andar), arriba (escaleras) y abajo (escaleras / deslizarse al moverse).
   */
  buildTouch() {
    this.touch = { left: false, right: false, up: false, down: false, jump: false, attack: false };
    this.touchBtns = null;
    this.stick = null;
    if (!window.matchMedia?.('(pointer: coarse)').matches) return;
    const W = VIEW_W;
    const H = VIEW_H;
    const fixed = (o, d) => o.setScrollFactor(0).setDepth(d);
    const sx = 108;
    const sy = H - 96;
    const base = 64;
    fixed(this.add.circle(sx, sy, base, 0x000000, 0.28).setStrokeStyle(4, 0xffffff, 0.6), 200);
    fixed(this.add.circle(sx, sy, base * 0.62).setStrokeStyle(2, 0xffffff, 0.28), 200);
    // Marcas de la cruceta (solo orientativas).
    [['▲', 0, -1], ['▼', 0, 1], ['◀', -1, 0], ['▶', 1, 0]].forEach(([g, dx, dy]) => {
      fixed(this.add.text(sx + dx * base * 0.8, sy + dy * base * 0.8, g, { ...FONT, fontSize: '14px', color: '#fff' }).setOrigin(0.5).setAlpha(0.55), 201);
    });
    const knob = fixed(this.add.circle(sx, sy, 30, 0xffffff, 0.55).setStrokeStyle(3, 0xffffff, 0.95), 202);
    this.stick = { x: sx, y: sy, r: base, travel: base * 0.8, zone: base * 1.7, pid: null, knob };
    this.touchBtns = [
      { x: W - 160, y: H - 50, r: 38, flag: 'attack', icon: 'attack-0003' },
      { x: W - 66, y: H - 64, r: 48, flag: 'jump', icon: 'jump' },
    ].map((bt) => {
      // Icono = fotograma del propio scout (puñetazo / salto): no depende de la fuente de emojis del dispositivo.
      const src = this.textures.get(bt.icon).getSourceImage();
      return {
        ...bt,
        circle: fixed(this.add.circle(bt.x, bt.y, bt.r, 0xffffff, 0.25).setStrokeStyle(3, 0xffffff, 0.6), 200),
        image: fixed(this.add.image(bt.x, bt.y + bt.r * 0.08, bt.icon).setScale((bt.r * 1.35) / src.height).setAlpha(0.95), 201),
      };
    });
  }

  /**
   * Lee los dedos: uno "agarra" el stick al tocar dentro de su zona y lo conserva hasta soltar (aunque se salga);
   * los demás pulsan botones. Salto y ataque se generan por flanco.
   */
  readTouch(time) {
    if (!this.touchBtns) return;
    const prev = this.touch;
    const t = { left: false, right: false, up: false, down: false, jump: false, attack: false };
    const st = this.stick;
    const ptrs = this.input.manager.pointers;
    let ptr = st.pid === null ? null : ptrs.find((q) => q.id === st.pid && q.isDown);
    if (!ptr) {
      st.pid = null;
      ptr = ptrs.find((q) => q.isDown && Phaser.Math.Distance.Between(q.x / RES, q.y / RES, st.x, st.y) <= st.zone) || null;
      if (ptr) st.pid = ptr.id;
    }
    let nx = 0;
    let ny = 0;
    if (ptr) {
      const dx = ptr.x / RES - st.x;
      const dy = ptr.y / RES - st.y;
      const len = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, len / st.travel) / len; // vector acotado al radio de recorrido
      nx = dx * k;
      ny = dy * k;
      t.left = nx < -0.35;
      t.right = nx > 0.35;
      t.up = ny < -0.5;
      t.down = ny > 0.5;
    }
    st.knob.setPosition(st.x + nx * st.travel, st.y + ny * st.travel).setFillStyle(0xffffff, ptr ? 0.8 : 0.55);

    ptrs.forEach((q) => {
      if (!q.isDown || q.id === st.pid) return;
      this.touchBtns.forEach((b) => { if (Phaser.Math.Distance.Between(q.x / RES, q.y / RES, b.x, b.y) <= b.r + 10) t[b.flag] = true; });
    });
    if (t.jump && !prev.jump) this.jumpAt = time;
    if (t.attack && !prev.attack) this.attack();
    this.touchBtns.forEach((b) => b.circle.setFillStyle(0xffffff, t[b.flag] ? 0.55 : 0.25));
    this.touch = t;
  }

  /** Pieza de suelo según los vecinos: hierba arriba (con extremos redondeados junto a un hueco) o plataforma flotante con roca colgante. */
  groundFrame(r, c) {
    const at = (rr, cc) => this.rows[rr]?.[cc];
    if (at(r - 1, c) === '#') return 'dirt';
    const gapL = at(r, c - 1) === ' ';
    const gapR = at(r, c + 1) === ' ';
    if (at(r + 1, c) !== '#') { // flotante: no hay nada debajo
      if (gapL && !gapR) return 'platL';
      if (gapR && !gapL) return 'platR';
      return 'platM';
    }
    if (gapL && !gapR) return 'capL';
    if (gapR && !gapL) return 'capR';
    return 'top';
  }

  /** Decoración sin colisión: [frame, columna, fila de la superficie (por defecto el suelo), escala, espejo]. */
  addDecor(list) {
    list.forEach(([key, col, row = GROUND_ROW, scale = 1, flip = false]) => {
      this.add.image(col * TILE + TILE / 2, row * TILE + 2, 'world', key).setOrigin(0.5, 1).setScale(scale / RES).setFlipX(flip).setDepth(2);
    });
  }

  /** HUD de arriba a la izquierda: cara del scout con el contador de vidas (00–99), moneda animada y contador de monedas. */
  buildHud() {
    const cy = HUD_MID_Y; // línea central de la placa: cara, moneda y contador comparten este eje
    this.hudPlate = this.add.graphics().setScrollFactor(0).setDepth(99);
    // Cara: cabeza de la textura `idle` recortada en círculo (textura propia `faceIcon`, creada una vez).
    if (!this.textures.exists('faceIcon')) {
      const src = this.textures.get('idle').getSourceImage();
      const side = src.width; // cuadrado con todo el ancho del dibujo: gorra y cara completas, sin zoom
      const tex = this.textures.createCanvas('faceIcon', FACE * RES, FACE * RES);
      const ctx = tex.getContext();
      ctx.drawImage(src, 0, 0, side, side, 0, 0, FACE * RES, FACE * RES);
      tex.refresh();
    }
    this.face = this.add.image(16 + FACE / 2, cy, 'faceIcon').setScale(1 / RES).setScrollFactor(0).setDepth(100);
    this.lifeTxt = this.add.text(HEARTS_X, HUD_TOP_Y + 1, '', { ...FONT, fontSize: '24px', color: '#ffffff', stroke: '#4a2210', strokeThickness: 5 }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);
    this.hearts = Array.from({ length: HP_MAX }, (_, i) => this.add.image(HEARTS_X + i * HEART_STEP, HUD_HEARTS_Y, 'world', 'heart').setOrigin(0, 0.5).setScale(HEART_SCALE).setScrollFactor(0).setDepth(100));
    const cx = HUD_COIN_X;
    // misma altura que la cara (47 px de atlas)
    this.hudCoin = this.add.sprite(cx, cy, 'world', 'coin0').setScale(1 / RES).setScrollFactor(0).setDepth(100).play({ key: 'coin', startFrame: 0 });
    this.hud = this.add.text(cx + 18, cy, '', { ...FONT, fontSize: '24px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 5 }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);
    this.drawHudPlate();
    // Reloj de la cuenta atrás: placa arriba al centro (en rojo y latiendo los últimos 10 s).
    this.clockPlate = this.add.graphics().setScrollFactor(0).setDepth(99);
    this.clockPlate.fillStyle(0x2a1408, 0.72).fillRoundedRect(VIEW_W / 2 - 58, 6, 116, 40, 10);
    this.clockPlate.lineStyle(2, 0xffe9a8, 0.6).strokeRoundedRect(VIEW_W / 2 - 58, 6, 116, 40, 10);
    this.clock = this.add.text(VIEW_W / 2, 26, '', { ...FONT, fontSize: '24px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 5 }).setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.clockSec = -1;
    this.shownLives = this.lives;
    this.shownCoins = this.coins;
    if (this.registry.get('dev')?.god) { // aviso de GOD (modo dev)
      this.add.text(16, 68, 'GOD', { ...FONT, fontSize: '12px', color: '#ffd84a', stroke: '#4a2210', strokeThickness: 3 }).setScrollFactor(0).setDepth(100);
    }
  }

  /** Ranura de la llave (arriba a la derecha): placa y la llave apagada hasta recogerla. */
  buildKeySlot() {
    const x = VIEW_W - 38;
    const plate = this.add.graphics().setScrollFactor(0).setDepth(99).setVisible(this.needsKey);
    plate.fillStyle(0x2a1408, 0.72).fillRoundedRect(VIEW_W - 72, 6, 66, 40, 10);
    plate.lineStyle(2, 0xffe9a8, 0.6).strokeRoundedRect(VIEW_W - 72, 6, 66, 40, 10);
    this.keyIcon = this.add.image(x, 26, 'world', 'keyG').setScale(1 / RES).setScrollFactor(0).setDepth(100).setAlpha(0.3).setVisible(this.needsKey);
  }

  /** Cuenta atrás del nivel: no corre con el panel abierto, la partida terminada o GOD (inmortal también para el tiempo). */
  tickClock(delta) {
    if (this.dead || this.won || this.modal || this.registry.get('dev')?.god) return;
    this.remaining -= delta;
    const sec = Math.max(0, Math.ceil(this.remaining / 1000));
    if (sec !== this.clockSec) {
      this.clockSec = sec;
      this.clock.setText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
      if (sec <= 10 && sec > 0) {
        this.clock.setColor('#ff7a5a');
        this.tweens.add({ targets: this.clock, scale: { from: 1.3, to: 1 }, duration: 240, ease: 'Back.out' });
      } else this.clock.setColor('#ffe9a8');
    }
    if (this.remaining <= 0) this.timeOut();
  }

  /** Se acabó el tiempo: cuenta como una vida perdida y el nivel se reinicia (si no quedan vidas, vuelve al inicio con 3). */
  timeOut() {
    this.dead = true;
    sfx('die');
    this.showHint(this.settingsTx.timeUp, 1400);
    this.time.delayedCall(1500, () => {
      const left = this.lives - 1;
      if (left <= 0) this.gameOver('time');
      else this.scene.restart({ level: this.d.level, coins: this.coins, lives: left, cp: this.checkpoint });
    });
  }

  /** Game over: pantalla End con reintentar (vuelve al punto de control, con 5 vidas) o menú. */
  gameOver(reason) {
    this.scene.start('End', {
      win: false,
      reason,
      coins: this.coins,
      lives: 0,
      next: { level: this.d.level, coins: 0, lives: START_LIVES, cp: this.checkpoint },
    });
  }

  /** Dibuja la placa del HUD a la medida: mínimo para 3 cifras y crece si el contador es más ancho. */
  drawHudPlate() {
    const base = HUD_COIN_X + 18 + 60; // cara + vidas + corazones + moneda + contador (mínimo 3 cifras)
    const right = this.hud.x + this.hud.width + 12; // margen a la derecha del número
    const w = Math.max(base, right - 6);
    this.hudPlate.clear();
    this.hudPlate.fillStyle(0x2a1408, 0.72).fillRoundedRect(6, 6, w, 56, 12);
    this.hudPlate.lineStyle(2, 0xffe9a8, 0.6).strokeRoundedRect(6, 6, w, 56, 12);
  }

  /** Cambia la altura del cuerpo manteniendo los pies en el suelo. */
  setCrouch(b, low) {
    const h = low ? SLIDE_H : BODY_H;
    if (b.height === h) return;
    const bottom = b.bottom;
    b.setSize(BODY_W, h, false);
    b.position.y = bottom - h;
    b.prev.y = b.position.y; // sin esto el suelo no vuelve a apoyar el cuerpo y se hunde
    b.updateCenter();
  }

  /** ¿Cabe el cuerpo de pie? Mira si hay tiles sólidos en el hueco que ocupa al levantarse. */
  canStand(b) {
    const x0 = Math.floor((b.left + 2) / TILE);
    const x1 = Math.floor((b.right - 2) / TILE);
    const r0 = Math.floor((b.bottom - BODY_H + 1) / TILE);
    const r1 = Math.floor((b.bottom - SLIDE_H - 1) / TILE);
    for (let r = r0; r <= r1; r += 1) for (let c = x0; c <= x1; c += 1) {
      if (SOLID_CHARS.includes(this.rows[r]?.[c])) return false;
    }
    return true;
  }

  paintHud() {
    const lostLife = this.lives < this.shownLives;
    const gained = this.lives > this.shownLives;
    this.lifeTxt.setText(String(this.lives).padStart(2, '0'));
    this.hearts.forEach((h, i) => {
      const full = i < this.hp;
      const frame = full ? 'heart' : 'heartEmpty';
      if (h.frame.name === frame) return;
      h.setFrame(frame);
      if (!full) this.tweens.add({ targets: h, scale: { from: HEART_SCALE * 1.6, to: HEART_SCALE }, duration: 280, ease: 'Back.out' }); // el corazón que se pierde da un golpe
    });
    this.shownHp = this.hp;
    if (lostLife) this.tweens.add({ targets: this.face, scale: { from: 1.25 / RES, to: 1 / RES }, duration: 280, ease: 'Back.out' }); // la cara da un golpe al perder una vida
    if (gained) this.tweens.add({ targets: this.lifeTxt, scale: { from: 1.35, to: 1 }, duration: 220, ease: 'Back.out' }); // el contador salta al ganar una vida
    if (this.coins > this.shownCoins) this.tweens.add({ targets: this.hud, scale: { from: 1.35, to: 1 }, duration: 220, ease: 'Back.out' }); // el contador salta al cobrar
    this.shownLives = this.lives;
    this.shownCoins = this.coins;
    this.hud.setText(String(this.coins));
    this.drawHudPlate();
    if (lostLife) this.tweens.add({ targets: this.hudPlate, x: { from: -4, to: 0 }, duration: 160, ease: 'Sine.out' });
  }

  /** Punto de control: poste con bandera gris hasta que el scout pasa junto a él. */
  addCheckpoint(x, bottom) {
    const img = this.add.image(x, bottom, 'cpOff').setOrigin(0.5, 1).setScale(1 / RES).setDepth(3);
    this.checkpoints.push({ x, y: bottom, img, on: false });
  }

  /** Activa el punto de control más cercano al que se llega (en el suelo, junto al poste). */
  checkCheckpoints() {
    const b = this.player.body;
    this.checkpoints.forEach((cp) => {
      if (cp.on || Math.abs(b.center.x - cp.x) > 28 || Math.abs(b.bottom - cp.y) > 40) return;
      cp.on = true;
      cp.img.setTexture('cpOn');
      this.checkpoint = { x: cp.x, y: cp.y, key: this.progress.key, door: this.progress.door };
      sfx('select');
      this.showHint(this.settingsTx.checkpoint, 1400);
      this.tweens.add({ targets: cp.img, scaleY: { from: 1.25 / RES, to: 1 / RES }, duration: 260, ease: 'Back.out' });
    });
  }

  addKey(x, bottom) {
    const img = this.add.image(x, bottom - 4, 'world', 'keyG').setOrigin(0.5, 1).setScale(1 / RES).setDepth(3);
    this.tweens.add({ targets: img, y: img.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const z = this.add.zone(x, bottom - 14, 32, 28);
    z.img = img;
    this.keyGrp.add(z);
  }

  addScroll(x, bottom) {
    const img = this.add.image(x, bottom - 2, 'scroll').setOrigin(0.5, 1).setScale(1 / RES).setDepth(3);
    this.tweens.add({ targets: img, y: img.y - 4, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const z = this.add.zone(x, bottom - 20, 40, 40);
    z.kind = 'scroll';
    this.puzzleGrp.add(z);
  }

  /** Puerta de DOOR_H de alto (crece hacia arriba desde el suelo) con una zona a su izquierda que abre la cerradura. */
  addDoor(x, bottom) {
    const door = this.ground.create(x, bottom - DOOR_H / 2, 'door').setScale(1 / RES).setDepth(4).refreshBody();
    const z = this.add.zone(x - DOOR_W / 2 - 8, bottom - 40, 28, 80);
    z.kind = 'door';
    z.door = door;
    this.puzzleGrp.add(z);
    this.doors.push(door);
  }

  /** Abre un panel del puzle al tocar su zona (una vez hasta separarse de ella). */
  openPuzzle(z) {
    this.modal = true;
    this.hint.setAlpha(0);
    this.jumpKeys.clear();
    this.physics.pause(); // congela cuerpos, enemigos y solapes mientras se lee el pergamino o se mueve la cerradura
    const done = () => { this.modal = false; this.lockedOn = z; this.jumpAt = -1e9; this.physics.resume(); };
    if (z.kind === 'scroll') { sfx('magic'); openScroll(this, this.scrollText(), this.settingsTx.closeBtn, done); return; }
    const lv = LEVELS[this.d.level];
    const code = puzzleCode(lv);
    const title = lv.riddle ? this.settingsTx.riddle.lock.replace('%n', code.length) : this.settingsTx.lockTitle;
    openLock(this, code, this.settingsTx, (ok) => {
      done();
      if (!ok) return;
      sfx('door');
      this.progress.door = true;
      this.showHint(this.settingsTx.doorOpened);
      this.tweens.add({ targets: z.door, y: z.door.y - DOOR_H, alpha: 0, duration: 900, ease: 'Sine.in', onComplete: () => { z.door.destroy(); z.destroy(); } });
      z.door.body.enable = false;
    }, title);
  }

  /** Texto del pergamino: el del nivel 2 (hecho a mano) o la adivinanza generada del nivel (cada 3 niveles). */
  scrollText() {
    const { riddle } = LEVELS[this.d.level];
    return riddle ? riddleText(riddle, this.settingsTx.riddle) : this.settingsTx.scroll;
  }

  /** Jefe vencido: aparece el cofre al final de la arena (la meta sigue pidiendo la llave si el nivel la tiene). */
  onBossDefeated() {
    this.boss = null;
    const endCol = this.rows[0].length - 8;
    this.addGoal(endCol * TILE + TILE / 2, GROUND_ROW * TILE); // sobre el suelo (la fila del suelo empieza en GROUND_ROW)
    this.goalGrp.refresh();
    sfx('chest');
    this.showHint(this.settingsTx.bossDown);
  }

  addGoal(x, bottom) {
    this.chest = this.add.image(x, bottom + 2, 'world', 'chest').setOrigin(0.5, 1).setScale(1 / RES).setDepth(3);
    this.goalGrp.add(this.add.zone(x, bottom - 16, 40, 32));
  }

  takeKey(k) {
    k.img.destroy();
    k.destroy();
    this.hasKey = true;
    this.progress.key = true;
    sfx('key');
    this.keyIcon.setAlpha(1);
    this.tweens.add({ targets: this.keyIcon, scale: { from: 1.8 / RES, to: 1 / RES }, duration: 380, ease: 'Back.out' });
    this.showHint(this.settingsTx.gotKey);
  }

  showHint(text, ms = 2200) {
    this.hint.setText(text).setAlpha(1);
    // Placa de fondo a la medida del texto (se desvanece con él, ver update).
    const w = this.hint.width + 32;
    const h = 30;
    const x = VIEW_W / 2 - w / 2;
    this.hintBg.clear().fillStyle(0x2a1408, 0.78).fillRoundedRect(x, 55, w, h, 8).lineStyle(2, 0xffe9a8, 0.7).strokeRoundedRect(x, 55, w, h, 8);
    this.hintUntil = this.time.now + ms;
  }

  /** Meta: el cofre pide la llave; con ella se abre y termina el nivel. */
  reachGoal() {
    if (this.won || this.dead) return;
    if (!this.hasKey) {
      if (this.time.now > this.hintUntil) this.showHint(this.settingsTx.needKey);
      return;
    }
    this.won = true;
    sfx('chest');
    this.time.delayedCall(350, () => sfx('win'));
    this.climbing = false;
    this.player.body.allowGravity = true;
    this.chest.setFrame('chestGold');
    this.hint.setAlpha(0);
    const next = this.d.level + 1 < LEVELS.length;
    // Pantalla de victoria (escena End): siguiente nivel o menú si era el último.
    this.time.delayedCall(1200, () => this.scene.start('End', {
      win: true,
      coins: this.coins,
      lives: this.lives,
      next: next ? { level: this.d.level + 1, coins: this.coins, lives: this.lives } : null,
    }));
  }

  addSpikes(x, bottom) {
    this.add.image(x, bottom, 'spikesHot').setOrigin(0.5, 1).setScale(1 / RES).setDepth(3);
    // Zona de daño = toda la franja de púas a ras de suelo (se salta de un paso).
    const z = this.add.zone(x, bottom - SPIKES_H / 2, SPIKES_W, SPIKES_H);
    this.hazards.add(z);
  }

  addLadderCell(c, r) {
    const x = c * TILE;
    const y = r * TILE;
    this.add.image(x, y, 'world', 'ladder').setOrigin(0).setScale(1 / RES).setDepth(1);
    this.ladders.push({ x, y, w: TILE, h: TILE });
    // Cima: si encima no hay otra celda de escalera, se puede pisar.
    if (this.rows[r - 1]?.[c] !== 'H') this.ladderTops.add(this.add.zone(x + TILE / 2, y + 4, TILE, 8));
  }

  /** Escalera bajo el cuerpo (con holgura vertical `pad`), o null. */
  ladderAt(pad = 0) {
    const b = this.player.body;
    const cx = b.center.x;
    return this.ladders.find((l) => cx >= l.x && cx <= l.x + l.w && b.bottom > l.y - pad && b.top < l.y + l.h) || null;
  }

  attack() {
    if (this.dead || this.modal || this.climbing || this.time.now < this.hurtUntil || this.time.now < this.attackUntil) return;
    this.attackUntil = this.time.now + ATTACK_MS;
    sfx('swing');
    this.punchBlocks();
  }

  /** Bloques golpeados con el puño (a un lado, a la altura del cuerpo). */
  punchBlocks() {
    const b = this.player.body;
    this.blocks.slice().forEach((bl) => {
      const near = Math.abs(bl.spr.x - b.center.x) <= 56;
      const level = b.top < bl.spr.y + TILE / 2 && b.bottom > bl.spr.y - TILE / 2;
      if (near && level) this.hitBlock(bl);
    });
  }

  /** Bloques golpeados por debajo al saltar: la cabeza choca contra la base del bloque. */
  bumpBlocks(b) {
    this.blocks.slice().forEach((bl) => {
      if (Math.abs(b.center.x - bl.spr.x) < 30 && Math.abs(b.top - (bl.spr.y + TILE / 2)) < 8) this.hitBlock(bl);
    });
  }

  hitBlock(bl) {
    if (bl.broken) return;
    if (bl.kind === 'Q') {
      if (bl.used) { this.tweens.add({ targets: bl.spr, y: bl.spr.y - 3, yoyo: true, duration: 70 }); return; }
      bl.used = true;
      sfx('bump');
      bl.spr.setTint(0x8a7560); // bloque vacío
      this.tweens.add({ targets: bl.spr, y: bl.spr.y - 6, yoyo: true, duration: 90, ease: 'Quad.out' });
      this.spawnPickup(bl.spr.x, bl.spr.y, this.dropKind());
      return;
    }
    this.breakBlock(bl);
  }

  /** Ladrillo roto: cuatro trozos salen volando y se desvanecen; deja una moneda (a veces una vida). */
  breakBlock(bl) {
    bl.broken = true;
    sfx('brick');
    const { x, y } = bl.spr;
    const frame = bl.kind === 'M' ? 'brickMoss' : 'brick';
    bl.spr.destroy();
    this.blocks.splice(this.blocks.indexOf(bl), 1);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([qx, qy], i) => {
      const f = this.add.image(x - 10 + qx * 20, y - 10 + qy * 20, 'world', frame)
        .setCrop(qx * 40, qy * 40, 40, 40).setScale(1 / RES).setDepth(4);
      const dir = qx ? 1 : -1;
      this.tweens.add({ targets: f, x: f.x + dir * (26 + i * 5), y: f.y - 30, angle: dir * 160, alpha: 0, duration: 600, ease: 'Quad.out', onComplete: () => f.destroy() });
    });
    this.spawnPickup(x, y, this.dropKind());
  }

  /**
   * Premio que sale del bloque: una moneda (animada como las del mapa) o una vida. Sube un poco y cae hasta la primera
   * superficie sólida que haya debajo; se recoge tocándolo. Si no hay nada debajo, cae hasta el fondo del nivel.
   */
  spawnPickup(x, y, kind) {
    const col = Math.floor(x / TILE);
    let r = Math.floor(y / TILE) + 1;
    while (r < ROWS && !SOLID_CHARS.includes(this.rows[r]?.[col])) r += 1;
    const landY = Math.min(r, ROWS) * TILE - 12; // centro del premio apoyado sobre la superficie
    const img = kind === 'heart'
      ? this.add.image(x, y - 14, 'world', 'heart').setScale(1 / RES).setDepth(6)
      : this.add.sprite(x, y - 14, 'world', 'coin0').setScale(1 / RES).setDepth(6).play({ key: 'coin', startFrame: 0 });
    const apex = y - 50;
    this.tweens.add({
      targets: img,
      y: apex,
      duration: 200,
      ease: 'Quad.out',
      onComplete: () => this.tweens.add({ targets: img, y: landY, duration: 140 + (landY - apex) * 1.2, ease: 'Quad.in' }),
    });
    const z = this.add.zone(x, landY, 36, 36);
    this.physics.add.existing(z, true);
    this.physics.add.overlap(this.player, z, () => {
      if (z.taken) return;
      z.taken = true;
      img.destroy();
      z.destroy();
      if (kind === 'heart') this.gainLife();
      else { this.coins += 1; sfx('coin'); this.paintHud(); }
    });
  }

  /** Probabilidad de que una caja suelte una vida en vez de una moneda (solo si te falta alguna). */
  dropKind() {
    return this.lives < MAX_LIVES && Math.random() < LIFE_DROP_CHANCE ? 'heart' : 'coin';
  }

  gainLife() {
    if (this.lives < MAX_LIVES) {
      this.lives += 1;
      sfx('life');
      this.showHint(this.settingsTx.lifeGot);
    } else {
      this.coins += 5;
      sfx('coin');
      this.showHint(this.settingsTx.lifeFull);
    }
    this.paintHud();
  }

  /** Impacto: resta un corazón (energía). Sin corazones, el scout muere y pierde una vida (ver `die`). */
  hurt(dir) {
    if (this.dead || this.won || this.modal || this.time.now < this.invulUntil || this.registry.get('dev')?.god) return; // GOD (modo dev): inmortal
    this.hp -= 1;
    this.paintHud();
    this.climbing = false;
    this.player.body.allowGravity = true;
    this.attackUntil = 0;
    this.slideUntil = 0;
    this.invulUntil = this.time.now + INVUL_MS;
    if (this.hp <= 0) { this.die(); return; }
    sfx('hurt');
    this.hurtUntil = this.time.now + HURT_MS;
    this.player.body.setVelocity(dir * 220, -320);
  }

  /** Muerte: pierde una vida y, tras una pausa, vuelve al punto de control (o al inicio) con la energía llena.
   *  Sin vidas: se reinicia el nivel con START_LIVES. */
  die(delay = 1600) {
    this.dead = true;
    this.lives -= 1;
    this.paintHud();
    sfx('die');
    this.player.body.setVelocity(0, -260);
    this.time.delayedCall(delay, () => {
      if (this.lives <= 0) this.gameOver('lives');
      else this.scene.restart({ level: this.d.level, coins: this.coins, lives: this.lives, cp: this.checkpoint });
    });
  }

  /** Reproduce una animación (varios fotogramas) o muestra una imagen suelta. */
  show(name) {
    if (this.curAnim === name) return;
    this.curAnim = name;
    if (this.anims.exists(name)) this.spr.anims.play(name, true);
    else { this.spr.anims.stop(); this.spr.setTexture(name); this.bobY = 0; }
  }

  update(time, delta = 16.7) {
    this.readTouch(time);
    if (this.player.body.blocked.up && !this.dead) this.bumpBlocks(this.player.body);
    if (!this.dead) this.checkCheckpoints();
    if (this.hint.alpha && time > this.hintUntil) this.hint.setAlpha(0);
    this.tickClock(delta);
    this.hintBg.setAlpha(this.hint.alpha);
    // Zona de puzle tocada en este paso de física: abre su panel (una vez por visita).
    const tz = this.touching;
    this.touching = null;
    if (!tz) this.lockedOn = null;
    else if (!this.modal && !this.dead && !this.won && tz !== this.lockedOn) this.openPuzzle(tz);
    if (!this.modal) this.enemies.update(time);
    if (!this.modal && this.boss) this.boss.update(time);
    if (!this.modal) this.runners.update(time, this.player.body, this.game.loop.delta / 1000); // con un panel abierto los enemigos se quedan quietos
    const p = this.player;
    const b = p.body;
    const onGround = b.blocked.down;
    if (onGround) this.lastGround = time;
    if (onGround && !this.wasOnGround && time - this.airSince > 120) sfx('land'); // aterrizaje tras caer de verdad
    if (!onGround && this.wasOnGround) this.airSince = time;
    this.wasOnGround = onGround;

    if (this.dead || this.won || this.modal) {
      b.setVelocityX(0);
      this.show(this.dead ? 'die' : 'idle');
      this.sync(time);
      return;
    }

    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touch.right;
    const up = this.cursors.up.isDown || this.keys.W.isDown || this.touch.up;
    const down = this.cursors.down.isDown || this.keys.S.isDown || this.touch.down;
    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    // Deslizarse solo con una pulsación NUEVA de ↓ + dirección (flanco): mantenerlas no encadena slides sin fin.
    const slideKey = down && dir !== 0;
    const slidePressed = slideKey && !this.slideKeyWas;
    this.slideKeyWas = slideKey;
    const hurting = time < this.hurtUntil;
    const attacking = time < this.attackUntil;
    const sliding = time < this.slideUntil;
    // Agachado: mientras se desliza, o si hay techo encima y no se puede levantar (se queda agachado hasta salir).
    const low = sliding || (b.height < BODY_H && !this.canStand(b));
    this.setCrouch(b, low);

    if (hurting) {
      this.show(time < this.hurtUntil - 150 ? 'hurt' : 'dizzy');
      this.sync(time);
      return;
    }

    // Escaleras: arriba/abajo para agarrarse; saltar o salir por los extremos para soltarse.
    if (!this.climbing && !attacking) {
      const l = this.ladderAt(up ? 0 : 4);
      if (l && ((up && !down) || (down && !up && (!onGround || b.bottom <= l.y + 4)))) {
        this.climbing = true;
        b.allowGravity = false;
        b.setVelocity(0, 0);
        b.x = l.x + l.w / 2 - b.width / 2;
        // Extremos de la escalera entera (todas las celdas de su columna), para saber cuándo se sale por arriba o por abajo.
        const col = this.ladders.filter((q) => q.x === l.x);
        this.climbTop = Math.min(...col.map((q) => q.y));
        this.climbBottom = Math.max(...col.map((q) => q.y + q.h));
      }
    }
    if (this.climbing) {
      const l = this.ladderAt(8);
      const jumped = time - this.jumpAt <= JUMP_BUFFER_MS;
      if (!l || jumped) {
        this.climbing = false;
        b.allowGravity = true;
        if (jumped) { sfx('jump'); b.setVelocity(dir * WALK, -this.settings.jumpPower * 0.8); this.jumpAt = -1e9; this.jumpCuttable = false; }
        else if (b.bottom <= this.climbTop + 1) b.setVelocityY(-120); // salida por arriba: pequeño salto a la cima
      } else {
        const vy = ((down ? 1 : 0) - (up ? 1 : 0)) * CLIMB;
        b.setVelocity(0, vy);
        // Salida por abajo: solo al llegar al pie de la escalera (`onGround` no sirve: al bajar desde la cima aún es true del frame anterior).
        if (down && b.bottom >= this.climbBottom - 1) { this.climbing = false; b.allowGravity = true; }
        if (vy) this.spr.anims.resume(); else this.spr.anims.pause();
        if (vy && time - this.climbAt > 300) { this.climbAt = time; sfx('climb'); }
        this.show('climb');
        this.sync(time);
        return;
      }
    }

    // Movimiento horizontal: velocidad constante al instante (como polarGangsters); Mayús = paso lento.
    if (dir && !attacking && !sliding) this.facing = dir;
    const slow = this.keys.SHIFT.isDown;
    let vx = dir * (slow ? WALK : RUN);
    if (attacking && onGround) vx = 0;
    if (sliding) vx = this.facing * RUN * 1.25;
    b.setVelocityX(vx);

    // Deslizarse: ↓ + dirección en el suelo, una vez por pulsación y con pausa entre slides.
    if (slidePressed && onGround && !slow && !sliding && !attacking && time >= this.slideReadyAt) {
      this.slideUntil = time + SLIDE_MS;
      sfx('slide');
      this.slideReadyAt = this.slideUntil + SLIDE_COOLDOWN_MS;
    }

    // Salto (coyote time + buffer) y salto variable.
    if (!low && time - this.jumpAt <= JUMP_BUFFER_MS && time - this.lastGround <= COYOTE_MS) {
      sfx('jump');
      b.setVelocityY(-this.settings.jumpPower);
      this.jumpAt = -1e9;
      this.lastGround = -1e9;
      this.jumpCuttable = true;
    }
    // Salto variable (igual que polarGangsters): al soltar subiendo, se fija la subida en JUMP_MIN × jumpPower.
    if (this.jumpCuttable) {
      const minV = this.settings.jumpPower * JUMP_MIN;
      if (b.velocity.y >= -minV * 0.999) this.jumpCuttable = false;
      else if (this.jumpKeys.size === 0 && !this.touch.jump) { b.setVelocityY(-minV); this.jumpCuttable = false; }
    }

    let anim = 'idle';
    if (sliding) anim = 'slide';
    else if (attacking) anim = 'attack';
    else if (!onGround) anim = b.velocity.y < 0 ? 'jump' : 'fall';
    else if (dir) anim = slow ? 'walk' : 'run';
    // El ataque se reinicia en cada golpe.
    if (anim === 'attack' && this.curAnim !== 'attack') this.spr.anims.stop();
    this.show(anim);
    // Pasos: al correr (o andar con Mayús) mientras se toca el suelo.
    if (onGround && (anim === 'run' || anim === 'walk') && time - this.stepAt > (anim === 'run' ? 250 : 400)) {
      this.stepAt = time;
      sfx(anim === 'run' ? 'step' : 'stepSoft');
    }

    if (p.y > ROWS * TILE + 200 && !this.dead) this.die(0); // caer al vacío cuenta como muerte
    this.sync(time);
  }

  /** Coloca el sprite con los pies en la base del cuerpo; parpadea mientras es invulnerable. */
  sync(time) {
    const b = this.player.body;
    // Compensación del vaivén, sincronizada con el fotograma (suavizarla en el tiempo la desfasa y empeora el resultado).
    this.bobCur = this.bobY;
    this.spr.setPosition(b.center.x, b.bottom + this.bobCur * SCALE);
    this.spr.setFlipX(this.facing < 0);
    // Cámara rígida centrada en el scout (sin startFollow: con zoom y origen 0 es más fiable hacerlo a mano).
    const cam = this.cameras.main;
    cam.scrollX = Phaser.Math.Clamp(this.spr.x - VIEW_W / 2, 0, this.viewW - VIEW_W);
    cam.scrollY = 0;
    scrollLayers(this.layers, cam.scrollX);
    this.spr.setAlpha(!this.dead && time < this.invulUntil ? (Math.floor(time / 90) % 2 ? 0.35 : 1) : 1);
  }
}
