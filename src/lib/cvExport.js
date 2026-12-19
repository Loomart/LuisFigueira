// Exportación del CV: CSV y JSON con estructura Europass. El PDF se genera
// con la impresión del navegador (ver @media print en Curriculum.css).

const OWNER = 'Luis Figueira';
const SITE = 'https://luisfigueira.pt';

const asArray = (v) => (Array.isArray(v) ? v : []);

/** Lee el CV del idioma actual a un objeto plano. */
export const readCv = (t) => ({
  title: t('cv.title'),
  profile: t('cv.profile'),
  experience: asArray(t('cv.items', { returnObjects: true })),
  education: asArray(t('cv.education', { returnObjects: true })),
  languages: asArray(t('cv.languages', { returnObjects: true })),
  skills: Object.entries(t('cv.skills', { returnObjects: true }) || {}).map(([key, items]) => ({
    key,
    label: t(`cv.skillsLabels.${key}`),
    items: asArray(items),
  })),
  location: t('contact.location'),
});

const splitPeriod = (period = '') => {
  const [from = '', to = ''] = String(period).split(/\s+-\s+/);
  const year = (s) => (/\d{4}/.test(s) ? s.match(/\d{4}/)[0] : '');
  return { from: year(from), to: year(to), current: Boolean(to) && !/\d{4}/.test(to) };
};

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;

/** CSV (UTF-8 con BOM para que Excel respete los acentos). Una fila por dato. */
export const buildCsv = (cv) => {
  const rows = [['section', 'title', 'organization', 'period', 'details']];
  rows.push(['profile', cv.title, '', '', cv.profile]);
  cv.experience.forEach((e) => rows.push([
    'experience', e.role, e.company, e.period,
    [e.description, ...asArray(e.highlights), asArray(e.technologies).length ? `[${e.technologies.join(', ')}]` : '']
      .filter(Boolean).join(' | '),
  ]));
  cv.education.forEach((e) => rows.push(['education', e.title, e.school, e.period, e.description || '']));
  cv.languages.forEach((l) => rows.push(['language', l.language, '', '', l.level]));
  cv.skills.forEach((g) => rows.push(['skills', g.label, '', '', g.items.join(', ')]));
  return `\uFEFF${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}\r\n`;
};

/**
 * JSON con la estructura de secciones de Europass (datos personales,
 * experiencia, formación, idiomas, competencias). No es un fichero
 * certificado por Europass: sirve como copia de los datos para reutilizarlos.
 */
export const buildEuropassJson = (cv, lang) => ({
  format: 'europass-style-cv',
  version: '1.0',
  locale: lang,
  generatedAt: new Date().toISOString().slice(0, 10),
  personalInformation: {
    fullName: OWNER,
    headline: cv.title,
    summary: cv.profile,
    address: cv.location,
    website: SITE,
  },
  workExperience: cv.experience.map((e) => ({
    position: e.role,
    employer: e.company,
    period: splitPeriod(e.period),
    activities: [e.description, ...asArray(e.highlights)].filter(Boolean),
    technologies: asArray(e.technologies),
  })),
  education: cv.education.map((e) => ({
    qualification: e.title,
    organisation: e.school,
    period: splitPeriod(e.period),
    description: e.description || '',
  })),
  languageSkills: cv.languages.map((l) => ({ language: l.language, level: l.level })),
  digitalSkills: cv.skills.map((g) => ({ category: g.label, skills: g.items })),
});

export const downloadFile = (filename, content, mime) => {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
