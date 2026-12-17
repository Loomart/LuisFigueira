import { STORAGE_KEYS } from '../config/constants';

/**
 * Límite diario de juego ("tiempo de pantalla") para la página /games.
 *
 * Store de módulo (useSyncExternalStore) para que el contador, que avanza cada
 * segundo, no vuelva a renderizar la página ni el juego abierto: el snapshot
 * solo cambia cuando cambia algo visible (límite, aviso, bloqueo).
 *
 * - Solo cuenta con un límite activo y mientras hay un juego abierto y visible.
 * - El tiempo jugado vuelve a cero cada día (fecha local).
 * - Se guarda en localStorage solo con consentimiento de preferencias; sin él
 *   vive en memoria y se olvida al cerrar o recargar la página.
 */

export const LIMIT_OPTIONS = [0, 10, 15, 20, 30, 45, 60]; // minutos al día (0 = sin límite)
export const EXTRA_MINUTES = 10; // lo que añade el botón de los padres
export const WARN_BEFORE_MS = 60 * 1000; // aviso amable 1 minuto antes
const SAVE_EVERY_MS = 5000;
const MAX_EXTRA = 600;

const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const fresh = (limit = 0) => ({ limit, day: dayKey(), usedMs: 0, extra: 0 });

let rec = fresh();
let persist = false;
let lastSave = 0;
const listeners = new Set();

const sanitize = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const limit = LIMIT_OPTIONS.includes(raw.limit) ? raw.limit : 0;
  const usedMs = Number.isFinite(raw.usedMs) && raw.usedMs > 0 ? raw.usedMs : 0;
  const extra = Number.isFinite(raw.extra) ? Math.min(MAX_EXTRA, Math.max(0, Math.round(raw.extra))) : 0;
  const day = typeof raw.day === 'string' ? raw.day : dayKey();
  return { limit, day, usedMs, extra };
};

const load = () => {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEYS.PLAY_TIME)));
  } catch {
    return null;
  }
};

const save = () => {
  lastSave = Date.now();
  if (!persist) return;
  try {
    localStorage.setItem(STORAGE_KEYS.PLAY_TIME, JSON.stringify({ ...rec, usedMs: Math.round(rec.usedMs) }));
  } catch {
    /* no-op */
  }
};

/** Nuevo día: el tiempo jugado y los minutos extra vuelven a cero. */
const rollover = () => {
  const today = dayKey();
  if (rec.day !== today) rec = { ...fresh(rec.limit), day: today };
};

const build = () => {
  const enabled = rec.limit > 0;
  const remaining = enabled ? Math.max(0, (rec.limit + rec.extra) * 60000 - rec.usedMs) : Infinity;
  return {
    enabled,
    limit: rec.limit,
    extra: rec.extra,
    locked: enabled && remaining <= 0,
    warning: enabled && remaining > 0 && remaining <= WARN_BEFORE_MS,
  };
};

let snapshot = build();

const emit = () => {
  const next = build();
  if (Object.keys(next).every((k) => next[k] === snapshot[k])) return;
  snapshot = next;
  listeners.forEach((fn) => fn());
};

const change = (fn) => {
  rollover();
  rec = { ...rec, ...fn(rec) };
  save();
  emit();
};

export const playTime = {
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  getSnapshot: () => snapshot,

  /** Activa/desactiva el guardado según el consentimiento de preferencias. */
  setPersist(flag) {
    if (flag && !persist) {
      persist = true;
      const saved = load();
      // Un límite puesto antes de aceptar las cookies gana a "sin límite" guardado.
      if (saved && (saved.limit > 0 || rec.limit === 0)) rec = saved;
      rollover();
      save();
      emit();
    } else if (!flag) {
      persist = false;
    }
  },

  /** Vuelve a comprobar el día (p. ej. al abrir un juego tras medianoche). */
  refresh() {
    rollover();
    emit();
  },

  /** Suma tiempo jugado (solo cuenta con un límite activo). */
  addTime(ms) {
    rollover();
    if (rec.limit === 0 || !(ms > 0)) return;
    rec = { ...rec, usedMs: rec.usedMs + ms };
    if (Date.now() - lastSave >= SAVE_EVERY_MS) save();
    emit();
  },

  flush: save,

  setLimit: (limit) => change(() => ({ limit: LIMIT_OPTIONS.includes(limit) ? limit : 0, extra: 0 })),
  addExtra: () => change((r) => ({ extra: Math.min(MAX_EXTRA, r.extra + EXTRA_MINUTES) })),
  resetToday: () => change(() => ({ usedMs: 0, extra: 0 })),

  /** Minutos jugados hoy (para el panel de los padres). */
  usedMinutes() {
    rollover();
    return Math.floor(rec.usedMs / 60000);
  },
};
