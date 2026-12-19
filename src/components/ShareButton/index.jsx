import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import './ShareButton.css';

/** Dirección limpia de la página actual (sin parámetros ni ancla). */
const currentUrl = () => `${window.location.origin}${window.location.pathname}`;

/** Copia al portapapeles; si el navegador no deja, usa un textarea temporal. */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
}

/**
 * Botón de compartir de la cabecera. En móviles abre la hoja de compartir del sistema
 * (WhatsApp, Mensajes…); si no existe (escritorio), copia la dirección y avisa «Enlace copiado».
 * variant 'menu': entrada del menú hamburguesa en móviles.
 */
export default function ShareButton({ variant = 'header', onDone }) {
  const { t } = useTranslation();
  const [state, setState] = useState('idle'); // idle | copied | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = (next) => {
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2200);
  };

  const share = async () => {
    const url = currentUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title: t('share.title'), text: t('share.text'), url });
        onDone?.();
        return;
      } catch (e) {
        if (e?.name === 'AbortError') return; // la persona cerró la hoja
      }
    }
    flash((await copyText(url)) ? 'copied' : 'failed');
  };

  const label = state === 'copied' ? t('share.copied') : state === 'failed' ? t('share.failed') : t('share.button');

  if (variant === 'menu') {
    return (
      <li className="nav-share-item">
        <button type="button" className="nav-account" onClick={share}>
          <span aria-hidden="true">{state === 'copied' ? '✅' : '🔗'}</span> {label}
        </button>
        <span className="share-live" role="status" aria-live="polite">{state === 'idle' ? '' : label}</span>
      </li>
    );
  }

  return (
    <span className="share-wrap">
      <button
        type="button"
        className="theme-toggle share-toggle"
        onClick={share}
        aria-label={t('share.button')}
        title={t('share.button')}
      >
        {state === 'copied' ? '✅' : '🔗'}
      </button>
      <span className="share-live" role="status" aria-live="polite">{state === 'idle' ? '' : <span className="share-tip">{label}</span>}</span>
    </span>
  );
}
