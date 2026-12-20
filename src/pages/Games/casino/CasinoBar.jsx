import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LOAN_AMOUNT, canRepay, loanStatus, repayLoan, returnSeated, setMuted, takeLoan, useWallet } from '../../../games/casino/wallet';

/**
 * Barra común de los juegos de casino: saldo del monedero (monedas ficticias), récord, préstamo (uno al
 * día) cuando se acaba, deuda y devolverla, y botón de silencio. `inPlay` son monedas apostadas en este momento (se muestran aparte).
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
  const loan = inPlay === 0 ? loanStatus(wallet) : null;

  return (
    <div className="casino-bar">
      <div className="casino-balance" aria-live="polite">
        <span className="casino-coin" aria-hidden="true">🪙</span>
        <span className="casino-balance-value">{wallet.coins.toLocaleString()}</span>
        <span className="casino-balance-label">{t('games.casino.coins')}</span>
        {inPlay > 0 && <span className="casino-inplay">{t('games.casino.inPlay', { count: inPlay })}</span>}
        {seated > 0 && <span className="casino-inplay">{t('games.casino.onTable', { count: seated })}</span>}
        {wallet.debt > 0 && <span className="casino-inplay casino-debt">{t('games.casino.debt', { count: wallet.debt })}</span>}
      </div>
      <div className="casino-bar-right">
        <span className="casino-best" title={t('games.casino.bestHint')}>🏆 {wallet.best.toLocaleString()}</span>
        {loan === 'available' && (
          <button
            type="button"
            className="casino-btn casino-btn-gold"
            onClick={() => { if (takeLoan()) setNotice(t('games.casino.loanTaken', { count: LOAN_AMOUNT })); }}
          >
            🏦 {t('games.casino.loan', { count: LOAN_AMOUNT })}
          </button>
        )}
        {canRepay(wallet) && inPlay === 0 && (
          <button
            type="button"
            className="casino-btn casino-btn-ghost casino-btn-light"
            onClick={() => { const d = wallet.debt; if (repayLoan()) setNotice(t('games.casino.repaid', { count: d })); }}
          >
            {t('games.casino.repay', { count: wallet.debt })}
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
      {loan === 'tomorrow' && <p className="casino-notice casino-rest" role="status">{t('games.casino.loanTomorrow')}</p>}
      {notice && <p className="casino-notice" role="status">{notice}</p>}
    </div>
  );
};

export default CasinoBar;
