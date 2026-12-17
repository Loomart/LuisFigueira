import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { backgroundMusic } from '../../lib/backgroundMusic';
import { STORAGE_KEYS } from '../../config/constants';
import { useConsent } from '../../context/useConsent';
import { voicePreference } from '../../lib/voice/player';
import VoicePicker from './VoicePicker';
import './MusicControl.css';

// Iconos en SVG (los emojis ⏸/🎶 se ven distintos o apagados según el sistema y el tema).
const NoteIcon = ({ off }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path fill="currentColor" d="M9 17.5V6.2l10-2.2v11.3a2.9 2.4 0 1 1-1.8-2.2V8.1L10.8 9.5v8a2.9 2.4 0 1 1-1.8-2.2z" />
    {off && <path d="M3.5 3.5l17 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
  </svg>
);

const PlayPauseIcon = ({ playing }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
    {playing
      ? <path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
      : <path fill="currentColor" d="M8 5.5v13l10.5-6.5z" />}
  </svg>
);

// Botón de la cabecera con la música de fondo de la web: play/pausa y volumen.
// La preferencia solo se guarda si se aceptan las cookies de preferencias.
const MusicControl = () => {
  const { t } = useTranslation();
  const { consent } = useConsent() || { consent: { preferences: false } };
  const music = useSyncExternalStore(backgroundMusic.subscribe, backgroundMusic.getSnapshot);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const panelId = useId();
  const loadedRef = useRef(false);

  useEffect(() => { backgroundMusic.init(); }, []);

  // Carga la preferencia guardada (solo con consentimiento).
  useEffect(() => {
    if (!consent?.preferences || loadedRef.current) return;
    loadedRef.current = true;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.MUSIC));
      if (saved) backgroundMusic.configure(saved);
    } catch { /* sin preferencia */ }
  }, [consent?.preferences]);

  // Voz de los juegos guardada (solo con consentimiento).
  useEffect(() => {
    if (!consent?.preferences) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VOICE);
      if (saved) voicePreference.set(saved);
    } catch { /* sin preferencia */ }
  }, [consent?.preferences]);

  const saveVoice = (gender) => {
    if (!consent?.preferences) return;
    try { localStorage.setItem(STORAGE_KEYS.VOICE, gender); } catch { /* sin almacenamiento */ }
  };

  const save = (patch) => {
    if (!consent?.preferences) return;
    try {
      const { playing, volume } = backgroundMusic.getSnapshot();
      localStorage.setItem(STORAGE_KEYS.MUSIC, JSON.stringify({ playing, volume, ...patch }));
    } catch { /* sin almacenamiento */ }
  };

  // Cierra el panel al tocar fuera o con Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);


  const togglePlay = () => {
    if (music.playing) backgroundMusic.pause(); else backgroundMusic.play();
    save({ playing: !music.playing });
  };

  const onVolume = (e) => {
    const volume = Number(e.target.value) / 100;
    backgroundMusic.setVolume(volume);
    if (volume > 0 && !music.playing) backgroundMusic.play();
    save({ volume, ...(volume > 0 ? { playing: true } : {}) });
  };

  const sounding = music.playing && music.started && !music.ducked;
  let status = null;
  if (music.playing && music.ducked) status = t('music.ducked');
  else if (music.playing && !music.started) status = t('music.waiting');
  const pct = Math.round(music.volume * 100);

  return (
    <div className="music-control" ref={rootRef}>
      <button
        type="button"
        className={`music-toggle ${sounding ? 'is-playing' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={t('music.button')}
        aria-expanded={open}
        aria-controls={panelId}
        title={t('music.button')}
      >
        <span className="music-toggle__icon"><NoteIcon off={!music.playing} /></span>
      </button>
      {open && (
        <div className="music-panel" id={panelId} role="group" aria-label={t('music.button')}>
          {music.supported && (
            <>
              <p className="music-panel__title">{t('music.title')}</p>
              <button type="button" className="music-panel__play" onClick={togglePlay} aria-pressed={music.playing}>
                <PlayPauseIcon playing={music.playing} />
                {music.playing ? t('music.pause') : t('music.play')}
              </button>
              <label className="music-panel__volume">
                <span>{t('music.volume')}</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={pct}
                  onChange={onVolume}
                  aria-valuetext={`${pct}%`}
                />
                <span className="music-panel__pct" aria-hidden="true">{pct}%</span>
              </label>
              {status && <p className="music-panel__status" role="status">{status}</p>}
              <p className="music-panel__note">{t('music.note')}</p>
            </>
          )}
          <VoicePicker onChange={saveVoice} />
        </div>
      )}
    </div>
  );
};

export default MusicControl;
