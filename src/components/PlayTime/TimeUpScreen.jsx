import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import penguin from '../../assets/images/polarGangsters/p1.webp';
import PlayTimeClock from './PlayTimeClock';
import './PlayTime.css';

/**
 * Pantalla de "se acabó el tiempo de juego": a pantalla completa, por encima de todo.
 * El juego ya se ha desmontado (la página no lo renderiza con el límite alcanzado).
 * El niño solo puede cerrarla (vuelve a la lista); para seguir jugando hace falta
 * un adulto (botón "Adultos", que abre el panel con la pregunta de mates).
 */
const TimeUpScreen = ({ onClose, onParents }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const okRef = useRef(null);
  const message = `${t('games.playTime.timeUpTitle')} ${t('games.playTime.timeUpText')}`;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    okRef.current?.focus();
    // Si el juego estaba en pantalla completa (aventuras en el móvil), salir para que se vea esto.
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  // Lo dice en voz alta cuando el reloj ya se ha llenado.
  useEffect(() => {
    const id = setTimeout(() => speak(message), 1200);
    return () => clearTimeout(id);
  }, [speak, message]);

  return createPortal(
    <div className="timeup-backdrop" role="dialog" aria-modal="true" aria-labelledby="timeup-title">
      <div className="timeup-stars" aria-hidden="true" />
      <div className="timeup-card">
        <div className="timeup-art">
          <PlayTimeClock animate className="timeup-clock" title={t('games.playTime.clockLabel')} />
          <div className="timeup-mascot" aria-hidden="true">
            <img src={penguin} alt="" draggable="false" />
            <span className="timeup-zzz">z<span>z</span><span>z</span></span>
          </div>
        </div>
        <h2 id="timeup-title" className="timeup-title">{t('games.playTime.timeUpTitle')}</h2>
        <p className="timeup-text">{t('games.playTime.timeUpText')}</p>
        <div className="timeup-actions">
          <button type="button" className="timeup-btn timeup-listen" onClick={() => speak(message)}>
            <span aria-hidden="true">🔊</span> {t('games.playTime.listen')}
          </button>
          <button type="button" className="timeup-btn timeup-ok" onClick={onClose} ref={okRef}>
            {t('games.playTime.ok')} <span aria-hidden="true">👋</span>
          </button>
        </div>
        <button type="button" className="timeup-parents" onClick={onParents}>
          <span aria-hidden="true">🔒</span> {t('games.playTime.grownUps')}
        </button>
      </div>
    </div>,
    document.body
  );
};

export default TimeUpScreen;
