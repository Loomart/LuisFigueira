import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CHRISTMAS } from '../../config/christmas';
import usePlayer from '../../hooks/usePlayer';
import GiftBox from './GiftBox';
import RaffleCard from './RaffleCard';

/**
 * Regalo «de despedida»: si la persona parece a punto de irse (el ratón sale por arriba
 * de la ventana, o cambia de pestaña/app y vuelve), una máscara cubre la web y enseña el
 * regalo; al abrirlo sale el cartel del sorteo. Una sola vez por visita, sin guardar nada.
 * (Un navegador no deja pintar nada al cerrar la pestaña, por eso se usan estas señales.)
 */
export default function ExitGift() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { status } = usePlayer();
  // Solo a quien aún no tiene jugador: quien ya tiene sesión volverá a jugar por sí mismo.
  const statusRef = useRef(status);
  statusRef.current = status;
  const hidden = CHRISTMAS.giftHiddenOn.some((p) => pathname.startsWith(p));
  const [stage, setStage] = useState('idle'); // idle | mask | card
  const shown = useRef(false);
  const since = useRef(Date.now());
  const btn = useRef(null);

  useEffect(() => {
    if (hidden) return undefined;
    const trigger = () => {
      if (shown.current || !(statusRef.current === 'signedOut' || statusRef.current === 'needsPlayer') || Date.now() - since.current < CHRISTMAS.exitGiftMinMs) return;
      shown.current = true;
      setStage('mask');
    };
    // Ratón (escritorio): sale de la página por el borde de arriba, hacia pestañas o cerrar.
    const onLeave = (e) => { if (!e.relatedTarget && e.clientY <= 0) trigger(); };
    // Cambió de pestaña o de app (móvil incluido): al volver, el regalo le espera.
    const onVisible = () => { if (!document.hidden) { if (wasHidden) trigger(); } else wasHidden = true; };
    let wasHidden = false;
    document.documentElement.addEventListener('mouseleave', onLeave);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.documentElement.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [hidden]);

  useEffect(() => {
    if (stage !== 'mask') return undefined;
    btn.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setStage('idle'); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage]);

  if (hidden || stage === 'idle') return null;
  if (stage === 'card') return <RaffleCard onClose={() => setStage('idle')} />;
  return (
    <div className="xmas-raffle-backdrop xmas-exit" onClick={() => setStage('idle')}>
      <div
        className="xmas-exit-box"
        role="dialog"
        aria-modal="true"
        aria-label={t('christmas.exit.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="xmas-exit-gift" aria-hidden="true"><GiftBox /></div>
        <h2>{t('christmas.exit.title')}</h2>
        <p>{t('christmas.exit.text')}</p>
        <p className="xmas-exit-ask">{t('christmas.exit.textOut')}</p>
        <button type="button" ref={btn} className="xmas-raffle-cta" onClick={() => setStage('card')}>
          {t('christmas.exit.openOut')}
        </button>
        <button type="button" className="xmas-raffle-later" onClick={() => setStage('idle')}>
          {t('christmas.exit.dismiss')}
        </button>
      </div>
    </div>
  );
}
