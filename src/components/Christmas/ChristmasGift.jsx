import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CHRISTMAS } from '../../config/christmas';
import GiftBox from './GiftBox';
import RaffleCard from './RaffleCard';

const between = ([a, b]) => a + Math.random() * (b - a);
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Regalo mágico que cruza la pantalla de vez en cuando. Si lo pillas
 * (clic o toque), se abre el cartel del sorteo de Navidad.
 * Solo usa animaciones CSS de transform (las mueve la GPU, sin JS por fotograma).
 * Con "reducir movimiento" el regalo espera quieto en una esquina.
 */
export default function ChristmasGift() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const hidden = CHRISTMAS.giftHiddenOn.some((p) => pathname.startsWith(p));

  // pass: null (no hay regalo) o { id, dir, top }
  const [pass, setPass] = useState(null);
  const [caught, setCaught] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  const still = reducedMotion();

  const schedule = useCallback((ms) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (document.hidden) { schedule(5000); return; }
      setCaught(false);
      setPass({
        id: Date.now(),
        dir: Math.random() < 0.5 ? 'ltr' : 'rtl',
        top: Math.round(between([22, 68])),
      });
    }, ms);
  }, []);

  useEffect(() => {
    if (hidden) {
      clearTimeout(timer.current);
      setPass(null);
      return undefined;
    }
    schedule(CHRISTMAS.giftFirstDelayMs);
    return () => clearTimeout(timer.current);
  }, [hidden, schedule]);

  const onCrossed = () => {
    if (caught) return;
    setPass(null);
    schedule(between(CHRISTMAS.giftGapMs));
  };

  const onCatch = () => {
    if (caught) return;
    setCaught(true);
    setTimeout(() => {
      setPass(null);
      setOpen(true);
    }, still ? 0 : 520);
  };

  const onClose = () => {
    setOpen(false);
    schedule(between(CHRISTMAS.giftGapAfterCatchMs));
  };

  return (
    <>
      {pass && !hidden && (
        <div
          key={pass.id}
          className={`xmas-gift-track ${still ? 'is-still' : `is-${pass.dir}`}${caught ? ' is-caught' : ''}`}
          style={still ? undefined : { top: `${pass.top}vh`, animationDuration: `${CHRISTMAS.giftCrossMs}ms` }}
          onAnimationEnd={(e) => { if (e.target === e.currentTarget) onCrossed(); }}
        >
          <button
            type="button"
            className="xmas-gift"
            onClick={onCatch}
            aria-label={t('christmas.gift.label')}
            title={t('christmas.gift.label')}
          >
            <span className="xmas-gift-glow" aria-hidden="true" />
            <span className="xmas-gift-box"><GiftBox /></span>
            <span className="xmas-sparkle s1" aria-hidden="true">✦</span>
            <span className="xmas-sparkle s2" aria-hidden="true">✧</span>
            <span className="xmas-sparkle s3" aria-hidden="true">✦</span>
            <span className="xmas-sparkle s4" aria-hidden="true">✧</span>
          </button>
        </div>
      )}
      {open && <RaffleCard onClose={onClose} />}
    </>
  );
}
