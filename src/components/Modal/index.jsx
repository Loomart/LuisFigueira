import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import useDialog from '../../hooks/useDialog';
import { holdCalm, releaseCalm } from '../../lib/calm';
import './Modal.css';

/**
 * Accessible modal: closes on Esc / backdrop click, locks body scroll,
 * moves focus into the dialog, keeps Tab inside it and restores focus on close.
 * `actions` (optional) sit in the header, before the close button.
 * `fullscreenButton` adds a header button that puts the page in full screen (the dialog fills it)
 * (hidden where the browser can't, e.g. iPhone Safari).
 */
const Modal = ({ title, onClose, children, actions, className = '', fullscreenButton = false }) => {
  const { t } = useTranslation();
  const dialogRef = useDialog(onClose);
  const canFullscreen = fullscreenButton && typeof document !== 'undefined' && document.fullscreenEnabled;
  const [isFull, setIsFull] = useState(false);

  // Con un modal abierto la página de detrás está tapada: sus adornos animados no deben gastar batería.
  useEffect(() => {
    const id = Symbol('modal');
    holdCalm(id);
    return () => releaseCalm(id);
  }, []);

  // Pantalla completa de TODA la página (no solo del diálogo): así los avisos y paneles que se pintan
  // fuera del diálogo (música, tiempo de juego, overlays de las aventuras) siguen visibles y no se queda la pantalla oscura.
  const enteredRef = useRef(false);
  useEffect(() => {
    if (!canFullscreen) return undefined;
    const sync = () => {
      const on = !!document.fullscreenElement;
      setIsFull(on);
      if (!on) enteredRef.current = false;
    };
    document.addEventListener('fullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      if (enteredRef.current && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [canFullscreen]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else {
      enteredRef.current = true;
      document.documentElement.requestFullscreen?.().catch(() => { enteredRef.current = false; });
    }
  }, []);

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-dialog ${className}${isFull ? ' modal-dialog--full' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          {actions && <div className="modal-actions">{actions}</div>}
          {canFullscreen && (
            <button
              type="button"
              className="modal-fullscreen"
              onClick={toggleFullscreen}
              aria-pressed={isFull}
              aria-label={t(isFull ? 'games.exitFullscreen' : 'games.fullscreen')}
              title={t(isFull ? 'games.exitFullscreen' : 'games.fullscreen')}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {isFull ? (
                  <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
                ) : (
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                )}
              </svg>
            </button>
          )}
          <button type="button" className="modal-close" onClick={onClose} aria-label={t('games.close')}>
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
