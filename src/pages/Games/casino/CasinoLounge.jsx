import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeState } from '../../../lib/gameResume';
import {
  DRINKS, EVAPORATE, EVAPORATE_MS, SIP, WAITER_EVERY_MS, WAITER_FIRST_MS, WAITER_WAIT_MS,
  drinkById, orderDrink, randomWalker,
} from '../../../games/casino/lounge';
import { useWallet } from '../../../games/casino/wallet';
import { sfx } from '../../../games/casino/sfx';
import './CasinoLounge.css';

const WALK_MS = 2400; // lo que tarda el camarero en entrar o salir (igual que la transición CSS)
const MAX_WALKERS = 7;

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const STILL_PEOPLE = [
  { key: 's1', who: '🧑‍💼', carry: '', lane: 0, x: 12 },
  { key: 's2', who: '💃', carry: '', lane: 1, x: 38 },
  { key: 's3', who: '👵', carry: '🛍️', lane: 0, x: 64 },
];

/** Gente que cruza el salón (decoración, aria-hidden). */
const Walkers = ({ still }) => {
  const [people, setPeople] = useState([]);
  const nextKey = useRef(0);

  useEffect(() => {
    if (still) return undefined;
    const add = (offset = 0) => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setPeople((list) => {
        if (list.length >= MAX_WALKERS) return list;
        nextKey.current += 1;
        const w = randomWalker();
        return [...list, { ...w, key: nextKey.current, delay: -offset * w.seconds }];
      });
    };
    // Que el salón no empiece vacío: dos personas ya a medio camino.
    add(0.25);
    add(0.5);
    add(0.75);
    let timer;
    const loop = () => {
      timer = setTimeout(() => { add(); loop(); }, 1800 + Math.random() * 2700);
    };
    loop();
    return () => clearTimeout(timer);
  }, [still]);

  const gone = (key) => setPeople((list) => list.filter((p) => p.key !== key));
  const list = still ? STILL_PEOPLE : people;

  return (
    <div className="lounge-walkers" aria-hidden="true">
      {list.map((p) => (
        <span
          key={p.key}
          className={`lounge-walker lane-${p.lane}${p.toRight ? ' to-right' : ''}`}
          style={still ? { left: `${p.x}%` } : { animationDuration: `${p.seconds}s`, animationDelay: `${p.delay || 0}s` }}
          onAnimationEnd={(e) => { if (e.animationName === 'loungeCross') gone(p.key); }}
        >
          <span className="lounge-walker-body">{p.who}</span>
          {p.carry && <span className="lounge-walker-carry">{p.carry}</span>}
        </span>
      ))}
    </div>
  );
};

/**
 * Salón de casino alrededor de un juego: pared con luces, gente que pasa, y un camarero que de vez en
 * cuando (o con la campanilla) viene a ofrecer algo del bar, pagado con las monedas ficticias del monedero.
 * La bebida queda en la mesa (se recuerda con useResumeState) y se va acabando a sorbos.
 */
const CasinoLounge = ({ children }) => {
  const { t } = useTranslation();
  const wallet = useWallet();
  const [still] = useState(reducedMotion);
  // away → coming → waiting (carta abierta) → serving → leaving → away
  const [waiter, setWaiterState] = useState('away');
  const waiterRef = useRef('away');
  const setWaiter = useCallback((w) => { waiterRef.current = w; setWaiterState(w); }, []);
  const [say, setSay] = useState('');
  const [drink, setDrink] = useResumeState('casinoLounge', 'drink', null);
  const timers = useRef([]);
  const menuRef = useRef(null);
  const focusMenu = useRef(false);

  const later = useCallback((ms, fn) => { timers.current.push(setTimeout(fn, ms)); }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const leave = useCallback((line) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSay(line);
    setWaiter('serving');
    later(2200, () => { setSay(''); setWaiter('leaving'); });
    later(2200 + WALK_MS, () => setWaiter('away'));
  }, [later, setWaiter]);

  const call = useCallback((byBell) => {
    if (waiterRef.current !== 'away') return;
    if (byBell) sfx.bell();
    focusMenu.current = byBell;
    setSay(t('games.casino.lounge.hello'));
    setWaiter('coming');
    const walk = still ? 50 : WALK_MS;
    later(walk, () => setWaiter('waiting'));
    later(walk + WAITER_WAIT_MS, () => leave(t('games.casino.lounge.later')));
  }, [later, leave, setWaiter, still, t]);

  // Visitas solas: la primera al rato de abrir el juego y luego cada pocos minutos (no con la pestaña oculta).
  useEffect(() => {
    let timer;
    const visit = (ms) => {
      timer = setTimeout(() => {
        if (!document.hidden) call(false);
        visit(WAITER_EVERY_MS);
      }, ms);
    };
    visit(WAITER_FIRST_MS);
    return () => clearTimeout(timer);
  }, [call]);

  useEffect(() => {
    if (waiter === 'waiting' && focusMenu.current) menuRef.current?.querySelector('button')?.focus();
  }, [waiter]);

  // La bebida se va acabando sola, poco a poco.
  useEffect(() => {
    if (!drink) return undefined;
    const id = setInterval(() => {
      setDrink((d) => (d && d.left - EVAPORATE > 0 ? { ...d, left: d.left - EVAPORATE } : null));
    }, EVAPORATE_MS);
    return () => clearInterval(id);
  }, [drink, setDrink]);

  const order = (id) => {
    const d = orderDrink(id);
    const name = t(`games.casino.lounge.drinks.${id}`);
    if (!d) {
      leave(t('games.casino.lounge.noCoins', { name }));
      return;
    }
    sfx.pour();
    setDrink({ id, left: 100 });
    leave(t('games.casino.lounge.served', { name }));
  };

  const sip = () => {
    sfx.sip();
    setDrink((d) => (d && d.left - SIP > 0 ? { ...d, left: d.left - SIP } : null));
  };

  const mine = drink && drinkById(drink.id);

  return (
    <div className={`casino-lounge${still ? ' is-still' : ''}`}>
      <div className="lounge-hall">
        <div className="lounge-wall" aria-hidden="true">
          <div className="lounge-bulbs" />
          <div className="lounge-sign">{t('games.casino.lounge.sign')}</div>
          <div className="lounge-machines">
            {['🎰', '🎰', '🎲', '🎰', '🃏', '🎰', '🎰'].map((m, i) => <span key={i}>{m}</span>)}
          </div>
        </div>
        <Walkers still={still} />
        <div className={`lounge-waiter is-${waiter}`} aria-hidden="true">
          <span className="lounge-waiter-body">🤵</span>
          <span className="lounge-waiter-tray">{waiter === 'serving' && mine ? mine.emoji : '🍽️'}</span>
        </div>
        {say && waiter !== 'away' && waiter !== 'leaving' && (
          <p className="lounge-say" role="status">{say}</p>
        )}
        <div className="lounge-tools">
          {mine && (
            <button
              type="button"
              className="lounge-drink"
              onClick={sip}
              style={{ '--left': `${drink.left}%` }}
              aria-label={t('games.casino.lounge.sip', { name: t(`games.casino.lounge.drinks.${mine.id}`) })}
              title={t('games.casino.lounge.sip', { name: t(`games.casino.lounge.drinks.${mine.id}`) })}
            >
              <span aria-hidden="true">{mine.emoji}</span>
              <span className="lounge-drink-level" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="lounge-bell"
            onClick={() => call(true)}
            disabled={waiter !== 'away'}
            aria-label={t('games.casino.lounge.callWaiter')}
            title={t('games.casino.lounge.callWaiter')}
          >
            🛎️
          </button>
        </div>
      </div>

      {waiter === 'waiting' && (
        <div className="lounge-menu" ref={menuRef} role="group" aria-label={t('games.casino.lounge.menuTitle')}>
          <div className="lounge-menu-head">
            <strong>{t('games.casino.lounge.menuTitle')}</strong>
            <span>{t('games.casino.lounge.menuHint')}</span>
          </div>
          <ul className="lounge-menu-list">
            {DRINKS.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => order(d.id)} disabled={wallet.coins < d.price}>
                  <span className="lounge-menu-emoji" aria-hidden="true">{d.emoji}</span>
                  <span className="lounge-menu-name">{t(`games.casino.lounge.drinks.${d.id}`)}</span>
                  <span className="lounge-menu-price">🪙 {d.price}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="casino-btn casino-btn-ghost lounge-menu-no" onClick={() => leave(t('games.casino.lounge.goodLuck'))}>
            {t('games.casino.lounge.noThanks')}
          </button>
        </div>
      )}

      <div className="lounge-game">{children}</div>
    </div>
  );
};

export default CasinoLounge;
