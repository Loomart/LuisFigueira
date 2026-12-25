import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** Textos del juego: t('x') busca games.wolfVillage.x. */
export const useWv = () => {
  const { t, i18n } = useTranslation();
  const wv = (key, opts) => t(`games.wolfVillage.${key}`, opts);
  const list = (names) => {
    try { return new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(names); } catch { return names.join(', '); }
  };
  return { t: wv, list };
};

/** Llama a `fn` una vez pasados `ms` (null: nunca). */
export const useAfter = (ms, fn) => {
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  useEffect(() => {
    if (ms === null) return undefined;
    const id = setTimeout(() => ref.current(), ms);
    return () => clearTimeout(id);
  }, [ms]);
};
