/**
 * Progreso de los juegos ligado a la cuenta del jugador (tabla `game_progress`, supabase/game_progress.sql).
 *
 * Los juegos guardan su progreso en localStorage. Eso solo funcionaba con las cookies de preferencias y en
 * un único navegador. Con un jugador con sesión iniciada:
 *   1. al entrar se lee la fila del servidor y se mezcla con lo que haya en el navegador (nunca se pierde
 *      nada: los niveles se unen, los récords se quedan con el mejor);
 *   2. el resultado se escribe en localStorage (los juegos lo leen desde ahí) y se sube al servidor;
 *   3. mientras se juega, cada cambio se sube (comprobación cada pocos segundos y al ocultar la pestaña).
 * Al cerrar sesión se quita lo guardado en este navegador salvo que se hayan aceptado las preferencias.
 *
 * Cada cuenta tiene su propio progreso aunque compartan dispositivo: el navegador apunta de quién es lo
 * guardado (`STORAGE_KEYS.PROGRESS_OWNER`). Si entra otra cuenta, lo de la anterior (niveles, récords, la
 * granja) no se mezcla: se aparta en `STORAGE_KEYS.PROGRESS_SHELF + id` para devolvérselo cuando vuelva,
 * las partidas y puzzles a medias se borran, y se recarga la página para vaciar también la memoria de los
 * juegos. Lo jugado sin dueño (antes de iniciar sesión por primera vez) se queda con la primera cuenta.
 */
import { useSyncExternalStore } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import { logger } from './logger';
import { STORAGE_KEYS } from '../config/constants';
import { clearSaves as clearJigsawSaves } from '../games/jigsaw/storage';
import { clearBeats } from '../music/beatMaker/storage';
import { clearAllResume } from './gameResume';

// Claves de localStorage que viajan con la cuenta, y cómo se mezclan los números de cada una.
// 'max' (por defecto): se queda el mayor. 'min': el menor (Atasco guarda el mejor número de movimientos).
// `pick`: el valor no se mezcla por partes; se queda entero el que diga la función (la granja no se puede
// sumar campo a campo sin duplicar huertos o animales, así que gana la que tenga más experiencia).
const SYNCED = [
  { key: STORAGE_KEYS.TRAFFIC_JAM, numbers: 'min' },
  { key: STORAGE_KEYS.SCREW_JAM },
  { key: STORAGE_KEYS.SUDOKU },
  { key: STORAGE_KEYS.MAZE },
  { key: STORAGE_KEYS.LETTERS_NUMBERS },
  { key: STORAGE_KEYS.WORD_TRAIN },
  { key: STORAGE_KEYS.HUNGRY_MONSTER },
  { key: STORAGE_KEYS.BUBBLE_POP },
  { key: STORAGE_KEYS.DOT_TO_DOT },
  { key: STORAGE_KEYS.FROG_JUMP },
  { key: STORAGE_KEYS.TIMES_TABLES },
  { key: STORAGE_KEYS.SEEK_FIND },
  { key: STORAGE_KEYS.NATIVITY },
  { key: STORAGE_KEYS.STORIES },
  { key: STORAGE_KEYS.TAP_THE_FLY_PREFS },
  { key: STORAGE_KEYS.CASINO },
  { key: STORAGE_KEYS.FARM, pick: (local, remote) => ((remote?.xp || 0) > (local?.xp || 0) ? remote : local) },
];

// Lo que también es de la cuenta pero no viaja al servidor: se borra al cambiar de cuenta.
const LOCAL_ONLY = [STORAGE_KEYS.POLAR_GANGSTERS_PREFS];

const POLL_MS = 4000;

let state = { userId: null, synced: false };
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let timer = null;
let lastSent = '';
let session = 0; // sube cada vez que cambia el usuario, para ignorar respuestas viejas

const readLocal = () => {
  const out = {};
  for (const { key } of SYNCED) {
    try {
      const v = localStorage.getItem(key);
      if (v != null) out[key] = v;
    } catch { /* sin almacenamiento */ }
  }
  return out;
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Mezcla dos valores JSON sin perder nada de ninguno. En un empate de texto o booleano gana `a` (el local). */
export const mergeValues = (a, b, numbers = 'max') => {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (isObj(a) && isObj(b)) {
    const out = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = mergeValues(a[k], b[k], numbers);
    return out;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const seen = new Set();
    return [...a, ...b].filter((x) => {
      const id = JSON.stringify(x);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }
  if (typeof a === 'number' && typeof b === 'number') return numbers === 'min' ? Math.min(a, b) : Math.max(a, b);
  return a;
};

const mergeText = (local, remote, numbers, pick) => {
  if (local == null) return remote;
  if (remote == null) return local;
  try {
    const a = JSON.parse(local);
    const b = JSON.parse(remote);
    return JSON.stringify(pick ? pick(a, b) : mergeValues(a, b, numbers));
  } catch {
    return local;
  }
};

const push = async (userId, data) => {
  const body = JSON.stringify(data);
  if (body === lastSent) return;
  const { error } = await supabase
    .from('game_progress')
    .upsert({ user_id: userId, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) logger.warn('Progress not saved:', error.message);
  else lastSent = body;
};

const tick = () => {
  const { userId, synced } = state;
  if (userId && synced) push(userId, readLocal());
};

const onHide = () => { if (document.visibilityState === 'hidden') tick(); };

const preferencesAccepted = () => {
  try { return !!JSON.parse(localStorage.getItem(STORAGE_KEYS.CONSENT))?.preferences; } catch { return false; }
};

const removeKey = (key) => { try { localStorage.removeItem(key); } catch { /* sin almacenamiento */ } };

const readOwner = () => { try { return localStorage.getItem(STORAGE_KEYS.PROGRESS_OWNER); } catch { return null; } };
const writeOwner = (id) => { try { localStorage.setItem(STORAGE_KEYS.PROGRESS_OWNER, id); } catch { /* sin almacenamiento */ } };

const ACCOUNT_KEYS = () => [...SYNCED.map(({ key }) => key), ...LOCAL_ONLY];
const shelfKey = (id) => `${STORAGE_KEYS.PROGRESS_SHELF}${id}`;

/** Quita de este navegador todo el progreso de juego de la cuenta que lo tenía. */
const clearAccountData = () => {
  for (const key of ACCOUNT_KEYS()) removeKey(key);
  removeKey(STORAGE_KEYS.PROGRESS_OWNER);
  clearAllResume();
  return Promise.all([clearJigsawSaves(), clearBeats()]).catch(() => { /* sin IndexedDB */ });
};

/**
 * Aparta el progreso de `owner` (para devolvérselo si vuelve a entrar en este navegador, aunque la tabla
 * del servidor no exista o no haya red) y lo quita de las claves que leen los juegos.
 */
const shelve = (owner) => {
  if (!owner) return;
  const saved = {};
  for (const key of ACCOUNT_KEYS()) {
    try {
      const v = localStorage.getItem(key);
      if (v != null) saved[key] = v;
    } catch { /* sin almacenamiento */ }
  }
  if (!Object.keys(saved).length) return;
  try { localStorage.setItem(shelfKey(owner), JSON.stringify(saved)); } catch { /* sin almacenamiento */ }
};

/** Devuelve a las claves de los juegos el progreso apartado de `userId`, si lo hay. */
const unshelve = (userId) => {
  try {
    const saved = JSON.parse(localStorage.getItem(shelfKey(userId)));
    if (isObj(saved)) for (const [key, v] of Object.entries(saved)) if (typeof v === 'string') localStorage.setItem(key, v);
    localStorage.removeItem(shelfKey(userId));
  } catch { /* sin almacenamiento */ }
};

// Cuenta para la que esta página ya sincronizó (los juegos guardan progreso en memoria del módulo).
let pageUser = null;

/**
 * Apunta este navegador a nombre de `userId`. Si lo guardado aquí (o en la memoria de esta página) era de
 * otra cuenta, lo aparta, deja en su sitio lo de `userId` y devuelve una promesa que acaba cuando está
 * hecho (hay que recargar la página); si no, null.
 */
export const claimDevice = (userId, owner = readOwner(), previous = pageUser) => {
  const foreign = !!owner && owner !== userId;
  const switched = !!previous && previous !== userId;
  let cleared = null;
  if (foreign || switched) {
    if (foreign) shelve(owner);
    cleared = clearAccountData();
    unshelve(userId);
  }
  writeOwner(userId);
  pageUser = userId;
  return cleared;
};

const reload = () => { try { window.location.reload(); } catch { /* sin ventana */ } };

export const progressSync = {
  /** Empieza a sincronizar para este jugador (no hace nada si ya lo hace). */
  async start(userId) {
    if (!supabaseConfigured || !userId || state.userId === userId) return;
    progressSync.stop();
    const mine = ++session;
    set({ userId, synced: false });
    const cleared = claimDevice(userId);
    if (cleared) {
      // La memoria de los juegos aún puede tener el progreso de la otra cuenta: se empieza de cero.
      await cleared;
      if (mine === session) reload();
      return;
    }
    const { data, error } = await supabase.from('game_progress').select('data').eq('user_id', userId).maybeSingle();
    if (mine !== session) return;
    if (error) {
      // Si la tabla aún no existe o no hay red, el progreso sigue funcionando solo en este navegador.
      logger.warn('Progress not loaded:', error.message);
      set({ synced: true });
    } else {
      const remote = data?.data || {};
      const local = readLocal();
      const merged = {};
      for (const { key, numbers, pick } of SYNCED) {
        const text = mergeText(local[key], remote[key], numbers, pick);
        if (text == null) continue;
        merged[key] = text;
        try { localStorage.setItem(key, text); } catch { /* sin almacenamiento */ }
      }
      lastSent = JSON.stringify(remote);
      set({ synced: true });
      await push(userId, merged);
    }
    if (mine !== session) return;
    timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', tick);
  },

  stop() {
    session += 1;
    clearInterval(timer);
    timer = null;
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', tick);
    if (state.userId && !preferencesAccepted()) {
      // Sin preferencias aceptadas, este navegador no se queda con el progreso de la cuenta.
      clearAccountData();
    }
    lastSent = '';
    set({ userId: null, synced: false });
  },

  get: () => state,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/** true cuando el progreso de la cuenta ya está mezclado en este navegador. */
export const useProgressSynced = () => useSyncExternalStore(progressSync.subscribe, () => state.synced);
