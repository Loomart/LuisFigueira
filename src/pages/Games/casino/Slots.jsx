import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeState } from '../../../lib/gameResume';
import { randomRng } from '../../../games/casino/cards';
import { COIN_STEPS, MACHINES, evaluateSpin, randomSymbol, spinGrid, totalBetOf } from '../../../games/casino/slots';
import { earn, spend, useWallet } from '../../../games/casino/wallet';
import { sfx } from '../../../games/casino/sfx';
import CasinoBar from './CasinoBar';
import CasinoLounge from './CasinoLounge';
import './Casino.css';

const rng = randomRng();
const AUTO_SPINS = 10;
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const Paytable = ({ m }) => {
  const { t } = useTranslation();
  const bet = totalBetOf(m, 1);
  return (
    <details className="casino-rules slot-paytable">
      <summary>{t('games.casino.slots.paytable')}</summary>
      <p>{t(`games.casino.slots.machines.${m.id}.paytable`)}</p>
      <table>
        <tbody>
          {Object.entries(m.symbols).filter(([, s]) => Object.keys(s.pays).length).reverse().map(([id, s]) => (
            <tr key={id}>
              <td className="slot-pt-sym">{s.art}</td>
              {Object.entries(s.pays).map(([n, x]) => <td key={n}>{n}× → {x}</td>)}
            </tr>
          ))}
          {m.wild && (
            <tr><td className="slot-pt-sym">{m.symbols[m.wild].art}</td><td colSpan={3}>{t('games.casino.slots.wild')}</td></tr>
          )}
          {m.scatter && (
            <tr>
              <td className="slot-pt-sym">{m.symbols[m.scatter.id].art}</td>
              <td colSpan={3}>
                {t('games.casino.slots.scatter', {
                  spins: m.scatter.spins[3], multiplier: m.scatter.multiplier,
                  pays: Object.entries(m.scatter.pays).map(([n, x]) => `${n}× → ${x * bet}`).join(' · '),
                })}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <p className="slot-pt-note">{t(m.mode === 'ways' ? 'games.casino.slots.waysNote' : 'games.casino.slots.linesNote', { count: m.lines.length, units: m.betUnits })}</p>
    </details>
  );
};

const SlotMachine = ({ machineId }) => {
  const { t } = useTranslation();
  const m = MACHINES[machineId];
  const wallet = useWallet();
  const [coin, setCoin] = useResumeState(machineId, 'coin', 1);
  const [grid, setGrid] = useResumeState(machineId, 'grid', () => spinGrid(m, rng));
  const [last, setLast] = useResumeState(machineId, 'last', null); // resultado de la última tirada
  const [free, setFree] = useResumeState(machineId, 'free', { left: 0, coin: 1, won: 0 });
  const [auto, setAuto] = useState(0);
  const [stopped, setStopped] = useState(m.reels); // rodillos ya parados (m.reels = ninguno girando)
  const [blur, setBlur] = useState(null);
  const [target, setTarget] = useState(null); // rodillos que van a salir
  const [message, setMessage] = useState('');
  const pending = useRef(null);
  const timers = useRef([]);

  const spinning = stopped < m.reels;
  const bet = totalBetOf(m, coin);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    if (pending.current) {
      earn(pending.current.total);
      pending.current = null;
    }
  }, []);

  // Mientras giran, los rodillos sin parar muestran símbolos al azar.
  useEffect(() => {
    if (!spinning) { setBlur(null); return undefined; }
    const id = setInterval(() => {
      setBlur(Array.from({ length: m.reels }, (_, r) => Array.from({ length: m.rows }, () => randomSymbol(m, r, Math.random))));
    }, 70);
    return () => clearInterval(id);
  }, [spinning, m]);

  const spin = useCallback(() => {
    if (spinning) return;
    const isFree = free.left > 0;
    const useCoin = isFree ? free.coin : coin;
    if (!isFree && !spend(totalBetOf(m, useCoin))) {
      setMessage(t('games.casino.notEnough'));
      setAuto(0);
      return;
    }
    setMessage('');
    const g = spinGrid(m, rng);
    const result = evaluateSpin(m, g, useCoin, isFree ? m.scatter.multiplier : 1);
    pending.current = result;
    setTarget(g);
    setLast(null);
    setStopped(0);
    if (isFree) setFree({ ...free, left: free.left - 1 });
    const fast = reduced();
    const first = fast ? 150 : 550;
    const step = fast ? 60 : 230;
    timers.current = [];
    for (let r = 0; r < m.reels; r++) {
      timers.current.push(setTimeout(() => {
        sfx.stop();
        setStopped(r + 1);
        if (r === m.reels - 1) {
          setGrid(g);
          if (pending.current) earn(pending.current.total);
          pending.current = null;
          setLast({ ...result, free: isFree, coin: useCoin });
          if (result.total > 0) sfx.win(result.total >= totalBetOf(m, useCoin) * 10);
          setFree((f) => ({
            left: f.left + result.scatter.spins,
            coin: result.scatter.spins && !isFree ? useCoin : f.coin,
            won: (isFree ? f.won : 0) + (isFree ? result.total : 0),
          }));
        }
      }, first + r * step));
    }
  }, [spinning, free, coin, m, t, setLast, setFree, setGrid]);

  // Tiradas gratis y automáticas: la siguiente sale sola tras una pausa.
  useEffect(() => {
    if (spinning) return undefined;
    if (free.left <= 0 && auto <= 0) return undefined;
    const id = setTimeout(() => {
      if (free.left <= 0) setAuto((a) => a - 1);
      spin();
    }, last?.total ? 1100 : 550);
    return () => clearTimeout(id);
  }, [spinning, free.left, auto, spin, last]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        if (e.target?.tagName === 'BUTTON' || e.target?.tagName === 'SUMMARY') return;
        e.preventDefault();
        spin();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spin]);

  const winCells = new Set();
  if (last && !spinning) {
    last.wins.forEach((w) => w.cells.forEach(([r, row]) => winCells.add(`${r}-${row}`)));
    last.scatter.cells.forEach(([r, row]) => winCells.add(`${r}-${row}`));
  }

  const show = (r, row) => {
    if (spinning && r >= stopped && blur) return blur[r][row];
    if (spinning && r < stopped && target) return target[r][row];
    return grid[r][row];
  };

  const coinIdx = COIN_STEPS.indexOf(coin);
  const changeCoin = (d) => {
    const next = COIN_STEPS[Math.max(0, Math.min(COIN_STEPS.length - 1, coinIdx + d))];
    if (next) setCoin(next);
  };

  return (
    <div className={`casino slot slot-${machineId}`}>
      <CasinoBar inPlay={0} />
      <div className="slot-cabinet">
        <div className="slot-title">{t(`games.items.${machineId}.title`)}</div>
        <div className="slot-window" style={{ '--reels': m.reels }}>
          {Array.from({ length: m.reels }, (_, r) => (
            <div key={r} className={`slot-reel${spinning && r >= stopped ? ' is-spinning' : ''}`}>
              {Array.from({ length: m.rows }, (_, row) => (
                <span key={row} className={`slot-cell${winCells.has(`${r}-${row}`) ? ' is-win' : ''}`}>
                  {m.symbols[show(r, row)]?.art}
                </span>
              ))}
            </div>
          ))}
          {m.mode === 'lines' && m.reels === 3 && <span className="slot-midline" aria-hidden="true" />}
        </div>
        <div className="slot-status" role="status" aria-live="polite">
          {free.left > 0 && <span className="slot-free">{t('games.casino.slots.freeLeft', { count: free.left, multiplier: m.scatter.multiplier })}</span>}
          {!spinning && last && (
            last.total > 0
              ? <span className="slot-win">{t('games.casino.win', { count: last.total })}</span>
              : <span className="slot-nowin">{t('games.casino.slots.noWin')}</span>
          )}
          {!spinning && last?.scatter.spins > 0 && <span className="slot-free">{t('games.casino.slots.freeWon', { count: last.scatter.spins })}</span>}
          {!spinning && free.left === 0 && free.won > 0 && last?.free && <span className="slot-free">{t('games.casino.slots.freeTotal', { count: free.won })}</span>}
        </div>
      </div>

      {message && <p className="casino-warn" role="alert">{message}</p>}

      <div className="slot-controls">
        <div className="slot-bet">
          <button type="button" className="casino-icon-btn" onClick={() => changeCoin(-1)} disabled={spinning || free.left > 0 || coinIdx <= 0} aria-label={t('games.casino.slots.less')}>−</button>
          <div className="slot-bet-text">
            <span>{t('games.casino.slots.totalBet')}</span>
            <strong>🪙 {bet}</strong>
          </div>
          <button type="button" className="casino-icon-btn" onClick={() => changeCoin(1)} disabled={spinning || free.left > 0 || coinIdx >= COIN_STEPS.length - 1} aria-label={t('games.casino.slots.more')}>+</button>
        </div>
        <button type="button" className="slot-spin" onClick={spin} disabled={spinning || (free.left <= 0 && wallet.coins < bet)}>
          {free.left > 0 ? t('games.casino.slots.free') : t('games.casino.slots.spin')}
        </button>
        <button
          type="button"
          className={`casino-btn${auto > 0 ? ' casino-btn-gold' : ''}`}
          onClick={() => setAuto(auto > 0 ? 0 : AUTO_SPINS)}
          disabled={free.left > 0}
        >
          {auto > 0 ? t('games.casino.slots.stopAuto', { count: auto }) : t('games.casino.slots.auto', { count: AUTO_SPINS })}
        </button>
      </div>
      <Paytable m={m} />
      <p className="casino-fake">{t('games.casino.fake')}</p>
    </div>
  );
};

export const SlotFruits = () => <CasinoLounge><SlotMachine machineId="slotFruits" /></CasinoLounge>;
export const SlotPirate = () => <CasinoLounge><SlotMachine machineId="slotPirate" /></CasinoLounge>;
export const SlotCosmic = () => <CasinoLounge><SlotMachine machineId="slotCosmic" /></CasinoLounge>;
export default SlotFruits;
