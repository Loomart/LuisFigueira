// Fondos de los niveles. Todo se dibuja por código (canvas 2D): sin archivos nuevos, sin licencias y compatible con la CSP.
//
// Estructura: cada BLOQUE de 10 niveles (1-10, 11-20, …) tiene su propio TEMA de paisaje (THEMES) y un ciclo de día:
// el primer nivel del bloque (justo después de un jefe) es un amanecer luminoso, va avanzando la tarde, atardece y
// llega la noche cerrada en el nivel del jefe (el 10º del bloque). `dayPhase(L)` da ese avance como un número 0 → 1.
//
// Capas por nivel: cielo (textura única por nivel, con sol/luna/estrellas) + dos capas de paralaje con scroll
// (`far`, `near`) que se dibujan una vez por tema en colores claros y se tiñen (`setTint`) según la hora.

export const LEVELS_PER_BLOCK = 10;

const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const toHex = ([r, g, b]) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
const css = (c) => `rgb(${hex(c).map(Math.round).join(',')})`;
const mix = (c1, c2, k) => { const a = hex(c1); const b = hex(c2); return toHex(a.map((v, i) => lerp(v, b[i], k))); };

/** Interpola una lista de [t, color] (t de 0 a 1). */
const ramp = (stops, t) => {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i += 1) {
    if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  }
  return stops[stops.length - 1][1];
};

// Cielo: parte alta y horizonte a lo largo del ciclo. 0 = amanecer, 1 = noche cerrada.
const SKY_TOP = [[0, 0x5aa9e6], [0.2, 0x3f9be0], [0.45, 0x4a8fd8], [0.7, 0x5a4a9a], [0.88, 0x241f52], [1, 0x070b23]];
const SKY_BOTTOM = [[0, 0xffd9a8], [0.2, 0xbfe8ff], [0.45, 0xf6e3b4], [0.7, 0xff9a6b], [0.88, 0x7a3f7a], [1, 0x1d2f5c]];
// Tinte multiplicativo de las capas y del suelo (blanco = sin cambio).
const TINT = [[0, 0xfff0d8], [0.2, 0xffffff], [0.45, 0xfff0d6], [0.7, 0xffb48a], [0.88, 0x6a5aa0], [1, 0x2c3a78]];

/** Avance del día (0 amanecer → 1 noche) para el nivel `L` (índice desde 0). */
export const dayPhase = (L) => (L % LEVELS_PER_BLOCK) / (LEVELS_PER_BLOCK - 1);
export const blockOf = (L) => Math.min(THEMES.length - 1, Math.floor(L / LEVELS_PER_BLOCK));

// ---------- dibujo de capas ----------
// Las capas se repiten en horizontal: cada forma se dibuja 3 veces (x - W, x, x + W) para que el empalme sea invisible.
const wrap = (ctx, W, fn) => [-W, 0, W].forEach((dx) => { ctx.save(); ctx.translate(dx, 0); fn(); ctx.restore(); });
const poly = (ctx, pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const W = 480;

const mountains = (ctx, h, body, cap, seed, peaks = 6, minH = 0.35, maxH = 0.9) => {
  const r = rng(seed);
  const step = W / peaks;
  const list = Array.from({ length: peaks }, (_, i) => ({ x: i * step + step / 2 + (r() - 0.5) * step * 0.3, ph: lerp(minH, maxH, r()) * h, hw: step * (0.7 + r() * 0.4) }));
  wrap(ctx, W, () => list.forEach(({ x, ph, hw }) => {
    poly(ctx, [[x - hw, h], [x, h - ph], [x + hw, h]], body);
    if (cap) poly(ctx, [[x - hw * 0.3, h - ph * 0.7], [x, h - ph], [x + hw * 0.3, h - ph * 0.7], [x + hw * 0.1, h - ph * 0.62], [x - hw * 0.08, h - ph * 0.72]], cap);
  }));
};

const pines = (ctx, h, body, snow, seed, count, minH, maxH) => {
  const r = rng(seed);
  const list = Array.from({ length: count }, (_, i) => ({ x: (i + r() * 0.8) * (W / count), ph: lerp(minH, maxH, r()) * h }));
  wrap(ctx, W, () => list.forEach(({ x, ph }) => {
    const w = ph * 0.42;
    ctx.fillStyle = body;
    for (let k = 0; k < 3; k += 1) {
      const top = h - ph + k * ph * 0.26;
      const bottom = h - ph * (0.62 - k * 0.26) + ph * 0.08;
      poly(ctx, [[x - w * (0.55 + k * 0.22), bottom], [x, top], [x + w * (0.55 + k * 0.22), bottom]], body);
      if (snow) poly(ctx, [[x - w * (0.2 + k * 0.08), top + ph * 0.1], [x, top], [x + w * (0.2 + k * 0.08), top + ph * 0.1]], snow);
    }
    ctx.fillRect(x - 2, h - ph * 0.2, 4, ph * 0.2);
  }));
};

const hills = (ctx, h, color, amp, seed, waves = 3) => {
  const r = rng(seed);
  const ph = Array.from({ length: waves }, () => r() * 6.28);
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= W; x += 6) {
    let y = h - amp * 0.6;
    ph.forEach((p, i) => { y -= Math.sin(((x / W) * (i + 1) * 6.28) + p) * (amp / (i + 1.5)) * 0.5; });
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, h); ctx.closePath(); ctx.fill();
};

const THEMES = [
  { // 1-10 Ártico clásico
    name: 'arctic', tint: 0x2a9d8f,
    far: (ctx, h) => mountains(ctx, h, '#9ec7d9', '#ffffff', 11),
    near: (ctx, h) => hills(ctx, h, '#e8fff4', 50, 3),
  },
  { // 11-20 Bosque nevado
    name: 'forest', tint: 0x2f7d5b,
    far: (ctx, h) => pines(ctx, h, '#7fb3a6', null, 21, 14, 0.4, 0.75),
    near: (ctx, h) => { hills(ctx, h, '#c9e6dc', 35, 5); pines(ctx, h, '#3f8a7a', '#ffffff', 22, 7, 0.55, 1); },
  },
  { // 21-30 Tundra con auroras
    name: 'tundra', tint: 0x6a7fd0, aurora: true,
    far: (ctx, h) => { hills(ctx, h, '#b9c9e8', 70, 31, 4); },
    near: (ctx, h) => { hills(ctx, h, '#dce7f7', 45, 32); wrap(ctx, W, () => [60, 190, 310, 420].forEach((x, i) => poly(ctx, [[x - 9, h], [x, h - 38 - i * 6], [x + 9, h]], '#f4f9ff'))); },
  },
  { // 31-40 Mar helado con icebergs
    name: 'sea', tint: 0x2aa6c8,
    far: (ctx, h) => { ctx.fillStyle = '#8fd0e6'; ctx.fillRect(0, h - 22, W, 22); wrap(ctx, W, () => [[70, 0.8], [230, 1], [390, 0.65]].forEach(([x, s]) => { poly(ctx, [[x - 60 * s, h - 20], [x - 28 * s, h - 80 * s], [x - 6 * s, h - 60 * s], [x + 20 * s, h - 95 * s], [x + 62 * s, h - 20]], '#dff6fb'); poly(ctx, [[x - 60 * s, h - 20], [x - 28 * s, h - 80 * s], [x - 14 * s, h - 20]], '#bfe9f5'); })); },
    near: (ctx, h) => { ctx.fillStyle = '#5ab4d6'; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= W; x += 4) ctx.lineTo(x, h - 38 + Math.sin((x / W) * 6.28 * 3) * 9); ctx.lineTo(W, h); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#a7e0f0'; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= W; x += 4) ctx.lineTo(x, h - 16 + Math.sin((x / W) * 6.28 * 5 + 1) * 6); ctx.lineTo(W, h); ctx.closePath(); ctx.fill(); },
  },
  { // 41-50 Cañón de hielo y roca
    name: 'canyon', tint: 0xd98a5a,
    far: (ctx, h) => wrap(ctx, W, () => [[40, 90, 0.7], [170, 130, 0.9], [300, 80, 0.6], [400, 110, 0.8]].forEach(([x, w, s]) => { ctx.fillStyle = '#c9805a'; ctx.fillRect(x - w / 2, h - h * s, w, h * s); ctx.fillStyle = '#f3ede2'; ctx.fillRect(x - w / 2, h - h * s, w, 8); ctx.fillStyle = '#b06c49'; ctx.fillRect(x - w / 2, h - h * s + 8, w * 0.22, h * s); })),
    near: (ctx, h) => { hills(ctx, h, '#a65f3f', 30, 41); wrap(ctx, W, () => [[80, 50], [250, 72], [380, 44]].forEach(([x, ph]) => { poly(ctx, [[x - 20, h], [x - 12, h - ph], [x + 12, h - ph + 6], [x + 22, h]], '#8e4f33'); poly(ctx, [[x - 13, h - ph], [x + 12, h - ph + 6], [x + 10, h - ph - 6], [x - 8, h - ph - 8]], '#f3ede2'); })); },
  },
  { // 51-60 Pueblo nevado
    name: 'village', tint: 0x5b6b95, lights: true,
    far: (ctx, h) => mountains(ctx, h, '#a9b6d6', '#ffffff', 51, 5, 0.4, 0.8),
    near: (ctx, h) => wrap(ctx, W, () => {
      [[30, 54, 40], [110, 44, 34], [200, 66, 46], [300, 48, 36], [390, 58, 42]].forEach(([x, w, hh]) => {
        ctx.fillStyle = '#5b6b95'; ctx.fillRect(x - w / 2, h - hh, w, hh);
        poly(ctx, [[x - w / 2 - 5, h - hh], [x, h - hh - w * 0.42], [x + w / 2 + 5, h - hh]], '#46547c');
        poly(ctx, [[x - w * 0.3, h - hh - w * 0.1], [x, h - hh - w * 0.42], [x + w * 0.3, h - hh - w * 0.1]], '#ffffff');
      });
    }),
    // Ventanas encendidas: capa aparte que solo se ve de noche.
    lightsDraw: (ctx, h) => wrap(ctx, W, () => {
      [[30, 54, 40], [110, 44, 34], [200, 66, 46], [300, 48, 36], [390, 58, 42]].forEach(([x, w, hh]) => {
        ctx.fillStyle = '#ffd45a';
        ctx.fillRect(x - w * 0.22, h - hh * 0.7, 7, 8);
        ctx.fillRect(x + w * 0.1, h - hh * 0.7, 7, 8);
      });
    }),
  },
  { // 61-70 Castillo de hielo (final)
    name: 'castle', tint: 0x6a5aa0,
    far: (ctx, h) => mountains(ctx, h, '#8a94c9', '#e9ecff', 61, 7, 0.5, 1),
    near: (ctx, h) => wrap(ctx, W, () => {
      [[70, 46, 120], [190, 60, 150], [330, 46, 110], [430, 34, 90]].forEach(([x, w, hh]) => {
        ctx.fillStyle = '#4c5688'; ctx.fillRect(x - w / 2, h - hh, w, hh);
        for (let k = 0; k < 4; k += 1) ctx.fillRect(x - w / 2 + k * (w / 4) + 1, h - hh - 9, w / 4 - 4, 9); // almenas
        poly(ctx, [[x - w * 0.3, h - hh - 9], [x, h - hh - w * 0.9], [x + w * 0.3, h - hh - 9]], '#38416f');
        ctx.fillStyle = '#d6294f'; ctx.fillRect(x, h - hh - w * 0.9 - 14, 2, 14); poly(ctx, [[x + 2, h - hh - w * 0.9 - 14], [x + 12, h - hh - w * 0.9 - 10], [x + 2, h - hh - w * 0.9 - 6]], '#d6294f');
      });
      hills(ctx, h, '#3a4377', 20, 62);
    }),
  },
];

// ---------- texturas ----------
const makeCanvas = (scene, key, w, h) => {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  return { t, ctx: t.getContext() };
};

const FAR_H = 210;
const NEAR_H = 150;

/** Texturas de las capas de un tema (una vez por tema y partida). */
const ensureLayers = (scene, b) => {
  const th = THEMES[b];
  if (!scene.textures.exists(`bgFar${b}`)) {
    let c = makeCanvas(scene, `bgFar${b}`, W, FAR_H); th.far(c.ctx, FAR_H); c.t.refresh();
    c = makeCanvas(scene, `bgNear${b}`, W, NEAR_H); th.near(c.ctx, NEAR_H); c.t.refresh();
    if (th.lightsDraw) { c = makeCanvas(scene, `bgLights${b}`, W, NEAR_H); th.lightsDraw(c.ctx, NEAR_H); c.t.refresh(); }
  }
};

/** Cielo del nivel: degradado según la hora + sol, luna, estrellas y (tundra) aurora. */
const drawSky = (ctx, w, h, th, t) => {
  const top = mix(ramp(SKY_TOP, t), th.tint, 0.14);
  const bottom = mix(ramp(SKY_BOTTOM, t), th.tint, 0.1);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, css(top)); g.addColorStop(1, css(bottom));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  // Estrellas (aparecen desde la tarde avanzada).
  const starA = clamp01((t - 0.6) / 0.35);
  if (starA > 0) {
    const r = rng(777);
    for (let i = 0; i < 70; i += 1) {
      const x = r() * w; const y = r() * h * 0.62; const s = 0.6 + r() * 1.4;
      ctx.fillStyle = `rgba(255,255,255,${starA * (0.35 + r() * 0.65)})`; ctx.beginPath(); ctx.arc(x, y, s, 0, 6.28); ctx.fill();
    }
  }
  // Aurora (solo en la tundra).
  if (th.aurora) {
    const a = clamp01((t - 0.5) / 0.5) * 0.55;
    if (a > 0) {
      [['#5affc0', 0.2], ['#7a8cff', 0.32]].forEach(([col, base], i) => {
        const grad = ctx.createLinearGradient(0, h * base - 50, 0, h * base + 60);
        grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(0.5, col); grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = a * (i ? 0.7 : 1); ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(0, h * base + 60);
        for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * base + Math.sin(x / 90 + i * 2) * 28 - 40);
        for (let x = w; x >= 0; x -= 8) ctx.lineTo(x, h * base + Math.sin(x / 90 + i * 2) * 28 + 60);
        ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      });
    }
  }
  // Sol: sale por la izquierda, cruza el cielo y se pone hacia el 80 % del ciclo.
  const sunT = clamp01(t / 0.8);
  const sunA = 1 - clamp01((t - 0.74) / 0.1);
  if (sunA > 0) {
    const sx = w * (0.1 + 0.8 * sunT);
    const sy = h * (0.6 - 0.46 * Math.sin(Math.PI * sunT));
    const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 90);
    glow.addColorStop(0, `rgba(255,236,170,${0.75 * sunA})`); glow.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, 90, 0, 6.28); ctx.fill();
    ctx.fillStyle = `rgba(255,244,200,${sunA})`; ctx.beginPath(); ctx.arc(sx, sy, 26, 0, 6.28); ctx.fill();
  }
  // Luna.
  const moonA = clamp01((t - 0.62) / 0.25);
  if (moonA > 0) {
    const mt = clamp01((t - 0.6) / 0.4);
    const mx = w * (0.82 - 0.5 * mt); const my = h * (0.3 - 0.08 * Math.sin(Math.PI * mt));
    const glow = ctx.createRadialGradient(mx, my, 6, mx, my, 70);
    glow.addColorStop(0, `rgba(210,225,255,${0.45 * moonA})`); glow.addColorStop(1, 'rgba(210,225,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(mx, my, 70, 0, 6.28); ctx.fill();
    ctx.fillStyle = `rgba(240,245,255,${moonA})`; ctx.beginPath(); ctx.arc(mx, my, 20, 0, 6.28); ctx.fill();
    ctx.fillStyle = `rgba(205,215,240,${moonA * 0.7})`; ctx.beginPath(); ctx.arc(mx - 6, my - 4, 4, 0, 6.28); ctx.arc(mx + 7, my + 6, 3, 0, 6.28); ctx.fill();
  }
};

/**
 * Crea el fondo del nivel `L` (índice desde 0) en la escena. Devuelve { layers, tint, ground } para el bucle:
 *  - `layers`: [{ ts: TileSprite, f: factor de paralaje }] → `ts.tilePositionX = scrollX * f`
 *  - `ground`: tinte (número) para las losetas del suelo según la hora.
 */
export const buildBackground = (scene, L, viewW, viewH) => {
  const b = blockOf(L);
  const th = THEMES[b];
  const t = dayPhase(L);
  ensureLayers(scene, b);

  const skyKey = `sky${L}`;
  const { t: tex, ctx } = makeCanvas(scene, skyKey, viewW, viewH);
  drawSky(ctx, viewW, viewH, th, t);
  tex.refresh();
  scene.events.once('shutdown', () => scene.textures.exists(skyKey) && scene.textures.remove(skyKey));
  scene.add.image(0, 0, skyKey).setOrigin(0).setScrollFactor(0).setDepth(-30);

  const tint = ramp(TINT, t);
  const layers = [];
  const add = (key, h, y, f, depth, alpha = 1) => {
    const ts = scene.add.tileSprite(0, y, viewW, h, key).setOrigin(0, 1).setScrollFactor(0).setDepth(depth).setAlpha(alpha);
    ts.setTint(tint);
    layers.push({ ts, f });
    return ts;
  };
  // El suelo empieza en y = 360: la capa cercana asienta justo debajo de esa línea y la lejana, algo más arriba.
  add(`bgFar${b}`, FAR_H, viewH - 100, 0.15, -25);
  add(`bgNear${b}`, NEAR_H, viewH - 68, 0.35, -20);
  if (th.lightsDraw) add(`bgLights${b}`, NEAR_H, viewH - 68, 0.35, -19, clamp01((t - 0.55) / 0.35)).clearTint();
  return { layers, ground: mix(0xffffff, tint, 0.8), night: t, name: th.name };
};
