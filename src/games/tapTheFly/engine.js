// Motor de "Atrapa la mosca": bucle con requestAnimationFrame sobre un canvas.
// React solo pinta el marcador (puntos, tiempo, combo) cuando cambia: ver onHud.
//
// Reglas:
//  - Moscas que vuelan por el jardín; tocarlas suma puntos (cada tipo, distintos puntos).
//  - Con el tiempo hay más moscas a la vez y vuelan más rápido.
//  - La mariquita no se toca: si la tocas, se marea, se va volando y restas puntos.
//  - La mosca del reloj (pequeña y verde) da segundos extra.
//  - Racha (combo): aplastar seguido multiplica los puntos (x2 desde 5, x3 desde 10).
//  - Al acabar el tiempo, onEnd({ score, counts }).
// Para niños pequeños: las zonas de toque son más grandes que el dibujo (mínimo MIN_HIT px)
// y, si una mosca y una mariquita están juntas, gana la mosca.

import { FLY_TYPES, drawBackground, drawFly, drawLadybug, drawSparkle, drawSplat } from './sprites';

const MIN_HIT = 30; // px CSS: radio mínimo de toque
const COMBO_WINDOW = 1.8; // s entre aciertos para mantener la racha
const READY_TIME = 1.8; // s de "¿Listos? ¡Ya!" antes de empezar
const TAU = Math.PI * 2;

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (weights) => {
  const total = weights.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [k, w] of weights) {
    r -= w;
    if (r <= 0) return k;
  }
  return weights[0][0];
};
const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const multiplierFor = (combo) => (combo >= 10 ? 3 : combo >= 5 ? 2 : 1);

const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

export function createEngine({ canvas, settings, reduced = false, sfx, tx, onHud, onEvent, onEnd }) {
  const ctx = canvas.getContext('2d');
  const bg = document.createElement('canvas');
  const bgCtx = bg.getContext('2d');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let unit = 1;
  let dark = isDark();
  let raf = 0;
  let last = 0;
  let destroyed = false;

  const s = {
    phase: 'ready', // ready | play | over
    readyT: 0,
    t: 0, // tiempo total (animaciones)
    elapsed: 0, // tiempo jugado (dificultad)
    timeLeft: settings.seconds,
    score: 0,
    combo: 0,
    comboT: 0,
    mult: 1,
    shake: 0,
    id: 0,
    spawnT: 0.3,
    ladyT: 4,
    clockT: 6,
    entities: [],
    effects: [],
    counts: { fly: 0, fat: 0, zippy: 0, golden: 0, clock: 0, ladybug: 0 },
    lastHud: '',
    lastTick: null,
    hurried: false,
  };

  // ---- Tamaño ----
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const nw = Math.max(1, Math.round(rect.width));
    const nh = Math.max(1, Math.round(rect.height));
    if (nw === W && nh === H) return;
    // Mantén a los bichos en el mismo sitio relativo.
    if (W && H) {
      s.entities.forEach((e) => { e.x *= nw / W; e.y *= nh / H; });
      s.effects.forEach((e) => { e.x *= nw / W; e.y *= nh / H; });
    }
    W = nw;
    H = nh;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    unit = Math.min(1.6, Math.max(0.8, Math.min(W, H * 1.2) / 380));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    paintBackground();
  };

  const paintBackground = () => {
    bg.width = Math.round(W * dpr);
    bg.height = Math.round(H * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(bgCtx, W, H, dark);
  };

  // ---- Dificultad ----
  const speedMult = () =>
    (settings.startSpeed / 100) * Math.min(2.2, 1 + s.elapsed / 45) * (reduced ? 0.75 : 1);
  const targetFlies = () => Math.min(settings.maxFlies, 3 + Math.floor(s.elapsed / 4));
  const maxLadybugs = () => Math.min(3, 1 + Math.floor(s.elapsed / 25));

  // ---- Aparición ----
  const spawn = (kind) => {
    const spec = FLY_TYPES[kind];
    const r = spec.r * unit;
    // Entra por un borde (no por abajo, que es la hierba) mirando hacia dentro.
    const side = Math.floor(Math.random() * 3); // 0 izquierda, 1 arriba, 2 derecha
    const x = side === 0 ? -r * 1.5 : side === 2 ? W + r * 1.5 : rand(W * 0.15, W * 0.85);
    const y = side === 1 ? -r * 1.5 : rand(H * 0.12, H * 0.75);
    const tx2 = rand(W * 0.25, W * 0.75);
    const ty2 = rand(H * 0.2, H * 0.7);
    const life = kind === 'clock' ? rand(4, 5.5) : kind === 'golden' ? rand(4.5, 6) : kind === 'ladybug' ? rand(7, 10) : rand(6, 11);
    s.entities.push({
      id: s.id++,
      kind,
      x,
      y,
      a: Math.atan2(ty2 - y, tx2 - x),
      tx: tx2,
      ty: ty2,
      turn: 0,
      turnT: rand(0.4, 1),
      state: 'in',
      stateT: 0,
      life,
      hp: spec.hp || 1,
      hurt: false,
      bump: 0,
      phase: Math.random() * TAU,
    });
  };

  const pickFlyKind = () =>
    pick([
      ['fly', 55],
      ['fat', s.elapsed > 3 ? 18 : 0],
      ['zippy', s.elapsed > 10 ? 16 + Math.min(10, s.elapsed / 6) : 0],
      ['golden', s.elapsed > 6 ? 5 : 0],
    ]);

  const spawning = (dt) => {
    const alive = s.entities.filter((e) => e.state !== 'leave' && e.state !== 'dizzy');
    const flies = alive.filter((e) => e.kind !== 'ladybug' && e.kind !== 'clock').length;
    s.spawnT -= dt;
    if (s.spawnT <= 0 && flies < targetFlies()) {
      spawn(pickFlyKind());
      s.spawnT = Math.max(0.25, 0.9 - s.elapsed * 0.012);
    }
    s.ladyT -= dt;
    if (s.ladyT <= 0) {
      if (alive.filter((e) => e.kind === 'ladybug').length < maxLadybugs()) spawn('ladybug');
      s.ladyT = Math.max(2.5, 5 - s.elapsed / 20) + rand(0, 1.5);
    }
    // La mosca del reloj sale cada vez menos, para que la partida acabe.
    s.clockT -= dt;
    if (s.clockT <= 0 && !alive.some((e) => e.kind === 'clock')) {
      spawn('clock');
      s.clockT = 7 + s.elapsed / 6 + rand(0, 2);
    }
  };

  // ---- Movimiento ----
  const move = (e, dt) => {
    const spec = FLY_TYPES[e.kind];
    const r = spec.r * unit;
    e.stateT += dt;
    e.bump = Math.max(0, e.bump - dt);
    if (e.state === 'dizzy') {
      if (e.stateT > 0.9) { e.state = 'leave'; e.stateT = 0; e.turn = 0; e.a = -Math.PI / 2 + rand(-0.4, 0.4); }
      return true;
    }
    if (e.state === 'land') {
      if (e.stateT > e.landFor) { e.state = 'fly'; e.stateT = 0; }
      return true;
    }

    let speed = spec.speed * unit * speedMult();
    if (e.state === 'leave') speed *= e.kind === 'ladybug' && e.hurtLeave ? 3 : 1.4;

    // Dentro del jardín (con margen): si se acerca al borde, gira hacia el centro.
    const m = r * 1.6;
    const inside = e.x > m && e.x < W - m && e.y > m && e.y < H * 0.9 - m;

    // Cambios de rumbo: la mosca normal hace curvas, la rápida zigzaguea y a veces se posan.

    e.turnT -= dt;
    if (e.turnT <= 0 && e.state === 'fly') {
      if (e.kind === 'zippy' || e.kind === 'golden') {
        e.a += (Math.random() < 0.5 ? -1 : 1) * rand(0.7, 1.5);
        e.turn = 0;
        e.turnT = rand(0.25, 0.55);
      } else {
        e.turn = rand(-2.4, 2.4) * (e.kind === 'fat' ? 0.5 : 1);
        e.turnT = rand(0.4, 1.1);
        if ((e.kind === 'fly' || e.kind === 'fat' || e.kind === 'ladybug') && inside && Math.random() < 0.22) {
          e.state = 'land';
          e.stateT = 0;
          e.landFor = rand(0.5, 1.2);
          return true;
        }
      }
    }
    if (e.state === 'fly') e.a += e.turn * dt;

    // Entrando: vuela recto hacia su punto del jardín.
    if (e.state === 'in') {
      e.a += angleDiff(e.a, Math.atan2(e.ty - e.y, e.tx - e.x)) * Math.min(1, 6 * dt);
      if (inside) { e.state = 'fly'; e.stateT = 0; }
    }
    if (e.state === 'fly') {
      if (e.stateT > e.life) {
        e.state = 'leave';
        e.stateT = 0;
        e.turn = 0;
        // Sale por el borde más cercano (no por la hierba).
        const exits = [[Math.PI, e.x], [-Math.PI / 2, e.y], [0, W - e.x]];
        exits.sort((p, q) => p[1] - q[1]);
        e.a = exits[0][0];
      } else if (!inside) {
        const toCenter = Math.atan2(H * 0.45 - e.y, W / 2 - e.x);
        e.a += angleDiff(e.a, toCenter) * Math.min(1, 6 * dt);
      }
    }

    e.x += Math.cos(e.a) * speed * dt;
    e.y += Math.sin(e.a) * speed * dt;
    if (e.kind === 'fat') e.y += Math.sin(s.t * 4 + e.phase) * 12 * unit * dt;

    if (e.state === 'leave') {
      const out = e.x < -r * 2 || e.x > W + r * 2 || e.y < -r * 2 || e.y > H + r * 2;
      return !out;
    }
    return true;
  };

  // ---- Toques ----
  const popup = (x, y, text, color, big = false) =>
    s.effects.push({ type: 'popup', x, y, text, color, big, p: 0, dur: 1 });

  const hit = (px, py) => {
    if (s.phase !== 'play') return;
    sfx.unlock();
    let best = null;
    let bestD = Infinity;
    s.entities.forEach((e) => {
      if (e.kind === 'ladybug' || e.state === 'dizzy') return;
      const r = FLY_TYPES[e.kind].r * unit;
      const reach = Math.max(r * 1.3, MIN_HIT);
      const d = Math.hypot(e.x - px, e.y - py) / reach;
      if (d <= 1 && d < bestD) { best = e; bestD = d; }
    });

    if (best) {
      splatFly(best);
      return;
    }

    const lady = s.entities.find((e) => {
      if (e.kind !== 'ladybug' || e.state === 'dizzy' || e.hurtLeave) return false;
      return Math.hypot(e.x - px, e.y - py) <= FLY_TYPES.ladybug.r * unit * 1.05;
    });
    if (lady) {
      bonkLadybug(lady);
      return;
    }

    // Toque en el aire: un soplido pequeño, sin más.
    s.effects.push({ type: 'puff', x: px, y: py, p: 0, dur: 0.35 });
  };

  const splatFly = (e) => {
    const spec = FLY_TYPES[e.kind];
    if (e.hp > 1) {
      // La mosca gorda necesita dos toques: el primero solo la marea.
      e.hp -= 1;
      e.hurt = true;
      e.bump = 0.25;
      e.a += Math.PI + rand(-0.5, 0.5);
      sfx.bump();
      return;
    }
    s.entities = s.entities.filter((x) => x !== e);
    s.combo += 1;
    s.comboT = COMBO_WINDOW;
    const mult = multiplierFor(s.combo);
    if (mult > s.mult) onEvent?.('combo', mult);
    s.mult = mult;
    const pts = spec.points * mult;
    s.score += pts;
    s.counts[e.kind] += 1;
    s.effects.push({ type: 'splat', x: e.x, y: e.y, r: spec.r * unit, color: spec.splat, seed: Math.random() * TAU, p: 0, dur: 0.9 });
    popup(e.x, e.y - spec.r * unit, mult > 1 ? `+${pts} ×${mult}` : `+${pts}`, e.kind === 'golden' ? '#f59e0b' : '#16a34a', e.kind === 'golden');
    if (e.kind === 'clock') {
      s.timeLeft += settings.bonusSeconds;
      popup(e.x, e.y + spec.r * unit * 1.2, `+${settings.bonusSeconds} s ⏱`, '#0284c7', true);
      if (s.timeLeft > 10) s.hurried = false;
      sfx.clock();
      onEvent?.('clock');
    } else if (e.kind === 'golden') {
      sfx.golden();
    } else {
      sfx.splat(e.kind === 'fat' ? 0.7 : e.kind === 'zippy' ? 1.4 : 1);
    }
  };

  const bonkLadybug = (e) => {
    e.state = 'dizzy';
    e.stateT = 0;
    e.hurtLeave = true;
    s.counts.ladybug += 1;
    s.combo = 0;
    s.mult = 1;
    s.comboT = 0;
    const lost = Math.min(s.score, settings.ladybugPenalty);
    s.score -= lost;
    s.shake = 0.3;
    popup(e.x, e.y - FLY_TYPES.ladybug.r * unit, `-${settings.ladybugPenalty}`, '#dc2626', true);
    sfx.ladybug();
    onEvent?.('ladybug');
  };

  const onPointer = (ev) => {
    ev.preventDefault();
    const rect = canvas.getBoundingClientRect();
    hit(ev.clientX - rect.left, ev.clientY - rect.top);
  };
  canvas.addEventListener('pointerdown', onPointer);

  // ---- Bucle ----
  const update = (dt) => {
    s.t += dt;
    if (s.phase === 'ready') {
      s.readyT += dt;
      if (s.readyT >= READY_TIME) {
        s.phase = 'play';
        onEvent?.('go');
      }
      return;
    }
    if (s.phase !== 'play') return;

    s.elapsed += dt;
    s.timeLeft -= dt;
    s.shake = Math.max(0, s.shake - dt);
    if (s.comboT > 0) {
      s.comboT -= dt;
      if (s.comboT <= 0) { s.combo = 0; s.mult = 1; }
    }
    if (!s.hurried && s.timeLeft <= 10 && s.elapsed > 2) {
      s.hurried = true;
      onEvent?.('hurry');
    }
    const whole = Math.ceil(s.timeLeft);
    if (s.timeLeft <= 5 && whole !== s.lastTick && whole > 0) {
      s.lastTick = whole;
      sfx.tick();
    }

    spawning(dt);
    s.entities = s.entities.filter((e) => move(e, dt));

    if (s.timeLeft <= 0) {
      s.timeLeft = 0;
      s.phase = 'over';
      sfx.end();
      emitHud();
      onEnd?.({ score: s.score, counts: { ...s.counts } });
    }
  };

  const advanceEffects = (dt) => {
    s.effects.forEach((fx) => { fx.p += dt / fx.dur; });
    s.effects = s.effects.filter((fx) => fx.p < 1);
  };

  const emitHud = () => {
    const hud = { score: s.score, time: Math.max(0, Math.ceil(s.timeLeft)), combo: s.combo, mult: s.mult };
    const key = `${hud.score}|${hud.time}|${hud.combo}|${hud.mult}`;
    if (key !== s.lastHud) {
      s.lastHud = key;
      onHud?.(hud);
    }
  };

  const render = () => {
    const nowDark = isDark();
    if (nowDark !== dark) { dark = nowDark; paintBackground(); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bg, 0, 0, W, H);
    if (s.shake > 0) ctx.translate(Math.sin(s.t * 70) * 5 * (s.shake / 0.3), 0);

    // Manchas debajo de todo.
    s.effects.filter((fx) => fx.type === 'splat').forEach((fx) => {
      ctx.save();
      ctx.translate(fx.x, fx.y);
      drawSplat(ctx, fx.r, fx.p, fx.color, fx.seed);
      ctx.restore();
    });

    // Mariquitas debajo de las moscas.
    const ordered = [...s.entities].sort((a, b) => (a.kind === 'ladybug' ? 0 : 1) - (b.kind === 'ladybug' ? 0 : 1));
    ordered.forEach((e) => {
      const spec = FLY_TYPES[e.kind];
      const r = spec.r * unit;
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.kind === 'ladybug') {
        ctx.rotate(e.state === 'dizzy' ? e.stateT * 14 : e.a);
        drawLadybug(ctx, r, s.t + e.phase, { dark, dizzy: e.state === 'dizzy' || e.hurtLeave });
      } else {
        const face = Math.cos(e.a) >= 0 ? 1 : -1;
        const tilt = Math.max(-0.35, Math.min(0.35, Math.sin(e.a) * 0.4)) * face;
        const squash = e.bump > 0 ? 1 + Math.sin(e.bump * 40) * 0.12 : 1;
        ctx.scale(face * squash, 1 / squash);
        ctx.rotate(tilt);
        drawFly(ctx, e.kind, r, e.state === 'land' ? s.t * 0.15 : s.t + e.phase, { dark, hurt: e.hurt });
      }
      ctx.restore();
    });

    // Soplidos y puntos flotantes.
    s.effects.forEach((fx) => {
      if (fx.type === 'puff') {
        ctx.globalAlpha = 1 - fx.p;
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.95)';
        for (let i = 0; i < 4; i++) {
          const a = (i * TAU) / 4 + 0.4;
          drawSparkle(ctx, fx.x + Math.cos(a) * 14 * fx.p * unit, fx.y + Math.sin(a) * 14 * fx.p * unit, 4 * unit);
        }
        ctx.globalAlpha = 1;
      } else if (fx.type === 'popup') {
        ctx.globalAlpha = fx.p < 0.7 ? 1 : 1 - (fx.p - 0.7) / 0.3;
        ctx.font = `800 ${Math.round((fx.big ? 26 : 21) * unit)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4 * unit;
        ctx.strokeStyle = '#fff';
        const y = fx.y - fx.p * 34 * unit;
        ctx.strokeText(fx.text, fx.x, y);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.text, fx.x, y);
        ctx.globalAlpha = 1;
      }
    });

    // "¿Listos?" / "¡Ya!"
    if (s.phase === 'ready' || (s.phase === 'play' && s.elapsed < 0.6)) {
      const text = s.phase === 'ready' && s.readyT < READY_TIME - 0.6 ? tx.ready : tx.go;
      ctx.font = `900 ${Math.round(48 * unit)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 8 * unit;
      ctx.strokeStyle = dark ? '#141b3d' : '#fff';
      ctx.strokeText(text, W / 2, H * 0.45);
      ctx.fillStyle = '#f97316';
      ctx.fillText(text, W / 2, H * 0.45);
    }

    // Últimos segundos: el borde se tiñe de rojo suavemente.
    if (s.phase === 'play' && s.timeLeft <= 5) {
      const pulse = 0.25 + 0.2 * Math.sin(s.t * 8);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 10;
      ctx.strokeStyle = `rgba(239,68,68,${pulse})`;
      ctx.strokeRect(5, 5, W - 10, H - 10);
    }
  };

  const frame = (now) => {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    resize();
    update(dt);
    advanceEffects(dt);
    if (s.phase !== 'ready') emitHud();
    render();
    // Tras el final se sigue pintando un momento para que se vean las últimas manchas.
    raf = requestAnimationFrame(frame);
  };

  return {
    start() {
      resize();
      emitHud();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    /** Segundos jugados (la dificultad sube con ellos; la música los usa para acelerar). */
    getElapsed: () => s.elapsed,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onPointer);
    },
  };
}
