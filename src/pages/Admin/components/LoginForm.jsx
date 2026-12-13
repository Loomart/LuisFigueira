import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/useAuth';

const ALLOW_SIGNUP = import.meta.env.VITE_ALLOW_SIGNUP === 'true';

const LoginForm = () => {
  const { t } = useTranslation();
  const { signIn, signUp } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const loginMode = !ALLOW_SIGNUP || isLogin;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      if (loginMode) {
        const { error: err } = await signIn({ email, password });
        if (err) throw err;
      } else {
        const { error: err } = await signUp({ email, password });
        if (err) throw err;
        setInfo(t('admin.login.signupSuccess'));
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.message || t('admin.login.authError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login page">
      <div className="admin-card">
        <h1>{loginMode ? t('admin.login.title') : t('admin.login.registerTitle')}</h1>

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('admin.login.email')}
            aria-label={t('admin.login.email')}
            autoComplete="username"
            className="admin-input"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('admin.login.password')}
            aria-label={t('admin.login.password')}
            autoComplete={loginMode ? 'current-password' : 'new-password'}
            className="admin-input"
            required
            minLength={6}
          />
          <button type="submit" className="admin-button" disabled={loading}>
            {loading ? t('admin.login.processing') : loginMode ? t('admin.login.submit') : t('admin.login.register')}
          </button>
        </form>

        {error && <p className="admin-error" role="alert">{error}</p>}
        {info && <p className="admin-info" role="status">{info}</p>}

        {ALLOW_SIGNUP && (
          <div className="auth-toggle">
            <button type="button" className="toggle-btn" onClick={() => setIsLogin(!isLogin)}>
              {isLogin ? t('admin.login.noAccount') : t('admin.login.haveAccount')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginForm;
