import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Modal from '../Modal';
import { supabaseConfigured } from '../../lib/supabase';
import { INCIDENT_KINDS, MAX_LENGTH, MIN_LENGTH, sendIncident, waitSeconds } from '../../lib/incidents';
import './ReportBug.css';

// Mariquita vista desde arriba: cuerpo rojo con puntos, cabeza, antenas y patas que se mueven.
const Ladybug = () => (
  <svg className="report-bug-svg" viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <radialGradient id="rpt-shell" cx="38%" cy="30%" r="75%">
        <stop offset="0" stopColor="#ff8a7a" />
        <stop offset="0.55" stopColor="#e5251b" />
        <stop offset="1" stopColor="#8f0f0a" />
      </radialGradient>
    </defs>
    <g className="report-bug-legs" stroke="#1d1209" strokeWidth="2" strokeLinecap="round">
      <path d="M12 22 6 18M11 29 4 30M13 37 7 42M36 22l6-4M37 29l7 1M35 37l6 5" />
    </g>
    <g className="report-bug-antennae" stroke="#1d1209" strokeWidth="1.6" strokeLinecap="round" fill="none">
      <path d="M20 11c-1-4-4-6-7-6" />
      <path d="M28 11c1-4 4-6 7-6" />
    </g>
    <ellipse cx="24" cy="29" rx="14" ry="15.5" fill="url(#rpt-shell)" stroke="#5b0905" strokeWidth="1" />
    <path d="M24 14v31" stroke="#1d1209" strokeWidth="1.6" />
    <g fill="#1d1209">
      <circle cx="17" cy="26" r="3" />
      <circle cx="31" cy="26" r="3" />
      <circle cx="16" cy="37" r="2.4" />
      <circle cx="32" cy="37" r="2.4" />
      <circle cx="24" cy="42" r="1.7" />
    </g>
    <path d="M12 8c1-3 5-5 12-5s11 2 12 5c-3 3-7 5-12 5s-9-2-12-5z" fill="#1d1209" />
    <circle className="report-bug-eye" cx="19.5" cy="8.5" r="1.7" fill="#fff" />
    <circle className="report-bug-eye" cx="28.5" cy="8.5" r="1.7" fill="#fff" />
    <ellipse cx="17" cy="23" rx="4.5" ry="2.2" fill="#fff" opacity="0.45" transform="rotate(-25 17 23)" />
  </svg>
);

/** Botón flotante (mariquita animada, encima del frasco de Montimel) para avisar de un problema. */
export default function ReportBug() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState({ busy: false, done: false, error: '' });

  // Panel privado: allí no hace falta; sin Supabase no hay dónde enviar el aviso.
  if (!supabaseConfigured || pathname.startsWith('/panel-privado-8743')) return null;

  const close = () => {
    setOpen(false);
    if (state.done) { setKind(''); setMessage(''); }
    setState({ busy: false, done: false, error: '' });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (state.busy) return;
    const wait = waitSeconds();
    if (wait > 0) {
      setState({ busy: false, done: false, error: t('reportBug.wait', { seconds: wait }) });
      return;
    }
    setState({ busy: true, done: false, error: '' });
    const error = await sendIncident({ kind, message, lang: i18n.resolvedLanguage || i18n.language });
    setState(error ? { busy: false, done: false, error: t('reportBug.error') } : { busy: false, done: true, error: '' });
  };

  const ready = kind && message.trim().length >= MIN_LENGTH;

  return (
    <>
      <button
        type="button"
        className="report-bug-button"
        onClick={() => setOpen(true)}
        aria-label={t('reportBug.button')}
        title={t('reportBug.button')}
      >
        <span className="report-bug-pulse" aria-hidden="true" />
        <Ladybug />
        <span className="report-bug-badge" aria-hidden="true">!</span>
      </button>

      {open && (
        <Modal title={t('reportBug.title')} onClose={close} className="report-bug-modal">
          {state.done ? (
            <div className="report-bug-done" role="status">
              <span className="report-bug-done-icon" aria-hidden="true">🐞</span>
              <p>{t('reportBug.thanks')}</p>
              <button type="button" className="report-bug-submit" onClick={close}>{t('reportBug.close')}</button>
            </div>
          ) : (
            <form className="report-bug-form" onSubmit={submit}>
              <p className="report-bug-intro">{t('reportBug.intro')}</p>
              <fieldset className="report-bug-kinds">
                <legend>{t('reportBug.kindLabel')}</legend>
                {INCIDENT_KINDS.map((k) => (
                  <label key={k} className={`report-bug-kind ${kind === k ? 'is-on' : ''}`}>
                    <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
                    <span>{t(`reportBug.kinds.${k}`)}</span>
                  </label>
                ))}
              </fieldset>
              <label className="report-bug-field">
                <span>{t('reportBug.messageLabel')}</span>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={MAX_LENGTH}
                  rows={5}
                  placeholder={t('reportBug.placeholder')}
                />
                <small>{message.length}/{MAX_LENGTH}</small>
              </label>
              <p className="report-bug-privacy">{t('reportBug.privacy')}</p>
              {state.error && <p className="report-bug-error" role="alert">{state.error}</p>}
              <button type="submit" className="report-bug-submit" disabled={!ready || state.busy}>
                {state.busy ? t('reportBug.sending') : t('reportBug.send')}
              </button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
