/**
 * Dibujo de los vehículos (vista desde arriba, mirando a la derecha) con Phaser.Graphics.
 * Los verticales son el mismo dibujo girado 90° (miran hacia abajo).
 * Sin imágenes: todo son formas simples y una cara simpática en el capó.
 */

export const HERO_COLOR = 0xe63946;

// Colores alegres para el resto de vehículos (nunca rojo, que es el del protagonista).
export const PALETTE = [
  0x3b82f6, // azul
  0x22c55e, // verde
  0xfacc15, // amarillo
  0xf97316, // naranja
  0xa855f7, // morado
  0xf472b6, // rosa
  0x14b8a6, // turquesa
  0x38bdf8, // celeste
  0x84cc16, // lima
  0x92400e, // marrón
  0x94a3b8, // gris
  0x6ee7b7, // menta
  0xc4b5fd, // lavanda
  0xeab308, // dorado
  0x1e40af, // azul marino
  0xfb7185, // coral
];

const shade = (color, f) => {
  const ch = (s) => Math.max(0, Math.min(255, Math.round(((color >> s) & 0xff) * f)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

const eyes = (g, x, y, size, look = 0) => {
  const gap = size * 0.95;
  [-gap / 2, gap / 2].forEach((dy) => {
    g.fillStyle(0xffffff, 1).fillCircle(x, y + dy, size * 0.42);
    g.fillStyle(0x1f2937, 1).fillCircle(x + size * 0.14 + look, y + dy, size * 0.22);
    g.fillStyle(0xffffff, 1).fillCircle(x + size * 0.2 + look, y + dy - size * 0.08, size * 0.07);
  });
};

/**
 * Dibuja el vehículo centrado en (0, 0) dentro de `g`.
 * w, h: tamaño total (largo × ancho) en píxeles; truck: camión de 3 casillas; hero: coche rojo.
 */
export function drawVehicle(g, { w, h, color, truck = false, hero = false }) {
  const x0 = -w / 2;
  const y0 = -h / 2;
  const r = h * 0.28;
  const dark = shade(color, 0.72);
  const light = shade(color, 1.18);

  // Sombra y ruedas (asoman por los lados).
  g.fillStyle(0x000000, 0.28).fillRoundedRect(x0 + 4, y0 + 7, w, h, r);
  g.fillStyle(0x1f2937, 1);
  const wheelW = h * 0.36;
  const wheelH = h * 0.14;
  const wheelXs = truck ? [x0 + w * 0.1, x0 + w * 0.42, x0 + w * 0.78] : [x0 + w * 0.14, x0 + w * 0.68];
  wheelXs.forEach((wx) => {
    g.fillRoundedRect(wx, y0 - wheelH * 0.45, wheelW, wheelH, wheelH / 2);
    g.fillRoundedRect(wx, y0 + h - wheelH * 0.55, wheelW, wheelH, wheelH / 2);
  });

  if (truck) {
    // Caja de carga (detrás) + cabina (delante).
    const cabW = w * 0.32;
    const boxW = w - cabW - 6;
    g.fillStyle(dark, 1).fillRoundedRect(x0, y0, boxW, h, r * 0.6);
    g.fillStyle(color, 1).fillRoundedRect(x0 + 4, y0 + 4, boxW - 8, h - 8, r * 0.5);
    g.lineStyle(3, dark, 0.7);
    for (let k = 1; k < 5; k += 1) {
      const lx = x0 + 4 + ((boxW - 8) * k) / 5;
      g.lineBetween(lx, y0 + 10, lx, y0 + h - 10);
    }
    const cx = x0 + boxW + 6;
    g.fillStyle(dark, 1).fillRoundedRect(cx, y0 + 2, cabW, h - 4, r);
    g.fillStyle(color, 1).fillRoundedRect(cx + 3, y0 + 5, cabW - 6, h - 10, r * 0.9);
    g.fillStyle(0xcfe8ff, 1).fillRoundedRect(cx + cabW * 0.12, y0 + h * 0.18, cabW * 0.22, h * 0.64, 6);
    eyes(g, cx + cabW * 0.66, 0, h * 0.24);
    g.fillStyle(0xfff3a3, 1).fillCircle(x0 + w - 3, y0 + h * 0.2, h * 0.07).fillCircle(x0 + w - 3, y0 + h * 0.8, h * 0.07);
    return;
  }

  // Coche: carrocería, techo, lunas, faros y cara en el capó.
  g.fillStyle(dark, 1).fillRoundedRect(x0, y0, w, h, r);
  g.fillStyle(color, 1).fillRoundedRect(x0 + 3, y0 + 3, w - 6, h - 8, r * 0.9);
  const roofX = x0 + w * 0.2;
  const roofW = w * 0.38;
  g.fillStyle(0xcfe8ff, 1).fillRoundedRect(roofX - w * 0.04, y0 + h * 0.16, roofW + w * 0.12, h * 0.68, 10);
  g.fillStyle(light, 1).fillRoundedRect(roofX + w * 0.03, y0 + h * 0.2, roofW - w * 0.03, h * 0.6, 10);
  g.fillStyle(0xfff3a3, 1).fillCircle(x0 + w - 5, y0 + h * 0.22, h * 0.07).fillCircle(x0 + w - 5, y0 + h * 0.78, h * 0.07);
  g.fillStyle(0xffd7a8, 1).fillCircle(x0 + 5, y0 + h * 0.22, h * 0.05).fillCircle(x0 + 5, y0 + h * 0.78, h * 0.05);
  eyes(g, x0 + w * 0.8, 0, h * 0.26);
  if (hero) {
    // Estrella en el techo: el protagonista.
    const sx = roofX + roofW / 2 + w * 0.01;
    const pts = [];
    for (let k = 0; k < 10; k += 1) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? h * 0.09 : h * 0.2;
      pts.push({ x: sx + Math.cos(a) * rr, y: Math.sin(a) * rr });
    }
    g.fillStyle(0xfff3a3, 1).fillPoints(pts, true);
  }
}
