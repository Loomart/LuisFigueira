import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './SocialBar.css';

// Repositorio de la web (para la estrella).
const GITHUB_URL = 'https://github.com/Loomart/LuisFigueira';

// Redes sociales: cada una sale solo si el repo define su variable (Vite solo sustituye
// `import.meta.env.VITE_X` escrito tal cual, por eso no se construyen los nombres).
// `mark` es la insignia de color (letra o símbolo), no el logotipo oficial.
const env = import.meta.env;
const NETWORKS = [
  { id: 'instagram', label: 'Instagram', mark: 'IG', color: '#e1306c', url: env.VITE_INSTAGRAM_URL },
  { id: 'youtube', label: 'YouTube', mark: '▶', color: '#ff0000', url: env.VITE_YOUTUBE_URL },
  { id: 'twitch', label: 'Twitch', mark: 'Tw', color: '#9146ff', url: env.VITE_TWITCH_URL },
  { id: 'tiktok', label: 'TikTok', mark: '♪', color: '#25f4ee', url: env.VITE_TIKTOK_URL },
  { id: 'facebook', label: 'Facebook', mark: 'f', color: '#1877f2', url: env.VITE_FACEBOOK_URL },
  { id: 'x', label: 'X', mark: 'X', color: '#8a8f98', url: env.VITE_X_URL },
  { id: 'threads', label: 'Threads', mark: '@', color: '#b0b0b0', url: env.VITE_THREADS_URL },
  { id: 'bluesky', label: 'Bluesky', mark: '☁', color: '#1185fe', url: env.VITE_BLUESKY_URL },
  { id: 'linkedin', label: 'LinkedIn', mark: 'in', color: '#0a66c2', url: env.VITE_LINKEDIN_URL },
  { id: 'pinterest', label: 'Pinterest', mark: 'P', color: '#e60023', url: env.VITE_PINTEREST_URL },
  { id: 'telegram', label: 'Telegram', mark: '✈', color: '#2aabee', url: env.VITE_TELEGRAM_URL },
  { id: 'whatsapp', label: 'WhatsApp', mark: '✆', color: '#25d366', url: env.VITE_WHATSAPP_URL },
  { id: 'discord', label: 'Discord', mark: 'D', color: '#5865f2', url: env.VITE_DISCORD_URL },
  { id: 'mastodon', label: 'Mastodon', mark: 'M', color: '#6364ff', url: env.VITE_MASTODON_URL },
].filter((n) => /^https?:\/\//i.test(n.url || ''));

// Zonas donde no aparece: juegos (los niños no deben pulsar enlaces externos) y panel privado.
const HIDDEN_ON = ['/games', '/cuentos', '/panel-privado-8743'];

// Cada cuánto asoma un poco la barra para llamar la atención (ms) y cuánto dura el gesto.
const NUDGE_EVERY = 25000;
const NUDGE_FOR = 1600;

const StarIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor" />
  </svg>
);
const GithubIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 .5a11.5 11.5 0 00-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 015.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0012 .5z"
    />
  </svg>
);

/**
 * Barra social escondida en el borde derecho: solo asoma una pestaña con una estrella y, de vez en
 * cuando, se mueve un poco para que se note. Al pulsar (o con el ratón / el teclado) se despliega
 * con un enlace para dar una estrella al repositorio de GitHub y los de las redes sociales cuyo
 * enlace esté definido (Instagram, YouTube, Twitch, TikTok, Facebook…).
 * Solo son enlaces a otra pestaña: no carga scripts ni guarda nada.
 */
export default function SocialBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const rootRef = useRef(null);
  const hidden = HIDDEN_ON.some((p) => pathname.startsWith(p));

  // Gesto periódico (no con movimiento reducido, ni abierta, ni con la pestaña oculta).
  useEffect(() => {
    if (hidden || open) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let off;
    const id = setInterval(() => {
      if (document.hidden) return;
      setNudge(true);
      clearTimeout(off);
      off = setTimeout(() => setNudge(false), NUDGE_FOR);
    }, NUDGE_EVERY);
    return () => {
      clearInterval(id);
      clearTimeout(off);
      setNudge(false);
    };
  }, [hidden, open]);

  // Cierra con Escape o al pulsar fuera.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onDown = (e) => rootRef.current && !rootRef.current.contains(e.target) && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  if (hidden) return null;

  return (
    <aside
      ref={rootRef}
      className={`social-bar${open ? ' is-open' : ''}${nudge ? ' is-nudging' : ''}`}
      aria-label={t('socialBar.title')}
    >
      <button
        type="button"
        className="social-tab"
        aria-expanded={open}
        aria-controls="social-bar-links"
        aria-label={open ? t('socialBar.close') : t('socialBar.open')}
        title={open ? t('socialBar.close') : t('socialBar.open')}
        onClick={() => setOpen((v) => !v)}
      >
        <StarIcon />
      </button>
      <div className="social-links" id="social-bar-links" hidden={!open}>
        <a className="social-link social-github" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
          <GithubIcon />
          <span>{t('socialBar.star')}</span>
          <StarIcon />
        </a>
        {NETWORKS.map((n) => (
          <a
            key={n.id}
            className="social-link social-network"
            href={n.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ '--brand': n.color }}
          >
            <b className="social-mark" aria-hidden="true">{n.mark}</b>
            <span>{n.label}</span>
          </a>
        ))}
      </div>
    </aside>
  );
}
