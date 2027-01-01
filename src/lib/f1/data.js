/**
 * Datos de /formula1. Los prepara .github/workflows/f1-data.yml (scripts/f1/data/) y los deja en la rama
 * `f1-data`: el navegador solo lee JSON de GitHub, sin claves ni servicios que limiten las peticiones.
 */
import { useCallback, useEffect, useState } from 'react';
import { getJson } from '../places';

export const DATA_URL = 'https://raw.githubusercontent.com/Loomart/LuisFigueira/f1-data';

const pending = new Map();
export const fetchF1 = (file) => {
  if (!pending.has(file)) {
    const p = getJson(`${DATA_URL}/${file}.json`);
    p.catch(() => pending.delete(file)); // si falla, el próximo intento vuelve a pedirlo
    pending.set(file, p);
  }
  return pending.get(file);
};

/** Lee un fichero (sin `.json`). `null` = no pedir nada todavía. */
export const useF1 = (file) => {
  const [state, setState] = useState({ file: null, data: null, error: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!file) return undefined;
    let alive = true;
    fetchF1(file)
      .then((data) => { if (alive) setState({ file, data, error: false }); })
      .catch(() => { if (alive) setState({ file, data: null, error: true }); });
    return () => { alive = false; };
  }, [file, attempt]);
  const retry = useCallback(() => { setState({ file: null, data: null, error: false }); setAttempt((n) => n + 1); }, []);
  const mine = state.file === file && Boolean(file);
  return { data: mine ? state.data : null, error: mine && state.error, retry };
};
