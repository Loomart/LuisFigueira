import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useConsent } from '../../context/useConsent';
import { STORAGE_KEYS } from '../../config/constants';
import GameSettingsGate from '../../components/GameSettingsGate';
import { createGame } from '../../games/polarGangsters';
import './PolarGangstersAdventure.css';

// Sin consentimiento de preferencias, lo guardado (preferencias y progreso) vive en memoria mientras la
// página siga abierta: cerrar el juego y volver a abrirlo no lo pierde.
let memoryPrefs = null;

// Sprites recortados de la hoja "Polar Gangsters": { nombre: url }.
const files = import.meta.glob('../../assets/images/polarGangsters/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const ASSETS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.webp', ''), url])
);
const HERO_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];

// Móvil/tablet (puntero táctil): el juego ocupa toda la pantalla, en horizontal.
// Modo desarrollo (elegir nivel, inmortal): con `npm run dev` o añadiendo `?dev` a la URL (/games?dev).
const isDev = () => import.meta.env.DEV || new URLSearchParams(window.location.search).has('dev');

const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

const Adventure = ({ settings, onClose }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const ref = useRef(null);
  const gameRef = useRef(null);
  const touch = isTouch();
  const { consent } = useConsent() || { consent: { preferences: false } };
  // Las preferencias del juego solo se guardan con consentimiento (como el tema). El almacén lee el consentimiento al guardar.
  const consentRef = useRef(consent);
  consentRef.current = consent;

  useEffect(() => {
    const k = (key) => t(`games.polarGangstersAdventure.${key}`);
    const tx = {
      title: t('games.items.polarGangstersAdventure.title'),
      pick: k('pick'),
      controls: k('controls'),
      level: k('level'), // contiene {{n}}; lo rellena el juego
      needKey: k('needKey'),
      boss: k('boss'),
      boss1: k('boss1'),
      resume: k('resume'),
      retryLevel: k('retryLevel'), // contiene {{n}}; lo rellena el juego
      menu: k('menu'),
      credits: k('credits'),
      creditsDesign: k('creditsDesign'),
      creditsArt: k('creditsArt'),
      creditsSound: k('creditsSound'),
      creditsSynth: k('creditsSynth'),
      creditsThanks: k('creditsThanks'),
      orbShield: k('orbShield'),
      orbHeal: k('orbHeal'),
      orbDouble: k('orbDouble'),
      win: k('win'),
      lose: k('lose'),
      again: k('again'),
      timeUp: k('timeUp'),
      settings: k('settings'),
      music: k('music'),
      effects: k('effects'),
      timePerLevel: k('timePerLevel'),
      timeHint: k('timeHint'),
      done: k('done'),
      seconds: k('seconds'),
      heroes: Object.fromEntries(HERO_KEYS.map((h) => [h, t(`games.polarGangsters.heroes.${h}`)])),
    };
    const prefsStore = {
      load: () => {
        try {
          return (consentRef.current.preferences && JSON.parse(localStorage.getItem(STORAGE_KEYS.GAME_PREFS))) || memoryPrefs;
        } catch { return memoryPrefs; }
      },
      save: (prefs) => {
        memoryPrefs = { ...prefs };
        try { if (consentRef.current.preferences) localStorage.setItem(STORAGE_KEYS.GAME_PREFS, JSON.stringify(prefs)); } catch { /* no-op */ }
      },
    };
    const game = createGame({ parent: ref.current, assets: ASSETS, tx, speak, settings, dev: isDev(), prefsStore });
    gameRef.current = game;
    if (import.meta.env.DEV) window.__pga = game; // solo en `npm run dev`: acceso al juego para pruebas automáticas (ver GAME.md)
    return () => { gameRef.current = null; game.destroy(true); };
  }, [settings, t, speak]);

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

  // Primer toque (gesto del usuario): pantalla completa + bloqueo horizontal donde el navegador lo permita
  // (Android/Chrome; iOS Safari lo ignora y basta con el aviso de girar el móvil).
  const enterFullscreen = (e) => {
    if (e.target.closest?.('.pga-close') || document.fullscreenElement) return;
    e.currentTarget.requestFullscreen?.()
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  };

  if (touch) {
    return createPortal(
      // stopPropagation: los eventos de un portal burbujean por el árbol de React hasta el fondo del Modal, que cierra al hacer clic.
      <div className="pga-overlay" onPointerDown={enterFullscreen} onClick={(e) => e.stopPropagation()}>
        <div className="pga pga--full" ref={ref} role="application" aria-label={t('games.items.polarGangstersAdventure.title')} />
        <button type="button" className="pga-close" onClick={onClose} aria-label={t('games.close')}>×</button>
        <div className="pga-rotate" role="status">
          <span className="pga-phone" aria-hidden="true" />
          <p>{t('games.polarGangstersAdventure.rotate')}</p>
        </div>
      </div>,
      document.body
    );
  }


  return <div className="pga" ref={ref} role="application" aria-label={t('games.items.polarGangstersAdventure.title')} />;
};

const PolarGangstersAdventure = ({ onClose }) => (
  <GameSettingsGate gameId="polarGangstersAdventure">{(settings) => <Adventure settings={settings} onClose={onClose} />}</GameSettingsGate>
);

export default PolarGangstersAdventure;
