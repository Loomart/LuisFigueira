import { RES } from './levels';
import { play as sfx } from './sfx';
import { FONT } from './scenes/Menu';

/**
 * Jefe de cada 10 niveles (carácter `X` en la arena). Se mueve con saltos hacia el scout y tiene animación
 * (`boss-idle`, `boss-hit`, `boss-defeat`).
 *
 * Arte: si existen los PNG `boss-idle-0001…`, `boss-hit-0001` y `boss-defeat-0001` en `assets/images/scoutBoy/`
 * se usan tal cual. Si no, se dibuja un jefe de reemplazo por código con las mismas claves (ver `makeBossArt`).
 * Tamaño de los frames: BOSS_W × BOSS_H píxeles lógicos de dibujo; en pantalla se muestran a BOSS_SCALE (ver SHOW_W/SHOW_H):
 * el jefe mide unos 84 u de alto, al alcance de un salto (ver el mapa de la arena: también tiene repisas).
 */
export const BOSS_W = 120;
export const BOSS_H = 140;
const BOSS_SCALE = 0.6; // escala en pantalla
const SHOW_W = BOSS_W * BOSS_SCALE;
const SHOW_H = BOSS_H * BOSS_SCALE;
export const BOSS_HP = 3;
const BOSS_ANIMS = { idle: { n: 4, fps: 6, loop: true }, hit: { n: 1, fps: 1, loop: false }, defeat: { n: 1, fps: 1, loop: false } };
const SENSE = 360; // distancia (unidades) a la que el jefe se despierta
const HOP_EVERY = 1500; // ms entre saltos
const HIT_COOLDOWN = 700;
const STUN_MS = 520;
// Mismos valores que el puño y el deslizamiento de los enemigos (enemies.js y Level.js).
const ATTACK_REACH = 40;
const ATTACK_DELAY = 140;
const ATTACK_MS = 300;

/** Dibuja el jefe de reemplazo (bandido con poncho rojo y sombrero) en un canvas de BOSS_W × BOSS_H. */
const drawBoss = (ctx, frame, mode) => {
  const cx = BOSS_W / 2;
  const bob = mode === 'idle' ? Math.sin((frame / 4) * Math.PI * 2) * 3 : 0;
  const arm = mode === 'idle' ? Math.sin((frame / 4) * Math.PI * 2) * 0.25 : 0;
  const OUT = '#3b1d0e';
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUT;
  ctx.lineJoin = 'round';
  // Piernas y botas
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(cx - 26, 110, 18, 26); ctx.fillRect(cx + 8, 110, 18, 26);
  ctx.fillStyle = '#2a1a10';
  ctx.fillRect(cx - 30, 130, 24, 10); ctx.fillRect(cx + 6, 130, 24, 10);
  // Brazos (giran con la animación)
  ctx.save();
  ctx.translate(cx - 40, 72 + bob); ctx.rotate(-arm); ctx.fillStyle = '#c4762f'; ctx.fillRect(-8, 0, 16, 40); ctx.strokeRect(-8, 0, 16, 40);
  ctx.restore();
  ctx.save();
  ctx.translate(cx + 40, 72 + bob); ctx.rotate(arm); ctx.fillStyle = '#c4762f'; ctx.fillRect(-8, 0, 16, 40); ctx.strokeRect(-8, 0, 16, 40);
  ctx.restore();
  // Poncho
  ctx.fillStyle = mode === 'hit' ? '#ffb4a0' : '#b3361f';
  ctx.beginPath(); ctx.ellipse(cx, 92 + bob, 46, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd84a';
  ctx.fillRect(cx - 46, 96 + bob, 92, 6);
  // Cabeza
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(cx, 52 + bob, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Sombrero
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath(); ctx.ellipse(cx, 30 + bob, 46, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillRect(cx - 24, 6 + bob, 48, 26); ctx.strokeRect(cx - 24, 6 + bob, 48, 26);
  ctx.fillStyle = '#b3361f';
  ctx.fillRect(cx - 24, 22 + bob, 48, 5);
  // Ojos, cejas y bigote
  ctx.fillStyle = OUT;
  if (mode === 'defeat') {
    ctx.lineWidth = 3;
    [cx - 12, cx + 12].forEach((x) => { ctx.beginPath(); ctx.moveTo(x - 5, 46 + bob); ctx.lineTo(x + 5, 56 + bob); ctx.moveTo(x + 5, 46 + bob); ctx.lineTo(x - 5, 56 + bob); ctx.stroke(); });
  } else {
    ctx.beginPath(); ctx.arc(cx - 11, 50 + bob, 4, 0, Math.PI * 2); ctx.arc(cx + 11, 50 + bob, 4, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 22, 40 + bob); ctx.lineTo(cx - 6, 44 + bob); ctx.moveTo(cx + 22, 40 + bob); ctx.lineTo(cx + 6, 44 + bob); ctx.stroke();
  }
  ctx.lineWidth = 3;
  ctx.fillStyle = '#3b1d0e';
  ctx.beginPath(); ctx.ellipse(cx, 66 + bob, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
};

/** Crea las texturas y animaciones del jefe (reales si existen; si no, de reemplazo). Llamar desde Boot. */
export const makeBossArt = (scene) => {
  const frames = (name, n) => Array.from({ length: n }, (_, i) => `boss-${name}-${String(i + 1).padStart(4, '0')}`);
  Object.entries(BOSS_ANIMS).forEach(([name, { n, fps, loop }]) => {
    const keys = frames(name, n);
    if (!scene.textures.exists(keys[0])) {
      keys.forEach((key, i) => {
        const tex = scene.textures.createCanvas(key, BOSS_W * RES, BOSS_H * RES);
        const ctx = tex.getContext();
        ctx.scale(RES, RES);
        drawBoss(ctx, i, name);
        tex.refresh();
      });
    }
    scene.anims.create({ key: `boss-${name}`, frames: keys.map((key) => ({ key })), frameRate: fps, repeat: loop ? -1 : 0 });
  });
};

export default class Boss {
  /** `x`: centro de la arena, `bottom`: suelo. */
  constructor(scene, x, bottom) {
    this.sc = scene;
    this.hp = BOSS_HP;
    this.state = 'sleep'; // sleep → active → defeat
    this.nextHop = 0;
    this.hitAt = 0;
    this.stunUntil = 0;
    this.noHurtUntil = 0; // tras un pisotón, el rebote saca al scout de la cabeza: ese instante no cuenta como golpe
    this.prevBottom = bottom;
    const bw = SHOW_W * 0.7;
    const bh = SHOW_H * 0.9;
    this.zone = scene.add.zone(x, bottom - bh / 2, bw, bh);
    scene.physics.add.existing(this.zone);
    this.zone.body.setCollideWorldBounds(true);
    scene.physics.add.collider(this.zone, scene.ground);
    this.spr = scene.add.sprite(x, bottom, 'boss-idle-0001').setOrigin(0.5, 1).setScale(BOSS_SCALE / RES).setDepth(5);
    this.spr.play('boss-idle');
    this.bar = scene.add.graphics().setDepth(70);
    this.drawBar();
  }

  drawBar() {
    const w = 120;
    this.bar.clear();
    if (this.state === 'defeat') return;
    const x = this.spr.x - w / 2;
    const y = this.spr.y - SHOW_H - 14;
    this.bar.fillStyle(0x2a1408, 0.85).fillRoundedRect(x, y, w, 10, 4);
    this.bar.fillStyle(0xd6294f, 1).fillRoundedRect(x + 2, y + 2, Math.max(0, (w - 4) * (this.hp / BOSS_HP)), 6, 3);
  }

  update(time) {
    const sc = this.sc;
    const pb = sc.player.body;
    const b = this.zone.body;
    if (this.state === 'defeat') return;
    if (this.state === 'sleep') {
      if (Math.abs(pb.center.x - this.spr.x) > SENSE) return;
      this.state = 'active';
      this.nextHop = time + 800;
    }
    const stunned = time < this.stunUntil;
    if (!stunned && b.blocked.down && time > this.nextHop && !sc.dead) {
      const dir = Math.sign(pb.center.x - b.center.x) || 1;
      b.setVelocity(dir * 190, -440);
      this.nextHop = time + HOP_EVERY;
      sfx('bump');
    }
    this.spr.setPosition(b.center.x, b.bottom + 1);
    this.spr.setFlipX(pb.center.x < b.center.x);
    this.spr.setAlpha(time < this.hitAt + 450 && Math.floor(time / 60) % 2 ? 0.4 : 1);
    if (!sc.dead) this.touchPlayer(time);
    this.prevBottom = pb.bottom;
    this.drawBar();
  }

  touchPlayer(time) {
    const sc = this.sc;
    const p = sc.player.body;
    const b = this.zone.body;
    const overlapY = p.top < b.bottom && p.bottom > b.top;
    const overlap = overlapY && p.left < b.right && p.right > b.left;
    // Pisotón: cae sobre la cabeza del jefe (con margen: a velocidad de caída alta, los pies pueden pasar del borde en un fotograma).
    // Viene de arriba: estaba por encima de la cabeza en el fotograma anterior, o cae rápido y roza el borde (los contactos laterales quietos no cuentan).
    const fromAbove = p.velocity.y >= 0 && (this.prevBottom <= b.top + 16 || (p.velocity.y > 200 && p.bottom - b.top < 36));
    if (overlap && !sc.climbing && fromAbove) {
      this.hit(time, p.center.x < b.center.x ? 1 : -1);
      this.noHurtUntil = time + 300;
      p.setVelocityY(sc.jumpKeys.size ? -sc.settings.jumpPower * 0.85 : -360);
      sc.jumpCuttable = false;
      return;
    }
    // Puño (con el brazo fuera) o deslizamiento: quitan vida al jefe.
    const attackActive = time < sc.attackUntil && time > sc.attackUntil - ATTACK_MS + ATTACK_DELAY;
    const x0 = sc.facing > 0 ? p.center.x : p.center.x - ATTACK_REACH;
    const reach = overlapY && b.right > x0 && b.left < x0 + ATTACK_REACH;
    if ((attackActive && reach) || (time < sc.slideUntil && overlap)) {
      this.hit(time, p.center.x < b.center.x ? 1 : -1);
      return;
    }
    if (overlap && time >= this.noHurtUntil) sc.hurt(Math.sign(p.center.x - b.center.x) || 1);
  }

  hit(time, pushDir) {
    if (time < this.hitAt + HIT_COOLDOWN) return;
    this.hp -= 1;
    this.hitAt = time;
    if (this.hp <= 0) { this.defeat(); return; }
    sfx('enemyHit');
    this.stunUntil = time + STUN_MS;
    this.zone.body.setVelocity(pushDir * 90, 0); // empuje horizontal leve: sin saltar hacia el scout
    this.spr.play('boss-hit');
  }

  defeat() {
    const sc = this.sc;
    this.state = 'defeat';
    sfx('defeat');
    this.zone.destroy();
    this.bar.clear();
    this.spr.play('boss-defeat');
    const txt = sc.add.text(this.spr.x, this.spr.y - SHOW_H - 10, '¡KO!', { ...FONT, fontSize: '26px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 5 }).setOrigin(0.5).setDepth(70);
    sc.tweens.add({ targets: this.spr, angle: this.spr.flipX ? -90 : 90, alpha: 0, y: this.spr.y - 20, duration: 1100, ease: 'Quad.in' });
    sc.tweens.add({ targets: txt, alpha: 0, duration: 1100 });
    sc.time.delayedCall(1200, () => sc.onBossDefeated());
  }
}

