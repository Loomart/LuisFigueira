/**
 * Mini proyectos con skills de la página /ia: tareas del día a día, listas para copiar.
 *
 * Textos en `ai.projects.items.<id>` de los cuatro idiomas: title, text, result (ejemplo de
 * resultado), skill (el SKILL.md entero) y los ficheros de datos (`key`). Los scripts son
 * ficheros de verdad en src/pages/AI/projects/ y se enseñan tal cual. Solo datos inventados.
 *
 * - skill: nombre de la carpeta y del comando (/nombre)
 * - files: lo que hay que crear además de SKILL.md. `script` va dentro de la carpeta de la
 *          skill; `key` es un fichero de datos de la carpeta del proyecto
 * - cron:  cuándo se lanza solo (minuto hora día mes día-de-la-semana)
 */
import due from '../pages/AI/projects/due.py?raw';
import expenses from '../pages/AI/projects/expenses.py?raw';
import checkSite from '../pages/AI/projects/check-site.sh?raw';

export const aiProjects = [
  { id: 'weeklyMenu', icon: '🥗', skill: 'weekly-menu', cron: '0 10 * * 6', output: 'menu.md', files: [{ path: 'data/house.md', key: 'house' }] },
  { id: 'dayPlan', icon: '☀️', skill: 'day-plan', cron: '30 7 * * 1-5', output: 'today.md', files: [{ path: 'data/tasks.md', key: 'tasks' }] },
  { id: 'dueDates', icon: '📅', skill: 'due-dates', cron: '0 8 * * 1', output: 'due.md', files: [{ path: 'scripts/due.py', script: due }, { path: 'data/dates.csv', key: 'dates' }] },
  { id: 'monthExpenses', icon: '💶', skill: 'month-expenses', cron: '0 9 1 * *', output: 'expenses.md', files: [{ path: 'scripts/expenses.py', script: expenses }, { path: 'data/categories.csv', key: 'categories' }, { path: 'data/expenses.csv', key: 'expenses' }] },
  { id: 'paperwork', icon: '✉️', skill: 'paperwork', cron: '0 19 * * *', output: 'letters.md', files: [] },
  { id: 'tidyFiles', icon: '🗂️', skill: 'tidy-files', cron: '0 18 * * 5', output: 'tidy-plan.md', files: [] },
  { id: 'newsDigest', icon: '📰', skill: 'news-digest', cron: '0 7 * * *', output: 'news.md', files: [{ path: 'data/sources.md', key: 'sources' }] },
  { id: 'siteWatch', icon: '🔎', skill: 'site-watch', cron: '0 * * * *', output: 'sites.md', files: [{ path: 'scripts/check-site.sh', script: checkSite }, { path: 'data/sites.txt', key: 'sites' }] },
];
