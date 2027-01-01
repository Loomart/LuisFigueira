/**
 * Mini proyectos con skills de la página /ia, listos para copiar y agrupados por perfil:
 * el día a día y nueve oficios. El título de cada perfil es `ai.projects.profiles.<id>`.
 *
 * Textos en `ai.projects.items.<id>` de los cuatro idiomas: title, text, result (ejemplo de
 * resultado), skill (el SKILL.md entero) y los ficheros de datos (`key`). Los scripts son
 * ficheros de verdad en src/pages/AI/projects/ y se enseñan tal cual. Solo datos inventados.
 *
 * - skill: nombre de la carpeta y del comando (/nombre)
 * - files: lo que hay que crear además de SKILL.md. `script` va dentro de la carpeta de la
 *          skill; `key` es un fichero de datos de la carpeta del proyecto
 * - cron:  cuándo se lanza solo (minuto hora día mes día-de-la-semana), con su texto en
 *          `ai.projects.when.<id>`. Sin cron, la lanza la persona cuando la necesita
 * - args:  argumentos de ejemplo del comando
 * - needs: requisito previo (`ai.projects.needs.<id>`)
 */
import due from '../pages/AI/projects/due.py?raw';
import expenses from '../pages/AI/projects/expenses.py?raw';
import bake from '../pages/AI/projects/bake.py?raw';
import stock from '../pages/AI/projects/stock.py?raw';
import invoices from '../pages/AI/projects/invoices.py?raw';
import quote from '../pages/AI/projects/quote.py?raw';
import jenkins from '../pages/AI/projects/jenkins.py?raw';
import checkSite from '../pages/AI/projects/check-site.sh?raw';

export const aiProfiles = [
  {
    id: 'daily',
    icon: '🏡',
    projects: [
      { id: 'weeklyMenu', icon: '🥗', skill: 'weekly-menu', cron: '0 10 * * 6', output: 'menu.md', files: [{ path: 'data/house.md', key: 'house' }] },
      { id: 'dayPlan', icon: '☀️', skill: 'day-plan', cron: '30 7 * * 1-5', output: 'today.md', files: [{ path: 'data/tasks.md', key: 'tasks' }] },
      { id: 'dueDates', icon: '📅', skill: 'due-dates', cron: '0 8 * * 1', output: 'due.md', files: [{ path: 'scripts/due.py', script: due }, { path: 'data/dates.csv', key: 'dates' }] },
      { id: 'monthExpenses', icon: '💶', skill: 'month-expenses', cron: '0 9 1 * *', output: 'expenses.md', files: [{ path: 'scripts/expenses.py', script: expenses }, { path: 'data/categories.csv', key: 'categories' }, { path: 'data/expenses.csv', key: 'expenses' }] },
      { id: 'paperwork', icon: '✉️', skill: 'paperwork', cron: '0 19 * * *', output: 'letters.md', files: [] },
      { id: 'tidyFiles', icon: '🗂️', skill: 'tidy-files', cron: '0 18 * * 5', output: 'tidy-plan.md', files: [] },
      { id: 'newsDigest', icon: '📰', skill: 'news-digest', cron: '0 7 * * *', output: 'news.md', files: [{ path: 'data/sources.md', key: 'sources' }] },
    ],
  },
  {
    id: 'bakery',
    icon: '🥐',
    projects: [
      { id: 'bakePlan', icon: '🥖', skill: 'bake-plan', cron: '0 18 * * *', output: 'bake.md', files: [{ path: 'scripts/bake.py', script: bake }, { path: 'data/orders.csv', key: 'orders' }, { path: 'data/recipes.csv', key: 'recipes' }, { path: 'data/bakery.md', key: 'bakery' }] },
      { id: 'allergenCard', icon: '🏷️', skill: 'allergen-card', files: [{ path: 'data/allergens.md', key: 'allergens' }] },
    ],
  },
  {
    id: 'retail',
    icon: '🛍️',
    projects: [
      { id: 'lowStock', icon: '📦', skill: 'low-stock', cron: '0 9 * * 1', output: 'stock.md', files: [{ path: 'scripts/stock.py', script: stock }, { path: 'data/stock.csv', key: 'stock' }] },
      { id: 'productListing', icon: '📝', skill: 'product-listing', args: 'blue-mug', files: [{ path: 'data/style.md', key: 'style' }] },
    ],
  },
  {
    id: 'family',
    icon: '👨‍👩‍👧',
    projects: [
      { id: 'schoolBag', icon: '🎒', skill: 'school-bag', cron: '0 19 * * 0-4', output: 'tomorrow.md', files: [{ path: 'data/week.md', key: 'week' }] },
      { id: 'kidsPlans', icon: '🧩', skill: 'kids-plans', files: [{ path: 'data/kids.md', key: 'kids' }] },
    ],
  },
  {
    id: 'software',
    icon: '💻',
    projects: [
      { id: 'jenkinsJob', icon: '🏗️', skill: 'jenkins-job', args: 'team/web-tests BRANCH=main', needs: 'jenkins', files: [{ path: 'scripts/jenkins.py', script: jenkins }] },
      { id: 'createPr', icon: '🌿', skill: 'create-pr', args: 'develop', needs: 'gh', files: [] },
      { id: 'reviewPr', icon: '🔍', skill: 'review-pr', args: '42', cron: '0 9 * * 1-5', output: 'reviews.md', needs: 'gh', files: [] },
      { id: 'mergePr', icon: '🔀', skill: 'merge-pr', args: '42 release/2.0', needs: 'gh', files: [] },
      { id: 'siteWatch', icon: '🔎', skill: 'site-watch', cron: '0 * * * *', output: 'sites.md', files: [{ path: 'scripts/check-site.sh', script: checkSite }, { path: 'data/sites.txt', key: 'sites' }] },
    ],
  },
  {
    id: 'hospitality',
    icon: '🍽️',
    projects: [
      { id: 'dailySpecials', icon: '🍲', skill: 'daily-specials', cron: '0 8 * * *', output: 'specials.md', files: [{ path: 'data/fridge.csv', key: 'fridge' }] },
      { id: 'reviewReplies', icon: '💬', skill: 'review-replies', cron: '0 10 * * 1', output: 'replies.md', files: [{ path: 'data/reviews.md', key: 'reviews' }] },
    ],
  },
  {
    id: 'education',
    icon: '🎓',
    projects: [
      { id: 'lessonPlan', icon: '🍎', skill: 'lesson-plan', cron: '0 16 * * 5', output: 'lesson.md', files: [{ path: 'data/course.md', key: 'course' }] },
      { id: 'worksheet', icon: '✏️', skill: 'worksheet', args: 'fractions, 9', files: [] },
    ],
  },
  {
    id: 'admin',
    icon: '🗃️',
    projects: [
      { id: 'unpaidInvoices', icon: '🧾', skill: 'unpaid-invoices', cron: '0 9 * * 1', output: 'unpaid.md', files: [{ path: 'scripts/invoices.py', script: invoices }, { path: 'data/invoices.csv', key: 'invoices' }] },
      { id: 'meetingNotes', icon: '🗒️', skill: 'meeting-notes', args: 'notes/monday.md', files: [] },
    ],
  },
  {
    id: 'trades',
    icon: '🛠️',
    projects: [
      { id: 'jobQuote', icon: '🧮', skill: 'job-quote', files: [{ path: 'scripts/quote.py', script: quote }, { path: 'data/visit.md', key: 'visit' }, { path: 'data/prices.csv', key: 'prices' }, { path: 'data/job.csv', key: 'job' }] },
      { id: 'jobReport', icon: '🔧', skill: 'job-report', args: 'sink-repair', files: [] },
    ],
  },
  {
    id: 'beauty',
    icon: '💇',
    projects: [
      { id: 'appointmentReminders', icon: '⏰', skill: 'appointment-reminders', cron: '0 17 * * *', output: 'reminders.md', files: [{ path: 'data/appointments.csv', key: 'appointments' }, { path: 'data/hours.md', key: 'hours' }] },
      { id: 'weekPosts', icon: '📱', skill: 'week-posts', cron: '0 18 * * 0', output: 'posts.md', files: [{ path: 'data/business.md', key: 'business' }] },
    ],
  },
];
