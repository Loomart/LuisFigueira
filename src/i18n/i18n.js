import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import translationES from './locales/es/translation.json';
import translationEN from './locales/en/translation.json';
import translationPT from './locales/pt/translation.json';
import translationFR from './locales/fr/translation.json';
import { STORAGE_KEYS } from '../config/constants';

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

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: translationES },
    en: { translation: translationEN },
    pt: { translation: translationPT },
    fr: { translation: translationFR }
  },
  lng: detectInitialLang(),
  fallbackLng: DEFAULT_LANG,
  supportedLngs: SUPPORTED_LANGS,
  interpolation: {
    escapeValue: false
  }
});

export default i18n;
