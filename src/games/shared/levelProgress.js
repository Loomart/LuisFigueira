import { useCallback, useEffect, useState } from 'react';
import { useCanPersist } from '../../hooks/useCanPersist';

// Niveles superados de un juego: { [id del nivel]: 1 }. En localStorage con consentimiento de preferencias
// o cuenta sincronizada; si no, en memoria mientras la página siga abierta.
const memory = new Map();

const load = (key, ids, canPersist) => {
  const known = memory.get(key) || {};
  if (!canPersist) return known;
  try {
    const stored = JSON.parse(localStorage.getItem(key)) || {};
    return { ...known, ...Object.fromEntries(ids.filter((id) => stored[id]).map((id) => [id, 1])) };
  } catch {
    return known;
  }
};

const save = (key, progress, canPersist) => {
  memory.set(key, progress);
  if (!canPersist) return;
  try { localStorage.setItem(key, JSON.stringify(progress)); } catch { /* sin almacenamiento */ }
};

/** `ids` tiene que ser una lista fija (declarada fuera del componente). */
export const useLevelProgress = (key, ids) => {
  const canPersist = useCanPersist();
  const [progress, setProgress] = useState(() => load(key, ids, canPersist));
  useEffect(() => { setProgress(load(key, ids, canPersist)); }, [key, ids, canPersist]);
  const markDone = useCallback((id) => {
    setProgress((prev) => {
      if (prev[id]) return prev;
      const next = { ...prev, [id]: 1 };
      save(key, next, canPersist);
      return next;
    });
  }, [key, canPersist]);
  return { progress, markDone, canPersist };
};
