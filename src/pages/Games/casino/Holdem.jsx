import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeState } from '../../../lib/gameResume';
import { randomRng } from '../../../games/casino/cards';
import * as he from '../../../games/casino/holdem';
import { earn, setSeated, spend, useWallet } from '../../../games/casino/wallet';
import { sfx } from '../../../games/casino/sfx';
import CasinoBar from './CasinoBar';
import CasinoLounge from './CasinoLounge';
import PlayingCard from './PlayingCard';
import './Casino.css';

const GAME = 'holdem';
const BUY_INS = [200, 500, 1000, 2000];
const BOT_DELAY = 750;
const rng = randomRng();

const seatStyle = (k, n) => {
  const a = ((90 + (k * 360) / n) * Math.PI) / 180;
  return { left: `${50 + 43 * Math.cos(a)}%`, top: `${50 + 38 * Math.sin(a)}%` };
};

const Holdem = () => {
  const { t } = useTranslation();
  const wallet = useWallet();
  const [table, setTable] = useResumeState(GAME, 'table', null);
  const [bots, setBots] = useResumeState(GAME, 'bots', 3);
  const [buyIn, setBuyIn] = useResumeState(GAME, 'buyIn', 500);
  const [raiseTo, setRaiseTo] = useState(0);
  const [message, setMessage] = useState('');

  const name = (seat) => (seat.bot ? t(`games.casino.holdem.bots.${seat.id}`) : t('games.casino.holdem.you'));
  const you = table?.seats[0];
  const handOver = !table || table.street === 'showdown' || table.street === 'idle';
  const opt = table && table.toAct === 0 && !handOver ? he.options(table) : null;

  // Las monedas de la mesa siguen apuntadas en el monedero (por si se pierde la partida).
  useEffect(() => {
    if (!you) return;
    setSeated(GAME, handOver ? you.stack : you.stack + you.total);
  }, [you, handOver]);

  // Turno de un rival del ordenador.
  useEffect(() => {
    if (!table || handOver || table.toAct <= 0) return undefined;
    const id = setTimeout(() => {
      const decision = he.botDecision(table, rng);
      if (decision.type !== 'fold' && decision.type !== 'check') sfx.chip();
      setTable(he.act(table, decision));
    }, BOT_DELAY);
    return () => clearTimeout(id);
  }, [table, handOver, setTable]);

  // Sonidos al cambiar de calle y al terminar.
  const street = table?.street;
  const youWon = table?.results?.won?.[0] || 0;
  useEffect(() => {
    if (!street) return;
    if (street === 'showdown') {
      if (youWon > 0) sfx.win(youWon >= 500); else sfx.lose();
    } else sfx.card();
  }, [street, youWon]);

  const sit = () => {
    const amount = Math.min(buyIn, wallet.coins);
    if (amount < he.BIG_BLIND * 10) { setMessage(t('games.casino.notEnough')); return; }
    if (!spend(amount)) { setMessage(t('games.casino.notEnough')); return; }
    setMessage('');
    const fresh = he.newTable(bots, amount, rng);
    setSeated(GAME, amount);
    setTable(he.startHand(fresh, rng));
  };

  const nextHand = () => {
    if (!table || !handOver) return;
    if (you.stack <= 0) return;
    setTable(he.startHand(table, rng));
  };

  const rebuy = () => {
    const amount = Math.min(buyIn, wallet.coins);
    if (amount < he.BIG_BLIND * 10 || !spend(amount)) { setMessage(t('games.casino.notEnough')); return; }
    setMessage('');
    const s = { ...table, seats: table.seats.map((p, i) => (i === 0 ? { ...p, stack: amount, out: false } : p)) };
    setTable(he.startHand(s, rng));
  };

  const leave = () => {
    if (!handOver) return;
    earn(you.stack);
    setSeated(GAME, 0);
    setTable(null);
  };

  const doAct = (action) => {
    if (!opt) return;
    if (action.type === 'raise' || action.type === 'call') sfx.chip();
    setTable(he.act(table, action));
  };

  // Valor por defecto de la subida: el mínimo cada vez que nos toca.
  const minTo = opt?.minTo ?? 0;
  const maxTo = opt?.maxTo ?? 0;
  useEffect(() => { setRaiseTo(minTo); }, [minTo, table?.hand, table?.street]);

  if (!table) {
    return (
      <div className="casino casino-holdem">
        <CasinoBar seatGame={GAME} hasTable={false} />
        <div className="felt he-setup">
          <h3>{t('games.casino.holdem.setupTitle')}</h3>
          <p>{t('games.casino.holdem.setupText', { small: he.SMALL_BLIND, big: he.BIG_BLIND })}</p>
          <div className="he-setup-row">
            <span>{t('games.casino.holdem.opponents')}</span>
            <div className="casino-seg">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" aria-pressed={bots === n} className={bots === n ? 'on' : ''} onClick={() => setBots(n)}>{n}</button>
              ))}
            </div>
          </div>
          <div className="he-setup-row">
            <span>{t('games.casino.holdem.buyIn')}</span>
            <div className="casino-seg">
              {BUY_INS.map((n) => (
                <button key={n} type="button" aria-pressed={buyIn === n} className={buyIn === n ? 'on' : ''} disabled={n > wallet.coins && n !== BUY_INS[0]} onClick={() => setBuyIn(n)}>🪙 {n}</button>
              ))}
            </div>
          </div>
          {message && <p className="casino-warn" role="alert">{message}</p>}
          <button type="button" className="casino-btn casino-btn-main" onClick={sit} disabled={wallet.coins < he.BIG_BLIND * 10}>
            {t('games.casino.holdem.sit')}
          </button>
        </div>
        <details className="casino-rules">
          <summary>{t('games.casino.rules')}</summary>
          <p>{t('games.casino.holdem.rules')}</p>
          <p>{t('games.casino.holdem.ranking')}</p>
        </details>
        <p className="casino-fake">{t('games.casino.fake')}</p>
      </div>
    );
  }

  const results = table.results;
  const reveal = results?.showdown;
  const bestOf = (i) => results?.hands?.[i]?.best || [];
  const potTotal = he.pot(table);
  const n = table.seats.length;
  const lastLog = table.log.slice(-4);

  return (
    <div className="casino casino-holdem">
      <CasinoBar seatGame={GAME} hasTable />
      <div className="he-table felt">
        <div className="he-center">
          <div className="he-board">
            {[0, 1, 2, 3, 4].map((i) => (
              <PlayingCard key={i} card={table.board[i]} hidden={!table.board[i]} dim={!table.board[i]} highlight={reveal && results.won.some((w, s) => w > 0 && bestOf(s).includes(table.board[i]))} />
            ))}
          </div>
          <div className="he-pot">{t('games.casino.holdem.pot')}: 🪙 {results ? results.pots.reduce((a, p) => a + p.amount, 0) : potTotal}</div>
        </div>
        {table.seats.map((p, i) => {
          const showCards = i === 0 || (reveal && !p.folded && !p.out);
          const won = results?.won?.[i] || 0;
          return (
            <div
              key={`${p.id}-${i}`}
              className={`he-seat${i === table.toAct ? ' he-turn' : ''}${p.folded ? ' he-folded' : ''}${p.out ? ' he-out' : ''}${won ? ' he-winner' : ''}${i === 0 ? ' he-you' : ''}`}
              style={seatStyle(i, n)}
            >
              <div className="he-seat-cards">
                {p.cards.map((c, k) => (
                  <PlayingCard key={k} card={c} hidden={!showCards} small={i !== 0} highlight={reveal && won > 0 && bestOf(i).includes(c)} />
                ))}
              </div>
              <div className="he-seat-info">
                <span className="he-seat-name">
                  {p.bot ? `${he.BOT_EMOJI[p.id]} ` : '🙂 '}{name(p)}
                  {i === table.dealer && <span className="he-dealer" title={t('games.casino.holdem.dealerButton')}>D</span>}
                </span>
                <span className="he-seat-stack">🪙 {p.stack}</span>
                {p.bet > 0 && !results && <span className="he-seat-bet">{p.bet}</span>}
                {won > 0 && <span className="he-seat-won">+{won}</span>}
                {reveal && results.hands[i] && !p.folded && <span className="he-seat-hand">{t(`games.casino.holdem.hands.${results.hands[i].category}`)}</span>}
                {p.allIn && !results && <span className="he-seat-tag">{t('games.casino.holdem.allIn')}</span>}
              </div>
            </div>
          );
        })}
      </div>

      <ul className="he-log" aria-live="polite">
        {lastLog.map((l, k) => (
          <li key={`${table.hand}-${table.log.length}-${k}`}>
            {l.seat === 0
              ? t(`games.casino.holdem.logYou.${l.action}`, { count: l.amount })
              : t(`games.casino.holdem.log.${l.action}`, { name: name(table.seats[l.seat]), count: l.amount })}
          </li>
        ))}
      </ul>

      {results && (
        <div className="casino-outcome-box" role="status">
          {results.pots.map((p, k) => (
            <p key={k} className="casino-outcome">
              {t(`games.casino.holdem.${p.winners.length > 1 ? 'potSplit' : p.winners[0] === 0 ? 'potWonYou' : 'potWon'}`, {
                names: p.winners.map((w) => name(table.seats[w])).join(', '),
                count: p.amount,
                hand: results.showdown && results.hands[p.winners[0]] ? t(`games.casino.holdem.hands.${results.hands[p.winners[0]].category}`) : t('games.casino.holdem.everyoneFolded'),
              })}
            </p>
          ))}
        </div>
      )}
      {message && <p className="casino-warn" role="alert">{message}</p>}

      {opt && (
        <div className="he-actions">
          <div className="casino-actions">
            <button type="button" className="casino-btn" onClick={() => doAct({ type: 'fold' })}>{t('games.casino.holdem.fold')}</button>
            {opt.canCheck ? (
              <button type="button" className="casino-btn casino-btn-main" onClick={() => doAct({ type: 'check' })}>{t('games.casino.holdem.check')}</button>
            ) : (
              <button type="button" className="casino-btn casino-btn-main" onClick={() => doAct({ type: 'call' })}>{t('games.casino.holdem.call', { count: opt.toCall })}</button>
            )}
            {opt.canRaise && (
              <button type="button" className="casino-btn casino-btn-gold" onClick={() => doAct({ type: 'raise', to: raiseTo })}>
                {raiseTo >= maxTo ? t('games.casino.holdem.allIn') : t(opt.canCheck ? 'games.casino.holdem.betTo' : 'games.casino.holdem.raiseTo', { count: raiseTo })}
              </button>
            )}
          </div>
          {opt.canRaise && maxTo > minTo && (
            <div className="he-raise">
              <input
                type="range"
                min={minTo}
                max={maxTo}
                step={he.BIG_BLIND / 2}
                value={raiseTo}
                onChange={(e) => setRaiseTo(Number(e.target.value))}
                aria-label={t('games.casino.holdem.raiseAmount')}
              />
              <div className="he-quick">
                {[['halfPot', 0.5], ['pot', 1]].map(([k, f]) => {
                  const to = Math.max(minTo, Math.min(maxTo, table.currentBet + Math.round(opt.pot * f)));
                  return <button key={k} type="button" className="casino-btn casino-btn-ghost" onClick={() => setRaiseTo(to)}>{t(`games.casino.holdem.${k}`)}</button>;
                })}
                <button type="button" className="casino-btn casino-btn-ghost" onClick={() => setRaiseTo(maxTo)}>{t('games.casino.holdem.allIn')}</button>
              </div>
            </div>
          )}
        </div>
      )}
      {!opt && !handOver && <p className="he-wait">{t('games.casino.holdem.thinking', { name: name(table.seats[table.toAct] || you) })}</p>}

      {handOver && (
        <div className="casino-actions">
          {you.stack > 0 ? (
            <button type="button" className="casino-btn casino-btn-main" onClick={nextHand}>{t('games.casino.holdem.nextHand')}</button>
          ) : (
            <button type="button" className="casino-btn casino-btn-main" onClick={rebuy} disabled={wallet.coins < he.BIG_BLIND * 10}>
              {t('games.casino.holdem.rebuy', { count: Math.min(buyIn, wallet.coins) })}
            </button>
          )}
          <button type="button" className="casino-btn" onClick={leave}>{t('games.casino.holdem.leave', { count: you.stack })}</button>
        </div>
      )}
      <details className="casino-rules">
        <summary>{t('games.casino.rules')}</summary>
        <p>{t('games.casino.holdem.rules')}</p>
        <p>{t('games.casino.holdem.ranking')}</p>
      </details>
      <p className="casino-fake">{t('games.casino.fake')}</p>
    </div>
  );
};

const HoldemInLounge = () => <CasinoLounge><Holdem /></CasinoLounge>;

export default HoldemInLounge;
