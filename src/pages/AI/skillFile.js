/** Funciones puras de los mini proyectos: el SKILL.md de una skill y el significado de su cron. */

/** El SKILL.md entero en un idioma (`texts` es `item.es`, `item.en`…). */
export const skillMd = (item, texts) => [
  '---',
  `name: ${item.skill}`,
  // Entre comillas (JSON es YAML válido) para que los dos puntos del texto no rompan la cabecera.
  `description: ${JSON.stringify([texts.text, texts.use].filter(Boolean).join(' '))}`,
  ...(item.front ?? []),
  '---',
  '',
  `# ${texts.title}`,
  '',
  ...texts.steps.map((step, i) => `${i + 1}. ${step}`),
].join('\n');

/** Clave de `ai.projects.when` y sus datos. Los días de la semana van de 0 (domingo) a 6. */
export const parseCron = (cron) => {
  const [minute, hour, date, , weekday] = cron.split(' ');
  if (hour === '*') return { key: 'hourly' };
  const time = `${hour}:${minute.padStart(2, '0')}`;
  if (date !== '*') return { key: 'monthly', time, date };
  if (weekday === '*') return { key: 'daily', time };
  const [from, to] = weekday.split('-').map(Number);
  return to === undefined ? { key: 'weekly', time, day: from } : { key: 'range', time, from, to };
};

/** Nombre del día de la semana (0 = domingo) en el idioma dado. */
export const weekdayName = (day, lang) => new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' })
  .format(new Date(Date.UTC(2023, 0, 1 + day))); // el 1 de enero de 2023 fue domingo
