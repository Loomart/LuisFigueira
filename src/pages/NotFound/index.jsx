import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './NotFound.css';
import useDocumentTitle from '../../hooks/useDocumentTitle';

/**
 * NotFound
 * Catch-all page rendered for any unknown route.
 * Reuses the .btn styles defined in About.css (loaded globally by the bundle).
 */
const NotFound = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('notFound.title'));

  return (
    <section className="page not-found">
      <p className="not-found-code" aria-hidden="true">404</p>
      <h1>{t('notFound.title')}</h1>
      <p className="not-found-text">{t('notFound.text')}</p>
      <div className="not-found-actions">
        <Link to="/" className="btn btn-primary">{t('notFound.home')} <span aria-hidden="true">→</span></Link>
        <Link to="/contacto" className="btn btn-ghost">{t('hero.ctaContact')}</Link>
      </div>
    </section>
  );
};

export default NotFound;
