/**
 * Temporada navideña: nieve y regalo del sorteo.
 * Fuera de estas fechas no se monta nada (ni canvas ni temporizadores).
 */
export const CHRISTMAS = {
  // Del 1 de diciembre al 6 de enero (Reyes), ambos incluidos. Meses 0-11.
  start: { month: 11, day: 1 },
  end: { month: 0, day: 6 },
  // Rutas donde no aparece el regalo (juegos de niños y panel privado). La nieve sí.
  giftHiddenOn: ['/games', '/panel-privado-8743'],
  // Primer regalo a los pocos segundos; después, una pausa al azar entre pasadas.
  giftFirstDelayMs: 7000,
  giftGapMs: [30000, 55000],
  giftGapAfterCatchMs: [120000, 180000],
  giftCrossMs: 15000,
  // Número de pistas del sorteo en las traducciones (christmas.raffle.clues).
  clueCount: 7,
  // Enlace del botón principal del cartel.
  ctaPath: '/contacto?tema=sorteo',
};

export function isChristmasSeason(date = new Date()) {
  const m = date.getMonth();
  const d = date.getDate();
  const { start, end } = CHRISTMAS;
  if (m === start.month) return d >= start.day;
  if (m === end.month) return d <= end.day;
  return false;
}

/** Pista del día: cambia cada día para que merezca la pena volver. */
export function clueOfTheDay(date = new Date()) {
  const dayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return dayNumber % CHRISTMAS.clueCount;
}
