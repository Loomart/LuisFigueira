import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/useAuth';
import { usePlayerState } from '../../hooks/usePlayer';
import { supabaseConfigured } from '../../lib/supabase';
import SignInDialog from './SignInDialog';
import './Account.css';

const returningFromSignIn = () => new URLSearchParams(window.location.search).get('player') === '1';

const dropReturnParam = () => {
  const url = new URL(window.location.href);
  url.searchParams.delete('player');
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
};

/**
 * Header button: "Sign in" when signed out, the account when signed in
 * (variant 'menu': the same, as an entry of the phone burger menu).
 * Also handles coming back from a sign-in link (?player=1): if it failed, the
 * dialog opens with the reason. On /games a successful return is left to the
 * Games page, which opens the player panel to create a nickname.
 */
const AccountButton = ({ variant = 'header', onOpen }) => {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const { notice } = usePlayerState();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [returning, setReturning] = useState(returningFromSignIn);

  useEffect(() => {
    if (variant !== 'header' || !returning || loading) return;
    if (user) {
      if (pathname !== '/games') dropReturnParam();
      setReturning(false);
    } else if (notice) {
      dropReturnParam();
      setReturning(false);
      setOpen(true);
    }
    // No user and no notice yet: the link is still being checked; wait.
  }, [variant, returning, loading, user, notice, pathname]);

  if (!supabaseConfigured) return null;

  const dialog = open && <SignInDialog skipGate={Boolean(notice)} onClose={() => setOpen(false)} />;

  // Phones: an entry in the burger menu (the header row has no room for it).
  if (variant === 'menu') {
    return (
      <>
        <button
          type="button"
          className="nav-account"
          onClick={() => {
            onOpen?.();
            setOpen(true);
          }}
          disabled={loading}
        >
          <span aria-hidden="true">👤</span> {t(user ? 'account.title' : 'account.signIn')}
        </button>
        {dialog}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        className={`acc-btn${user ? ' is-signed-in' : ''}`}
        onClick={() => setOpen(true)}
        aria-label={user ? t('account.title') : undefined}
        title={t(user ? 'account.title' : 'account.signIn')}
        disabled={loading}
      >
        <span aria-hidden="true">👤</span>
        {!user && <span className="acc-btn-text">{t('account.signIn')}</span>}
      </button>
      {dialog}
    </>
  );
};

export default AccountButton;
