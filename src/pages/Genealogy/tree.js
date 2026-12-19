/**
 * Groups a person's ancestors by generation (1 = parents, 2 = grandparents…),
 * following `padreId` / `madreId` from the person whose `clave` is `rootKey`.
 */
export const ancestorsByGeneration = (people, rootKey) => {
  const byId = new Map(people.map((p) => [p.id, p]));
  const root = people.find((p) => p.clave === rootKey);
  const generations = [];
  let current = root ? [root] : [];
  const seen = new Set(current.map((p) => p.id));

  while (current.length) {
    const next = [];
    for (const person of current) {
      for (const parentId of [person.padreId, person.madreId]) {
        const parent = byId.get(parentId);
        if (parent && !seen.has(parent.id)) {
          seen.add(parent.id);
          next.push(parent);
        }
      }
    }
    if (next.length) generations.push(next);
    current = next;
  }
  return generations;
};

export const fullName = (person) =>
  [person.nombre, person.apellidoNacimiento].filter(Boolean).join(' ');

/** WikiTree dates may lack the day or the month ("1835-00-00"): show only what is known. */
export const formatDate = (date, locale) => {
  if (!date) return '';
  const [year, month, day] = date.split('-').map(Number);
  if (!year) return '';
  if (!month) return String(year);
  const options = day ? { year: 'numeric', month: 'long', day: 'numeric' } : { year: 'numeric', month: 'long' };
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(Date.UTC(year, month - 1, day || 1));
};
