import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './About.css';
import avatar from '../../assets/images/avatar.png';
import { projects } from '../../data/projects';
import { certifications } from '../../data/certifications';
import useReveal from '../../hooks/useReveal';
import useDocumentTitle from '../../hooks/useDocumentTitle';

// Year the professional career started (first role in the CV).
const CAREER_START = 2013;

const CORE_STACK = [
  'Java', 'Spring Boot', 'Spring Cloud', 'Kubernetes', 'Docker', 'React',
  'Node.js', 'JavaScript', 'SQL', 'Jenkins', 'Gradle', 'Git',
];

const About = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('hero.role'), { home: true });
  const rootRef = useReveal();

  const experience = t('cv.items', { returnObjects: true });
  const languages = t('cv.languages', { returnObjects: true });
  const highlights = Array.isArray(experience) ? experience.slice(0, 4) : [];

  const stats = [
    { value: `${new Date().getFullYear() - CAREER_START}+`, label: t('home.statYears') },
    { value: certifications.length, label: t('home.statCerts') },
    { value: Array.isArray(languages) ? languages.length : 0, label: t('home.statLangs') },
    { value: projects.length, label: t('home.statProjects') },
  ];

  // Cursor-following spotlight on the hero (purely decorative).
  const onPointerMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  return (
    <div className="home" ref={rootRef}>
      {/* ---------- Hero ---------- */}
      <header className="hero" onPointerMove={onPointerMove}>
        <div className="hero-bg" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-text">
            <p className="hero-eyebrow">
              <span className="pulse" aria-hidden="true" />
              {t('contact.location')}
            </p>
            <p className="hero-hi">{t('hero.eyebrow')}</p>
            <h1 className="hero-name">Luis Figueira</h1>
            <p className="hero-role">{t('hero.role')}</p>
            <p className="hero-tagline">{t('hero.tagline')}</p>
            <div className="hero-cta">
              <Link to="/cv" className="btn btn-primary">{t('hero.ctaCv')} <span aria-hidden="true">→</span></Link>
              <Link to="/contacto" className="btn btn-ghost">{t('hero.ctaContact')}</Link>
            </div>
          </div>

          <div className="hero-mark" aria-hidden="true">
            <div className="mark-ring" />
            <div className="mark-glyph" style={{ '--mark': `url(${avatar})` }} />
          </div>
        </div>
      </header>

      {/* ---------- Stats ---------- */}
      <section className="home-section stats reveal">
        <ul className="home-stats">
          {stats.map((s) => (
            <li key={s.label} className="stat">
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Core stack ---------- */}
      <section className="home-section reveal">
        <div className="section-head">
          <h2>{t('home.stackTitle')}</h2>
          <p>{t('home.stackSub')}</p>
        </div>
        <ul className="chips">
          {CORE_STACK.map((tech) => (
            <li key={tech} className="chip">{tech}</li>
          ))}
        </ul>
      </section>

      {/* ---------- Career highlights ---------- */}
      <section className="home-section reveal">
        <div className="section-head">
          <h2>{t('home.experienceTitle')}</h2>
          <p>{t('home.experienceSub')}</p>
        </div>
        <ol className="mini-timeline">
          {highlights.map((item, i) => (
            <li key={i} className="mini-item">
              <span className="mini-period">{item.period}</span>
              <div>
                <h3>{item.role}</h3>
                <p>{item.company}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link to="/cv" className="link-arrow">{t('home.viewCv')} →</Link>
      </section>

      {/* ---------- Selected work ---------- */}
      <section className="home-section reveal">
        <div className="section-head">
          <h2>{t('home.projectsTitle')}</h2>
          <p>{t('home.projectsSub')}</p>
        </div>
        <div className="work-grid">
          {projects.map((p) => (
            <Link to="/portfolio" key={p.title} className="work-card">
              <img src={p.image} alt={p.title} loading="lazy" decoding="async" />
              <div className="work-overlay">
                <h3>{p.title}</h3>
                <p>{p.tech.join(' · ')}</p>
              </div>
            </Link>
          ))}
        </div>
        <Link to="/portfolio" className="link-arrow">{t('home.viewPortfolio')} →</Link>
      </section>
    </div>
  );
};

export default About;
