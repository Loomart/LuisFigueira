import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
// English is bundled because it is the fallback for any missing key. The other
// languages are separate chunks (~15 KB gzipped each) fetched only when used:
// the detected one before the first render (see i18nReady), the rest when picked.
import translationEN from './locales/en/translation.json';
import { STORAGE_KEYS } from '../config/constants';
import { reloadForNewVersion } from '../lib/staleBuild';

export const SUPPORTED_LANGS = ['es', 'en', 'pt', 'fr'];
const DEFAULT_LANG = 'en';

// "pt-BR" → "pt"; null si no es uno de nuestros idiomas.
const toSupported = (lng) => {
  const base = String(lng || '').slice(0, 2).toLowerCase();
  return SUPPORTED_LANGS.includes(base) ? base : null;
};

// Idioma inicial: primero el que el usuario eligió en el selector
// (localStorage, que el selector guarda siempre; luego la cookie, que solo se
// guarda con consentimiento y puede ser más antigua), luego el del navegador
// (navigator.languages, por orden de preferencia) y, si ninguno es nuestro, inglés.
// Cada fuente va en su propio try: si una falla (p. ej. almacenamiento
// bloqueado), se sigue con la siguiente.
const readSaved = () => {
  try {
    return toSupported(localStorage.getItem(STORAGE_KEYS.LANGUAGE));
  } catch {
    return null;
  }
};

const readCookie = () => {
  try {
    const m = document.cookie.match(new RegExp(`(^| )${STORAGE_KEYS.LANGUAGE}=([^;]+)`));
    return toSupported(m && m[2]);
  } catch {
    return null;
  }
};

const readBrowser = () => {
  try {
    const prefs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const lng of prefs) {
      const found = toSupported(lng);
      if (found) return found;
    }
  } catch {
    /* sin navigator */
  }
  return null;
};

const detectInitialLang = () => readSaved() || readCookie() || readBrowser() || DEFAULT_LANG;

// Mantiene <html lang> al día (lectores de pantalla, guiones, traducción automática).
const setHtmlLang = (lng) => {
  if (typeof document !== 'undefined') document.documentElement.lang = lng;
};
i18n.on('languageChanged', setHtmlLang);

const lazyLocales = {
  es: () => import('./locales/es/translation.json'),
  pt: () => import('./locales/pt/translation.json'),
  fr: () => import('./locales/fr/translation.json')
};

// Minimal i18next backend: i18next calls read() for a language it has no
// resources for, on init and on changeLanguage (which waits for it, so the
// page never shows half-loaded text). If the chunk fails, it is usually an old
// tab asking for a chunk that a newer deploy removed: reload once to get the new
// build (the picked language is already in localStorage). If it still fails
// (offline), i18next keeps showing the English fallback.
const lazyBackend = {
  type: 'backend',
  init() {},
  read(language, namespace, callback) {
    const load = lazyLocales[language];
    if (!load) {
      callback(null, {});
      return;
    }
    load()
      .then((mod) => callback(null, mod.default))
      .catch((err) => {
        if (!reloadForNewVersion()) callback(err, null);
      });
  }
};

// Resolves once the starting language is ready; main.jsx renders after it.
export const i18nReady = i18n.use(lazyBackend).use(initReactI18next).init({
  resources: {
    en: { translation: translationEN }
  },
  partialBundledLanguages: true,
  lng: detectInitialLang(),
  fallbackLng: DEFAULT_LANG,
  supportedLngs: SUPPORTED_LANGS,
  interpolation: {
    escapeValue: false
  }
});

export default i18n;
