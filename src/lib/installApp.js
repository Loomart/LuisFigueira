import { STORAGE_KEYS } from '../config/constants';

/**
 * «Añadir a la pantalla de inicio»: detecta el dispositivo, recuerda el evento de instalación
 * de Chrome/Edge (`beforeinstallprompt`) y si el aviso ya se vio. Sin consentimiento de
 * preferencias lo visto vive solo en la sesión de la pestaña (sessionStorage).
 */
let deferred = null;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    emit();
  });
}

export const subscribeInstall = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const canPromptInstall = () => deferred !== null;

/** Abre el diálogo nativo de instalación (solo si el navegador lo ofreció). */
export async function promptInstall() {
  if (!deferred) return false;
  const ev = deferred;
  deferred = null;
  emit();
  ev.prompt();
  try {
    const { outcome } = await ev.userChoice;
    return outcome === 'accepted';
  } catch {
    return false;
  }
}

/** true si la web ya se abrió como app instalada (no hace falta enseñar nada). */
export function isStandalone() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone);
}

/** 'ios' | 'android' | 'desktop' */
export function detectPlatform() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  // iPadOS 13+ se presenta como Mac con pantalla táctil.
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

export function isInstallHintSeen() {
  try {
    return localStorage.getItem(STORAGE_KEYS.INSTALL_HINT) === 'seen' || sessionStorage.getItem(STORAGE_KEYS.INSTALL_HINT) === 'seen';
  } catch {
    return false;
  }
}

export function markInstallHintSeen({ persist = false } = {}) {
  try {
    if (persist) localStorage.setItem(STORAGE_KEYS.INSTALL_HINT, 'seen');
    else sessionStorage.setItem(STORAGE_KEYS.INSTALL_HINT, 'seen');
  } catch { /* almacenamiento no disponible */ }
}
