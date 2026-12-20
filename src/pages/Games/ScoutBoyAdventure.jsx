import { useEffect, useRef } from 'react';
import { useConsent } from '../../context/useConsent';
import { STORAGE_KEYS } from '../../config/constants';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import GameSettingsGate from '../../components/GameSettingsGate';
import { createGame } from '../../games/scoutBoy';
import './PolarGangstersAdventure.css'; // mismo contenedor (.pga) que el otro juego de plataformas

// Sin consentimiento de preferencias, lo guardado (preferencias y progreso) vive en memoria mientras la
// página siga abierta: cerrar el juego y volver a abrirlo no lo pierde.
let memoryPrefs = null;

// Sprites del scout y hoja de tiles del mundo: { nombre: url } (idle, jump, run-0001..., tiles).
const files = import.meta.glob(['../../assets/images/scoutBoy/*.png', '../../assets/images/scoutBoyWorld/*.png'], { eager: true, query: '?url', import: 'default' });
const ASSETS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.png', ''), url])
);

// Móvil/tablet (puntero táctil): el juego ocupa toda la pantalla, en horizontal.
// Modo desarrollo: `npm run dev` o `?dev` (selector de nivel y GOD en el menú), como en Polar Gangsters.
const isDev = () => import.meta.env.DEV || new URLSearchParams(window.location.search).has('dev');

const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

const ScoutBoy = ({ settings, onClose }) => {
  const { t } = useTranslation();
  const ref = useRef(null);
  const gameRef = useRef(null);
  const touch = isTouch();
  // Las preferencias de volumen solo se guardan con consentimiento (como el tema). El almacén lee el consentimiento al guardar.
  const { consent } = useConsent() || { consent: { preferences: false } };
  const consentRef = useRef(consent);
  consentRef.current = consent;

  useEffect(() => {
    const k = (key) => t(`games.scoutBoy.${key}`);
    const tx = { title: t('games.items.scoutBoy.title'), play: k('play'), controls: k('controls'), controlsTouch: k('controlsTouch'), needKey: k('needKey'), gotKey: k('gotKey'), win: k('win'), again: k('again'), next: k('next'), scroll: k('scroll'), closeBtn: k('closeBtn'), riddle: t('games.scoutBoy.riddle', { returnObjects: true }), lockTitle: k('lockTitle'), open: k('open'), locked: k('locked'), unlocked: k('unlocked'), doorOpened: k('doorOpened'), lifeGot: k('lifeGot'), lifeFull: k('lifeFull'), settings: k('settings'), music: k('music'), effects: k('effects'), done: k('done'), resume: k('resume'), newGame: k('newGame'), timeUp: k('timeUp'), checkpoint: k('checkpoint'), gameOver: k('gameOver'), retry: k('retry'), menuBtn: k('menuBtn'), livesLabel: k('livesLabel'), bossDown: k('bossDown') };
    const prefsStore = {
      load: () => {
        try {
          return (consentRef.current.preferences && JSON.parse(localStorage.getItem(STORAGE_KEYS.SCOUT_BOY_PREFS))) || memoryPrefs;
        } catch { return memoryPrefs; }
      },
      save: (prefs) => {
        memoryPrefs = { ...prefs };
        try { if (consentRef.current.preferences) localStorage.setItem(STORAGE_KEYS.SCOUT_BOY_PREFS, JSON.stringify(prefs)); } catch { /* no-op */ }
      },
    };
    const game = createGame({ parent: ref.current, assets: ASSETS, tx, settings, prefsStore, dev: isDev() });
    gameRef.current = game;
    return () => { gameRef.current = null; game.destroy(true); };
  }, [settings, t]);

  // En vertical se pausa el juego (se muestra "gira el móvil").
  useEffect(() => {
    if (!touch) return undefined;
    const mq = window.matchMedia('(orientation: portrait)');
    const sync = () => {
      const g = gameRef.current;
      if (!g?.isBooted) return;
      if (mq.matches) g.pause(); else g.resume();
    };
    mq.addEventListener('change', sync);
    sync();
    return () => mq.removeEventListener('change', sync);
  }, [touch]);

  // Al salir, deja la pantalla completa (si se activó).
  useEffect(() => () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    screen.orientation?.unlock?.();
  }, []);

  // Primer toque (gesto del usuario): pantalla completa + bloqueo horizontal donde el navegador lo permita.
  const enterFullscreen = (e) => {
    if (e.target.closest?.('.pga-close') || document.fullscreenElement) return;
    e.currentTarget.requestFullscreen?.()
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  };

  if (touch) {
    return createPortal(
      // stopPropagation: los eventos de un portal burbujean por React hasta el fondo del Modal, que cierra al hacer clic.
      <div className="pga-overlay" onPointerDown={enterFullscreen} onClick={(e) => e.stopPropagation()}>
        <div className="pga pga--full" ref={ref} role="application" aria-label={t('games.items.scoutBoy.title')} />
        <button type="button" className="pga-close" onClick={onClose} aria-label={t('games.close')}>×</button>
        <div className="pga-rotate" role="status">
          <span className="pga-phone" aria-hidden="true" />
          <p>{t('games.scoutBoy.rotate')}</p>
        </div>
      </div>,
      document.body
    );
  }

  return <div className="pga" ref={ref} role="application" aria-label={t('games.items.scoutBoy.title')} />;
};

const ScoutBoyAdventure = ({ onClose }) => (
  <GameSettingsGate gameId="scoutBoy">{(settings) => <ScoutBoy settings={settings} onClose={onClose} />}</GameSettingsGate>
);

export default ScoutBoyAdventure;
