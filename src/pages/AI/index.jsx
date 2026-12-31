import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { aiSections } from '../../data/ai';
import CodeBlock from './CodeBlock';
import Projects from './Projects';
import './AI.css';

/**
 * Inteligencia Artificial (/ia): catálogo público de skills, servidores MCP, agentes, librerías y
 * lecturas. Las entradas viven en src/data/ai.js y los textos en ai.* de los cuatro idiomas.
 */
const AI = () => {
  const { t } = useTranslation();
  const { hash } = useLocation();
  useDocumentTitle(t('ai.title'));

  // Un enlace directo a /ia#mcp llega antes de que React pinte la sección.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="ai-page">
      <header className="ai-hero">
        <h1>{t('ai.title')}</h1>
        <p>{t('ai.intro')}</p>
      </header>

      <nav className="ai-nav" aria-label={t('ai.navLabel')}>
        {aiSections.map((s) => (
          <a key={s.id} href={`#${s.id}`}>
            <span className="ai-nav-name"><span aria-hidden="true">{s.icon}</span> {t(`ai.sections.${s.id}.title`)}</span>
            <span className="ai-nav-text">{t(`ai.sections.${s.id}.short`)}</span>
          </a>
        ))}
      </nav>

      {aiSections.map((s) => (
        <div key={s.id} id={s.id} className="ai-section" role="region" aria-labelledby={`ai-${s.id}`}>
          <h2 id={`ai-${s.id}`}><span aria-hidden="true">{s.icon}</span> {t(`ai.sections.${s.id}.title`)}</h2>
          <p className="ai-section-text">{t(`ai.sections.${s.id}.text`)}</p>

          {s.id === 'projects' && <Projects />}
          {s.items.length > 0 && <ul className="ai-grid">
            {s.items.map((item) => (
              <li key={item.id} className="ai-card">
                <h3>{item.name}</h3>
                <p className="ai-by">{item.by}</p>
                <p className="ai-desc">{t(`ai.items.${item.id}`)}</p>
                {item.runs && (
                  <p className="ai-badges">
                    <span>{t(`ai.runs.${item.runs}`)}</span>
                    <span>{t(`ai.access.${item.access}`)}</span>
                  </p>
                )}
                {item.command && <CodeBlock code={item.command} label={item.name} />}
                <a className="ai-link" href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${t('ai.open')}: ${item.name}`}>
                  {t('ai.open')} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>}

          {(s.commands || s.example) && (
            <div className="ai-howto">
              {s.commands && (
                <div>
                  <h3>{t('ai.install.title')}</h3>
                  <p>{t('ai.install.text')}</p>
                  {s.commands.map((c) => <CodeBlock key={c} code={c} label={c} />)}
                </div>
              )}
              {s.example && (
                <div>
                  <h3>{t('ai.example.title')}</h3>
                  <p>{t('ai.example.text')}</p>
                  <CodeBlock code={t('ai.example.code')} label="SKILL.md" />
                </div>
              )}
            </div>
          )}
          {s.id === 'mcp' && <p className="ai-warning"><strong>{t('ai.warning.title')}</strong> {t('ai.warning.text')}</p>}
          {s.more && (
            <a className="ai-link" href={s.more} target="_blank" rel="noopener noreferrer">
              {t(`ai.sections.${s.id}.more`)} <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      ))}

      <p className="ai-reviewed">{t('ai.reviewed')}</p>
    </div>
  );
};

export default AI;
