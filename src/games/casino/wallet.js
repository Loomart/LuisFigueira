// Monedero común de los juegos de casino: monedas ficticias (nunca dinero real, no se pueden comprar).
// Un solo saldo para Ruleta, Blackjack, Texas Hold'em y las tragaperras.
//  - Siempre en memoria mientras la página siga abierta.
//  - En localStorage (STORAGE_KEYS.CASINO) cuando el juego puede guardar (`useCanPersist`: cookies de
//    preferencias o jugador con sesión iniciada; en ese caso viaja con la cuenta, ver lib/progressSync.js).
//  - Si se acaban, un préstamo de LOAN_AMOUNT monedas, como mucho uno al día (fecha local), que queda como
//    deuda (`debt`) y se puede devolver cuando se tengan monedas de sobra.
//  - `seated`: monedas que están sobre una mesa (la pila de Texas Hold'em). Siguen siendo del jugador:
//    si la partida se pierde (p. ej. sin poder guardar), al volver se devuelven al saldo.
import { useEffect, useSyncExternalStore } from 'react';
import { STORAGE_KEYS } from '../../config/constants';
import { useCanPersist } from '../../hooks/useCanPersist';

export const START_COINS = 1000;
/** Préstamo: cuánto se presta y por debajo de cuántas monedas (sin monedas en la mesa) se puede pedir. */
export const LOAN_AMOUNT = 1000;
export const LOAN_BELOW = 50;
/** Para devolver el préstamo hay que quedarse con al menos esto después. */
export const REPAY_KEEP = 100;

/** Fecha local del día (AAAA-MM-DD): solo un préstamo por día. */
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const fresh = () => ({ coins: START_COINS, best: START_COINS, loans: 0, debt: 0, lastLoan: '', muted: false, seated: {} });

const clean = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const n = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
  const seated = {};
  if (raw.seated && typeof raw.seated === 'object') {
    for (const [k, v] of Object.entries(raw.seated)) if (n(v) > 0) seated[k] = n(v);
  }
  const coins = n(raw.coins, START_COINS);
  const lastLoan = typeof raw.lastLoan === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastLoan) ? raw.lastLoan : '';
  return {
    coins, best: Math.max(n(raw.best), coins), loans: n(raw.loans ?? raw.refills), debt: n(raw.debt), lastLoan, muted: raw.muted === true, seated,
  };
};

const readStored = () => {
  try { return clean(JSON.parse(localStorage.getItem(STORAGE_KEYS.CASINO))); } catch { return null; }
};

let state = null;
let persist = false;
const listeners = new Set();

const get = () => {
  if (!state) state = readStored() || fresh();
  return state;
};

const set = (next) => {
  state = { ...next, best: Math.max(next.best ?? 0, next.coins) };
  if (persist) {
    try { localStorage.setItem(STORAGE_KEYS.CASINO, JSON.stringify(state)); } catch { /* sin almacenamiento */ }
  }
  listeners.forEach((l) => l());
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Quita `amount` monedas si las hay. Devuelve true si se ha podido. */
export const spend = (amount) => {
  const s = get();
  if (!(amount > 0) || s.coins < amount) return false;
  set({ ...s, coins: s.coins - amount });
  return true;
};

export const earn = (amount) => {
  if (!(amount > 0)) return;
  const s = get();
  set({ ...s, coins: s.coins + Math.floor(amount) });
};

export const seatedTotal = (s = get()) => Object.values(s.seated).reduce((a, b) => a + b, 0);
/** ¿Hace falta un préstamo? 'available' si se puede pedir hoy, 'tomorrow' si ya se pidió hoy, null si no hace falta. */
export const loanStatus = (s = get()) => {
  if (s.coins >= LOAN_BELOW || seatedTotal(s) > 0) return null;
  return s.lastLoan === today() ? 'tomorrow' : 'available';
};

export const takeLoan = () => {
  const s = get();
  if (loanStatus(s) !== 'available') return false;
  set({ ...s, coins: s.coins + LOAN_AMOUNT, debt: s.debt + LOAN_AMOUNT, loans: s.loans + 1, lastLoan: today() });
  return true;
};

export const canRepay = (s = get()) => s.debt > 0 && s.coins >= s.debt + REPAY_KEEP;

export const repayLoan = () => {
  const s = get();
  if (!canRepay(s)) return false;
  set({ ...s, coins: s.coins - s.debt, debt: 0 });
  return true;
};

/** Apunta cuántas monedas hay sobre la mesa de `game` (0 al levantarse). */
export const setSeated = (game, amount) => {
  const s = get();
  const seated = { ...s.seated };
  if (amount > 0) seated[game] = Math.floor(amount);
  else delete seated[game];
  set({ ...s, seated });
};

/** Devuelve al saldo las monedas de una mesa cuya partida ya no existe. */
export const returnSeated = (game) => {
  const s = get();
  const amount = s.seated[game] || 0;
  if (!amount) return 0;
  const seated = { ...s.seated };
  delete seated[game];
  set({ ...s, coins: s.coins + amount, seated });
  return amount;
};

export const setMuted = (muted) => set({ ...get(), muted: !!muted });
export const isMuted = () => get().muted;

/** Saldo y récord del monedero, que se vuelve a pintar al cambiar desde cualquier juego. */
export const useWallet = () => {
  const canPersist = useCanPersist();
  useEffect(() => {
    persist = canPersist;
    if (!canPersist) return;
    // La sincronización con la cuenta escribe en localStorage: lo guardado manda al abrir un juego.
    const stored = readStored();
    if (stored && JSON.stringify(stored) !== JSON.stringify(state)) {
      state = stored;
      listeners.forEach((l) => l());
    } else if (!stored) {
      set(get());
    }
  }, [canPersist]);
  return useSyncExternalStore(subscribe, get, get);
};
