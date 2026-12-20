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
 */
import { useSyncExternalStore } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import { logger } from './logger';
import { STORAGE_KEYS } from '../config/constants';

// Claves de localStorage que viajan con la cuenta, y cómo se mezclan los números de cada una.
// 'max' (por defecto): se queda el mayor. 'min': el menor (Atasco guarda el mejor número de movimientos).
const SYNCED = [
  { key: STORAGE_KEYS.TRAFFIC_JAM, numbers: 'min' },
  { key: STORAGE_KEYS.SCREW_JAM },
  { key: STORAGE_KEYS.SUDOKU },
  { key: STORAGE_KEYS.MAZE },
  { key: STORAGE_KEYS.LETTERS_NUMBERS },
  { key: STORAGE_KEYS.TIMES_TABLES },
  { key: STORAGE_KEYS.TAP_THE_FLY_PREFS },
  { key: STORAGE_KEYS.CASINO },
];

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

const mergeText = (local, remote, numbers) => {
  if (local == null) return remote;
  if (remote == null) return local;
  try {
    return JSON.stringify(mergeValues(JSON.parse(local), JSON.parse(remote), numbers));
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

export const progressSync = {
  /** Empieza a sincronizar para este jugador (no hace nada si ya lo hace). */
  async start(userId) {
    if (!supabaseConfigured || !userId || state.userId === userId) return;
    progressSync.stop();
    const mine = ++session;
    set({ userId, synced: false });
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
      for (const { key, numbers } of SYNCED) {
        const text = mergeText(local[key], remote[key], numbers);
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
      for (const { key } of SYNCED) {
        try { localStorage.removeItem(key); } catch { /* sin almacenamiento */ }
      }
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
