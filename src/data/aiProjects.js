/**
 * Mini proyectos con skills de la página /ia, listos para copiar y agrupados por perfil (el día
 * a día y catorce oficios o situaciones). El nombre de cada perfil es `ai.projects.profiles.<id>`.
 *
 * Las skills de cada perfil están en src/data/aiSkills/<id>.json, con sus textos en los cuatro
 * idiomas, y solo se descargan al abrir el perfil: son la excepción a la regla de poner los textos
 * en los ficheros de idioma, para que la web no pese más. Solo datos inventados.
 *
 * Cada skill:
 * - skill: nombre de la carpeta y del comando (/nombre), único en toda la página
 * - files: lo que hay que crear además de SKILL.md. `scripts/x` es un fichero de verdad de
 *          src/pages/AI/projects/ y va dentro de la carpeta de la skill; `data/x` es un fichero de
 *          datos de ejemplo, con su contenido en `data.x` de cada idioma
 * - front: líneas extra de la cabecera de SKILL.md
 * - cron:  cuándo se lanza sola (minuto hora día mes día-de-la-semana). Sin cron, la lanza la persona
 * - args:  argumentos de ejemplo del comando; si llevan palabras, van en cada idioma
 * - needs: requisito previo (`ai.projects.needs.<id>`)
 * - es, en, pt, fr: title, text, use (cuándo usarla; falta si solo la lanza la persona), steps,
 *          result (ejemplo de resultado) y data
 *
 * Comprobación: `npm run verify:ai-projects`.
 */
export const aiProfiles = [
  { id: 'daily', icon: '🏡' },
  { id: 'bakery', icon: '🥐' },
  { id: 'retail', icon: '🛍️' },
  { id: 'family', icon: '👨‍👩‍👧' },
  { id: 'software', icon: '💻' },
  { id: 'hospitality', icon: '🍽️' },
  { id: 'education', icon: '🎓' },
  { id: 'admin', icon: '🗃️' },
  { id: 'trades', icon: '🛠️' },
  { id: 'beauty', icon: '💇' },
  { id: 'tourism', icon: '🧳' },
  { id: 'content', icon: '🎬' },
  { id: 'students', icon: '📚' },
  { id: 'realestate', icon: '🔑' },
  { id: 'garden', icon: '🌻' },
];
