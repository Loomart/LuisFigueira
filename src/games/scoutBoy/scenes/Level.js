import Phaser from 'phaser';
import { LEVELS, TILE, TILE_PX, ROWS, VIEW_W, VIEW_H, RES } from '../levels';
import { FONT, setupView } from './Menu';
import { addBackground, scrollLayers } from '../backgrounds';

const WALK = 110;
const RUN = 230;
const RUN_AFTER_MS = 350; // tiempo andando antes de echar a correr
const CLIMB = 120;
const COYOTE_MS = 110;
const JUMP_BUFFER_MS = 150;
// Los PNG del scout están reducidos a 160 px de alto (619 px originales × 160/619); 80 unidades lógicas = 160 px del lienzo.
const SCALE = 1 / RES; // una única escala para todos los fotogramas (sus lienzos miden distinto)
const BODY_W = 26;
const BODY_H = 76;
const ATTACK_MS = 300;
const SLIDE_MS = 420;
const HURT_MS = 450;
const INVUL_MS = 1600;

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
    this.walkT = 0;
    this.climbing = false;
    this.attackUntil = 0;
    this.slideUntil = 0;
    this.hurtUntil = 0;
    this.invulUntil = 0;
    this.dead = false;
    this.ladders = [];
    this.hearts = null; // la escena se reutiliza al reiniciar: el HUD se vuelve a crear
    this.curAnim = '';

    const W = this.rows[0].length * TILE;
    const H = ROWS * TILE;
    this.layers = addBackground(this, H);
    this.physics.world.setBounds(0, -200, W, H + 600);
    this.physics.world.setBoundsCollision(true, true, false, false);

    this.ground = this.physics.add.staticGroup();
    this.coinsGrp = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.ladderTops = this.physics.add.staticGroup();
    let start = { x: 80, y: 360 };
    this.rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const x = c * TILE + TILE / 2;
      const y = r * TILE + TILE / 2;
      if (ch === '#') this.ground.create(x, y, 'tiles', this.rows[r - 1]?.[c] === '#' ? 'dirt' : 'top').setScale(TILE / TILE_PX).refreshBody();
      else if (ch === 'B') this.ground.create(x, y, 'tiles', 'crate').setScale(TILE / TILE_PX).refreshBody();
      else if (ch === 'c') this.coinsGrp.create(x, y, 'tiles', 'coin0').setScale(0.4 * 80 / TILE_PX).refreshBody().anims.play({ key: 'coin', startFrame: (c * 2) % 6 });
      else if (ch === 'P') start = { x, y: (r + 1) * TILE };
      else if (ch === 'S') this.addSpikes(x, (r + 1) * TILE);
      else if (ch === 'H') this.addLadderCell(c, r);
    }));
    this.coinsGrp.refresh();
    this.hazards.refresh();
    this.ladderTops.refresh();

    // Cuerpo físico invisible + sprite visual.
    const p = this.add.zone(start.x, start.y - BODY_H / 2, BODY_W, BODY_H);
    this.physics.add.existing(p);
    p.body.setCollideWorldBounds(true);
    this.player = p;
    this.spr = this.add.sprite(p.x, start.y, 'idle').setOrigin(0.5, 1).setScale(SCALE).setDepth(10);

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
    this.keys = this.input.keyboard.addKeys('W,A,S,D,J,X');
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
  }

  /** Controles táctiles (solo con puntero "grueso"): ◀ ▶ a la izquierda, ▲ ▼ de escalera, atacar y saltar a la derecha. */
  buildTouch() {
    this.touch = { left: false, right: false, up: false, down: false, jump: false, attack: false };
    this.touchBtns = null;
    if (!window.matchMedia?.('(pointer: coarse)').matches) return;
    const W = VIEW_W;
    const H = VIEW_H;
    const y = H - 58;
    this.touchBtns = [
      { x: 58, y, r: 40, flag: 'left', label: '◀' },
      { x: 152, y, r: 40, flag: 'right', label: '▶' },
      { x: 250, y: y - 34, r: 28, flag: 'up', label: '▲' },
      { x: 250, y: y + 32, r: 28, flag: 'down', label: '▼' },
      { x: W - 160, y: y + 8, r: 38, flag: 'attack', label: '✊' },
      { x: W - 66, y: y - 6, r: 48, flag: 'jump', label: '⤒' },
    ].map((b) => ({
      ...b,
      circle: this.add.circle(b.x, b.y, b.r, 0xffffff, 0.25).setStrokeStyle(3, 0xffffff, 0.6).setScrollFactor(0).setDepth(200),
      text: this.add.text(b.x, b.y, b.label, { ...FONT, fontSize: `${Math.round(b.r * 0.8)}px`, color: '#fff' }).setOrigin(0.5).setScrollFactor(0).setDepth(201),
    }));
  }

  /** Lee los dedos apoyados (cada uno puede pulsar un botón) y genera los toques de salto/ataque por flanco. */
  readTouch(time) {
    if (!this.touchBtns) return;
    const prev = this.touch;
    const t = { left: false, right: false, up: false, down: false, jump: false, attack: false };
    this.input.manager.pointers.forEach((ptr) => {
      if (!ptr.isDown) return;
      this.touchBtns.forEach((b) => { if (Phaser.Math.Distance.Between(ptr.x / RES, ptr.y / RES, b.x, b.y) <= b.r + 10) t[b.flag] = true; });
    });
    if (t.jump && !prev.jump) this.jumpAt = time;
    if (t.attack && !prev.attack) this.attack();
    this.touchBtns.forEach((b) => b.circle.setFillStyle(0xffffff, t[b.flag] ? 0.55 : 0.25));
    this.touch = t;
  }

  /** HUD: corazones (llenos/vacíos) + estrella con el contador de monedas. */
  paintHud() {
    if (!this.hearts) {
      const max = Math.max(3, this.lives);
      this.hearts = Array.from({ length: max }, (_, i) => this.add.image(12 + i * 32, 10, 'tiles', 'heart').setOrigin(0).setScale(0.36 * 80 / TILE_PX).setScrollFactor(0).setDepth(100));
      this.add.image(24 + max * 32, 10, 'tiles', 'star').setOrigin(0).setScale(0.36 * 80 / TILE_PX).setScrollFactor(0).setDepth(100);
      this.hud.setPosition(24 + max * 32 + 34, 8);
    }
    this.hearts.forEach((h, i) => h.setFrame(i < this.lives ? 'heart' : 'heartEmpty'));
    this.hud.setText(String(this.coins));
  }

  addSpikes(x, bottom) {
    this.add.image(x, bottom, 'tiles', 'spikes').setOrigin(0.5, 1).setScale(TILE / TILE_PX).setTint(0xd8cfc0);
    const z = this.add.zone(x, bottom - 10, 32, 18);
    this.hazards.add(z);
  }

  addLadderCell(c, r) {
    const x = c * TILE;
    const y = r * TILE;
    this.add.image(x, y, 'tiles', 'ladder').setOrigin(0).setScale(TILE / TILE_PX).setDepth(1);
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
    else { this.spr.anims.stop(); this.spr.setTexture(name); }
  }

  update(time) {
    this.readTouch(time);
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

    // Movimiento horizontal: anda y, tras un rato, corre.
    if (dir && !attacking && !sliding) this.facing = dir;
    this.walkT = dir && onGround ? this.walkT + this.game.loop.delta : (dir ? this.walkT : 0);
    const running = this.walkT > RUN_AFTER_MS;
    let vx = dir * (running ? RUN : WALK);
    if (attacking && onGround) vx = 0;
    if (sliding) vx = this.facing * RUN * 1.25;
    b.setVelocityX(vx);

    // Deslizarse: abajo + dirección corriendo en el suelo.
    if (down && onGround && running && !sliding && !attacking) this.slideUntil = time + SLIDE_MS;

    // Salto (coyote time + buffer) y salto variable.
    if (!sliding && time - this.jumpAt <= JUMP_BUFFER_MS && time - this.lastGround <= COYOTE_MS) {
      b.setVelocityY(-this.settings.jumpPower);
      this.jumpAt = -1e9;
      this.lastGround = -1e9;
      this.jumpCuttable = true;
    }
    if (this.jumpCuttable && b.velocity.y < 0 && this.jumpKeys.size === 0 && !this.touch.jump) {
      b.setVelocityY(b.velocity.y * 0.5);
      this.jumpCuttable = false;
    }
    if (b.velocity.y >= 0) this.jumpCuttable = false;

    let anim = 'idle';
    if (sliding) anim = 'slide';
    else if (attacking) anim = 'attack';
    else if (!onGround) anim = b.velocity.y < 0 ? 'jump' : 'fall';
    else if (dir) anim = running ? 'run' : 'walk';
    // El ataque se reinicia en cada golpe.
    if (anim === 'attack' && this.curAnim !== 'attack') this.spr.anims.stop();
    this.show(anim);

    if (p.y > ROWS * TILE + 200) this.scene.restart({ level: this.d.level, coins: this.coins, lives: this.lives });
    this.sync(time);
  }

  /** Coloca el sprite con los pies en la base del cuerpo; parpadea mientras es invulnerable. */
  sync(time) {
    const b = this.player.body;
    this.spr.setPosition(b.center.x, b.bottom);
    this.spr.setFlipX(this.facing < 0);
    // Cámara rígida centrada en el scout (sin startFollow: con zoom y origen 0 es más fiable hacerlo a mano).
    const cam = this.cameras.main;
    cam.scrollX = Phaser.Math.Clamp(this.spr.x - VIEW_W / 2, 0, this.viewW - VIEW_W);
    cam.scrollY = 0;
    scrollLayers(this.layers, cam.scrollX);
    this.spr.setAlpha(!this.dead && time < this.invulUntil ? (Math.floor(time / 90) % 2 ? 0.35 : 1) : 1);
  }
}
