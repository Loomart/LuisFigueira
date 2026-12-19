import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CHRISTMAS, clueDayIndex, isDrawDay } from '../../config/christmas';
import usePlayer from '../../hooks/usePlayer';
import { fetchMyRaffle } from '../../lib/raffle';
import GiftBox from './GiftBox';

/**
 * Cartel que sale al pillar el regalo: explica el sorteo (Sorteo del Niño, 3 últimas cifras)
 * y enseña el boleto del jugador. El servidor reparte el boleto y decide si gana.
 */
export default function RaffleCard({ onClose }) {
  const { t } = useTranslation();
  const ctaRef = useRef(null);
  const { status } = usePlayer();
  const clues = t('christmas.raffle.clues', { returnObjects: true });
  const clueList = Array.isArray(clues) ? clues.slice(0, clueDayIndex() + 1) : [];
  const todayClue = clueList[clueList.length - 1];
  const earlier = clueList.slice(0, -1).reverse();
  const [raffle, setRaffle] = useState(null); // null = aún sin datos
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (status !== 'ready') return undefined;
    let cancelled = false;
    fetchMyRaffle().then((r) => {
      if (cancelled) return;
      setRaffle(r);
      setFailed(!r);
    });
    return () => { cancelled = true; };
  }, [status]);

  useEffect(() => {
    ctaRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Qué enseña la caja del boleto y qué botón principal toca.
  let message;
  let cta = null;
  if (status === 'unavailable' || status === 'error' || failed) {
    message = t('christmas.raffle.unavailable');
  } else if (status === 'loading' || (status === 'ready' && !raffle)) {
    message = t('christmas.raffle.loading');
  } else if (status !== 'ready') {
    message = t('christmas.raffle.signIn');
    cta = { to: '/games?player=1', label: t('christmas.raffle.ctaTicket') };
  } else if (!raffle.ticket) {
    message = t('christmas.raffle.closed');
  } else if (raffle.winningNumber) {
    message = raffle.won
      ? t('christmas.raffle.won')
      : t('christmas.raffle.lost', { number: raffle.winningNumber });
    if (raffle.won) {
      cta = {
        to: `${CHRISTMAS.ctaPath}&boleto=${raffle.ticket}`,
        label: t('christmas.raffle.ctaClaim'),
      };
    }
  } else {
    message = isDrawDay() ? t('christmas.raffle.drawToday') : t('christmas.raffle.waiting');
  }

  return (
    <div className="xmas-raffle-backdrop" onClick={onClose}>
      <div
        className="xmas-raffle"
        role="dialog"
        aria-modal="true"
        aria-labelledby="xmas-raffle-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="xmas-raffle-close" onClick={onClose} aria-label={t('christmas.raffle.close')}>×</button>
        <div className="xmas-raffle-gift" aria-hidden="true"><GiftBox /></div>
        <p className="xmas-raffle-kicker">{t('christmas.raffle.caught')}</p>
        <h2 id="xmas-raffle-title">{t('christmas.raffle.title')}</h2>
        <p className="xmas-raffle-text">{t('christmas.raffle.text')}</p>
        {todayClue && (
          <div className="xmas-raffle-clue">
            <span className="xmas-raffle-clue-title">{t('christmas.raffle.clueTitle')}</span>
            <span>{todayClue}</span>
            {earlier.length > 0 && (
              <details className="xmas-raffle-earlier">
                <summary>{t('christmas.raffle.earlierClues')}</summary>
                <ul>{earlier.map((c) => <li key={c}>{c}</li>)}</ul>
              </details>
            )}
          </div>
        )}
        <div className="xmas-raffle-clue">
          <span className="xmas-raffle-clue-title">{t('christmas.raffle.ticketTitle')}</span>
          {raffle?.ticket && <span className="xmas-raffle-ticket" aria-label={raffle.ticket.split('').join(' ')}>{raffle.ticket}</span>}
          <span>{message}</span>
        </div>
        <div className="xmas-raffle-actions">
          {cta && (
            <Link ref={ctaRef} to={cta.to} className="xmas-raffle-cta" onClick={onClose}>
              {cta.label}
            </Link>
          )}
          <button type="button" className="xmas-raffle-later" ref={cta ? undefined : ctaRef} onClick={onClose}>
            {t('christmas.raffle.later')}
          </button>
        </div>
        <p className="xmas-raffle-foot">{t('christmas.raffle.footnote')}</p>
      </div>
    </div>
  );
}
