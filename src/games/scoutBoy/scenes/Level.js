import Phaser from 'phaser';
import { LEVELS, TILE, ROWS } from '../levels';
import { FONT } from './Menu';

const WALK = 110;
const RUN = 230;
const RUN_AFTER_MS = 350; // tiempo andando antes de echar a correr
const CLIMB = 120;
const COYOTE_MS = 110;
const JUMP_BUFFER_MS = 150;
const CHAR_H = 80; // altura visual del scout
const SCALE = CHAR_H / 619; // una única escala para todos los fotogramas (sus lienzos miden distinto)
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
    this.curAnim = '';

    const W = this.rows[0].length * TILE;
    const H = ROWS * TILE;
    this.add.rectangle(0, 0, W, H, 0x8fd3ff).setOrigin(0).setScrollFactor(0.1);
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
      if (ch === '#') this.ground.create(x, y, 'tile');
      else if (ch === 'c') this.coinsGrp.add(this.add.circle(x, y, 9, 0xffd23f).setStrokeStyle(3, 0xc08a00));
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

    this.cameras.main.setBounds(0, 0, W, H).startFollow(this.spr, true, 1, 1);
    this.hud = this.add.text(12, 10, '', { ...FONT, fontSize: '22px', color: '#fff', stroke: '#000', strokeThickness: 4 }).setScrollFactor(0).setDepth(100);
    this.paintHud();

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

  paintHud() { this.hud.setText(`♥ ${this.lives}   ★ ${this.coins}`); }

  addSpikes(x, bottom) {
    const g = this.add.graphics({ x: x - TILE / 2, y: bottom - 20 });
    g.fillStyle(0xcfd8dc).lineStyle(2, 0x455a64);
    for (let i = 0; i < 4; i += 1) g.fillTriangle(i * 10, 20, i * 10 + 5, 0, i * 10 + 10, 20);
    const z = this.add.zone(x, bottom - 10, 32, 18);
    this.hazards.add(z);
  }

  addLadderCell(c, r) {
    const x = c * TILE;
    const y = r * TILE;
    const g = this.add.graphics().setDepth(1);
    g.lineStyle(4, 0x8a5a2b);
    g.lineBetween(x + 8, y, x + 8, y + TILE).lineBetween(x + TILE - 8, y, x + TILE - 8, y + TILE);
    g.lineBetween(x + 8, y + 10, x + TILE - 8, y + 10).lineBetween(x + 8, y + 30, x + TILE - 8, y + 30);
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

    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const up = this.cursors.up.isDown || this.keys.W.isDown;
    const down = this.cursors.down.isDown || this.keys.S.isDown;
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
      }
    }
    if (this.climbing) {
      const l = this.ladderAt(8);
      const jumped = time - this.jumpAt <= JUMP_BUFFER_MS;
      if (!l || jumped) {
        this.climbing = false;
        b.allowGravity = true;
        if (jumped) { b.setVelocity(dir * WALK, -this.settings.jumpPower * 0.8); this.jumpAt = -1e9; this.jumpCuttable = false; }
        else if (b.bottom <= this.ladders.reduce((m, q) => Math.min(m, q.y), 1e9) + 1) b.setVelocityY(-120);
      } else {
        const vy = ((down ? 1 : 0) - (up ? 1 : 0)) * CLIMB;
        b.setVelocity(0, vy);
        if (down && onGround) { this.climbing = false; b.allowGravity = true; }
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
    if (this.jumpCuttable && b.velocity.y < 0 && this.jumpKeys.size === 0) {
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
    this.spr.setAlpha(!this.dead && time < this.invulUntil ? (Math.floor(time / 90) % 2 ? 0.35 : 1) : 1);
  }
}
