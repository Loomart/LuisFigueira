import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { START_COINS, canRefill, refill, returnSeated, setMuted, useWallet } from '../../../games/casino/wallet';

/**
 * Barra común de los juegos de casino: saldo del monedero (monedas ficticias), récord, recarga gratis
 * cuando se acaba y botón de silencio. `inPlay` son monedas apostadas en este momento (se muestran aparte).
 * `seatGame`: si el juego tiene mesa (Hold'em) y no hay partida, devuelve al saldo lo que se quedó en ella.
 */
const CasinoBar = ({ inPlay = 0, seatGame = null, hasTable = true }) => {
  const { t } = useTranslation();
  const wallet = useWallet();
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!seatGame || hasTable) return;
    const back = returnSeated(seatGame);
    if (back) setNotice(t('games.casino.seatedBack', { count: back }));
  }, [seatGame, hasTable, t]);

  const seated = Object.values(wallet.seated).reduce((a, b) => a + b, 0);

  return (
    <div className="casino-bar">
      <div className="casino-balance" aria-live="polite">
        <span className="casino-coin" aria-hidden="true">🪙</span>
        <span className="casino-balance-value">{wallet.coins.toLocaleString()}</span>
        <span className="casino-balance-label">{t('games.casino.coins')}</span>
        {inPlay > 0 && <span className="casino-inplay">{t('games.casino.inPlay', { count: inPlay })}</span>}
        {seated > 0 && <span className="casino-inplay">{t('games.casino.onTable', { count: seated })}</span>}
      </div>
      <div className="casino-bar-right">
        <span className="casino-best" title={t('games.casino.bestHint')}>🏆 {wallet.best.toLocaleString()}</span>
        {canRefill(wallet) && inPlay === 0 && (
          <button type="button" className="casino-btn casino-btn-gold" onClick={() => { refill(); setNotice(''); }}>
            {t('games.casino.refill', { count: START_COINS })}
          </button>
        )}
        <button
          type="button"
          className="casino-icon-btn"
          onClick={() => setMuted(!wallet.muted)}
          aria-pressed={wallet.muted}
          aria-label={wallet.muted ? t('games.casino.unmute') : t('games.casino.mute')}
        >
          {wallet.muted ? '🔇' : '🔊'}
        </button>
      </div>
      {notice && <p className="casino-notice" role="status">{notice}</p>}
    </div>
  );
};

export default CasinoBar;
