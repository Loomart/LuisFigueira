// Formato de una página de cuento (lo usan Scene.jsx, el lector y scripts/stories/verify.mjs). Ver STORIES.md.
//   { bg: 'forest night', i: [[dibujo, x, y, escala, opciones], …], es, en, pt, fr }
// Opciones que son del motor (todo lo demás va al dibujo):

/** Acciones que cuentan como «misión» de la página. */
export const ACTIONS = ['drag', 'slide', 'blow', 'hide', 'swap', 'grow', 'spin', 'note'];

const ENGINE = new Set([
  ...ACTIONS, 'tos', 'gone', 'cs', 'co', 'cx', 'cy', 'stay', 'flip', 'r', 'o', 'when', 'until', 'fade', 'pop', 'still', 'float',
]);

export const actionOf = (opts = {}) => ACTIONS.find((a) => opts[a] !== undefined) || null;
export const artProps = (opts = {}) => Object.fromEntries(Object.entries(opts).filter(([k]) => !ENGINE.has(k)));
export const goalsOf = (page) => page.i.map((it, n) => (actionOf(it[4]) ? n : -1)).filter((n) => n >= 0);

/** Pistas de la página (`stories.hints.*`): los gestos que se pueden hacer en ella, sin repetir. */
export const hintsOf = (page) => {
  const found = new Set(page.i.map((it) => actionOf(it[4])).filter(Boolean));
  return found.size ? ACTIONS.filter((a) => found.has(a)) : ['tap'];
};
