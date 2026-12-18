import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import './Privacy.css';

/**
 * Privacy policy (/privacidad). Text lives in privacy.* in the four locale files:
 * `sections` is a list of { title, paragraphs[] }. Keep it true to what the site
 * actually stores (contact form, player accounts, local preferences).
 */
const Privacy = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('privacy.title'));
  const sections = t('privacy.sections', { returnObjects: true });

  return (
    <section className="page privacy">
      <article className="privacy-content">
        <h1>{t('privacy.title')}</h1>
        <p className="privacy-updated">{t('privacy.updated')}</p>
        <p className="privacy-intro">{t('privacy.intro')}</p>
        {Array.isArray(sections) && sections.map((s) => (
          <div key={s.title} className="privacy-section">
            <h2>{s.title}</h2>
            {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
          </div>
        ))}
        <p className="privacy-contact">
          {t('privacy.contactText')} <Link to="/contacto">{t('privacy.contactLink')}</Link>.
        </p>
      </article>
    </section>
  );
};

export default Privacy;
