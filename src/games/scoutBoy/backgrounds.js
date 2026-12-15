// Fondo western generado en canvas (sin assets): cielo con sol, mesas lejanas y cercanas, y cactus.
// Las texturas se dibujan a `RES` veces el tamaño lógico (para verse nítidas en el lienzo de doble resolución).
// Las capas se repiten en horizontal (tileSprite) con parallax; las formas no cruzan los bordes (x 0 y 800).
import { RES } from './levels';

export const BG_W = 800;
export const GROUND_Y = 360; // = GROUND_ROW * TILE
export const LAYERS = [['bgMesaFar', 0.08], ['bgMesaNear', 0.22], ['bgCacti', 0.45]]; // [textura, factor de parallax]

const mesa = (g, x, w, h, base, color, strata) => {
  g.fillStyle(color);
  g.fillPoints([
    { x, y: base }, { x: x + w * 0.08, y: base - h * 0.72 }, { x: x + w * 0.13, y: base - h },
    { x: x + w * 0.87, y: base - h }, { x: x + w * 0.92, y: base - h * 0.72 }, { x: x + w, y: base },
  ].map((p) => ({ x: p.x * RES, y: p.y * RES })), true);
  g.fillStyle(strata);
  [0.3, 0.55, 0.8].forEach((f) => g.fillRect((x + w * 0.06 * (1 + f)) * RES, (base - h * f * 0.95) * RES, w * (1 - 0.12 * (1 + f)) * RES, 3 * RES));
};

const cactus = (g, x, base, s, color, light) => {
  const rr = (rx, ry, rw, rh, r) => g.fillRoundedRect(rx * RES, ry * RES, rw * RES, rh * RES, r * RES);
  g.fillStyle(color);
  rr(x, base - 62 * s, 13 * s, 62 * s, 6 * s); // tronco
  rr(x - 17 * s, base - 44 * s, 18 * s, 8 * s, 4 * s); // brazo izquierdo
  rr(x - 17 * s, base - 60 * s, 8 * s, 24 * s, 4 * s);
  rr(x + 12 * s, base - 36 * s, 18 * s, 8 * s, 4 * s); // brazo derecho
  rr(x + 22 * s, base - 52 * s, 8 * s, 24 * s, 4 * s);
  g.fillStyle(light);
  g.fillRect((x + 8 * s) * RES, (base - 56 * s) * RES, 2 * s * RES, 50 * s * RES);
};

export const makeDesert = (scene, H) => {
  const g = scene.make.graphics({ add: false });
  const done = (key) => { g.generateTexture(key, BG_W * RES, H * RES); g.clear(); };
  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  const [t0, t1] = [0x58a6d8, 0xfbe0a8]; // cielo: de azul a crema anaranjado

  for (let i = 0; i < 60; i += 1) {
    const t = i / 59;
    const c = (lerp(t0 >> 16, t1 >> 16, t) << 16) | (lerp((t0 >> 8) & 255, (t1 >> 8) & 255, t) << 8) | lerp(t0 & 255, t1 & 255, t);
    g.fillStyle(c).fillRect(0, (H / 60) * i * RES, BG_W * RES, (H / 60 + 1) * RES);
  }
  [[70, 0.25], [50, 0.45], [34, 1]].forEach(([r, a]) => g.fillStyle(a === 1 ? 0xfffbe6 : 0xfff3c4, a).fillCircle(610 * RES, 100 * RES, r * RES));
  done('bgSky');

  // Mesas lejanas y cercanas; se rellena por debajo para no dejar huecos en los pozos.
  g.fillStyle(0xc98a68).fillRect(0, (GROUND_Y - 30) * RES, BG_W * RES, H * RES);
  [[30, 170, 110], [250, 120, 80], [420, 210, 130], [680, 100, 70]].forEach(([x, w, h]) => mesa(g, x, w, h, GROUND_Y - 30, 0xc98a68, 0xb77a5a));
  done('bgMesaFar');
  g.fillStyle(0xa8512f).fillRect(0, (GROUND_Y - 6) * RES, BG_W * RES, H * RES);
  [[90, 140, 90], [330, 190, 120], [600, 130, 75]].forEach(([x, w, h]) => mesa(g, x, w, h, GROUND_Y - 6, 0xa8512f, 0x8f4326));
  done('bgMesaNear');

  [[60, 1], [250, 0.8], [430, 1.1], [610, 0.9], [740, 0.75]].forEach(([x, s]) => cactus(g, x, GROUND_Y + 4, s, 0x3f7a3a, 0x5fa053));
  done('bgCacti');
  g.destroy();
};

/** Añade las capas (cielo fijo + capas con parallax). Devuelve las capas para `scrollLayers`. */
export const addBackground = (scene, H) => {
  scene.add.image(0, 0, 'bgSky').setOrigin(0).setScale(1 / RES).setScrollFactor(0).setDepth(-30);
  return LAYERS.map(([key, f], i) => [
    scene.add.tileSprite(0, 0, BG_W, H, key).setOrigin(0).setTileScale(1 / RES).setScrollFactor(0).setDepth(-29 + i), f,
  ]);
};

// tilePositionX va en píxeles de textura (RES por unidad lógica).
export const scrollLayers = (layers, scrollX) => layers.forEach(([ts, f]) => { ts.tilePositionX = scrollX * f * RES; });
