import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeState } from '../../../lib/gameResume';
import { randomRng } from '../../../games/casino/cards';
import * as bj from '../../../games/casino/blackjack';
import { earn, spend, useWallet } from '../../../games/casino/wallet';
import { sfx } from '../../../games/casino/sfx';
import { hasWebGL } from '../../../games/casino/croupier3d/webgl';
import CasinoBar from './CasinoBar';
import CasinoLounge from './CasinoLounge';
import ChipPicker from './ChipPicker';
import PlayingCard from './PlayingCard';
import './Casino.css';

const Croupier3D = lazy(() => import('./Croupier3D'));

const GAME = 'blackjack';
const rng = randomRng();

const Total = ({ cards }) => {
  if (!cards.length) return null;
  const { total, soft } = bj.handValue(cards);
  return <span className="bj-total">{soft && total < 21 ? `${total - 10}/${total}` : total}</span>;
};

const Blackjack = () => {
  const { t } = useTranslation();
  const wallet = useWallet();
  const [table, setTable] = useResumeState(GAME, 'table', () => bj.newTable(rng));
  const [bet, setBet] = useResumeState(GAME, 'bet', 0);
  const [chip, setChip] = useResumeState(GAME, 'chip', 5);
  const [hint, setHint] = useState('');
  const [message, setMessage] = useState('');
  // Mesa 3D con croupier (si el navegador tiene WebGL) o la mesa 2D de siempre.
  const [canUse3d, setCanUse3d] = useState(hasWebGL);
  const [want3d, setWant3d] = useResumeState(GAME, 'view3d', true);
  const use3d = canUse3d && want3d;
  // Mientras el croupier reparte no se enseñan totales ni resultados.
  const [busy, setBusy] = useState(false);
  const dealing = use3d && busy;

  const playing = table.phase === 'play';
  const done = table.phase === 'done';
  const staked = playing ? table.hands.reduce((a, h) => a + h.bet, 0) : 0;

  // Al terminar una mano se cobra lo ganado (una sola vez, también si se vuelve a abrir el juego).
  // El sonido de ganar o perder espera a que el croupier termine de repartir.
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (table.phase !== 'done' || table.paidOut) return;
    earn(table.returned);
    setTable({ ...table, paidOut: true });
    setResult({ net: table.net, bj: table.hands.some((h) => h.result === 'blackjack') });
  }, [table, setTable]);
  useEffect(() => {
    if (!result || dealing) return;
    if (result.net > 0) sfx.win(result.bj);
    else if (result.net < 0) sfx.lose();
    setResult(null);
  }, [result, dealing]);

  // Lo que el croupier 3D tiene que poner en la mesa.
  const view = useMemo(() => ({
    round: table.round || 0,
    dealer: table.dealer,
    hidden: table.phase === 'play',
    hands: table.hands.map((h) => ({ cards: h.cards, bet: h.bet, result: h.result })),
  }), [table]);
  const onSound = useMemo(() => ({ card: () => sfx.card(), chip: () => sfx.chip() }), []);

  const addChip = () => {
    if (playing) return;
    if (bet + chip > wallet.coins) { setMessage(t('games.casino.notEnough')); return; }
    setMessage('');
    sfx.chip();
    setBet(bet + chip);
  };

  const deal = () => {
    const amount = bet || 0;
    if (!amount) return;
    if (!spend(amount)) { setMessage(t('games.casino.notEnough')); return; }
    setMessage('');
    setHint('');
    if (use3d) setBusy(true); else sfx.card();
    setTable(bj.deal({ ...table, paidOut: false, round: (table.round || 0) + 1 }, amount, rng));
  };

  const run = (fn, extra = 0) => {
    if (extra && !spend(extra)) { setMessage(t('games.casino.notEnough')); return; }
    setMessage('');
    setHint('');
    if (use3d) setBusy(true); else sfx.card();
    setTable(fn(table, rng));
  };

  const current = playing ? table.hands[table.active] : null;
  const canDbl = playing && bj.canDouble(table) && wallet.coins >= current.bet;
  const canSpl = playing && bj.canSplit(table) && wallet.coins >= current.bet;

  const showHint = () => {
    if (!current) return;
    const move = bj.basicStrategy(current.cards, table.dealer[0], { canDbl: bj.canDouble(table), canSpl: bj.canSplit(table) });
    setHint(t('games.casino.blackjack.hintSays', { move: t(`games.casino.blackjack.${move}`) }));
  };

  // Atajos de teclado (y de mando): P pedir, Espacio plantarse, D doblar, S separar.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.tagName === 'INPUT') return;
      if (!playing) return;
      const k = e.key.toLowerCase();
      if (k === 'h' || k === 'p') run(bj.hit);
      else if (k === ' ' || k === 'enter') { e.preventDefault(); run(bj.stand); }
      else if (k === 'd' && canDbl) run(bj.double, current.bet);
      else if (k === 's' && canSpl) run(bj.split, current.bet);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const dealerHidden = playing;
  const dealerCards = table.dealer;

  return (
    <div className="casino casino-blackjack">
      <CasinoBar inPlay={staked || (!playing ? bet : 0)} />
      {use3d ? (
        <div className="felt bj-felt bj-felt-3d">
          <Suspense fallback={<div className="bj-3d bj-3d-loading" />}>
            <Croupier3D view={view} onBusy={setBusy} onSound={onSound} onFail={() => setCanUse3d(false)} />
          </Suspense>
          {dealerCards.length > 0 && !dealing && (
            <span className="bj-3d-dealer">
              {t('games.casino.blackjack.dealer')}{' '}
              {dealerHidden ? <span className="bj-total">{bj.cardValue(dealerCards[0])}</span> : <Total cards={dealerCards} />}
            </span>
          )}
          <div className="bj-3d-hands">
            {table.hands.map((h, i) => (
              <div key={i} className={`bj-hand-info bj-3d-hand${playing && i === table.active && !dealing ? ' bj-active' : ''}${h.result && !dealing ? ` bj-${h.result}` : ''}`}>
                {!dealing && <Total cards={h.cards} />}
                <span className="bj-bet">🪙 {h.bet}</span>
                {h.result && !dealing && (
                  <span className="bj-result">
                    {t(`games.casino.blackjack.results.${h.result}`)}
                    {h.returned > h.bet ? ` +${h.returned - h.bet}` : ''}
                  </span>
                )}
              </div>
            ))}
            {!table.hands.length && <p className="bj-empty">{t('games.casino.blackjack.placeBet')}</p>}
          </div>
          <button type="button" className="casino-btn casino-btn-ghost bj-view-toggle" onClick={() => setWant3d(false)}>
            {t('games.casino.blackjack.view2d')}
          </button>
        </div>
      ) : (
        <div className="felt bj-felt">
          {canUse3d && (
            <button type="button" className="casino-btn casino-btn-ghost bj-view-toggle" onClick={() => setWant3d(true)}>
              {t('games.casino.blackjack.view3d')}
            </button>
          )}
          <div className="bj-row">
            <span className="bj-who">{t('games.casino.blackjack.dealer')}</span>
            <div className="bj-cards">
              {dealerCards.map((c, i) => <PlayingCard key={i} card={c} hidden={dealerHidden && i === 1} delay={i * 80} />)}
            </div>
            {dealerCards.length > 0 && (dealerHidden ? <span className="bj-total">{bj.cardValue(dealerCards[0])}</span> : <Total cards={dealerCards} />)}
          </div>
          <p className="bj-rule">{t('games.casino.blackjack.tableRule')}</p>
          <div className="bj-hands">
            {table.hands.map((h, i) => (
              <div key={i} className={`bj-hand${playing && i === table.active ? ' bj-active' : ''}${h.result ? ` bj-${h.result}` : ''}`}>
                <div className="bj-cards">
                  {h.cards.map((c, k) => <PlayingCard key={k} card={c} delay={k * 80} />)}
                </div>
                <div className="bj-hand-info">
                  <Total cards={h.cards} />
                  <span className="bj-bet">🪙 {h.bet}</span>
                  {h.result && (
                    <span className="bj-result">
                      {t(`games.casino.blackjack.results.${h.result}`)}
                      {h.returned > h.bet ? ` +${h.returned - h.bet}` : ''}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {!table.hands.length && <p className="bj-empty">{t('games.casino.blackjack.placeBet')}</p>}
          </div>
        </div>
      )}

      {hint && <p className="casino-tip" role="status">💡 {hint}</p>}
      {message && <p className="casino-warn" role="alert">{message}</p>}

      {playing ? (
        <div className="casino-actions">
          <button type="button" className="casino-btn casino-btn-main" onClick={() => run(bj.hit)}>{t('games.casino.blackjack.hit')}</button>
          <button type="button" className="casino-btn casino-btn-main" onClick={() => run(bj.stand)}>{t('games.casino.blackjack.stand')}</button>
          <button type="button" className="casino-btn" disabled={!canDbl} onClick={() => run(bj.double, current.bet)}>{t('games.casino.blackjack.double')}</button>
          <button type="button" className="casino-btn" disabled={!canSpl} onClick={() => run(bj.split, current.bet)}>{t('games.casino.blackjack.split')}</button>
          <button type="button" className="casino-btn casino-btn-ghost" onClick={showHint}>💡 {t('games.casino.blackjack.hint')}</button>
        </div>
      ) : (
        <div className="bj-betting">
          {done && !dealing && (
            <p className={`casino-outcome ${table.net > 0 ? 'is-win' : table.net < 0 ? 'is-lose' : ''}`} role="status">
              {table.net > 0 ? t('games.casino.win', { count: table.net }) : table.net < 0 ? t('games.casino.lose', { count: -table.net }) : t('games.casino.blackjack.results.push')}
            </p>
          )}
          <div className="bj-bet-line">
            <span>{t('games.casino.bet')}: <strong>🪙 {bet}</strong></span>
            <button type="button" className="casino-btn casino-btn-ghost" onClick={() => setBet(0)} disabled={!bet}>{t('games.casino.roulette.clear')}</button>
          </div>
          <ChipPicker value={chip} onChange={(v) => { setChip(v); }} />
          <div className="casino-actions">
            <button type="button" className="casino-btn" onClick={addChip}>+ {chip}</button>
            <button type="button" className="casino-btn casino-btn-main" onClick={deal} disabled={!bet || bet > wallet.coins}>
              {t('games.casino.blackjack.deal')}
            </button>
          </div>
        </div>
      )}
      <details className="casino-rules">
        <summary>{t('games.casino.rules')}</summary>
        <p>{t('games.casino.blackjack.rules')}</p>
        <p>{t('games.casino.blackjack.keys')}</p>
      </details>
      <p className="casino-fake">{t('games.casino.fake')}</p>
    </div>
  );
};

const BlackjackInLounge = () => <CasinoLounge><Blackjack /></CasinoLounge>;

export default BlackjackInLounge;
