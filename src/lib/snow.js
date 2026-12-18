import { STORAGE_KEYS } from '../config/constants';

/**
 * Preferencia de nieve (encendida por defecto). Se guarda en localStorage
 * solo con consentimiento de preferencias; si no, vive en memoria.
 */
let enabled = (() => {
  try {
    return localStorage.getItem(STORAGE_KEYS.SNOW) !== 'off';
  } catch {
    return true;
  }
})();
const listeners = new Set();

export function isSnowEnabled() {
  return enabled;
}

export function setSnowEnabled(value, { persist = false } = {}) {
  enabled = !!value;
  try {
    if (persist) localStorage.setItem(STORAGE_KEYS.SNOW, enabled ? 'on' : 'off');
    else localStorage.removeItem(STORAGE_KEYS.SNOW);
  } catch { /* almacenamiento no disponible */ }
  listeners.forEach((fn) => fn());
}

export function subscribeSnow(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
