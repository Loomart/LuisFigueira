import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CHRISTMAS, clueOfTheDay } from '../../config/christmas';
import GiftBox from './GiftBox';

/** Cartel que sale al pillar el regalo: invita al sorteo y da la pista del día. */
export default function RaffleCard({ onClose }) {
  const { t } = useTranslation();
  const ctaRef = useRef(null);
  const clues = t('christmas.raffle.clues', { returnObjects: true });
  const clue = Array.isArray(clues) ? clues[clueOfTheDay() % clues.length] : '';

  useEffect(() => {
    ctaRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
        <div className="xmas-raffle-clue">
          <span className="xmas-raffle-clue-title">{t('christmas.raffle.clueTitle')}</span>
          <span>{clue}</span>
        </div>
        <div className="xmas-raffle-actions">
          <Link ref={ctaRef} to={CHRISTMAS.ctaPath} className="xmas-raffle-cta" onClick={onClose}>
            {t('christmas.raffle.cta')}
          </Link>
          <button type="button" className="xmas-raffle-later" onClick={onClose}>
            {t('christmas.raffle.later')}
          </button>
        </div>
        <p className="xmas-raffle-foot">{t('christmas.raffle.footnote')}</p>
      </div>
    </div>
  );
}
