import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeState } from '../../../lib/gameResume';
import { WHEEL, colorOf, payoutOf, settle, spinNumber, totalBet } from '../../../games/casino/roulette';
import { randomRng } from '../../../games/casino/cards';
import { earn, spend, useWallet } from '../../../games/casino/wallet';
import { sfx } from '../../../games/casino/sfx';
import CasinoBar from './CasinoBar';
import CasinoLounge from './CasinoLounge';
import ChipPicker from './ChipPicker';
import { chipColor } from './chips';
import './Casino.css';

const GAME = 'roulette';
const SECTOR = 360 / WHEEL.length;
const SPIN_MS = 4800;
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Rueda en SVG: 37 sectores, el 0 arriba. Girar la rueda -i·SECTOR deja el sector i bajo la flecha.
const Wheel = ({ rotation, spinning, ball }) => {
  const r = 100;
  const sectors = WHEEL.map((n, i) => {
    const a0 = ((i - 0.5) * SECTOR - 90) * (Math.PI / 180);
    const a1 = ((i + 0.5) * SECTOR - 90) * (Math.PI / 180);
    const p = (a, rr) => `${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`;
    const fill = n === 0 ? '#15803d' : colorOf(n) === 'red' ? '#b91c1c' : '#111827';
    return (
      <g key={n}>
        <path d={`M ${p(a0, 62)} L ${p(a0, r)} A ${r} ${r} 0 0 1 ${p(a1, r)} L ${p(a1, 62)} A 62 62 0 0 0 ${p(a0, 62)} Z`} fill={fill} stroke="#d4af37" strokeWidth="0.6" />
        <text
          x="0" y={-86} fill="#fff" fontSize="8.5" fontWeight="700" textAnchor="middle" dominantBaseline="middle"
          transform={`rotate(${i * SECTOR})`}
        >
          {n}
        </text>
      </g>
    );
  });
  return (
    <div className="rl-wheel-wrap">
      <span className="rl-pointer" aria-hidden="true">▼</span>
      <svg viewBox="-108 -108 216 216" className="rl-wheel" aria-hidden="true">
        <circle r="107" fill="#5b3a1a" stroke="#d4af37" strokeWidth="2" />
        <g
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? `transform ${reduced() ? 600 : SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.15, 1)` : 'none',
          }}
        >
          {sectors}
          <circle r="62" fill="#7c4a1e" stroke="#d4af37" strokeWidth="1.5" />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x="-3" y="-48" width="6" height="96" rx="3" fill="#d4af37" transform={`rotate(${k * 45})`} />
          ))}
          <circle r="12" fill="#d4af37" />
        </g>
        {ball && <circle cx="0" cy="-74" r="5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />}
      </svg>
    </div>
  );
};

const Chip = ({ amount }) => (amount > 0 ? <span className="rl-chip" style={{ '--chip': chipColor(amount) }}>{amount >= 1000 ? `${Math.floor(amount / 1000)}k` : amount}</span> : null);

const Roulette = () => {
  const { t } = useTranslation();
  const wallet = useWallet();
  const [bets, setBets] = useResumeState(GAME, 'bets', {});
  const [lastBets, setLastBets] = useResumeState(GAME, 'lastBets', {});
  const [history, setHistory] = useResumeState(GAME, 'history', []);
  const [rotation, setRotation] = useResumeState(GAME, 'rotation', 0);
  const [result, setResult] = useResumeState(GAME, 'result', null); // { n, won, winners, staked }
  const [chip, setChip] = useResumeState(GAME, 'chip', 5);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(null);
  const timer = useRef(null);

  // Si se cierra el juego con la bola girando, el premio se cobra igual.
  useEffect(() => () => {
    clearTimeout(timer.current);
    if (pending.current) {
      earn(pending.current.returned);
      pending.current = null;
    }
  }, []);

  const staked = totalBet(bets);
  const available = wallet.coins - staked;

  const place = (id) => {
    if (spinning) return;
    if (chip > available) { setMessage(t('games.casino.notEnough')); return; }
    setMessage('');
    setResult(null);
    sfx.chip();
    setBets({ ...bets, [id]: (bets[id] || 0) + chip });
  };

  const clear = () => { if (!spinning) { setBets({}); setResult(null); } };
  const repeat = () => {
    if (spinning) return;
    const need = totalBet(lastBets);
    if (!need) return;
    if (need > wallet.coins) { setMessage(t('games.casino.notEnough')); return; }
    setMessage('');
    setResult(null);
    sfx.chip();
    setBets({ ...lastBets });
  };
  const doubleAll = () => {
    if (spinning || !staked) return;
    if (staked * 2 > wallet.coins) { setMessage(t('games.casino.notEnough')); return; }
    sfx.chip();
    setBets(Object.fromEntries(Object.entries(bets).map(([k, v]) => [k, v * 2])));
  };

  const spin = () => {
    if (spinning || !staked) return;
    if (!spend(staked)) { setMessage(t('games.casino.notEnough')); return; }
    const n = spinNumber(randomRng());
    const outcome = settle(bets, n);
    const idx = WHEEL.indexOf(n);
    const target = -idx * SECTOR;
    const base = rotation - (((rotation % 360) + 360) % 360);
    const next = base - 360 * 5 + ((target % 360) + 360) % 360 - 360;
    pending.current = { returned: outcome.returned };
    setResult(null);
    setMessage('');
    setSpinning(true);
    setRotation(next);
    const placed = bets;
    timer.current = setTimeout(() => {
      if (pending.current) earn(pending.current.returned);
      pending.current = null;
      setSpinning(false);
      setHistory([n, ...history].slice(0, 14));
      setResult({ n, won: outcome.returned, winners: outcome.winners, staked });
      setLastBets(placed);
      setBets({});
      if (outcome.returned > 0) sfx.win(outcome.returned >= staked * 10); else sfx.lose();
    }, reduced() ? 700 : SPIN_MS + 100);
  };

  const cell = (id, label, extra = '', style) => {
    const win = result?.winners.includes(id) || (id.startsWith('n:') && result && Number(id.slice(2)) === result.n);
    return (
      <button
        key={id}
        type="button"
        className={`rl-cell ${extra}${win ? ' rl-win' : ''}`}
        style={style}
        onClick={() => place(id)}
        aria-label={`${t(`games.casino.roulette.betNames.${id.split(':')[0]}`, { n: id.split(':')[1] })} · ${t('games.casino.roulette.pays', { count: payoutOf(id) })}${bets[id] ? ` · ${t('games.casino.bet')} ${bets[id]}` : ''}`}
      >
        <span className="rl-cell-label">{label}</span>
        <Chip amount={bets[id]} />
      </button>
    );
  };

  const numbers = [];
  for (let n = 1; n <= 36; n++) {
    const row = Math.ceil(n / 3) + 1;
    const col = ((n - 1) % 3) + 3;
    numbers.push(cell(`n:${n}`, n, `rl-num rl-${colorOf(n)}`, { gridRow: row, gridColumn: col }));
  }
  const outside = [
    ['low', '1-18'], ['even', t('games.casino.roulette.even')], ['red', '◆'], ['black', '◆'], ['odd', t('games.casino.roulette.odd')], ['high', '19-36'],
  ];

  return (
    <div className="casino casino-roulette">
      <CasinoBar inPlay={staked} />
      <div className="rl-layout">
        <div className="rl-left">
          <Wheel rotation={rotation} spinning={spinning} ball={!spinning && result} />
          <div className="rl-result" role="status" aria-live="polite">
            {spinning && <span className="rl-rolling">{t('games.casino.roulette.noMoreBets')}</span>}
            {!spinning && result && (
              <>
                <span className={`rl-badge rl-${colorOf(result.n)}`}>{result.n}</span>
                <span>
                  {result.won > 0
                    ? t('games.casino.win', { count: result.won })
                    : t('games.casino.roulette.lost', { count: result.staked })}
                </span>
              </>
            )}
            {!spinning && !result && <span className="rl-hint">{t('games.casino.roulette.help')}</span>}
          </div>
          {history.length > 0 && (
            <div className="rl-history" aria-label={t('games.casino.roulette.history')}>
              {history.map((n, i) => <span key={i} className={`rl-badge rl-badge-sm rl-${colorOf(n)}`}>{n}</span>)}
            </div>
          )}
        </div>

        <div className="rl-right">
          <div className="rl-table">
            {cell('n:0', '0', 'rl-num rl-green rl-zero', { gridRow: 1, gridColumn: '3 / span 3' })}
            {numbers}
            {[1, 2, 3].map((d) => cell(`dozen:${d}`, t('games.casino.roulette.dozenShort', { n: d }), 'rl-out rl-dozen', { gridRow: `${(d - 1) * 4 + 2} / span 4`, gridColumn: 2 }))}
            {outside.map(([id, label], k) => cell(id, label, `rl-out rl-side${id === 'red' ? ' rl-red-text' : ''}${id === 'black' ? ' rl-black-text' : ''}`, { gridRow: `${k * 2 + 2} / span 2`, gridColumn: 1 }))}
            {[1, 2, 3].map((c) => cell(`column:${c}`, '2:1', 'rl-out', { gridRow: 14, gridColumn: c + 2 }))}
          </div>
          <ChipPicker value={chip} onChange={setChip} />
          {message && <p className="casino-warn" role="alert">{message}</p>}
          <div className="casino-actions">
            <button type="button" className="casino-btn" onClick={clear} disabled={spinning || !staked}>{t('games.casino.roulette.clear')}</button>
            <button type="button" className="casino-btn" onClick={repeat} disabled={spinning || staked > 0 || !totalBet(lastBets)}>{t('games.casino.roulette.repeat')}</button>
            <button type="button" className="casino-btn" onClick={doubleAll} disabled={spinning || !staked}>×2</button>
            <button type="button" className="casino-btn casino-btn-main" onClick={spin} disabled={spinning || !staked}>
              {t('games.casino.roulette.spin')}
            </button>
          </div>
        </div>
      </div>
      <p className="casino-fake">{t('games.casino.fake')}</p>
    </div>
  );
};

const RouletteInLounge = () => <CasinoLounge><Roulette /></CasinoLounge>;

export default RouletteInLounge;
