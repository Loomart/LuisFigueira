import { useAuth } from '../context/useAuth';
import { supabaseConfigured } from '../lib/supabase';

/**
 * Whether the pages that need an account (/games, /crypto, /genealogia) can be shown:
 *   'open'    – signed in, or Supabase is not configured in this build (local dev
 *               without keys: nobody could sign in, so nothing is locked)
 *   'loading' – the session is still being read
 *   'locked'  – signed out
 * This only changes what is shown. Nothing secret sits behind it: the games run in
 * the browser and Crypto reads public APIs. Real protection is Supabase RLS.
 */
const useAccess = () => {
  const { user, loading } = useAuth();
  if (!supabaseConfigured) return 'open';
  if (loading) return 'loading';
  return user ? 'open' : 'locked';
};

export default useAccess;
