import { createClient } from '@supabase/supabase-js';
import { logger } from './logger';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const isDev = import.meta.env.DEV;
const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let supabaseInstance;

if (supabaseConfigured) {
  // PKCE: social and email-link sign-ins come back with a one-time ?code= that
  // supabase-js swaps for a session (safer than tokens in the URL hash).
  supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { flowType: 'pkce' },
  });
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
