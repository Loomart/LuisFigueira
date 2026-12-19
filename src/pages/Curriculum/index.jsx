import React from 'react';
import { useTranslation } from 'react-i18next';
import './Curriculum.css';
import useReveal from '../../hooks/useReveal';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { readCv, buildCsv, buildXml, buildEuropassXml, downloadFile } from '../../lib/cvExport';

const asArray = (v) => (Array.isArray(v) ? v : []);

const Curriculum = () => {
  const { t, i18n } = useTranslation();
  useDocumentTitle(t('cv.title'));
  const rootRef = useReveal();

  const experience = asArray(t('cv.items', { returnObjects: true }));
  const education = asArray(t('cv.education', { returnObjects: true }));
  const languages = asArray(t('cv.languages', { returnObjects: true }));
  const skills = t('cv.skills', { returnObjects: true });

  const lang = (i18n.resolvedLanguage || i18n.language || 'en').slice(0, 2);
  const exportCsv = () => downloadFile(`cv-${lang}.csv`, buildCsv(readCv(t)), 'text/csv');
  const exportXml = () => downloadFile(`cv-${lang}.xml`, buildXml(readCv(t), lang), 'application/xml');
  const exportEuropass = () => downloadFile(
    `cv-europass-${lang}.xml`,
    buildEuropassXml(readCv(t), lang),
    'application/xml',
  );

  return (
    <div className="cv" ref={rootRef}>
      <div className="cv-hero">
        <h1>{t('cv.title')}</h1>
        <p className="cv-profile">{t('cv.profile')}</p>
        <div className="cv-actions" role="group" aria-label={t('cv.export.title')}>
          <button type="button" className="cv-export" onClick={() => window.print()}>{t('cv.export.pdf')}</button>
          <button type="button" className="cv-export" onClick={exportCsv}>{t('cv.export.csv')}</button>
          <button type="button" className="cv-export" onClick={exportXml}>{t('cv.export.xml')}</button>
          <button type="button" className="cv-export" onClick={exportEuropass}>{t('cv.export.europass')}</button>
        </div>
        <p className="cv-export-hint">{t('cv.export.hint')}</p>
      </div>

      <div className="cv-layout">
        <section className="cv-main reveal">
          <h2 className="cv-heading">{t('cv.experienceTitle')}</h2>
          <ol className="timeline">
            {experience.map((item, i) => (
              <li key={i} className="tl-item">
                <div className="tl-head">
                  <h3>{item.role}</h3>
                  <span className="tl-period">{item.period}</span>
                </div>
                <p className="tl-company">{item.company}</p>
                {item.description && <p className="tl-desc">{item.description}</p>}
                {asArray(item.highlights).length > 0 && (
                  <ul className="tl-highlights">
                    {item.highlights.map((h, j) => <li key={j}>{h}</li>)}
                  </ul>
                )}
                {asArray(item.technologies).length > 0 && (
                  <ul className="tags">
                    {item.technologies.map((tech) => <li key={tech}>{tech}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>

        <aside className="cv-side">
          <section className="cv-card reveal">
            <h2 className="cv-heading">{t('cv.educationTitle')}</h2>
            <ul className="plain-list">
              {education.map((ed, i) => (
                <li key={i}>
                  <strong>{ed.title}</strong>
                  <span>{ed.school}</span>
                  <small>{ed.period}</small>
                </li>
              ))}
            </ul>
          </section>

          <section className="cv-card reveal">
            <h2 className="cv-heading">{t('cv.languagesTitle')}</h2>
            <ul className="plain-list lang-list">
              {languages.map((l, i) => (
                <li key={i}>
                  <strong>{l.language}</strong>
                  <span className="level">{l.level}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="cv-card reveal">
            <h2 className="cv-heading">{t('cv.skillsTitle')}</h2>
            {Object.entries(skills || {}).map(([key, items]) => (
              <div key={key} className="skill-group">
                <h3>{t(`cv.skillsLabels.${key}`)}</h3>
                <ul className="tags">
                  {asArray(items).map((s) => <li key={s}>{s}</li>)}
                </ul>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
};

export default Curriculum;
