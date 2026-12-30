import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../Modal';
import { fetchSiteFlag } from '../../lib/siteFlags';
import './Montimel.css';

// Sitio de la cooperativa Montimel: VITE_MONTIMEL_URL (p. ej. su despliegue en Vercel) o,
// si no está, la copia estática de public/montimel-preview/ (scripts/montimel/build-preview.mjs).
const SITE_URL = import.meta.env.VITE_MONTIMEL_URL || `${import.meta.env.BASE_URL}montimel-preview/`;

// Abeja vista desde arriba: cuerpo con rayas, alas translúcidas que baten y ojos.
const Bee = () => (
  <svg className="montimel-bee-svg" viewBox="0 0 32 24" aria-hidden="true">
    <defs>
      <radialGradient id="mtm-bee-body" cx="40%" cy="35%" r="70%">
        <stop offset="0" stopColor="#ffe27a" />
        <stop offset="0.55" stopColor="#f5b014" />
        <stop offset="1" stopColor="#a8620a" />
      </radialGradient>
      <linearGradient id="mtm-bee-wing" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="1" stopColor="#9fdcff" stopOpacity="0.35" />
      </linearGradient>
      <clipPath id="mtm-bee-clip"><ellipse cx="15" cy="14" rx="9" ry="6" /></clipPath>
    </defs>
    <g className="montimel-wings">
      <ellipse className="montimel-wing montimel-wing-a" cx="13" cy="7" rx="6" ry="4" fill="url(#mtm-bee-wing)" />
      <ellipse className="montimel-wing montimel-wing-b" cx="18" cy="7.5" rx="5" ry="3.4" fill="url(#mtm-bee-wing)" />
    </g>
    <ellipse cx="15" cy="14" rx="9" ry="6" fill="url(#mtm-bee-body)" />
    <g clipPath="url(#mtm-bee-clip)" fill="#2a1a08">
      <rect x="10" y="7" width="2.4" height="14" rx="1" />
      <rect x="14.6" y="7" width="2.4" height="14" rx="1" />
      <rect x="19.2" y="7" width="2" height="14" rx="1" />
    </g>
    <circle cx="25" cy="13.5" r="3.6" fill="#2a1a08" />
    <circle cx="26.3" cy="12.4" r="1" fill="#fff" opacity="0.85" />
    <path d="M26 10.4c1-2 2.4-3 3.8-3.2M27.2 11c1.4-1.2 2.6-1.6 3.8-1.4" stroke="#2a1a08" strokeWidth="0.9" fill="none" strokeLinecap="round" />
    <path d="M6.2 14.4 3 15.2" stroke="#2a1a08" strokeWidth="1.3" strokeLinecap="round" />
    <ellipse cx="13" cy="11.2" rx="4" ry="1.3" fill="#fff" opacity="0.35" />
  </svg>
);

// Frasco de vidro com mel que ondula, tampa dourada, etiqueta hexagonal e reflexos.
const HoneyJar = () => (
  <svg className="montimel-jar" viewBox="0 0 48 56" aria-hidden="true">
    <defs>
      <clipPath id="mtm-jar-clip">
        <path d="M12 15h24c4.5 0 7 3.5 7 8v22c0 5-3.5 8-8 8H13c-4.5 0-8-3-8-8V23c0-4.5 2.5-8 7-8z" />
      </clipPath>
      <linearGradient id="mtm-honey" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd45a" />
        <stop offset="0.45" stopColor="#f5a10f" />
        <stop offset="1" stopColor="#b35a00" />
      </linearGradient>
      <linearGradient id="mtm-glass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0.05" />
        <stop offset="0.8" stopColor="#ffffff" stopOpacity="0.02" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0.28" />
      </linearGradient>
      <linearGradient id="mtm-lid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff1b8" />
        <stop offset="0.35" stopColor="#e0a526" />
        <stop offset="0.7" stopColor="#8f5a07" />
        <stop offset="1" stopColor="#d79a20" />
      </linearGradient>
      <radialGradient id="mtm-core" cx="50%" cy="60%" r="50%">
        <stop offset="0" stopColor="#fff3b0" stopOpacity="0.9" />
        <stop offset="1" stopColor="#fff3b0" stopOpacity="0" />
      </radialGradient>
    </defs>

    <g clipPath="url(#mtm-jar-clip)">
      <rect x="0" y="0" width="48" height="56" fill="#3a2406" opacity="0.35" />
      {/* Mel: duas ondas que se deslocam em sentidos opostos */}
      <g className="montimel-wave montimel-wave-back">
        <path d="M-48 24q6-3 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0V60H-48z" fill="#c76f04" opacity="0.8" />
      </g>
      <g className="montimel-wave montimel-wave-front">
        <path d="M-48 26q6 3 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0V60H-48z" fill="url(#mtm-honey)" />
      </g>
      <ellipse className="montimel-core" cx="24" cy="40" rx="14" ry="10" fill="url(#mtm-core)" />
      {/* Bolhas a subir */}
      <circle className="montimel-bubble montimel-bubble-1" cx="17" cy="50" r="1.1" fill="#fff6c8" />
      <circle className="montimel-bubble montimel-bubble-2" cx="30" cy="51" r="0.8" fill="#fff6c8" />
      <circle className="montimel-bubble montimel-bubble-3" cx="24" cy="52" r="0.6" fill="#fff6c8" />
    </g>

    {/* Vidro */}
    <path d="M12 15h24c4.5 0 7 3.5 7 8v22c0 5-3.5 8-8 8H13c-4.5 0-8-3-8-8V23c0-4.5 2.5-8 7-8z" fill="url(#mtm-glass)" stroke="#fff6dc" strokeOpacity="0.55" strokeWidth="0.8" />
    <path d="M9 22c-1 6-1 15 0 22" stroke="#fff" strokeOpacity="0.75" strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d="M39 26v10" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />

    {/* Etiqueta hexagonal */}
    <path d="M24 31l6.5 3.75v7.5L24 46l-6.5-3.75v-7.5z" fill="#fff8e6" fillOpacity="0.92" stroke="#8f5a07" strokeWidth="0.8" />
    <path d="M24 34.6l3.4 2v3.9L24 42.4l-3.4-1.9v-3.9z" fill="none" stroke="#d98a0c" strokeWidth="1" />

    {/* Tampa e gota */}
    <rect x="10" y="6" width="28" height="10" rx="2.5" fill="url(#mtm-lid)" />
    <path d="M10 9h28M10 12.5h28" stroke="#6b4204" strokeOpacity="0.35" strokeWidth="0.7" />
    <rect x="12" y="6.8" width="24" height="1.4" rx="0.7" fill="#fff" opacity="0.6" />
    <path className="montimel-drip" d="M33 15.5c0 0 1.6 2.6 1.6 3.8a1.6 1.6 0 0 1-3.2 0c0-1.2 1.6-3.8 1.6-3.8z" fill="#f5a10f" />
  </svg>
);

/** Botón flotante (frasco de mel de vidrio con tres abejas en órbita) que abre el sitio de Montimel en un modal. */
export default function Montimel() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);

  // Se muestra solo si el admin lo activó en Patrocinios (site_flags 'montimel').
  useEffect(() => {
    let off = false;
    fetchSiteFlag('montimel').then((v) => { if (!off) setVisible(v); });
    return () => { off = true; };
  }, []);

  if (!visible) return null;

  return (
    <>
      <button
        type="button"
        className="montimel-button"
        onClick={() => setOpen(true)}
        aria-label={t('montimel.button')}
        title={t('montimel.button')}
      >
        <span className="montimel-ring" aria-hidden="true" />
        <span className="montimel-hex" aria-hidden="true" />
        <span className="montimel-pollen" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => <i key={i} />)}
        </span>
        <HoneyJar />
        {/* Cada abeja: X e Y oscilam desfasados (órbita elíptica) y la escala y el
            z-index cambian con Y, así pasan por detrás y por delante del frasco. */}
        {[0, 1, 2].map((i) => (
          <span key={i} className={`montimel-orbit montimel-orbit-${i}`} aria-hidden="true">
            <span className="montimel-orbit-y">
              <span className="montimel-bee"><Bee /></span>
            </span>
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
          <iframe
            className="montimel-frame"
            src={SITE_URL}
            title={t('montimel.frameTitle')}
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
            referrerPolicy="no-referrer"
          />
          <p className="montimel-note">{t('montimel.note')}</p>
        </Modal>
      )}
    </>
  );
}
