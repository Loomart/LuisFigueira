import { createClient } from '@supabase/supabase-js';
import { logger } from './logger';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const isDev = import.meta.env.DEV;
const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let supabaseInstance;

/**
 * Sign-in links coming back to the site (read BEFORE the client starts, which
 * removes ?code= from the URL):
 *   - ?code=…                 PKCE return (social login, or the default email link).
 *                             Only works in the browser that asked for it, because
 *                             that browser holds the "code verifier".
 *   - ?token_hash=…&type=…    email link from our email template: works in ANY
 *                             browser (verified here with verifyOtp).
 *   - #error_description=…    Supabase refused the link (expired, already used…).
 * If Supabase fell back to the Site URL (/), the visit is moved to /games?player=1
 * so the player panel opens and shows what happened.
 * `authReturn.status`: null | 'pending' | 'ok' | 'otherBrowser' | 'expired' | 'error'
 */
export const authReturn = { status: null, message: '' };
const authReturnListeners = new Set();
export const onAuthReturnChange = (fn) => { authReturnListeners.add(fn); return () => authReturnListeners.delete(fn); };
const setAuthReturn = (status, message = '') => {
  authReturn.status = status;
  authReturn.message = message;
  authReturnListeners.forEach((fn) => fn());
};

const readAuthReturn = () => {
  if (typeof window === 'undefined' || !supabaseConfigured) return null;
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const q = url.searchParams;
  const errorDescription = q.get('error_description') || hash.get('error_description');
  const errorCode = q.get('error_code') || hash.get('error_code') || '';
  const code = q.get('code');
  const tokenHash = q.get('token_hash');
  const type = q.get('type') || 'email';
  if (!code && !tokenHash && !errorDescription) return null;

  // ?code= without this browser's verifier: supabase-js would silently ignore it.
  let hasVerifier = false;
  if (code) {
    try {
      const ref = new URL(supabaseUrl).hostname.split('.')[0];
      hasVerifier = Boolean(localStorage.getItem(`sb-${ref}-auth-token-code-verifier`));
    } catch { /* no storage */ }
    if (!hasVerifier) url.searchParams.delete('code');
  }

  if (url.pathname === '/' || url.pathname === '') {
    url.pathname = '/games';
    url.searchParams.set('player', '1');
  }
  if (tokenHash) {
    url.searchParams.delete('token_hash');
    url.searchParams.delete('type');
  }
  if (errorDescription) {
    ['error', 'error_code', 'error_description'].forEach((k) => url.searchParams.delete(k));
    url.hash = '';
  }
  url.searchParams.set('player', '1');
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);

  if (errorDescription) {
    authReturn.status = /expired|otp/i.test(errorCode + errorDescription) ? 'expired' : 'error';
    authReturn.message = errorDescription;
    return null;
  }
  if (tokenHash) {
    authReturn.status = 'pending';
    return { tokenHash, type };
  }
  authReturn.status = hasVerifier ? 'pending' : 'otherBrowser';
  return null;
};

if (supabaseConfigured) {
  const pendingLink = readAuthReturn();
  // PKCE: social and email-link sign-ins come back with a one-time ?code= that
  // supabase-js swaps for a session (safer than tokens in the URL hash).
  supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { flowType: 'pkce' },
  });
  if (pendingLink) {
    supabaseInstance.auth
      .verifyOtp({ token_hash: pendingLink.tokenHash, type: pendingLink.type })
      .then(({ error }) => {
        setAuthReturn(error ? (/expired|invalid/i.test(error.message) ? 'expired' : 'error') : 'ok', error?.message);
        if (error) logger.error('Email link sign-in error:', error);
      });
  } else if (authReturn.status === 'pending') {
    supabaseInstance.auth.getSession().then(({ data, error }) => {
      setAuthReturn(data?.session ? 'ok' : 'error', error?.message);
    });
  }
} else {
  const makeStubQueryBuilder = () => {
    const builder = {
      select: () => builder,
      update: () => builder,
      eq: () => builder,
      single: () => Promise.resolve({ data: null, error: { message: "Servicio no disponible" } }),
      order: () => Promise.resolve({ data: [], error: { message: "Servicio no disponible" } }),
      insert: () => Promise.reject(new Error("Servicio no disponible")),
      delete: () => builder,
      maybeSingle: () => Promise.resolve({ data: null, error: { message: "Servicio no disponible" } }),
    };
    return builder;
  };

  if (isDev) {
    logger.warn('⚠️ Supabase no configurado. Usando stub solo en desarrollo.');
  }

  supabaseInstance = {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signUp: () => Promise.reject(new Error("Servicio no disponible")),
      signInWithPassword: () => Promise.reject(new Error("Servicio no disponible")),
      signOut: () => Promise.resolve(),
      signInWithOAuth: () => Promise.resolve({ data: null, error: { message: "Servicio no disponible" } }),
      signInWithOtp: () => Promise.resolve({ data: null, error: { message: "Servicio no disponible" } }),
      verifyOtp: () => Promise.resolve({ data: null, error: { message: "Servicio no disponible" } }),
    },
    from: () => makeStubQueryBuilder(),
    rpc: () => Promise.resolve({ data: null, error: { message: "Servicio no disponible" } }),
  };
}

export const supabase = supabaseInstance;
export { supabaseConfigured };
