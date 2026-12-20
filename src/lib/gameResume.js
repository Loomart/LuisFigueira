import { useCallback, useEffect, useRef, useState } from 'react';
import { useConsent } from '../context/useConsent';
import { STORAGE_KEYS } from '../config/constants';

// «Seguir donde lo dejé»: al cerrar un juego (o abrir otro) el componente se desmonta y pierde su
// estado. `useResumeState` es un `useState` que además lo recuerda:
//  - en memoria mientras la página siga abierta (siempre);
//  - en localStorage (`STORAGE_KEYS.GAME_RESUME + juego.nombre`) solo con consentimiento de preferencias,
//    así sobrevive a recargar la página.
// `scope` identifica a qué pertenece el valor (p. ej. el nivel): si cambia, se ignora lo guardado y se
// usa `initial`. Los valores tienen que poder pasar por JSON.
const memory = new Map();

const storageKey = (gameId, name) => `${STORAGE_KEYS.GAME_RESUME}${gameId}.${name}`;

const read = (gameId, name, scope, canPersist) => {
  const k = storageKey(gameId, name);
  let entry = memory.get(k);
  if (!entry && canPersist) {
    try { entry = JSON.parse(localStorage.getItem(k)); } catch { entry = null; }
  }
  return entry && entry.s === scope ? entry : null;
};

const write = (gameId, name, scope, value, canPersist) => {
  const k = storageKey(gameId, name);
  const entry = { s: scope, v: value };
  memory.set(k, entry);
  if (!canPersist) return;
  try { localStorage.setItem(k, JSON.stringify(entry)); } catch { /* sin almacenamiento */ }
};

export const useResumeState = (gameId, name, initial, scope = 0) => {
  const { consent } = useConsent() || { consent: { preferences: false } };
  const canPersist = !!consent?.preferences;
  const restored = useRef(false);
  const [value, setValue] = useState(() => {
    const saved = read(gameId, name, scope, canPersist);
    restored.current = !!saved;
    if (saved) return saved.v;
    return typeof initial === 'function' ? initial() : initial;
  });
  const first = useRef(true);
  useEffect(() => {
    // La primera pasada no repite lo que ya está guardado. El valor inicial sí se guarda: si es al azar
    // (p. ej. la ronda nueva) y no cambia hasta más tarde, al volver tiene que ser el mismo.
    if (first.current) { first.current = false; if (restored.current) return; }
    write(gameId, name, scope, value, canPersist);
  }, [gameId, name, scope, value, canPersist]);
  return [value, useCallback((v) => setValue(v), [])];
};

// Olvida lo guardado de un juego (p. ej. al terminar la partida).
export const clearResume = (gameId) => {
  const prefix = `${STORAGE_KEYS.GAME_RESUME}${gameId}.`;
  for (const k of [...memory.keys()]) if (k.startsWith(prefix)) memory.delete(k);
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k);
  } catch { /* sin almacenamiento */ }
};

// Olvida todas las partidas a medias de todos los juegos (al cambiar de cuenta en el mismo navegador).
export const clearAllResume = () => {
  memory.clear();
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(STORAGE_KEYS.GAME_RESUME)) localStorage.removeItem(k);
  } catch { /* sin almacenamiento */ }
};
