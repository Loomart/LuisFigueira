/**
 * Formatos en los que se compra la madera (centímetros) y reparto de las piezas: cuántas barras y tableros
 * hacen falta y cómo cortarlos. KERF es lo que se come la hoja de la sierra en cada corte.
 */
export const KERF = 0.3;
export const TIMBER = {
  post: { w: 9, t: 9, lengths: [240] },
  plank: { w: 14, t: 4.5, lengths: [240, 300] },
  batten: { w: 7, t: 4.5, lengths: [240, 300] },
  board: { w: 15, t: 2, lengths: [200] },
  picket: { w: 9.5, t: 2, lengths: [240] },
  beam: { w: 16, t: 6, lengths: [300, 400] },
};
export const SHEET = { w: 250, h: 125, t: 1.8 };

/** Reparte los cortes de una sección en barras (la pieza más larga primero, en la primera barra donde quepa). */
export const packBars = (pieces, lengths) => {
  const longest = Math.max(...pieces.map((p) => p.len));
  const bar = lengths.find((l) => l >= longest);
  if (!bar) return null;
  const bars = [];
  [...pieces].sort((a, b) => b.len - a.len).forEach((p) => {
    let to = bars.find((b) => b.used + (b.pieces.length ? KERF : 0) + p.len <= bar + 1e-6);
    if (!to) { to = { used: 0, pieces: [] }; bars.push(to); }
    to.used += (to.pieces.length ? KERF : 0) + p.len;
    to.pieces.push(p);
  });
  return { bar, bars };
};

/** Reparte rectángulos en tableros por filas (cortes rectos de lado a lado). */
export const packSheets = (pieces) => {
  const sheets = [];
  const list = pieces.map((p) => ({ ...p, w: Math.max(p.w, p.h), h: Math.min(p.w, p.h) })).sort((a, b) => b.h - a.h || b.w - a.w);
  list.forEach((p) => {
    for (const s of sheets) {
      const row = s.rows.find((r) => r.h >= p.h - 1e-6 && r.used + KERF + p.w <= SHEET.w);
      if (row) { s.pieces.push({ ...p, x: row.used + KERF, y: row.y }); row.used += KERF + p.w; return; }
      const y = s.used + KERF;
      if (y + p.h <= SHEET.h) { s.rows.push({ y, h: p.h, used: p.w }); s.used = y + p.h; s.pieces.push({ ...p, x: 0, y }); return; }
    }
    sheets.push({ used: p.h, rows: [{ y: 0, h: p.h, used: p.w }], pieces: [{ ...p, x: 0, y: 0 }] });
  });
  return sheets;
};
