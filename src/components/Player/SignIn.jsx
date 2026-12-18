import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { loadEnabledProviders } from '../../config/authProviders';
import { playerStore } from '../../lib/player';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Grown-up sign-in: quick social buttons plus an email link / code.
 * `returnTo`: path the sign-in links come back to (default /games); `intro` replaces the games text.
 */
const SignIn = ({ notice, intro, returnTo }) => {
  const { t } = useTranslation();
  const [enabledProviders, setEnabledProviders] = useState([]);
  useEffect(() => {
    let active = true;
    loadEnabledProviders().then((list) => { if (active) setEnabledProviders(list); });
    return () => { active = false; };
  }, []);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('email'); // email | code
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'error' | 'info', text }

  const social = async (p) => {
    setBusy(true);
    setMessage(null);
    const ok = await playerStore.signInWithProvider(p, returnTo);
    // If it worked the browser is already leaving for the provider's page.
    if (!ok) {
      setBusy(false);
      setMessage({ type: 'error', text: t('games.player.signInError') });
    }
  };

  const sendCode = async (e) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setMessage({ type: 'error', text: t('games.player.emailInvalid') });
      return;
    }
    setBusy(true);
    setMessage(null);
    playerStore.clearNotice();
    const res = await playerStore.sendEmailCode(value, returnTo);
    setBusy(false);
    if (res.status === 'ok') {
      setStep('code');
      setCode('');
    } else if (res.status === 'cooldown') {
      setMessage({ type: 'error', text: t('games.player.emailWaitSeconds', { count: res.seconds }) });
    } else if (res.status === 'hourly') {
      setMessage({ type: 'error', text: t('games.player.emailHourly') });
    } else {
      setMessage({ type: 'error', text: t('games.player.signInError') });
    }
  };

  // A code from an earlier email still works for a while: no need to send another one.
  const haveCode = () => {
    if (!EMAIL_RE.test(email.trim())) {
      setMessage({ type: 'error', text: t('games.player.emailInvalid') });
      return;
    }
    playerStore.clearNotice();
    setMessage(null);
    setCode('');
    setStep('code');
  };

  const verify = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const ok = await playerStore.verifyEmailCode(email.trim(), code);
    setBusy(false);
    if (!ok) {
      setMessage({ type: 'error', text: t('games.player.codeWrong') });
      setCode('');
    }
    // On success AuthContext sees the new session and the panel moves on.
  };

  return (
    <div className="pl-signin">
      {notice && (
        <p className="pl-message is-error" role="alert">{t(`games.player.linkNotice.${notice}`)}</p>
      )}

      <p className="pl-intro">{intro ?? t('games.player.signInIntro')}</p>

      {step === 'email' && enabledProviders.length > 0 && (
        <>
          <ul className="pl-providers">
            {enabledProviders.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="pl-provider"
                  onClick={() => social(p)}
                  disabled={busy}
                >
                  <span className="pl-provider-mark" style={{ background: p.color }} aria-hidden="true">{p.mark}</span>
                  {t('games.player.continueWith', { provider: p.label })}
                </button>
              </li>
            ))}
          </ul>
          <p className="pl-divider"><span>{t('games.player.orEmail')}</span></p>
        </>
      )}

      {step === 'email' ? (
        <form className="pl-email" onSubmit={sendCode}>
          <label htmlFor="pl-email-input">{t('games.player.emailLabel')}</label>
          <div className="pl-row">
            <input
              id="pl-email-input"
              className="pl-input"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="pt-btn pt-btn-primary" disabled={busy || !email.trim()}>
              {t('games.player.emailSend')}
            </button>
          </div>
          <button type="button" className="pl-link" onClick={haveCode} disabled={busy}>
            {t('games.player.haveCode')}
          </button>
        </form>
      ) : (
        <form className="pl-email" onSubmit={verify}>
          <p className="pl-sent" role="status">{t('games.player.emailSent', { email: email.trim() })}</p>
          <label htmlFor="pl-code-input">{t('games.player.codeLabel')}</label>
          <div className="pl-row">
            <input
              id="pl-code-input"
              className="pl-input pl-input-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            <button type="submit" className="pt-btn pt-btn-primary" disabled={busy || code.length < 6}>
              {t('games.player.codeCheck')}
            </button>
          </div>
          <button type="button" className="pl-link" onClick={() => { setStep('email'); setMessage(null); }}>
            {t('games.player.emailOther')}
          </button>
        </form>
      )}

      {message && (
        <p className={`pl-message is-${message.type}`} role="alert">{message.text}</p>
      )}

      <p className="pl-note">
        {t('games.player.privacyNote')}{' '}
        <Link to="/privacidad">{t('privacy.title')}</Link>
      </p>
    </div>
  );
};

export default SignIn;
