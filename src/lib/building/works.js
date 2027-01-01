/**
 * Construcción civil: de las medidas de la obra al material. Medidas de obra en metros; piezas, en centímetros.
 *
 * - Ladrillos: piezas por m² con su junta; el mortero es el hueco que dejan, más lo que entra en los taladros (`fill`).
 *   Contrastado con el Generador de Precios (0,611 t de mortero por m³ de muro de ladrillo perforado con junta de 2 cm).
 * - Saco de hormigón seco: 25 kg + 10-12 % de agua, a 2,1 kg/L (ficha de Tector hormigón seco H-25, Holcim).
 * - Enfoscado: capas de 10 mm como mucho (ficha de weberev HIDRO).
 * - Cemento cola: 3-4 kg/m² con llana de 6 mm y 5-6 con la de 10 (ficha de Tector Cola Plus, Holcim); la de 8 y la de 12 y
 *   el segundo encolado son estimaciones. Llana según la pieza: guía de Sika sobre la UNE 138002.
 * - Junta: fórmula de la ficha de webercolor: 1,4 × grueso × junta × (A + B) / (A × B), en mm.
 * - Escalera: CTE DB SUA 1, apartados 4.1 (uso restringido) y 4.2 (uso general); se busca 2 alturas + 1 huella = 63 cm.
 */
export const BRICKS = [
  { id: 'hollow', l: 24, h: 11.5, t: 7, fill: 0.1 },
  { id: 'large', l: 50, h: 20, t: 7, fill: 0.1 },
  { id: 'perforated', l: 24, h: 5, t: 11.5, fill: 0.1 },
  { id: 'foot', l: 11.5, h: 5, t: 24, fill: 0.1 },
  { id: 'block10', l: 39, h: 19, t: 9, fill: 0 },
  { id: 'block15', l: 39, h: 19, t: 14, fill: 0 },
  { id: 'block20', l: 39, h: 19, t: 19, fill: 0 },
];
export const brickById = (id) => BRICKS.find((b) => b.id === id);
const pos = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

/** `brick`: id o { l, h, t } en cm. `openings`: m² de puertas y ventanas. `waste`: tanto por uno. */
export const wall = ({ length, height, openings = 0, brick, joint = 1, waste = 0.05 }) => {
  const b = typeof brick === 'string' ? brickById(brick) : { fill: 0.1, ...brick };
  const gross = pos(length) * pos(height);
  const area = gross - pos(openings);
  if (!b || !(area > 0) || !(pos(b.l) && pos(b.h) && pos(b.t))) return null;
  const perM2 = 10000 / ((b.l + joint) * (b.h + joint));
  const gaps = 10 * b.t - (perM2 * b.l * b.h * b.t) / 1000; // litros de hueco por m²
  const mortarM2 = gaps * (1 + b.fill);
  return {
    area, perM2, mortarM2, thickness: b.t,
    bricks: Math.ceil(area * perM2 * (1 + waste) - 1e-9),
    mortar: area * mortarM2 * (1 + waste),
    courses: Math.ceil((height * 100) / (b.h + joint) - 1e-9),
  };
};

export const DRY_BAG_L = (25 * 1.11) / 2.1;
/** Losa o zanja (`length` × `width` × `depth` cm) o pozos redondos (`count`, `diameter` cm, `depth` cm). */
export const concrete = ({ shape, length, width, depth, count, diameter, base = 0, waste = 0.1 }) => {
  const round = shape === 'posts';
  const area = round ? pos(count) * Math.PI * (pos(diameter) / 200) ** 2 : pos(length) * pos(width);
  const net = area * pos(depth) * 10;
  if (!(net > 0)) return null;
  const litres = net * (1 + waste);
  return { area, net, litres, dryBags: Math.ceil(litres / DRY_BAG_L - 1e-9), baseM3: round ? 0 : area * (pos(base) / 100) * 1.2 };
};

export const COAT_MM = 10;
/** Enfoscado: `thick` en mm. */
export const render = ({ area, thick, waste = 0.1 }) => {
  if (!(pos(area) && pos(thick))) return null;
  return { litres: area * thick * (1 + waste), coats: Math.ceil(thick / COAT_MM - 1e-9) };
};

const TROWELS = [
  { max: 30, mm: 6, kg: 3.5 }, { max: 60, mm: 8, kg: 4.5 }, { max: 120, mm: 10, kg: 5.5 }, { max: Infinity, mm: 12, kg: 6.5 },
];
export const TILE_WASTE = { straight: 0.1, diagonal: 0.15 };
/** Baldosas: `a` × `b` en cm, `thick` y `joint` en mm. */
export const tiles = ({ area, a, b, thick = 9, joint = 3, pattern = 'straight' }) => {
  if (!(pos(area) && pos(a) && pos(b))) return null;
  const waste = TILE_WASTE[pattern];
  const side = Math.max(a, b);
  const trowel = TROWELS.find((t) => side <= t.max);
  const double = side >= 45;
  const buy = area * (1 + waste);
  return {
    buy, trowel: trowel.mm, double,
    pieces: Math.ceil((buy * 10000) / (a * b) - 1e-9),
    glue: area * (trowel.kg + (double ? 1.5 : 0)) * 1.1,
    grout: area * 1.4 * pos(thick) * pos(joint) * ((a * 10 + b * 10) / (a * 10 * b * 10)) * 1.1,
  };
};

/** Escalera recta: `rise` y `run` (opcional, lo que hay disponible en planta) en cm. */
export const stairs = ({ rise, run }) => {
  if (!pos(rise)) return null;
  const options = [];
  for (let n = Math.max(1, Math.floor(rise / 25)); n <= Math.ceil(rise / 10) + 1; n++) {
    const riser = rise / n;
    const tread = n > 1 && pos(run) ? run / (n - 1) : 63 - 2 * riser;
    const law = 2 * riser + tread;
    let fit = 'bad';
    if (riser <= 20 && tread >= 22) fit = 'private';
    if (riser >= 13 && riser <= 18.5 && tread >= 28 && law >= 54 && law <= 70) fit = 'general';
    options.push({ steps: n, riser, tread, law, run: (n - 1) * tread, fit });
  }
  const rank = { general: 0, private: 1, bad: 2 };
  return options.sort((x, y) => rank[x.fit] - rank[y.fit] || Math.abs(x.law - 63) - Math.abs(y.law - 63) || Math.abs(x.riser - 17.5) - Math.abs(y.riser - 17.5))[0];
};
