import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import useDialog from '../../hooks/useDialog';
import './Modal.css';

/**
 * Accessible modal: closes on Esc / backdrop click, locks body scroll,
 * moves focus into the dialog, keeps Tab inside it and restores focus on close.
 * `actions` (optional) sit in the header, before the close button.
 */
const Modal = ({ title, onClose, children, actions, className = '' }) => {
  const { t } = useTranslation();
  const dialogRef = useDialog(onClose);

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-dialog ${className}`}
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
