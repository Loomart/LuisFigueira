import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import useDialog from '../../hooks/useDialog';
import { holdCalm, releaseCalm } from '../../lib/calm';
import './Modal.css';

/**
 * Accessible modal: closes on Esc / backdrop click, locks body scroll,
 * moves focus into the dialog, keeps Tab inside it and restores focus on close.
 * `actions` (optional) sit in the header, before the close button.
 * `maximizable` adds a ⛶ button inside the content (top-right corner, like the jigsaw's) that makes the
 * dialog fill the window without its header. It is CSS only (no browser full-screen API), so it also
 * works on iPhone. Escape leaves it first, without closing. `maximized` / `onMaximizedChange` let the
 * parent keep the choice between dialogs (otherwise it lives inside the modal).
 */
const Modal = ({
  title, onClose, children, actions, className = '',
  maximizable = false, maximized: maximizedProp, onMaximizedChange,
}) => {
  const { t } = useTranslation();
  const dialogRef = useDialog(onClose);
  const [maxLocal, setMaxLocal] = useState(false);
  const isMax = maximizable && (maximizedProp ?? maxLocal);
  const setMax = useCallback((v) => {
    setMaxLocal(v);
    onMaximizedChange?.(v);
  }, [onMaximizedChange]);

  // Con un modal abierto la página de detrás está tapada: sus adornos animados no deben gastar batería.
  useEffect(() => {
    const id = Symbol('modal');
    holdCalm(id);
    return () => releaseCalm(id);
  }, []);

  // Maximizado, Escape solo sale de maximizar (en captura, antes que el Escape que cierra el diálogo).
  useEffect(() => {
    if (!isMax) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.stopPropagation();
      e.preventDefault();
      setMax(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isMax, setMax]);

  const maxLabel = t(isMax ? 'games.exitFullscreen' : 'games.fullscreen');

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-dialog ${className}${isMax ? ' modal-dialog--full' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
      >
        {!isMax && (
          <div className="modal-header">
            <h2 className="modal-title">{title}</h2>
            {actions && <div className="modal-actions">{actions}</div>}
            <button type="button" className="modal-close" onClick={onClose} aria-label={t('games.close')}>
              ×
            </button>
          </div>
        )}
        <div className="modal-main">
          <div className="modal-body">{children}</div>
          {maximizable && (
            <div className="modal-float">
              {isMax && actions}
              <button
                type="button"
                className={`modal-maximize${isMax ? ' is-on' : ''}`}
                onClick={() => setMax(!isMax)}
                aria-pressed={isMax}
                aria-label={maxLabel}
                title={maxLabel}
              >
                ⛶
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
