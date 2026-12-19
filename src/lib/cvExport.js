// Exportación del CV: CSV y XML de importación de Europass. El PDF se genera
// con la impresión del navegador (ver @media print en Curriculum.css).

const OWNER = { first: 'Luis', last: 'Figueira' };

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

const tag = (name, value) => `<${name}>${esc(value)}</${name}>`;

/** XML genérico y legible del CV (no depende de ningún esquema externo). */
export const buildXml = (cv, lang) => `<?xml version="1.0" encoding="UTF-8"?>
<cv lang="${esc(lang)}">
  ${tag('title', cv.title)}
  ${tag('profile', cv.profile)}
  <experience>
${cv.experience.map((e) => `    <job>${tag('role', e.role)}${tag('company', e.company)}${tag('period', e.period)}${tag('description', e.description)}<highlights>${asArray(e.highlights).map((h) => tag('item', h)).join('')}</highlights><technologies>${asArray(e.technologies).map((x) => tag('item', x)).join('')}</technologies></job>`).join('\n')}
  </experience>
  <education>
${cv.education.map((e) => `    <study>${tag('title', e.title)}${tag('school', e.school)}${tag('period', e.period)}${tag('description', e.description)}</study>`).join('\n')}
  </education>
  <languages>
${cv.languages.map((l) => `    <language level="${esc(l.level)}">${esc(l.language)}</language>`).join('\n')}
  </languages>
  <skills>
${cv.skills.map((g) => `    <group name="${esc(g.label)}">${g.items.map((x) => tag('item', x)).join('')}</group>`).join('\n')}
  </skills>
</cv>
`;

const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Europass guarda saltos de línea como <br /> escapado dentro del texto.
const br = (lines) => lines.filter(Boolean).map(esc).join('&lt;br /&gt;');

const periodXml = (period) => {
  const { from, to, current } = splitPeriod(period);
  return `<Period>${from ? `<From year="${from}"/>` : ''}${to ? `<To year="${to}"/>` : ''}<Current>${current || !to}</Current></Period>`;
};

/**
 * XML de importación de Europass (esquema SkillsPassport v3.3, el que acepta
 * el botón «Importar» de Europass). Estructura tomada de los ejemplos
 * oficiales de github.com/europass. Un nivel de idioma único se repite en las
 * cinco destrezas del MCER.
 */
export const buildEuropassXml = (cv, lang) => {
  const now = new Date().toISOString();
  const native = cv.languages.filter((l) => l.native);
  const foreign = cv.languages.filter((l) => !l.native);
  const langDesc = (l) => `<Description><Code>${esc(l.code)}</Code><Label>${esc(l.language)}</Label></Description>`;
  const work = cv.experience.map((e) => `<WorkExperience>${periodXml(e.period)}<Position><Label>${esc(e.role)}</Label></Position><Activities>${br([e.description, ...asArray(e.highlights)])}</Activities><Employer><Name>${esc(e.company)}</Name></Employer></WorkExperience>`).join('');
  const edu = cv.education.map((e) => `<Education>${periodXml(e.period)}<Title>${esc(e.title)}</Title>${e.description ? `<Activities>${esc(e.description)}</Activities>` : ''}<Organisation><Name>${esc(e.school)}</Name></Organisation></Education>`).join('');
  const level = (v) => ['Listening', 'Reading', 'SpokenInteraction', 'SpokenProduction', 'Writing']
    .map((k) => `<${k}>${esc(v)}</${k}>`).join('');
  const computer = br(cv.skills.map((g) => `${g.label}: ${g.items.join(', ')}`));
  return `<?xml version="1.0" encoding="UTF-8"?>
<SkillsPassport xmlns="http://europass.cedefop.europa.eu/Europass" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://europass.cedefop.europa.eu/Europass http://europass.cedefop.europa.eu/xml/v3.3.0/EuropassSchema.xsd" locale="${esc(lang)}"><DocumentInfo><DocumentType>ECV</DocumentType><CreationDate>${now}</CreationDate><LastUpdateDate>${now}</LastUpdateDate><XSDVersion>V3.3</XSDVersion><Generator>luisfigueira.pt</Generator><Comment>Europass CV</Comment></DocumentInfo><LearnerInfo><Identification><PersonName><FirstName>${esc(OWNER.first)}</FirstName><Surname>${esc(OWNER.last)}</Surname></PersonName><ContactInfo><Address><Contact><Municipality>Madrid</Municipality><Country><Code>ES</Code><Label>España</Label></Country></Contact></Address></ContactInfo></Identification><Headline><Type><Code>personal_statement</Code><Label>PERSONAL STATEMENT</Label></Type><Description><Label>${esc(cv.profile)}</Label></Description></Headline><WorkExperienceList>${work}</WorkExperienceList><EducationList>${edu}</EducationList><Skills><Linguistic><MotherTongueList>${native.map((l) => `<MotherTongue>${langDesc(l)}</MotherTongue>`).join('')}</MotherTongueList><ForeignLanguageList>${foreign.map((l) => `<ForeignLanguage>${langDesc(l)}<ProficiencyLevel>${level(l.level)}</ProficiencyLevel></ForeignLanguage>`).join('')}</ForeignLanguageList></Linguistic><Computer><Description>${computer}</Description></Computer></Skills></LearnerInfo></SkillsPassport>
`;
};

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
