import Phaser from 'phaser';
import { LEVELS, TILE, ROWS, GROUND_ROW } from '../levels';
import { buildBackground } from '../backgrounds';
import { FONT, openSettingsButton } from './Menu';
import { PenguinRig } from '../rig';

const RUN = 210;
const COYOTE_MS = 110;
const BOSS_H = 72;
const COINS_PER_LIFE = 100; // cada 100 monedas, una vida extra (sin pasar del máximo)
const JUMP_BUFFER_MS = 150; // un toque justo antes de aterrizar también salta
const JUMP_MIN = 0.55; // un toque rápido salta con esta fracción de la velocidad; mantener pulsado llega al 100 %
// Altura visual de pingüino y osos. Debe ser < TILE (40): las plataformas más bajas
// dejan solo 1 fila libre sobre el suelo y, si no caben, se quedan atascados.
const CHAR_H = 38;
// Los osos patrullan como mucho estas columnas a cada lado de su sitio (antes cruzaban el nivel entero).
const BEAR_RANGE = 5;
const HAZARD_CHARS = 'SWVvHhC';
const CHECKPOINT_EVERY = 45; // columnas entre banderas de control (los niveles cortos no llevan)
const fit = (obj, h) => obj.setScale(h / obj.height);
const formatTime = (ms) => {
  const t = Math.floor(ms / 1000);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

export default class Level extends Phaser.Scene {
  constructor() { super('Level'); }

  init(data) { this.d = { level: 0, coins: 0, lives: 3, ...data }; }

  create() {
    this.settings = this.registry.get('settings');
    this.tx = this.registry.get('tx');
    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const cfg = LEVELS[this.d.level];
    this.rows = cfg.rows;
    this.bossLevel = Boolean(cfg.boss);
    this.enemySpeed = this.settings.enemySpeed * (cfg.speedMul || 1); // osos y cañones van más rápido en los niveles altos (el jefe usa settings.enemySpeed)
    this.bossCfg = { key: cfg.bossKey || 'b2', hp: cfg.bossHp || 5, speed: cfg.bossSpeed || 1, volley: cfg.bossVolley || 1, slam: Boolean(cfg.bossSlam) }; // por jefe (ver levels.js)
    this.boss = null;
    this.bossDead = false;
    this.chestSpot = null;
    this.bossGraceUntil = 0;
    this.coins = this.d.coins;
    // Progreso: el menú deja empezar en cualquier nivel ya alcanzado (no en modo dev, que salta a cualquiera).
    const prefs = this.registry.get('prefs');
    if (!this.registry.get('dev') && this.d.level > prefs.get('reached')) prefs.set('reached', this.d.level);
    // Cuenta atrás por nivel (ms): tiempo base del jugador (o del admin) × `timeScale` del nivel (largos y jefe > 1).
    this.remaining = this.registry.get('prefs').timeBase() * 1000 * (cfg.timeScale || 1);
    this.shownSecs = -1;
    this.lives = this.d.lives;
    this.maxLives = Math.max(this.settings.lives, this.lives);
    this.coinTier = Math.floor(this.d.coins / COINS_PER_LIFE); // centenas ya premiadas (las monedas se arrastran entre niveles)
    this.hasKey = false;
    this.shield = false;
    this.canDouble = false;
    this.usedDouble = false;
    this.finished = false;
    this.invulUntil = 0;
    this.stunUntil = 0;
    this.lastGround = 0;
    this.hintAt = 0;
    this.touch = { left: false, right: false, jump: false };
    this.jumpAt = -1e9; // instante del último toque de salto sin consumir
    this.airTime = 0; // s en el aire (para el sonido de aterrizaje)
    this.fellSfx = false; // ya sonó el silbido de caída al vacío
    this.jumpKeys = new Set(); // teclas de salto pulsadas ahora
    this.jumpCuttable = false; // el salto en curso se acorta si se suelta el botón
    this.bears = [];

    const W = this.rows[0].length * TILE;
    const H = ROWS * TILE;
    this.worldW = W;

    this.buildBackground(W, H);
    this.physics.world.setBounds(0, -200, W, H + 600);
    this.physics.world.setBoundsCollision(true, true, false, false);

    this.ground = this.physics.add.staticGroup();
    this.coinsGrp = this.physics.add.staticGroup();
    this.orbs = this.physics.add.staticGroup();
    this.keys = this.physics.add.staticGroup();
    this.chests = this.physics.add.staticGroup();
    this.hazards = this.physics.add.group({ allowGravity: false, immovable: true });
    this.balls = this.physics.add.group({ allowGravity: false });
    this.enemies = this.physics.add.group();
    this.bossGrp = this.physics.add.group();
    this.cannons = [];
    this.cannonGrp = this.physics.add.staticGroup(); // los cañones se pueden pisar y destruir

    this.buildMap();
    this.buildPlayer();
    this.buildHud();
    this.buildTouch();
    this.buildMusic();

    this.physics.add.collider(this.player, this.ground);
    this.physics.add.collider(this.enemies, this.ground);
    this.physics.add.collider(this.bossGrp, this.ground);
    this.physics.add.overlap(this.player, this.bossGrp, (p, b) => this.touchBoss(p, b));
    this.physics.add.collider(this.balls, this.ground, (ball) => { this.boom(ball.x, ball.y, 30); ball.destroy(); });
    this.physics.add.overlap(this.player, this.cannonGrp, (p, c) => this.touchCannon(p, c));
    this.physics.add.overlap(this.player, this.coinsGrp, (_, c) => this.pickCoin(c));
    this.physics.add.overlap(this.player, this.orbs, (_, o) => this.pickOrb(o));
    this.physics.add.overlap(this.player, this.keys, (_, k) => this.pickKey(k));
    this.physics.add.overlap(this.player, this.chests, (_, c) => this.touchChest(c));
    this.physics.add.overlap(this.player, this.hazards, (p, h) => this.hurt(Math.sign(p.x - h.x)));
    this.physics.add.overlap(this.player, this.balls, (p, b) => { this.boom(b.x, b.y, 38); b.destroy(); this.hurt(1); });
    this.physics.add.overlap(this.player, this.enemies, (p, e) => this.touchBear(p, e));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, H);
    // Seguimiento rígido (lerp 1): la física va a 60 Hz y, en pantallas de 120/144 Hz, un lerp por frame de render
    // hace vibrar al personaje en pantalla (el cuerpo avanza a saltos y la cámara lo persigue entre saltos).
    cam.startFollow(this.player, true, 1, 1);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keysWasd = this.input.keyboard.addKeys('W,A,D,SPACE');
    this.input.addPointer(2);
    // El salto se registra por EVENTO (no mirando si la tecla está pulsada en cada frame):
    // un toque suave/rápido dura menos que un frame y, leyéndolo por estado, se perdía.
    const JUMP_CODES = ['ArrowUp', 'Space', 'KeyW'];
    this.input.keyboard.on('keydown', (e) => {
      if (!JUMP_CODES.includes(e.code)) return;
      this.jumpKeys.add(e.code);
      if (!e.repeat) this.jumpAt = this.time.now;
    });
    this.input.keyboard.on('keyup', (e) => this.jumpKeys.delete(e.code));
    const onBlur = () => this.jumpKeys.clear(); // evita teclas "pegadas" al cambiar de ventana
    this.game.events.on('blur', onBlur);
    this.events.once('shutdown', () => this.game.events.off('blur', onBlur)); // si no, se acumula uno por nivel
    this.input.on('pointerdown', (p) => {
      const b = this.touchBtns?.find((btn) => btn.flag === 'jump');
      if (b && Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.35) this.jumpAt = this.time.now;
    });

    if (this.bossLevel) this.sfx('bossIntro');
    this.title(this.bossLevel ? (LEVELS[this.d.level].final ? this.tx.boss : this.tx.boss1) : this.tx.level.replace('{{n}}', this.d.level + 1));
    if (this.bossLevel) this.buildBossBar();
    this.events.once('shutdown', () => this.time.removeAllEvents());
  }

  // ---------- construcción ----------
  buildBackground(W, H) {
    // Fondo según el nivel: tema del bloque de 10 + hora del día (ver backgrounds.js).
    this.bg = buildBackground(this, this.d.level, this.scale.width, this.scale.height);
    if (this.reduced) return;
    for (let i = 0; i < 30; i += 1) {
      const f = this.add.image(Math.random() * this.scale.width, 0, 'flake').setScrollFactor(0).setDepth(-10).setAlpha(0.5 + Math.random() * 0.5);
      this.tweens.add({ targets: f, y: H + 10, x: f.x + (Math.random() * 60 - 30), duration: 4000 + Math.random() * 5000, delay: Math.random() * 4000, repeat: -1 });
    }
  }

  buildMap() {
    this.spawn = { x: TILE * 2, y: TILE * 8 };
    const solid = (c, r) => this.rows[r]?.[c] === '#';
    this.solid = solid;
    this.rows.forEach((row, r) => {
      [...row].forEach((ch, c) => {
        const x = c * TILE + TILE / 2;
        const bottom = (r + 1) * TILE;
        const y = r * TILE + TILE / 2;
        switch (ch) {
          case '#': this.add.image(x, y, 'tile').setTint(this.bg.ground); break; // solo dibujo: la colisión va en buildSolids
          case 'P': this.spawn = { x, y: bottom - 26 }; break;
          case 'c': {
            const s = fit(this.coinsGrp.create(x, y, 'coin1'), 22).refreshBody();
            s.play('coinSpin'); // giro real de 5 fotogramas; cada moneda empieza en un punto distinto del giro
            s.anims.setProgress(((c * 7) % 10) / 10);
            break;
          }
          case 'r': case 'g': case 'b': {
            const s = this.orbs.create(x, y, { r: 'orbR', g: 'orbG', b: 'orbB' }[ch]);
            fit(s, 26).refreshBody().setData('kind', ch);
            break;
          }
          case 'K': fit(this.keys.create(x, y, 'key'), 32).refreshBody(); break;
          case 'X':
            if (this.bossLevel) { this.chestSpot = { x, y: bottom - 28 }; break; } // aparece al vencer al jefe
            fit(this.chests.create(x, bottom - 28, 'chest'), 56).refreshBody();
            break;
          case 'Z': this.addBoss(x, bottom); break;
          case 'S': case 'W': case 'V': case 'v': case 'H': case 'h': this.addSaw(x, bottom - 18, ch); break;
          case 'B': this.addBear(x, bottom - 26, c, r); break;
          case 'C': this.addCannon(x, bottom - 21); break;
          default: break;
        }
      });
    });
    this.buildSolids();
    this.buildCheckpoints();
  }

  /**
   * Banderas de control cada ~CHECKPOINT_EVERY columnas: al caer al vacío se reaparece en la última que se pasó, no
   * al principio del nivel. Se colocan solas en el primer tramo llano y despejado (3 columnas de suelo, sin bloques
   * encima, sin sierras ni cañones a 3 columnas y fuera de la patrulla de los osos).
   */
  buildCheckpoints() {
    this.checkpoints = [];
    if (this.bossLevel) return;
    const cols = this.rows[0].length;
    const R = GROUND_ROW - 1;
    const clear = (c) => [-1, 0, 1].every((k) => this.solid(c + k, GROUND_ROW) && [R, R - 1, R - 2, R - 3].every((r) => !this.solid(c + k, r)))
      && [-3, -2, -1, 0, 1, 2, 3].every((k) => !`${HAZARD_CHARS}KX`.includes(this.rows[R][c + k] || ' '))
      && !this.rows[R].slice(Math.max(0, c - BEAR_RANGE - 1), c + BEAR_RANGE + 2).includes('B'); // fuera de la patrulla de los osos
    for (let target = CHECKPOINT_EVERY; target < cols - 25; target += CHECKPOINT_EVERY) {
      const c = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8].map((k) => target + k).find(clear);
      if (c === undefined) continue;
      const x = c * TILE + TILE / 2;
      const flag = this.add.image(x - 8, GROUND_ROW * TILE, 'flagOff').setOrigin(0.25, 1).setDepth(2);
      this.checkpoints.push({ x, flag });
    }
  }

  /** Activa las banderas que el jugador ya ha pasado (también si pasa saltando o por una plataforma de arriba). */
  updateCheckpoints() {
    const p = this.player;
    this.checkpoints.forEach((cp) => {
      if (cp.on || p.x < cp.x - 10) return;
      cp.on = true;
      cp.flag.setTexture('flagOn');
      this.spawn = { x: cp.x, y: GROUND_ROW * TILE - 26 };
      this.sfx('checkpoint');
      if (!this.reduced) this.tweens.add({ targets: cp.flag, scaleY: { from: 1.35, to: 1 }, duration: 320, ease: 'Back.easeOut' });
    });
  }

  /**
   * Colisión del terreno: un cuerpo estático por RECTÁNGULO de bloques, no uno por bloque. Con un cuerpo por bloque,
   * al saltar empujando contra una pared de 2 o más bloques la cabeza chocaba con la junta entre dos bloques de la
   * pared y el salto se cortaba a los 9 px. Se unen primero los bloques de cada columna y luego las columnas vecinas
   * con el mismo tramo vertical, así ninguna pared tiene juntas horizontales.
   */
  buildSolids() {
    const cols = this.rows[0].length;
    const rects = [];
    let open = []; // rectángulos que llegan hasta la columna anterior
    for (let c = 0; c < cols; c += 1) {
      const next = [];
      let r = 0;
      while (r < ROWS) {
        if (!this.solid(c, r)) { r += 1; continue; }
        const r0 = r;
        while (r < ROWS && this.solid(c, r)) r += 1;
        const same = open.find((o) => o.r0 === r0 && o.r1 === r);
        if (same) { same.c1 = c + 1; next.push(same); } else { const o = { c0: c, c1: c + 1, r0, r1: r }; rects.push(o); next.push(o); }
      }
      open = next;
    }
    rects.forEach(({ c0, c1, r0, r1 }) => {
      const w = (c1 - c0) * TILE;
      const h = (r1 - r0) * TILE;
      const zone = this.add.zone(c0 * TILE + w / 2, r0 * TILE + h / 2, w, h);
      this.physics.add.existing(zone, true);
      this.ground.add(zone);
    });
  }

  /** kind: S fija · W va y viene en horizontal · H/h sube y baja 1 bloque (túnel alto) · V sube y baja (empieza abajo) · v igual pero empieza arriba (para alternar el ritmo). */
  addSaw(x, y, kind) {
    const saw = this.hazards.create(x, y, Math.random() < 0.5 ? 'saw1' : 'saw2');
    fit(saw, 36);
    saw.body.setCircle(saw.width * 0.4, saw.width * 0.1, saw.height * 0.1);
    this.sawsSpin = true;
    if (kind === 'W') this.tweens.add({ targets: saw, x: x + 80, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (kind === 'H' || kind === 'h') { // recorrido corto (1 bloque) entre el suelo y el techo de un túnel de 2 de alto
      const up = y - 44;
      if (kind === 'h') saw.y = up;
      this.tweens.add({ targets: saw, y: kind === 'h' ? y : up, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (kind === 'V' || kind === 'v') {
      const up = y - 130; // sube por un pozo del techo (3 bloques)
      if (kind === 'v') saw.y = up;
      this.tweens.add({ targets: saw, y: kind === 'v' ? y : up, duration: 950, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  addBear(x, y, c, r) {
    const key = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'][Math.floor(Math.random() * 6)];
    const bear = this.enemies.create(x, y, key);
    fit(bear, CHAR_H);
    bear.body.setSize(bear.width * 0.6, bear.height * 0.85);
    bear.body.setOffset(bear.width * 0.2, bear.height * 0.12);
    // Zona de patrulla: hasta BEAR_RANGE columnas a cada lado, sin meterse bajo techos bajos (túneles donde no se le
    // puede pisar) ni atravesar sierras y cañones.
    const sawNear = (k) => HAZARD_CHARS.includes(this.rows[r][k] || ' ') || this.rows[r][k - 1] === 'W' || this.rows[r][k - 2] === 'W';
    const free = (k) => k >= 0 && k < this.rows[0].length && !this.solid(k, r) && this.solid(k, r + 1) && !this.solid(k, r - 1) && !sawNear(k);
    let a = c;
    let b = c;
    while (c - a < BEAR_RANGE && free(a - 1)) a -= 1;
    while (b - c < BEAR_RANGE && free(b + 1)) b += 1;
    const half = bear.displayWidth * 0.3;
    bear.minX = a * TILE + half;
    bear.maxX = (b + 1) * TILE - half;
    bear.dir = b > a ? -1 : 0; // sin sitio para andar, se queda quieto
    bear.setVelocityX(bear.dir * this.enemySpeed);
    this.bears.push(bear);
  }

  // ---------- jefe final ----------
  addBoss(x, bottom) {
    const b = this.bossGrp.create(x, bottom - BOSS_H / 2, this.bossCfg.key).setDepth(4);
    fit(b, BOSS_H);
    b.body.setSize(b.width * 0.62, b.height * 0.85);
    b.body.setOffset(b.width * 0.19, b.height * 0.12);
    b.hp = this.bossCfg.hp;
    b.invulUntil = 0;
    // IA (ver updateBoss): chase | aim | shoot | air
    b.state = 'chase';
    b.facing = -1;
    b.aimDir = -1;
    b.nextJump = this.time.now + 2200;
    b.nextShot = this.time.now + 1800;
    this.boss = b;
    this.bossMin = 9 * TILE; // la zona de la izquierda (plataformas de la fila 7, bajo las que no cabe) es del jugador
    this.bossMax = (this.rows[0].length - 3) * TILE;
  }

  buildBossBar() {
    const W = this.scale.width;
    const fix = (o) => o.setScrollFactor(0).setDepth(100);
    fix(this.add.rectangle(W / 2, 96, 228, 18, 0x0d3b56, 0.85)).setStrokeStyle(2, 0xffffff, 0.7);
    this.bossFill = fix(this.add.rectangle(W / 2 - 108, 96, 216, 10, 0xd6294f)).setOrigin(0, 0.5);
  }

  touchBoss(p, boss) {
    if (!boss.active || this.finished || this.bossDead) return;
    const now = this.time.now;
    if (now < this.bossGraceUntil) return; // acaba de rebotar en su cabeza: ese contacto no puede hacer daño
    // Velocidad RELATIVA: si el jefe sube hacia un jugador que cae, también es pisotón (antes solo contaba la del jugador).
    const closing = p.body.velocity.y - boss.body.velocity.y;
    const stomp = closing > 40 && p.body.bottom - boss.body.top < 30;
    if (stomp) {
      this.bossGraceUntil = now + 450;
      p.setVelocityY(-420);
      this.jumpCuttable = false;
      if (now < boss.invulUntil) return;
      boss.hp -= 1;
      this.sfx(boss.hp <= 0 ? 'bossDown' : 'bossHit');
      boss.invulUntil = now + 2000;
      this.bossFill.width = (216 * Math.max(0, boss.hp)) / this.bossCfg.hp;
      this.popup(boss.x, boss.y - BOSS_H / 2 - 10, '💥');
      this.boom(boss.x, boss.y - 20, 70);
      if (!this.reduced) this.cameras.main.shake(180, 0.008);
      if (boss.hp <= 0) { this.defeatBoss(); return; }
      this.tweens.add({ targets: boss, alpha: 0.35, yoyo: true, repeat: 8, duration: 110, onComplete: () => boss.setAlpha(1) });
      // Tras el golpe salta lejos del jugador: no se puede hacer de trampolín sobre su cabeza.
      boss.clearTint();
      boss.nextShot = now + 1500;
      this.bossJump(now, -(Math.sign(p.x - boss.x) || 1) * this.settings.enemySpeed * 3, -520, (this.bossCfg.hp - boss.hp) / this.bossCfg.hp);
    } else {
      this.hurt(Math.sign(p.x - boss.x) || 1);
    }
  }

  /** Dispara en `dir` (la dirección en la que el jefe ya está mirando, fijada al apuntar). */
  fireBoss(dir) {
    const b = this.boss;
    this.sfx('bossShot');
    const ball = this.spawnBall(b.x + dir * (b.displayWidth / 2 + 30), GROUND_ROW * TILE - 18, dir, 84, this.settings.enemySpeed * 4);
    this.time.delayedCall(4000, () => ball.active && ball.destroy());
  }

  /**
   * IA del jefe. Estados: `chase` (persigue al jugador mirándole; salta hacia él, o para quitárselo de encima si se
   * sube a su cabeza), `aim` (se para, se tiñe de rojo y mira al jugador: aviso antes de disparar), `shoot` (dispara
   * en la dirección que fijó al apuntar y espera) y `air` (en un salto; al aterrizar sacude la pantalla y, ya
   * enfadado o en el jefe final, lanza ondas de choque a ras de suelo a ambos lados).
   */
  updateBoss(time) {
    const bs = this.boss;
    if (!bs?.active || this.bossDead) return;
    const p = this.player;
    const rage = (this.bossCfg.hp - bs.hp) / this.bossCfg.hp; // 0 → 1 según pierde vida
    const dx = p.x - bs.x;
    const toward = Math.sign(dx) || 1;
    const base = this.settings.enemySpeed * 1.5 * this.bossCfg.speed * (1 + rage * 0.6);
    const grounded = bs.body.blocked.down;
    const clampX = (vx) => ((bs.x <= this.bossMin && vx < 0) || (bs.x >= this.bossMax && vx > 0) ? 0 : vx);

    if (bs.state === 'air') {
      bs.setVelocityX(clampX(bs.body.velocity.x));
      if (grounded && time > bs.airSince + 150) this.bossLand(time, rage);
    } else if (bs.state === 'aim') {
      bs.setVelocityX(0);
      if (time >= bs.aimUntil) this.bossShoot(time, rage);
    } else if (bs.state === 'shoot') {
      bs.setVelocityX(0);
      if (time >= bs.shootUntil) bs.state = 'chase';
    } else { // chase
      bs.facing = toward;
      bs.setVelocityX(clampX(Math.abs(dx) > 150 ? toward * base : 0)); // mantiene distancia de tiro; los saltos son los que cierran la distancia
      if (grounded) {
        // Salta por temporizador (no «reaccionando» a que el jugador esté encima: golpeaba en el aire y se sentía injusto).
        if (time > bs.nextJump) {
          this.bossJump(time, toward * base * 1.7, -(500 + rage * 60), rage);
        } else if (time > bs.nextShot && Math.abs(dx) > 90) {
          bs.state = 'aim';
          bs.aimDir = toward;
          bs.aimUntil = time + 520 - rage * 160;
          bs.setTint(0xff7a7a);
        }
      }
    }
    if (bs.state === 'aim' || bs.state === 'shoot') bs.facing = bs.aimDir;
    bs.setFlipX(bs.facing > 0); // el sprite mira a la izquierda de serie
    bs.setAngle(bs.state === 'chase' && grounded ? Math.sin(time * 0.012) * 3 : 0);
  }

  bossJump(time, vx, vy, rage) {
    const bs = this.boss;
    bs.clearTint();
    bs.state = 'air';
    bs.airSince = time;
    bs.setVelocity(vx, vy);
    bs.nextJump = time + (1800 + Math.random() * 1200) * (1 - rage * 0.35);
    this.sfx('jump2');
  }

  bossLand(time, rage) {
    const bs = this.boss;
    bs.state = 'chase';
    bs.setVelocityX(0);
    bs.nextShot = Math.max(bs.nextShot, time + 700);
    const slam = this.bossCfg.slam || rage >= 0.5;
    this.boom(bs.x, bs.body.bottom - 8, slam ? 70 : 44);
    if (!this.reduced) this.cameras.main.shake(slam ? 160 : 90, slam ? 0.007 : 0.003);
    if (!slam) { this.sfx('land'); return; }
    this.sfx('boom');
    [-1, 1].forEach((dir) => {
      const w = this.spawnBall(bs.x + dir * (bs.displayWidth / 2 + 24), GROUND_ROW * TILE - 14, dir, 60, this.settings.enemySpeed * 3);
      this.time.delayedCall(1800, () => w.active && w.destroy());
    });
  }

  bossShoot(time, rage) {
    const bs = this.boss;
    bs.clearTint();
    const n = this.bossCfg.volley;
    bs.state = 'shoot';
    bs.shootUntil = time + (n - 1) * 230 + 350;
    bs.nextShot = time + Math.max(1400, 2800 - rage * 1000) + Math.random() * 600;
    const dir = bs.aimDir;
    for (let i = 0; i < n; i += 1) {
      this.time.delayedCall(i * 230, () => { if (bs.active && !this.bossDead && !this.finished) this.fireBoss(dir); });
    }
  }

  defeatBoss() {
    const b = this.boss;
    this.bossDead = true;
    b.body.enable = false;
    this.balls.clear(true, true);
    [[0, 0], [-26, -20], [24, 14], [-10, 26], [18, -30]].forEach(([dx, dy], i) => this.boom(b.x + dx, b.y + dy, 110, i * 140)); // varias explosiones
    this.tweens.add({ targets: b, angle: 360, scale: 0, alpha: 0, duration: 900, onComplete: () => b.destroy() });
    this.coins += 20;
    this.hasKey = true; // el cofre ya se abre al tocarlo
    this.keyPill.forEach((o) => o.setVisible(true));
    this.refreshHud();
    this.popup(b.x, b.y - 60, '+20', '#ffd84a');
    // El cofre cae del cielo.
    const { x, y } = this.chestSpot;
    const chest = fit(this.chests.create(x, y - 200, 'chest'), 56).setAlpha(0);
    chest.refreshBody();
    this.tweens.add({
      targets: chest, y, alpha: 1, duration: 600, ease: 'Bounce.easeOut',
      onUpdate: () => chest.refreshBody(),
    });
  }

  addCannon(x, y) {
    const cannon = fit(this.cannonGrp.create(x, y, 'cannon'), 40).setDepth(4);
    cannon.refreshBody(); // cuerpo estático del tamaño visible
    this.cannons.push(cannon);
    cannon.timer = this.time.addEvent({
      delay: 2600, startAt: Math.random() * 2000, loop: true,
      callback: () => this.fire(cannon),
    });
  }

  /** Bola de fuego animada (fire1-3, la cabeza va delante). `width`: ancho en pantalla con la cola; solo la cabeza hace daño. */
  spawnBall(x, y, dir, width, speed) {
    const ball = this.balls.create(x, y, 'fire1').setDepth(4);
    ball.play('fireball');
    ball.setScale(width / ball.width);
    ball.setFlipX(dir < 0);
    // El cuerpo no se voltea con flipX: la cabeza está a la derecha del fotograma (dir > 0) o a la izquierda (dir < 0).
    ball.body.setSize(ball.width * 0.3, ball.height * 0.45);
    ball.body.setOffset(dir < 0 ? 0 : ball.width * 0.7, ball.height * 0.275);
    ball.setVelocityX(dir * speed);
    return ball;
  }

  /** Explosión (exp1-5). `size`: diámetro aprox. en px; `delay`: ms. */
  boom(x, y, size = 60, delay = 0) {
    const make = () => {
      if (!this.sys.isActive()) return;
      const s = this.add.sprite(x, y, 'exp1').setDepth(45);
      s.setScale(size / 330);
      s.play('explode');
      s.once('animationcomplete', () => s.destroy());
    };
    if (delay) this.time.delayedCall(delay, make); else make();
  }

  fire(cannon) {
    if (this.finished || !this.player || !cannon.active) return;
    const dx = cannon.x - this.player.x;
    if (dx < -20 || dx > 520) return;
    // No dispara si el jugador está bajo un techo bajo (túnel de 1 bloque): ahí no se puede saltar la bola.
    const pb = this.player.body;
    if (this.solid(Math.floor(pb.center.x / TILE), Math.floor(pb.top / TILE) - 1)) return;
    this.sfx('cannon');
    this.boom(cannon.x - 24, cannon.y - 2, 30); // fogonazo
    if (!this.reduced) this.tweens.add({ targets: cannon, x: cannon.x + 5, duration: 70, yoyo: true }); // retroceso
    const ball = this.spawnBall(cannon.x - 36, cannon.y - 2, -1, 72, this.enemySpeed * 4);
    this.time.delayedCall(4500, () => ball.active && ball.destroy());
  }

  /** Igual que los osos: pisarlo desde arriba lo destruye (rebote y monedas); de lado hace daño. */
  touchCannon(p, cannon) {
    if (!cannon.active || this.finished) return;
    const stomp = p.body.velocity.y > 40 && p.body.bottom - cannon.body.top < 22;
    if (stomp) {
      cannon.timer?.remove();
      this.cannons = this.cannons.filter((c) => c !== cannon);
      this.boom(cannon.x, cannon.y - 4, 72);
      this.sfx('boom');
      cannon.destroy();
      p.setVelocityY(-340);
      this.jumpCuttable = false;
      this.coins += 3;
      this.refreshHud();
      this.popup(cannon.x, cannon.y - 26, '+3', '#ffd84a');
    } else {
      this.hurt(Math.sign(p.x - cannon.x) || -1);
    }
  }

  buildPlayer() {
    this.player = this.physics.add.sprite(this.spawn.x, this.spawn.y, this.d.hero).setDepth(5);
    fit(this.player, CHAR_H);
    this.player.body.setSize(this.player.width * 0.6, this.player.height * 0.82);
    this.player.body.setOffset(this.player.width * 0.2, this.player.height * 0.16);
    this.player.setCollideWorldBounds(true);
    // El sprite físico queda invisible; lo que se ve es el "títere" troceado que lo sigue.
    this.rig = new PenguinRig(this, this.d.hero, CHAR_H, 5);
    this.player.setVisible(false);
    this.shieldFx = this.add.circle(0, 0, 30, 0x4fd8ff, 0.3).setStrokeStyle(3, 0xffffff, 0.8).setVisible(false).setDepth(6);
  }

  /** HUD con el estilo de «Infos» y «Life Bar» de la hoja: píldoras azules con borde marino, barra de vida con corazón. */
  buildHud() {
    const W = this.scale.width;
    const fix = (o) => o.setScrollFactor(0).setDepth(100);
    const NAVY = 0x0b2f4b;
    const SHADE = 0x07243a;
    const BLUE = 0x2f7aa8;
    // Píldora: borde marino con sombra, interior azul y (opcional) separador entre el icono y el valor.
    const drawPill = (g, x, y, w, h, divX) => {
      g.fillStyle(SHADE, 1).fillRoundedRect(x, y + 3, w, h, h / 2);
      g.fillStyle(NAVY, 1).fillRoundedRect(x, y, w, h, h / 2);
      g.fillStyle(BLUE, 1).fillRoundedRect(x + 4, y + 4, w - 8, h - 8, (h - 8) / 2);
      if (divX) g.fillStyle(NAVY, 1).fillRect(x + divX, y + 8, 3, h - 16);
      return g;
    };
    const pill = (x, y, w, h, divX) => drawPill(fix(this.add.graphics()), x, y, w, h, divX);
    const num = (x, y, size = 22) => fix(this.add.text(x, y, '', { ...FONT, fontSize: `${size}px`, color: '#fff' })).setOrigin(0, 0.5);

    // Monedas (arriba a la izquierda).
    const PH = 38;
    pill(8, 6, 132, PH, 46);
    fit(fix(this.add.image(8 + 25, 6 + PH / 2, 'hudCoin')), 28);
    this.coinText = num(8 + 58, 6 + PH / 2);

    // Llave: aparece al cogerla.
    this.keyPill = [pill(148, 6, 70, PH, 46), fit(fix(this.add.image(148 + 25, 6 + PH / 2, 'hudKey')), 26), num(148 + 56, 6 + PH / 2).setText('1')];
    this.keyPill.forEach((o) => o.setVisible(false));

    // Poderes activos, debajo de las monedas: escudo (hasta que absorbe un golpe) y doble salto (todo el nivel; el rayo
    // se atenúa mientras el segundo salto ya está gastado en el aire). Iconos de «Skills» de la hoja.
    const SY = 6 + PH + 6;
    const skill = (key) => {
      const c = this.add.container(0, SY).setScrollFactor(0).setDepth(100).setVisible(false);
      const g = drawPill(this.add.graphics().setScrollFactor(0), 0, 0, 52, 32, 0);
      const icon = fit(this.add.image(26, 16, key).setScrollFactor(0), 22);
      c.add([g, icon]);
      return { c, icon, base: icon.scaleX };
    };
    this.skills = { shield: skill('hudShield'), double: skill('hudBolt') };
    // Temporizador (cuenta atrás) arriba en el centro.
    pill(W / 2 - 72, 6, 144, PH, 46);
    fit(fix(this.add.image(W / 2 - 72 + 25, 6 + PH / 2, 'hudClock')), 26);
    // Nivel actual, fijo bajo el reloj (jefe: «★ 10/70»).
    drawPill(fix(this.add.graphics()), W / 2 - 52, 6 + PH + 4, 104, 26, 0);
    this.add.text(W / 2, 6 + PH + 4 + 13, `${this.bossLevel ? '★ ' : ''}${this.d.level + 1} / ${LEVELS.length}`, { ...FONT, fontSize: '16px', color: this.bossLevel ? '#ffd84a' : '#fff' }).setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.timeText = fix(this.add.text(W / 2 - 72 + 46 + 47, 6 + PH / 2, formatTime(this.remaining), { ...FONT, fontSize: '21px', color: '#fff' })).setOrigin(0.5);

    // Barra de vida (arriba a la derecha): pista marino/azul, relleno rojo con brillo y corazón con el número.
    const BX = W - 196;
    const BY = 17;
    this.lifeBar = { x: BX + 22, y: BY, w: 162, h: 20 };
    const g = fix(this.add.graphics());
    g.fillStyle(SHADE, 1).fillRoundedRect(BX + 14, BY + 2, 176, 22, 11);
    g.fillStyle(NAVY, 1).fillRoundedRect(BX + 14, BY - 1, 176, 22, 11);
    g.fillStyle(BLUE, 1).fillRoundedRect(BX + 18, BY + 3, 168, 14, 7);
    this.lifeFill = fix(this.add.graphics());
    this.heart = fit(fix(this.add.image(BX + 14, BY + 10, 'hudHeart')), 40);
    this.heartBase = this.heart.scaleX;
    this.heartText = fix(this.add.text(BX + 14, BY + 11, '', { ...FONT, fontSize: '17px', color: '#fff' })).setOrigin(0.5);
    this.shownLives = this.lives;
    this.refreshHud();
  }

  /** Cada 100 monedas (acumuladas entre niveles) da una vida, sin superar `maxLives`. La centena se consume aunque no quepa. */
  coinLife() {
    const tier = Math.floor(this.coins / COINS_PER_LIFE);
    if (tier <= this.coinTier) return;
    const gained = tier - this.coinTier;
    this.coinTier = tier;
    if (this.lives >= this.maxLives || this.lives <= 0 || !this.player) return;
    this.lives = Math.min(this.maxLives, this.lives + gained);
    this.sfx('life');
    this.popup(this.player.x, this.player.y - 34, '♥ +1', '#ff9fb2');
  }

  /** Muestra u oculta el indicador de un poder (`shield` | `double`) y recoloca los visibles de izquierda a derecha. */
  setSkill(name, on) {
    const sk = this.skills[name];
    if (sk.c.visible === on) return;
    sk.c.setVisible(on);
    if (on && !this.reduced) {
      this.tweens.add({ targets: sk.icon, scale: { from: sk.base * 1.8, to: sk.base }, duration: 320, ease: 'Back.easeOut' });
    }
    let x = 8;
    ['shield', 'double'].forEach((k) => { if (this.skills[k].c.visible) { this.skills[k].c.x = x; x += 60; } });
  }

  refreshHud() {
    this.coinLife();
    this.coinText.setText(String(this.coins));
    const lives = Math.max(0, this.lives);
    this.heartText.setText(String(lives));
    // Relleno de la barra: proporcional a las vidas (mínimo 1 px de rojo si queda alguna).
    const { x, y, w, h } = this.lifeBar;
    const frac = Math.min(1, lives / this.maxLives);
    const fw = Math.round((w - 8) * frac);
    this.lifeFill.clear();
    if (fw > 0) {
      const fx = x + 0;
      const fy = y + 4;
      this.lifeFill.fillStyle(0xb51e42, 1).fillRoundedRect(fx, fy, fw + 4, h - 8, (h - 8) / 2);
      this.lifeFill.fillStyle(0xe52d55, 1).fillRoundedRect(fx, fy, fw + 4, (h - 8) * 0.55, { tl: (h - 8) / 2, tr: (h - 8) / 2, bl: 0, br: 0 });
      this.lifeFill.fillStyle(0xff7a95, 0.9).fillEllipse(fx + Math.max(8, fw - 4), fy + 3, 8, 3);
    }
    if (lives < this.shownLives && !this.reduced) { // el corazón late al perder vida
      this.tweens.add({ targets: this.heart, scale: { from: this.heartBase * 1.3, to: this.heartBase }, duration: 260 });
      this.tweens.add({ targets: this.heartText, scale: { from: 1.3, to: 1 }, duration: 260 });
    }
    this.shownLives = lives;
  }

  buildTouch() {
    // Controles táctiles solo en dispositivos con puntero "grueso" (móviles/tablets).
    this.touchBtns = null;
    if (!window.matchMedia?.('(pointer: coarse)').matches) return;
    const { width: W, height: H } = this.scale;
    const y = H - 62;
    this.touchBtns = [
      { x: 70, y, r: 46, flag: 'left', label: '◀' },
      { x: 180, y, r: 46, flag: 'right', label: '▶' },
      { x: W - 80, y, r: 52, flag: 'jump', label: '▲' },
    ].map((b) => ({
      ...b,
      circle: this.add.circle(b.x, b.y, b.r, 0xffffff, 0.25).setStrokeStyle(3, 0xffffff, 0.6).setScrollFactor(0).setDepth(200),
      text: this.add.text(b.x, b.y, b.label, { ...FONT, fontSize: '36px', color: '#fff' }).setOrigin(0.5).setScrollFactor(0).setDepth(201),
    }));
  }

  /** Lee todos los dedos cada frame: deslizar de ◀ a ▶ cambia de botón y se puede saltar a la vez que se corre. */
  pollTouch() {
    if (!this.touchBtns) return;
    const t = this.touch;
    t.left = false; t.right = false; t.jump = false;
    this.input.manager.pointers.forEach((p) => {
      if (!p.isDown) return;
      this.touchBtns.forEach((b) => {
        if (Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.35) t[b.flag] = true;
      });
    });
    this.touchBtns.forEach((b) => b.circle.setFillStyle(0xffffff, t[b.flag] ? 0.55 : 0.25));
  }

  /** Botón de casa: pausa la partida y abre el menú principal, que ofrece «Continuar» (ver Menu.js). */
  buildHomeButton(x, y, r) {
    const fix = (o) => o.setScrollFactor(0).setDepth(150);
    const btn = fix(this.add.circle(x, y, r, 0x0d3b56, 0.7)).setStrokeStyle(2, 0xe8fff4, 0.6).setInteractive({ useHandCursor: true });
    const k = r / 16;
    const g = fix(this.add.graphics());
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(x - 10 * k, y - 1 * k, x, y - 10 * k, x + 10 * k, y - 1 * k); // tejado
    g.fillRect(x - 6.5 * k, y - 1 * k, 13 * k, 9.5 * k); // paredes
    g.fillStyle(0x0d3b56, 1).fillRect(x - 2 * k, y + 3 * k, 4 * k, 5.5 * k); // puerta
    btn.on('pointerup', () => this.goMenu());
    // Al volver con «Continuar» no deben quedar teclas ni botones táctiles «pegados».
    const onResume = () => { this.jumpKeys.clear(); if (this.touch) Object.keys(this.touch).forEach((f) => { this.touch[f] = false; }); };
    this.events.on('resume', onResume);
    this.events.once('shutdown', () => this.events.off('resume', onResume));
  }

  goMenu() {
    if (this.finished) return;
    this.scene.pause();
    this.scene.launch('Menu', { resume: true });
    this.scene.bringToTop('Menu'); // el orden de escenas pone Level por encima de Menu: sin esto el menú queda tapado
  }

  buildMusic() {
    const music = this.registry.get('music');
    music.start('game');
    this.input.once('pointerdown', () => music.start('game')); // por si el navegador bloqueó el audio
    const big = window.matchMedia?.('(pointer: coarse)').matches;
    const x = this.scale.width - (big ? 30 : 26);
    const y = big ? 72 : 66;
    // El silencio de la música está en Ajustes (☰), así que aquí solo van ajustes e inicio.
    openSettingsButton(this, x, y, big ? 22 : 16, 'Level', true);
    this.buildHomeButton(x, y + (big ? 52 : 42), big ? 22 : 16);
  }

  /** Efecto de sonido (síntesis en sfx.js). */
  sfx(name) { this.registry.get('sfx')?.play(name); }

  // ---------- efectos / mensajes ----------
  title(text) {
    const t = this.add.text(this.scale.width / 2, 130, text, { ...FONT, fontSize: '30px', color: '#fff', stroke: '#0d3b56', strokeThickness: 6 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(150);
    this.tweens.add({ targets: t, alpha: 0, delay: 1200, duration: 600, onComplete: () => t.destroy() });
  }

  popup(x, y, text, color = '#fff') {
    const t = this.add.text(x, y, text, { ...FONT, fontSize: '16px', color, stroke: '#0d3b56', strokeThickness: 4 }).setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 800, onComplete: () => t.destroy() });
  }

  // ---------- interacción ----------
  pickCoin(c) { c.destroy(); this.coins += 1; this.refreshHud(); this.sfx('coin'); }

  pickOrb(o) {
    const kind = o.getData('kind');
    this.sfx('orb');
    const { x, y } = o;
    o.destroy();
    this.coins += 3;
    if (kind === 'r') { this.shield = true; this.setSkill('shield', true); this.popup(x, y, this.tx.orbShield, '#ff9fb2'); }
    if (kind === 'g') { this.lives = Math.min(this.maxLives, this.lives + 1); this.popup(x, y, this.tx.orbHeal, '#9dffb0'); }
    if (kind === 'b') { this.canDouble = true; this.setSkill('double', true); this.popup(x, y, this.tx.orbDouble, '#9fe7ff'); }
    this.refreshHud();
  }

  pickKey(k) { this.sfx('key'); k.destroy(); this.hasKey = true; this.keyPill.forEach((o) => o.setVisible(true)); this.popup(this.player.x, this.player.y - 30, '🔑'); }

  touchChest(chest) {
    if (this.finished) return;
    if (!this.hasKey) {
      if (this.time.now > this.hintAt) {
        this.hintAt = this.time.now + 1800;
        this.popup(chest.x, chest.y - 50, this.tx.needKey, '#ffd84a');
      }
      return;
    }
    this.finished = true;
    this.sfx('win');
    chest.setTexture('chestOpen');
    fit(chest, 62);
    this.player.setVelocityX(0);
    this.bears.forEach((b) => b.active && b.setVelocityX(0)); // el bucle ya no los gira: que no se caigan por un borde
    for (let i = 0; i < 8; i += 1) {
      const c = this.add.image(chest.x, chest.y - 10, 'coin1').setDepth(40);
      fit(c, 18);
      this.tweens.add({ targets: c, x: chest.x + (i - 3.5) * 22, y: chest.y - 70 - (i % 3) * 14, alpha: 0, duration: 800, ease: 'Cubic.easeOut' });
    }
    this.coins += 10;
    this.refreshHud();
    this.time.delayedCall(1100, () => {
      const next = this.d.level + 1;
      if (next >= LEVELS.length) this.scene.start('End', { win: true, hero: this.d.hero, coins: this.coins });
      else this.scene.start('Level', { level: next, hero: this.d.hero, coins: this.coins, lives: this.lives });
    });
  }

  touchBear(p, bear) {
    if (!bear.active || this.finished) return;
    const stomp = p.body.velocity.y > 40 && p.body.bottom - bear.body.top < 22;
    if (stomp) {
      bear.disableBody(true, false);
      this.bears = this.bears.filter((b) => b !== bear);
      this.boom(bear.x, bear.y - 4, 60);
      bear.destroy();
      this.sfx('boom');
      p.setVelocityY(-340);
      this.jumpCuttable = false;
      this.sfx('stomp');
      this.coins += 2;
      this.refreshHud();
      this.popup(bear.x, bear.y - 20, '+2', '#ffd84a');
    } else {
      this.hurt(Math.sign(p.x - bear.x) || 1);
    }
  }

  /** Fin de partida por derrota. reason: 'lives' | 'time' (cambia el mensaje de End). */
  lose(reason) {
    this.finished = true;
    this.sfx('lose');
    this.rig.setTint(0xff6666);
    this.player.setVelocity(0, reason === 'time' ? 0 : -200);
    this.time.delayedCall(700, () => this.scene.start('End', { win: false, reason, hero: this.d.hero, coins: this.coins, level: this.d.level }));
  }

  hurt(dir = 0, force = false) {
    if (this.registry.get('dev')?.god) return; // modo dev inmortal
    const now = this.time.now;
    if (this.finished || now < this.invulUntil) return;
    if (this.shield && !force) {
      this.shield = false;
      this.setSkill('shield', false);
      this.sfx('shield');
      this.invulUntil = now + 700;
      return;
    }
    this.lives -= 1;
    if (this.lives > 0) this.sfx('hurt'); // al morir suena 'lose'
    this.refreshHud();
    if (!this.reduced) this.cameras.main.shake(90, 0.003);
    if (this.lives <= 0) {
      this.lose('lives');
      return;
    }
    this.invulUntil = now + 1400;
    this.stunUntil = now + 250;
    this.player.setVelocity(dir * 190, -270);
    // Destello rojo corto. NO parpadeo de alpha: con alas y pies sueltos sobre el cuerpo las zonas solapadas se
    // veían más opacas (efecto fantasma) y el parpadeo se leía como temblor.
    this.rig.setTint(0xff6666);
    this.time.delayedCall(220, () => { if (!this.finished) this.rig.clearTint(); });
  }

  // ---------- bucle ----------
  update(time, delta) {
    this.pollTouch();
    if (this.bg) this.bg.layers.forEach(({ ts, f }) => { ts.tilePositionX = this.cameras.main.scrollX * f; });
    this.rig.update(delta, this.player); // también al terminar (cae y se tiñe de rojo)
    if (this.finished) return;
    if (!this.registry.get('dev')?.god) this.remaining -= delta; // inmortal también para el tiempo
    if (this.remaining <= 0) {
      this.timeText.setText(formatTime(0));
      this.lose('time');
      return;
    }
    const secs = Math.ceil(this.remaining / 1000);
    if (secs !== this.shownSecs) {
      this.shownSecs = secs;
      this.timeText.setText(formatTime(secs * 1000));
      if (secs <= 10) { // últimos segundos: rojo, un latido y un tic
        this.sfx('tick');
        this.timeText.setColor('#ff6b81');
        if (!this.reduced) this.tweens.add({ targets: this.timeText, scale: 1.25, yoyo: true, duration: 120 });
      }
    }
    const p = this.player;
    const body = p.body;

    // Caída al vacío
    if (!this.fellSfx && p.y > ROWS * TILE) { this.fellSfx = true; this.sfx('pit'); }
    if (p.y > ROWS * TILE + 60) {
      this.fellSfx = false;
      this.hurt(0, true);
      if (!this.finished) {
        // body.reset (no setPosition): si no, el cuerpo conserva su posición previa de la caída
        // y la colisión lo atraviesa hasta quedar hundido en el suelo.
        p.body.reset(this.spawn.x, this.spawn.y);
        p.setFlipX(false);
      }
      return;
    }

    // Movimiento
    const left = this.cursors.left.isDown || this.keysWasd.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keysWasd.D.isDown || this.touch.right;
    if (time >= this.stunUntil) {
      p.setVelocityX(left === right ? 0 : (left ? -RUN : RUN));
      if (left !== right) p.setFlipX(left);
    }

    const onGround = body.blocked.down;
    if (onGround) {
      if (this.airTime > 0.18) this.sfx('land');
      this.airTime = 0;
      this.lastGround = time;
      this.usedDouble = false;
    } else this.airTime += delta / 1000;
    if (this.canDouble) this.skills.double.icon.setAlpha(this.usedDouble ? 0.35 : 1); // gastado hasta volver a tocar suelo
    const jumpPressed = time - this.jumpAt < JUMP_BUFFER_MS;
    if (jumpPressed) {
      if (time - this.lastGround < COYOTE_MS) { p.setVelocityY(-this.settings.jumpPower); this.lastGround = -1e9; this.jumpAt = -1e9; this.jumpCuttable = true; this.sfx('jump'); }
      else if (this.canDouble && !this.usedDouble) { p.setVelocityY(-this.settings.jumpPower * 0.9); this.usedDouble = true; this.jumpAt = -1e9; this.jumpCuttable = true; this.sfx('jump2'); }
    }
    // Salto variable: cuanto más tiempo se mantiene pulsado, más sube. Al soltar mientras sube, se frena
    // la subida (sin bajar de JUMP_MIN). Un toque rápido da un saltito; mantener pulsado ~0,2 s da el salto completo.
    const held = this.jumpKeys.size > 0 || this.touch.jump;
    if (this.jumpCuttable) {
      const minV = this.settings.jumpPower * JUMP_MIN;
      if (body.velocity.y >= -minV * 0.999) this.jumpCuttable = false;
      else if (!held) { p.setVelocityY(-minV); this.jumpCuttable = false; }
    }

    this.updateCheckpoints();

    // Escudo pegado al pingüino
    this.shieldFx.setVisible(this.shield).setPosition(p.x, p.y);

    // Sierras girando
    this.hazards.getChildren().forEach((s) => { s.angle += 0.4 * delta; });

    this.updateBoss(time);

    // Osos: dan la vuelta ante paredes y bordes
    this.bears.forEach((b) => {
      if (!b.active) return;
      const ahead = Math.floor((b.x + b.dir * (b.displayWidth / 2 + 4)) / TILE);
      const below = Math.floor((b.body.bottom + 4) / TILE);
      const wall = (b.dir < 0 && b.body.blocked.left) || (b.dir > 0 && b.body.blocked.right);
      const leash = (b.dir < 0 && b.x <= b.minX) || (b.dir > 0 && b.x >= b.maxX);
      if (wall || leash || (b.dir && b.body.blocked.down && !this.solid(ahead, below))) {
        b.dir *= -1;
      }
      b.setVelocityX(b.dir * this.enemySpeed);
      if (b.dir) b.setFlipX(b.dir > 0);
      b.setAngle(Math.sin(time * 0.012 + b.x * 0.05) * 5); // bamboleo (el cuerpo físico no rota)
    });
  }
}
