/**
 * Temporada navideña: nieve y regalo del sorteo.
 * Fuera de estas fechas no se monta nada (ni canvas ni temporizadores).
 */
export const CHRISTMAS = {
  // Del 1 de diciembre al 6 de enero (Reyes), ambos incluidos. Meses 0-11.
  start: { month: 11, day: 1 },
  end: { month: 0, day: 6 },
  // Rutas donde no aparece el regalo (juegos de niños y panel privado). La nieve sí.
  giftHiddenOn: ['/games', '/cuentos', '/panel-privado-8743'],
  // Primer regalo a los pocos segundos; después, una pausa al azar entre pasadas.
  giftFirstDelayMs: 7000,
  giftGapMs: [30000, 55000],
  giftGapAfterCatchMs: [120000, 180000],
  giftCrossMs: 15000,
  // Regalo de despedida (máscara al intentar salir): no antes de tantos ms en la web.
  exitGiftMinMs: 5000,
  // Sorteo del Niño: la temporada acaba ese día. Mes 0-11. Las 3 últimas cifras del boleto
  // deben coincidir con las del primer premio (supabase/raffle.sql lo decide en el servidor).
  drawDay: { month: 0, day: 6 },
  // Adivinanza: una pista por día desde el 19 de dic hasta el 6 de ene (19 pistas en las
  // traducciones, christmas.raffle.clues, cada una más reveladora). La respuesta NO está en el código.
  clueStart: { month: 11, day: 19 },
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

/** ¿Es el día del Sorteo del Niño (6 de enero)? */
export function isDrawDay(date = new Date()) {
  return date.getMonth() === CHRISTMAS.drawDay.month && date.getDate() === CHRISTMAS.drawDay.day;
}

/** Número de pista de hoy (0 = la primera, el 19 de diciembre). */
export function clueDayIndex(date = new Date()) {
  const year = date.getMonth() === 0 ? date.getFullYear() - 1 : date.getFullYear();
  const start = Date.UTC(year, CHRISTMAS.clueStart.month, CHRISTMAS.clueStart.day);
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(0, Math.floor((today - start) / 86400000));
}
