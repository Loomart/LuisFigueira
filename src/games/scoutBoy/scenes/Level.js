import Phaser from 'phaser';
import { LEVELS, TILE, GROUND_ROW, ROWS, VIEW_W, VIEW_H, RES } from '../levels';
import { FONT, setupView } from './Menu';
import { addBackground, scrollLayers } from '../backgrounds';
import Enemies, { ENEMY_TYPES } from '../enemies';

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

/**
 * El cuerpo físico (`player`, una zona de tamaño fijo) va separado del sprite (`spr`): cada animación tiene un lienzo
 * de tamaño distinto y, si el cuerpo fuera el del sprite, cambiar de fotograma lo movería y rompería las colisiones.
 * El sprite se coloca cada frame con los pies en la base del cuerpo.
 */
export default class Level extends Phaser.Scene {
  constructor() { super('Level'); }

  init(data) { this.d = { level: 0, coins: 0, lives: 3, ...data }; }

  create() {
    this.settings = this.registry.get('settings');
    this.rows = LEVELS[this.d.level].rows;
    this.coins = this.d.coins;
    this.lives = this.d.lives;
    this.lastGround = 0;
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
    this.ladders = [];
    this.hearts = null; // la escena se reutiliza al reiniciar: el HUD se vuelve a crear
    this.curAnim = '';
    this.bobY = 0; // desplazamiento objetivo del sprite (px de textura) según el fotograma
    this.bobCur = 0; // el que se aplica este frame

    const W = this.rows[0].length * TILE;
    const H = ROWS * TILE;
    this.layers = addBackground(this, H);
    this.physics.world.setBounds(0, -200, W, H + 600);
    this.physics.world.setBoundsCollision(true, true, false, false);

    this.ground = this.physics.add.staticGroup();
    this.coinsGrp = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.ladderTops = this.physics.add.staticGroup();
    this.enemies = new Enemies(this);
    let start = { x: 80, y: 360 };
    this.rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const x = c * TILE + TILE / 2;
      const y = r * TILE + TILE / 2;
      if (ch === '#') this.ground.create(x, y, 'world', this.groundFrame(r, c)).setScale(1 / RES).refreshBody();
      else if (SOLID_BLOCKS[ch]) this.ground.create(x, y, 'world', SOLID_BLOCKS[ch]).setScale(1 / RES).refreshBody();
      else if (ch === 'c') this.coinsGrp.create(x, y, 'world', 'coin0').setScale(1 / RES).refreshBody().anims.play({ key: 'coin', startFrame: (c * 2) % 6 });
      else if (ch === 'P') start = { x, y: (r + 1) * TILE };
      else if (ch === 'S') this.addSpikes(x, (r + 1) * TILE);
      else if (ENEMY_TYPES[ch]) this.enemies.add(ch, x, (r + 1) * TILE);
      else if (ch === 'H') this.addLadderCell(c, r);
    }));
    this.addDecor(LEVELS[this.d.level].decor || []);
    this.coinsGrp.refresh();
    this.hazards.refresh();
    this.ladderTops.refresh();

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
    this.physics.add.overlap(p, this.coinsGrp, (_, c) => { c.destroy(); this.coins += 1; this.paintHud(); });
    this.physics.add.overlap(p, this.hazards, (pl, h) => this.hurt(Math.sign(pl.x - h.x) || -this.facing));

    setupView(this);
    this.viewW = W;
    this.hud = this.add.text(12, 10, '', { ...FONT, fontSize: '24px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 5 }).setScrollFactor(0).setDepth(100);
    this.paintHud();
    this.buildTouch();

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
    });
    this.input.keyboard.on('keyup', (e) => this.jumpKeys.delete(e.code));
    const clearKeys = () => this.jumpKeys.clear(); // evita teclas «pegadas» al cambiar de ventana
    this.game.events.on('blur', clearKeys);
    this.events.once('shutdown', () => this.game.events.off('blur', clearKeys));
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

  /** HUD: corazones (llenos/vacíos) + estrella con el contador de monedas. */
  paintHud() {
    if (!this.hearts) {
      const max = Math.max(3, this.lives);
      this.hearts = Array.from({ length: max }, (_, i) => this.add.image(12 + i * 34, 8, 'world', 'heart').setOrigin(0).setScale(1 / RES).setScrollFactor(0).setDepth(100));
      this.add.image(22 + max * 34, 8, 'world', 'star').setOrigin(0).setScale(1 / RES).setScrollFactor(0).setDepth(100);
      this.hud.setPosition(22 + max * 34 + 34, 6);
    }
    this.hearts.forEach((h, i) => h.setFrame(i < this.lives ? 'heart' : 'heartEmpty'));
    this.hud.setText(String(this.coins));
  }

  addSpikes(x, bottom) {
    this.add.image(x, bottom, 'world', 'spikes').setOrigin(0.5, 1).setScale(1 / RES).setDepth(3);
    const z = this.add.zone(x, bottom - 10, 32, 18);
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
    if (this.dead || this.climbing || this.time.now < this.hurtUntil || this.time.now < this.attackUntil) return;
    this.attackUntil = this.time.now + ATTACK_MS;
  }

  hurt(dir) {
    if (this.dead || this.time.now < this.invulUntil) return;
    this.lives -= 1;
    this.paintHud();
    this.climbing = false;
    this.player.body.allowGravity = true;
    this.attackUntil = 0;
    this.slideUntil = 0;
    this.invulUntil = this.time.now + INVUL_MS;
    if (this.lives <= 0) {
      this.dead = true;
      this.player.body.setVelocity(0, -260);
      this.time.delayedCall(1600, () => this.scene.restart({ level: this.d.level, coins: 0, lives: 3 }));
      return;
    }
    this.hurtUntil = this.time.now + HURT_MS;
    this.player.body.setVelocity(dir * 220, -320);
  }

  /** Reproduce una animación (varios fotogramas) o muestra una imagen suelta. */
  show(name) {
    if (this.curAnim === name) return;
    this.curAnim = name;
    if (this.anims.exists(name)) this.spr.anims.play(name, true);
    else { this.spr.anims.stop(); this.spr.setTexture(name); this.bobY = 0; }
  }

  update(time) {
    this.readTouch(time);
    this.enemies.update(time);
    const p = this.player;
    const b = p.body;
    const onGround = b.blocked.down;
    if (onGround) this.lastGround = time;

    if (this.dead) {
      b.setVelocityX(0);
      this.show('die');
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
        if (jumped) { b.setVelocity(dir * WALK, -this.settings.jumpPower * 0.8); this.jumpAt = -1e9; this.jumpCuttable = false; }
        else if (b.bottom <= this.climbTop + 1) b.setVelocityY(-120); // salida por arriba: pequeño salto a la cima
      } else {
        const vy = ((down ? 1 : 0) - (up ? 1 : 0)) * CLIMB;
        b.setVelocity(0, vy);
        // Salida por abajo: solo al llegar al pie de la escalera (`onGround` no sirve: al bajar desde la cima aún es true del frame anterior).
        if (down && b.bottom >= this.climbBottom - 1) { this.climbing = false; b.allowGravity = true; }
        if (vy) this.spr.anims.resume(); else this.spr.anims.pause();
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
      this.slideReadyAt = this.slideUntil + SLIDE_COOLDOWN_MS;
    }

    // Salto (coyote time + buffer) y salto variable.
    if (!sliding && time - this.jumpAt <= JUMP_BUFFER_MS && time - this.lastGround <= COYOTE_MS) {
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

    if (p.y > ROWS * TILE + 200) this.scene.restart({ level: this.d.level, coins: this.coins, lives: this.lives });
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
