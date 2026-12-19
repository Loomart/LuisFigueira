import { useState } from 'react';
import { useTranslation } from 'react-i18next';

// Vista previa estática del sitio Montimel (public/montimel-preview/, generada con
// scripts/montimel/build-preview.mjs). Los nombres de página son los del propio sitio.
const BASE = `${import.meta.env.BASE_URL}montimel-preview/`;
const PAGES = [
  { path: '', label: 'Início' },
  { path: 'quem-somos/', label: 'Quem somos' },
  { path: 'o-processo/', label: 'Do apicultor ao frasco' },
  { path: 'os-nossos-meis/', label: 'Os nossos méis' },
  { path: 'contactos/', label: 'Contactos' },
  { path: 'privacidade/', label: 'Privacidade' },
];
const DEVICES = ['desktop', 'phone'];

const MontimelPanel = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState('');
  const [device, setDevice] = useState('desktop');
  // Cambia la key para recargar el iframe aunque la página sea la misma.
  const [reloads, setReloads] = useState(0);
  const url = `${BASE}${page}`;

  return (
    <div className="dashboard-grid">
      <section className="dashboard-section" aria-labelledby="admin-montimel-title">
        <div className="section-head">
          <div>
            <h2 id="admin-montimel-title">
              {t('admin.montimel.title')} <span className="count-badge">{t('admin.montimel.badge')}</span>
            </h2>
            <p className="admin-muted">{t('admin.montimel.subtitle')}</p>
          </div>
          <div className="predictor-actions">
            {DEVICES.map((d) => (
              <button
                key={d}
                type="button"
                className={`action-btn reply ${device === d ? 'active' : ''}`}
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
              >
                {t(`admin.montimel.device.${d}`)}
              </button>
            ))}
            <button type="button" className="action-btn reply" onClick={() => setReloads((n) => n + 1)}>
              {t('admin.montimel.reload')}
            </button>
            <a className="action-btn reply" href={url} target="_blank" rel="noopener noreferrer">
              {t('admin.montimel.open')}
            </a>
          </div>
        </div>

        <nav className="montimel-pages" aria-label={t('admin.montimel.pages')}>
          {PAGES.map((p) => (
            <button
              key={p.path}
              type="button"
              className={`montimel-page ${page === p.path ? 'active' : ''}`}
              aria-pressed={page === p.path}
              onClick={() => setPage(p.path)}
            >
              {p.label}
            </button>
          ))}
        </nav>

        <div className={`montimel-frame ${device}`}>
          <iframe key={`${url}#${reloads}`} src={url} title={t('admin.montimel.frameTitle')} loading="lazy" />
        </div>
        <p className="admin-muted montimel-note">{t('admin.montimel.note')}</p>
      </section>
    </div>
  );
};

export default MontimelPanel;
