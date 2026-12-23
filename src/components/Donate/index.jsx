import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Donate.css';

// Enlace de donación (Ko-fi, Buy Me a Coffee…). Sin la variable el botón no se muestra.
const DONATE_URL = import.meta.env.VITE_DONATE_URL || '';

// Zonas donde no aparece: juegos (los niños no deben pulsar enlaces externos) y panel privado.
const HIDDEN_ON = ['/games', '/cuentos', '/panel-privado-8743'];

// Cerdito hucha: cuerpo rosa, ranura, orejas, hocico, patas y cola rizada.
const PiggyBank = () => (
  <svg className="donate-pig" viewBox="0 0 64 52" aria-hidden="true">
    <defs>
      <radialGradient id="dnt-pig" cx="40%" cy="35%" r="75%">
        <stop offset="0" stopColor="#ffd0dc" />
        <stop offset="0.6" stopColor="#ff8fb0" />
        <stop offset="1" stopColor="#d9457a" />
      </radialGradient>
    </defs>
    <path className="donate-tail" d="M7 22c-5-1-6-7-2-8 3-1 3 3 1 3" fill="none" stroke="#d9457a" strokeWidth="2" strokeLinecap="round" />
    <rect x="17" y="38" width="8" height="11" rx="3" fill="#d9457a" />
    <rect x="40" y="38" width="8" height="11" rx="3" fill="#d9457a" />
    <ellipse cx="32" cy="29" rx="24" ry="17" fill="url(#dnt-pig)" stroke="#a82e5c" strokeWidth="1" />
    <path d="M42 15l3-9 7 7z" fill="#ff8fb0" stroke="#a82e5c" strokeWidth="1" strokeLinejoin="round" />
    <ellipse cx="54" cy="31" rx="7" ry="6" fill="#ff7aa3" stroke="#a82e5c" strokeWidth="1" />
    <circle cx="52" cy="31" r="1.3" fill="#7a1d40" />
    <circle cx="56.5" cy="31" r="1.3" fill="#7a1d40" />
    <circle className="donate-eye" cx="46" cy="23" r="2" fill="#2a0f1a" />
    <circle cx="46.7" cy="22.3" r="0.6" fill="#fff" />
    <ellipse cx="42" cy="29" rx="3" ry="2" fill="#ff5c8a" opacity="0.6" />
    <rect x="22" y="12.5" width="16" height="3" rx="1.5" fill="#7a1d40" />
    <ellipse cx="22" cy="21" rx="7" ry="3" fill="#fff" opacity="0.4" />
  </svg>
);

/** Botón flotante de donación: una hucha de cerdito a la que caen monedas, con corazones. */
export default function Donate() {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  if (!DONATE_URL || HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  return (
    <a
      className="donate-button"
      href={DONATE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('donate.button')}
      title={t('donate.button')}
    >
      <span className="donate-coin donate-coin-1" aria-hidden="true">€</span>
      <span className="donate-coin donate-coin-2" aria-hidden="true">€</span>
      <PiggyBank />
      <span className="donate-hearts" aria-hidden="true">
        <i>♥</i><i>♥</i><i>♥</i>
      </span>
      <span className="donate-label">{t('donate.label')}</span>
    </a>
  );
}
