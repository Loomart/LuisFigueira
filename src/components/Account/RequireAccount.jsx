import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useAccess from '../../hooks/useAccess';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import SignInDialog from './SignInDialog';
import './Account.css';

/** What a signed-out visitor sees: what is behind the lock and a "Sign in" button. */
const LockedPage = ({ area, emoji }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  useDocumentTitle(t(`${area}.title`));

  return (
    <section className="page acc-locked">
      <span className="acc-locked-icon" aria-hidden="true">{emoji}</span>
      <h1>{t(`${area}.title`)}</h1>
      <p className="acc-locked-lead">{t(`${area}.locked.text`)}</p>
      <button type="button" className="acc-locked-btn" onClick={() => setOpen(true)}>
        <span aria-hidden="true">🔒</span> {t(`${area}.locked.button`)}
      </button>
      <p className="acc-locked-note">{t('account.lockedNote')}</p>
      {open && <SignInDialog onClose={() => setOpen(false)} />}
    </section>
  );
};

/**
 * Shows `children` only to signed-in visitors (texts under `<area>.locked.*`).
 * The page itself is not mounted while locked, so it makes no requests.
 */
const RequireAccount = ({ area, emoji, children }) => {
  const { t } = useTranslation();
  const access = useAccess();
  if (access === 'open') return children;
  if (access === 'loading') return <p className="acc-loading">{t('account.loading')}</p>;
  return <LockedPage area={area} emoji={emoji} />;
};

export default RequireAccount;
