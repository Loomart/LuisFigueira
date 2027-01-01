/**
 * Clima tipo de seis zonas. Los datos mensuales son los valores climatológicos normales de AEMET
 * de una estación representativa (1981-2010; Teruel 1986-2010): T media, TM máximas, Tm mínimas (°C),
 * R lluvia (mm) y DH días de helada. `sdMin`/`sdMax` son la desviación típica diaria: la de las mínimas
 * reproduce los días de helada medidos (lo comprueba scripts/agriculture/verify.mjs).
 *
 * `warm`, `cool` y `bloom` mueven (en días) las fechas de los cultivos de verano, de los de otoño y la
 * floración respecto al litoral mediterráneo; `winter` son los días que el frío alarga el cereal y el ajo. `waterPrice` (€/m³) es orientativo y se puede cambiar.
 */
export const ZONES = [
  {
    id: 'mediterranean', station: 'València', lat: 39.48, sdMin: 3, sdMax: 3, warm: 0, cool: 0, bloom: 0, waterPrice: 0.22,
    T: [11.8, 12.5, 14.4, 16.2, 19, 22.9, 25.6, 26.1, 23.5, 19.7, 15.3, 12.6],
    TM: [16.4, 17.1, 19.3, 20.8, 23.4, 27.1, 29.7, 30.2, 27.9, 24.3, 19.8, 17],
    Tm: [7.1, 7.8, 9.6, 11.5, 14.6, 18.6, 21.5, 21.9, 19.1, 15.2, 10.8, 8.1],
    R: [37, 36, 33, 38, 39, 22, 8, 20, 70, 77, 47, 48],
    DH: [0.3, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'south', station: 'Sevilla', lat: 37.42, sdMin: 3.5, sdMax: 4, warm: -22, cool: 0, bloom: -5, waterPrice: 0.12,
    T: [10.9, 12.5, 15.6, 17.3, 20.7, 25.1, 28.2, 27.9, 25, 20.2, 15.1, 11.9],
    TM: [16, 18.1, 21.9, 23.4, 27.2, 32.2, 36, 35.5, 31.7, 26, 20.2, 16.6],
    Tm: [5.7, 7, 9.2, 11.1, 14.2, 18, 20.3, 20.4, 18.2, 14.4, 10, 7.3],
    R: [66, 50, 36, 54, 30, 10, 2, 5, 27, 68, 91, 99],
    DH: [1.8, 0.7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5],
  },
  {
    id: 'plateau', station: 'Valladolid', lat: 41.64, sdMin: 3.5, sdMax: 4.5, warm: 42, cool: -20, winter: 45, bloom: 22, waterPrice: 0.1,
    T: [4.2, 5.9, 9, 10.7, 14.5, 19.3, 22.3, 22.1, 18.5, 13.2, 7.9, 5],
    TM: [8.2, 11.2, 15.2, 16.9, 21, 27, 30.7, 30.1, 25.6, 18.9, 12.4, 8.6],
    Tm: [0.2, 0.7, 2.8, 4.6, 7.9, 11.6, 14, 14.1, 11.3, 7.6, 3.5, 1.3],
    R: [40, 27, 22, 46, 49, 29, 13, 16, 31, 55, 52, 53],
    DH: [15.9, 12.8, 6.7, 2.3, 0.3, 0, 0, 0, 0, 0.5, 5.8, 12.4],
  },
  {
    id: 'mountain', station: 'Teruel', lat: 40.35, sdMin: 4, sdMax: 4.5, warm: 50, cool: -30, winter: 65, bloom: 30, waterPrice: 0.1,
    T: [3.7, 5.3, 8.2, 9.9, 14.3, 18.7, 22.2, 22, 17.6, 12.7, 7.2, 4.2],
    TM: [9.7, 12.1, 15.7, 17, 21.8, 27, 31.3, 30.7, 25.3, 19.3, 13.4, 9.9],
    Tm: [-2.3, -1.6, 0.8, 2.8, 6.8, 10.5, 13, 13.2, 9.9, 6, 0.9, -1.4],
    R: [19, 15, 21, 39, 57, 46, 26, 34, 36, 47, 22, 19],
    DH: [21.9, 19.4, 13.2, 6.6, 0.5, 0, 0, 0, 0, 1.4, 13.2, 19.4],
  },
  {
    id: 'atlantic', station: 'A Coruña', lat: 43.37, sdMin: 3, sdMax: 3.5, warm: 30, cool: -10, winter: 15, bloom: 15, waterPrice: 0.1,
    T: [10.8, 11.1, 12.4, 13, 15, 17.4, 19, 19.6, 18.6, 16.1, 13.3, 11.5],
    TM: [13.5, 14.1, 15.5, 16.2, 18.1, 20.6, 22.1, 22.8, 22, 19.1, 16, 14.1],
    Tm: [8.1, 8, 9.2, 9.9, 12, 14.3, 15.9, 16.4, 15.2, 13, 10.5, 8.9],
    R: [112, 88, 75, 88, 74, 44, 34, 35, 64, 130, 138, 131],
    DH: [0.1, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'subtropical', station: 'Málaga', lat: 36.67, sdMin: 2.8, sdMax: 3.5, warm: -25, cool: 0, bloom: -8, waterPrice: 0.25,
    T: [12.1, 12.9, 14.7, 16.3, 19.3, 23, 25.5, 26, 23.5, 19.5, 15.7, 13.2],
    TM: [16.8, 17.7, 19.6, 21.4, 24.3, 28.1, 30.5, 30.8, 28.2, 24.1, 20.1, 17.5],
    Tm: [7.4, 8.2, 9.8, 11.1, 14.2, 18, 20.5, 21.1, 18.8, 15, 11.3, 8.9],
    R: [69, 60, 52, 44, 20, 6, 0, 6, 20, 57, 100, 100],
    DH: [0.1, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
];

export const zoneById = (id) => ZONES.find((z) => z.id === id) || ZONES[0];

export const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const STARTS = MONTH_DAYS.map((_, i) => MONTH_DAYS.slice(0, i).reduce((a, b) => a + b, 0));

/** Día del año 1-365 (acepta negativos y mayores de 365). */
export const wrapDay = (d) => ((((Math.round(d) - 1) % 365) + 365) % 365) + 1;
/** Mes 0-11 de un día del año. */
export const monthOf = (d) => {
  const day = wrapDay(d);
  let m = 11;
  while (STARTS[m] >= day) m -= 1;
  return m;
};

/** Valor diario a partir de medias mensuales (interpolación lineal entre mitades de mes). */
export const daily = (months, d) => {
  const day = wrapDay(d);
  const m = monthOf(day);
  const mid = (i) => STARTS[i] + MONTH_DAYS[i] / 2;
  const before = day < mid(m);
  const a = before ? (m + 11) % 12 : m;
  const b = (a + 1) % 12;
  const from = mid(a) - (before && m === 0 ? 365 : 0);
  const to = mid(b) + (!before && m === 11 ? 365 : 0);
  return months[a] + ((months[b] - months[a]) * (day - from)) / (to - from);
};

/** Evapotranspiración de referencia (mm/día) por Hargreaves, con la radiación de FAO-56. */
export const et0 = (zone, d) => {
  const j = wrapDay(d);
  const phi = (zone.lat * Math.PI) / 180;
  const dr = 1 + 0.033 * Math.cos((2 * Math.PI * j) / 365);
  const delta = 0.409 * Math.sin((2 * Math.PI * j) / 365 - 1.39);
  const ws = Math.acos(-Math.tan(phi) * Math.tan(delta));
  const ra = ((24 * 60) / Math.PI) * 0.082 * dr
    * (ws * Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.sin(ws));
  const range = Math.max(0, daily(zone.TM, j) - daily(zone.Tm, j));
  return 0.0023 * 0.408 * ra * (daily(zone.T, j) + 17.8) * Math.sqrt(range);
};

/** Lluvia que aprovecha el cultivo en un mes (mm), fórmula de la FAO. */
export const effectiveRain = (mm) => Math.max(0, mm > 75 ? 0.8 * mm - 25 : 0.6 * mm - 10);

/** Probabilidad acumulada de la normal estándar. */
export const normalCdf = (z) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
};
