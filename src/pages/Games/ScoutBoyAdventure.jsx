import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import GameSettingsGate from '../../components/GameSettingsGate';
import { createGame } from '../../games/scoutBoy';
import './PolarGangstersAdventure.css'; // mismo contenedor (.pga) que el otro juego de plataformas

// Sprites del scout y hoja de tiles del mundo: { nombre: url } (idle, jump, run-0001..., tiles).
const files = import.meta.glob(['../../assets/images/scoutBoy/*.png', '../../assets/images/scoutBoyWorld/*.png'], { eager: true, query: '?url', import: 'default' });
const ASSETS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.png', ''), url])
);

// Móvil/tablet (puntero táctil): el juego ocupa toda la pantalla, en horizontal.
const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

const ScoutBoy = ({ settings, onClose }) => {
  const { t } = useTranslation();
  const ref = useRef(null);
  const gameRef = useRef(null);
  const touch = isTouch();

  useEffect(() => {
    const k = (key) => t(`games.scoutBoy.${key}`);
    const tx = { title: t('games.items.scoutBoy.title'), play: k('play'), controls: k('controls'), controlsTouch: k('controlsTouch') };
    const game = createGame({ parent: ref.current, assets: ASSETS, tx, settings });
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
