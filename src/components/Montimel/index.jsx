import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../Modal';
import './Montimel.css';

// Sitio de la cooperativa Montimel: VITE_MONTIMEL_URL (p. ej. su despliegue en Vercel) o,
// si no está, la copia estática de public/montimel-preview/ (scripts/montimel/build-preview.mjs).
const SITE_URL = import.meta.env.VITE_MONTIMEL_URL || `${import.meta.env.BASE_URL}montimel-preview/`;

const Bee = () => (
  <svg className="montimel-bee-svg" viewBox="0 0 24 20" aria-hidden="true">
    <ellipse className="montimel-wing" cx="9" cy="5" rx="4.5" ry="3.5" />
    <ellipse className="montimel-wing" cx="14" cy="4.5" rx="4" ry="3.2" />
    <ellipse cx="12" cy="12" rx="8" ry="5.5" fill="#f6c21c" stroke="#3b2a12" strokeWidth="1" />
    <path d="M9 7.2v9.6M13 6.6v10.8" stroke="#3b2a12" strokeWidth="2" />
    <circle cx="19" cy="11" r="1" fill="#3b2a12" />
    <path d="M4 12l-2.5 1" stroke="#3b2a12" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const HoneyJar = () => (
  <svg className="montimel-jar" viewBox="0 0 40 44" aria-hidden="true">
    <rect x="9" y="2" width="22" height="7" rx="2" fill="#8a4b14" />
    <path d="M10 10h20c4 0 6 3 6 7v18c0 4-3 7-7 7H11c-4 0-7-3-7-7V17c0-4 2-7 6-7z" fill="#f4a51c" />
    <path d="M4 20c4 2 8-1 12 1s8 3 12 0 6-2 8 0v-3c0-4-2-7-6-7H10c-4 0-6 3-6 7z" fill="#fbd157" />
    <rect x="11" y="22" width="18" height="12" rx="3" fill="#fff6dc" />
    <path d="M20 24.5l3.5 2v4l-3.5 2-3.5-2v-4z" fill="none" stroke="#c9731a" strokeWidth="1.4" />
    <path d="M8 14c-1 3-1 6 0 9" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" fill="none" />
  </svg>
);

/** Botón flotante (bote de miel con tres abejas) que abre el sitio de Montimel en un modal. */
export default function Montimel() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="montimel-button"
        onClick={() => setOpen(true)}
        aria-label={t('montimel.button')}
        title={t('montimel.button')}
      >
        <HoneyJar />
        {[0, 1, 2].map((i) => (
          <span key={i} className={`montimel-bee montimel-bee-${i}`}>
            <span className="montimel-bee-bob"><Bee /></span>
          </span>
        ))}
      </button>

      {open && (
        <Modal
          title={t('montimel.title')}
          onClose={() => setOpen(false)}
          className="montimel-modal"
          actions={
            <a className="montimel-open" href={SITE_URL} target="_blank" rel="noopener noreferrer">
              {t('montimel.open')} ↗
            </a>
          }
        >
          <iframe className="montimel-frame" src={SITE_URL} title={t('montimel.frameTitle')} />
          <p className="montimel-note">{t('montimel.note')}</p>
        </Modal>
      )}
    </>
  );
}
