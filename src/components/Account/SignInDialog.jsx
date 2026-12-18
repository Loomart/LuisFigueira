import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/useAuth';
import { usePlayerState } from '../../hooks/usePlayer';
import { playerStore } from '../../lib/player';
import Modal from '../Modal';
import { ParentGate } from '../PlayTime/PlayTimeParents';
import SignIn from '../Player/SignIn';
import '../PlayTime/PlayTime.css';
import '../Player/Player.css';
import './Account.css';

/** Signed in: who, and a way out. */
const AccountCard = ({ user, onDone }) => {
  const { t } = useTranslation();
  return (
    <div className="pl-card">
      <span className="pl-avatar pl-avatar-big" aria-hidden="true">👤</span>
      <p className="pl-card-hello">{t('account.signedInAs')}</p>
      {user.email && <p className="acc-email">{user.email}</p>}
      <p className="pl-note">{t('account.help')}</p>
      <div className="pl-card-actions">
        <button
          type="button"
          className="pt-btn"
          onClick={async () => {
            await playerStore.signOut();
            onDone();
          }}
        >
          {t('account.signOut')}
        </button>
      </div>
    </div>
  );
};

/**
 * The site-wide account dialog (header button and the locked pages).
 * Signed out: the grown-up question, then the same sign-in as the games page,
 * coming back to the current page. Signed in: the account and "Sign out".
 * A player (nickname for the rankings) is still created only on /games.
 */
const SignInDialog = ({ onClose, skipGate = false }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { notice } = usePlayerState();
  const { pathname } = useLocation();
  const [unlocked, setUnlocked] = useState(skipGate);

  let body;
  if (user) body = <AccountCard user={user} onDone={onClose} />;
  else if (unlocked) body = <SignIn notice={notice} intro={t('account.signInIntro')} returnTo={pathname} />;
  else body = <ParentGate intro={t('account.gateIntro')} onPass={() => setUnlocked(true)} />;

  return (
    <Modal title={t(user ? 'account.title' : 'account.signIn')} onClose={onClose}>
      {body}
    </Modal>
  );
};

export default SignInDialog;
