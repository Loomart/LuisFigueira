// Formato de una página de cuento (lo usan Scene.jsx y scripts/stories/verify.mjs). Ver STORIES.md.
//   { bg: 'forest night', hint?: 'open', i: [[dibujo, x, y, escala, opciones], …], es, en, pt, fr }
// Opciones que son del motor (todo lo demás va al dibujo):

/** Acciones que cuentan como «misión» de la página, en el orden en que se elige la pista. */
export const ACTIONS = ['drag', 'slide', 'blow', 'hide', 'swap', 'grow', 'spin', 'note'];

const ENGINE = new Set([
  ...ACTIONS, 'tos', 'gone', 'cs', 'co', 'cx', 'cy', 'stay', 'flip', 'r', 'o', 'when', 'until', 'fade', 'pop', 'still', 'float',
]);

export const actionOf = (opts = {}) => ACTIONS.find((a) => opts[a] !== undefined) || null;
export const artProps = (opts = {}) => Object.fromEntries(Object.entries(opts).filter(([k]) => !ENGINE.has(k)));
export const goalsOf = (page) => page.i.map((it, n) => (actionOf(it[4]) ? n : -1)).filter((n) => n >= 0);

/** Clave de la pista (`stories.hints.*`): la de la página o la de su primera acción. */
export const hintOf = (page) => {
  if (page.hint) return page.hint;
  const goals = goalsOf(page);
  return goals.length ? actionOf(page.i[goals[0]][4]) : 'tap';
};
