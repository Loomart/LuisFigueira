import { TILE, RES } from './levels';
import { play as sfx } from './sfx';
import { FONT } from './scenes/Menu';

/**
 * Enemigos del desierto. Se colocan en el mapa con una letra (ver levels.js) y patrullan el suelo.
 * Igual que el scout, el cuerpo físico (una zona de tamaño fijo) va separado del sprite, que solo se dibuja encima.
 * Los PNG (`scoutBoyWorld/snake.png`, `scorpion.png`) miran a la derecha; se espejan al ir a la izquierda.
 *  - Pisarlos desde arriba los derrota (y rebotas).
 *  - El ataque (J/X) y el deslizamiento les quitan 1 de vida.
 *  - Tocarlos de lado quita una vida al scout.
 */
export const ENEMY_TYPES = {
  E: { key: 'snake', hp: 1, speed: 1, scale: 0.8, wiggle: 5 }, // serpiente: 1 golpe
  Z: { key: 'scorpion', hp: 2, speed: 1.35, scale: 0.8, wiggle: 2 }, // escorpión: más rápido y aguanta 2 golpes
};
const SOLID = '#BRQM'; // caracteres del mapa que bloquean el paso
// Medido sobre los PNG de `attack`: los fotogramas 1-2 son la preparación (puño atrás, a ~18 u del centro) y en el 3 y el 4 el puño sale a 33,5 y 36,5 u.
// La animación va a 14 fps, así que el puño sale a los ~143 ms (2/14 s). Solo daña con el puño extendido y a su alcance real.
const ATTACK_REACH = 40; // alcance desde el centro del scout (unidades): punta del puño (36,5) + 3,5 de margen
const ATTACK_DELAY = 140; // ms desde que empieza el ataque hasta que el puño está fuera
const ATTACK_MS = 300; // = ATTACK_MS de Level.js
const STUN_MS = 350;
const HIT_COOLDOWN = 350;

export default class Enemies {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.prevBottom = 0;
  }

  /** `bottom`: y de la base (suelo) y `x`: centro, en unidades lógicas. */
  add(ch, x, bottom) {
    const scene = this.scene;
    const cfg = ENEMY_TYPES[ch];
    const img = scene.textures.get(cfg.key).getSourceImage();
    const dw = (img.width * cfg.scale) / RES;
    const dh = (img.height * cfg.scale) / RES;
    const bw = dw * 0.72;
    const bh = dh * 0.8;
    const zone = scene.add.zone(x, bottom - bh / 2, bw, bh);
    scene.physics.add.existing(zone);
    zone.body.setCollideWorldBounds(true);
    scene.physics.add.collider(zone, scene.ground);
    const spr = scene.add.image(x, bottom, cfg.key).setOrigin(0.5, 1).setScale(cfg.scale / RES).setDepth(5);
    this.list.push({
      cfg, zone, spr, hp: cfg.hp, dir: Math.random() < 0.5 ? -1 : 1, phase: Math.random() * 6, turnAt: 0, stunUntil: 0, hitAt: 0, flashUntil: 0,
    });
  }

  solidAt(col, row) { return SOLID.includes(this.scene.rows[row]?.[col] ?? ' '); }

  update(time) {
    const sc = this.scene;
    const speed = sc.settings.enemySpeed;
    const pb = sc.player.body;
    this.list.slice().forEach((e) => {
      const b = e.zone.body;
      // Aviso sonoro periódico mientras está cerca: siseo de la serpiente, chasquido del escorpión.
      if (Math.abs(e.spr.x - pb.center.x) < 320 && time - (e.sfxAt || 0) > (e.cfg.key === 'snake' ? 1300 : 700)) {
        e.sfxAt = time;
        sfx(e.cfg.key === 'snake' ? 'hiss' : 'click');
      }
      const stunned = time < e.stunUntil;

      if (!stunned) {
        // Dar la vuelta ante una pared, un hueco o unos pinchos.
        if (b.blocked.down && time > e.turnAt) {
          const col = Math.floor((b.center.x + e.dir * (b.halfWidth + 3)) / TILE);
          const feet = Math.floor((b.bottom + 3) / TILE);
          const wall = b.blocked.left || b.blocked.right;
          const ledge = !this.solidAt(col, feet);
          const spikes = sc.rows[feet - 1]?.[col] === 'S';
          if (wall || ledge || spikes) { e.dir *= -1; e.turnAt = time + 300; }
        }
        b.setVelocityX(e.dir * speed * e.cfg.speed);
      }

      // Animación: ligero balanceo y "respiración" (los PNG son estáticos).
      const t = time / 1000 * (4 + e.cfg.speed * 2) + e.phase;
      e.spr.setPosition(b.center.x, b.bottom + 1);
      e.spr.setFlipX(e.dir < 0);
      e.spr.setAngle(Math.sin(t) * e.cfg.wiggle * (stunned ? 0 : 1));
      e.spr.setScale((e.cfg.scale / RES) * (1 + Math.sin(t * 2) * 0.025), (e.cfg.scale / RES) * (1 - Math.sin(t * 2) * 0.025));
      e.spr.setAlpha(time < e.flashUntil && Math.floor(time / 60) % 2 ? 0.4 : 1);

      if (!sc.dead) this.touchPlayer(e, time);
    });
    this.prevBottom = pb.bottom;
  }

  touchPlayer(e, time) {
    const sc = this.scene;
    const p = sc.player.body;
    const b = e.zone.body;
    const overlapY = p.top < b.bottom && p.bottom > b.top;
    const overlap = overlapY && p.left < b.right && p.right > b.left;

    // Pisotón: cae sobre la cabeza (vale que en el frame anterior los pies estuvieran por encima: así no depende del fps).
    if (overlap && !sc.climbing && p.velocity.y > 0 && (this.prevBottom <= b.top + 10 || p.bottom - b.top < 22)) {
      this.kill(e, 'stomp');
      p.setVelocityY(sc.jumpKeys.size ? -sc.settings.jumpPower * 0.85 : -360);
      sc.jumpCuttable = false;
      return;
    }
    // Ataque (puño por delante) o deslizamiento: quitan 1 de vida.
    const attackActive = time < sc.attackUntil && time > sc.attackUntil - ATTACK_MS + ATTACK_DELAY;
    const x0 = sc.facing > 0 ? p.center.x : p.center.x - ATTACK_REACH;
    const reach = overlapY && b.right > x0 && b.left < x0 + ATTACK_REACH;
    if ((attackActive && reach) || (time < sc.slideUntil && overlap)) {
      if (time > e.hitAt + HIT_COOLDOWN) this.damage(e, time, p.center.x < b.center.x ? 1 : -1);
      return;
    }
    if (overlap) sc.hurt(Math.sign(p.center.x - b.center.x) || -e.dir);
  }

  damage(e, time, pushDir) {
    e.hp -= 1;
    e.hitAt = time;
    if (e.hp <= 0) { this.kill(e, 'hit'); return; }
    sfx('enemyHit');
    e.flashUntil = time + 450;
    e.stunUntil = time + STUN_MS;
    e.zone.body.setVelocity(pushDir * 160, -140);
  }

  kill(e, how = 'hit') {
    const sc = this.scene;
    sfx(how === 'stomp' ? 'stomp' : 'defeat');
    this.list.splice(this.list.indexOf(e), 1);
    const { x, y } = e.spr;
    e.zone.destroy();
    // Cae girando y se desvanece; suelta una moneda (+1) y unas motas de polvo.
    sc.tweens.add({ targets: e.spr, y: y - 26, angle: e.dir > 0 ? 200 : -200, alpha: 0, duration: 480, ease: 'Quad.out', onComplete: () => e.spr.destroy() });
    sc.coins += 1;
    sc.paintHud();
    const txt = sc.add.text(x, y - 40, '+1', { ...FONT, fontSize: '18px', color: '#ffe9a8', stroke: '#4a2210', strokeThickness: 4 }).setOrigin(0.5).setDepth(60);
    sc.tweens.add({ targets: txt, y: y - 74, alpha: 0, duration: 800, onComplete: () => txt.destroy() });
    for (let i = 0; i < 6; i += 1) {
      const puff = sc.add.circle(x, y - 10, 4 + Math.random() * 3, 0xe8c98a, 0.9).setDepth(6);
      sc.tweens.add({ targets: puff, x: x + (i - 2.5) * 14, y: y - 12 - Math.random() * 22, alpha: 0, scale: 0.3, duration: 420, onComplete: () => puff.destroy() });
    }
  }
}
