// Imágenes del puzzle: cargar, recortar/girar una foto y preparar el lienzo del tamaño del puzzle.
// Todo pasa en el navegador: la foto nunca sale del dispositivo.

export const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('image'));
  img.src = src;
});

/** Lado largo de la imagen del puzzle según las piezas (más piezas, más píxeles; nunca más de 2400). */
export const rasterLong = (cols, rows) => Math.min(2400, Math.max(900, Math.max(cols, rows) * 150));

/**
 * Lienzo de `cols`×`rows` casillas con la imagen encajada (cubriendo, centrada).
 * Devuelve { canvas, cw, ch } con el tamaño de casilla en píxeles.
 */
export const rasterize = (img, cols, rows, aspect) => {
  const long = rasterLong(cols, rows);
  const W = Math.round(aspect >= 1 ? long : long * aspect);
  const H = Math.round(aspect >= 1 ? long / aspect : long);
  const cw = W / cols; const ch = H / rows;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cw * cols); canvas.height = Math.round(ch * rows);
  const ctx = canvas.getContext('2d');
  const iw = img.naturalWidth || img.width; const ih = img.naturalHeight || img.height;
  const s = Math.max(canvas.width / iw, canvas.height / ih);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (canvas.width - iw * s) / 2, (canvas.height - ih * s) / 2, iw * s, ih * s);
  return { canvas, cw, ch };
};

/**
 * Recorte de una foto: `rotation` en cuartos de vuelta, `aspect` del marco (ancho / alto), `zoom` ≥ 1
 * y `cx`, `cy` el centro del marco en la foto ya girada (0..1). Devuelve un lienzo de lado largo ≤ 2400.
 */
export const cropPhoto = (img, { rotation, aspect, zoom, cx, cy }) => {
  const iw = img.naturalWidth || img.width; const ih = img.naturalHeight || img.height;
  const turned = rotation % 2 === 1;
  const rw = turned ? ih : iw; const rh = turned ? iw : ih;
  const frame = cropFrame(rw, rh, aspect, zoom);
  const sx = cx * rw - frame.w / 2; const sy = cy * rh - frame.h / 2;
  const out = Math.min(1, 2400 / Math.max(frame.w, frame.h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(frame.w * out)); canvas.height = Math.max(1, Math.round(frame.h * out));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(out, out);
  ctx.translate(-sx, -sy);
  // Pinta la foto girada dentro de un rectángulo rw×rh.
  ctx.translate(rw / 2, rh / 2);
  ctx.rotate((rotation * Math.PI) / 2);
  ctx.drawImage(img, -iw / 2, -ih / 2);
  return canvas;
};

/** Tamaño del marco de recorte (en píxeles de la foto girada) para una proporción y un zoom. */
export const cropFrame = (rw, rh, aspect, zoom) => {
  let w = rw; let h = rw / aspect;
  if (h > rh) { h = rh; w = rh * aspect; }
  return { w: w / zoom, h: h / zoom };
};

/** Mantiene el centro del recorte dentro de la foto. */
export const clampCenter = (rw, rh, aspect, zoom, cx, cy) => {
  const f = cropFrame(rw, rh, aspect, zoom);
  const hx = f.w / 2 / rw; const hy = f.h / 2 / rh;
  return [Math.min(1 - hx, Math.max(hx, cx)), Math.min(1 - hy, Math.max(hy, cy))];
};

export const toBlob = (canvas, type = 'image/jpeg', quality = 0.88) => new Promise((resolve) => {
  if (canvas.toBlob) canvas.toBlob((b) => resolve(b), type, quality);
  else resolve(null);
});

/** Miniatura (data: JPEG) para la lista de partidas guardadas. */
export const thumbnail = (canvas, width = 200) => {
  const s = width / canvas.width;
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.max(1, Math.round(canvas.height * s));
  c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
  try { return c.toDataURL('image/jpeg', 0.7); } catch { return ''; }
};
