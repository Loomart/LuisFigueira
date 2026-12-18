/**
 * Quick sign-in buttons for player accounts (Supabase Auth).
 *
 * A button shows when its provider is switched on in Supabase (read at run
 * time from the public /auth/v1/settings endpoint, so no rebuild is needed),
 * or when its id is listed in the optional VITE_AUTH_PROVIDERS build variable
 * (comma-separated). Custom providers (Reddit, Amazon) may not be reported by
 * Supabase, so list those in VITE_AUTH_PROVIDERS. A provider that is not set up
 * never shows a broken button.
 * Sign-in by email link/code is always offered while Supabase is configured.
 *
 * - `provider`: Supabase provider name. Built-in ones are enabled in
 *   Supabase → Authentication → Sign In / Providers; `custom:*` ones are
 *   "custom OAuth providers" created there with that exact identifier
 *   (setup steps in docs/PLAYER_ACCOUNTS.md).
 * - `scopes`: extra OAuth scopes, when the provider needs them for an email.
 * - `mark` / `color`: small badge drawn on the button (no logo files, no CSP change).
 */
export const AUTH_PROVIDERS = [
  { id: 'google', provider: 'google', label: 'Google', mark: 'G', color: '#4285f4' },
  { id: 'apple', provider: 'apple', label: 'Apple', mark: 'A', color: '#000000' },
  { id: 'microsoft', provider: 'azure', scopes: 'email', label: 'Microsoft', mark: 'M', color: '#2f6fd6' },
  { id: 'facebook', provider: 'facebook', label: 'Facebook', mark: 'f', color: '#1877f2' },
  { id: 'discord', provider: 'discord', label: 'Discord', mark: 'D', color: '#5865f2' },
  { id: 'github', provider: 'github', label: 'GitHub', mark: 'GH', color: '#24292f' },
  { id: 'reddit', provider: 'custom:reddit', scopes: 'identity', label: 'Reddit', mark: 'R', color: '#ff4500' },
  { id: 'amazon', provider: 'custom:amazon', scopes: 'profile', label: 'Amazon', mark: 'a', color: '#232f3e' },
];

const listedIds = (import.meta.env.VITE_AUTH_PROVIDERS || '')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

let cached = null;

/**
 * Providers to show, in the order of AUTH_PROVIDERS: those switched on in
 * Supabase plus those listed in VITE_AUTH_PROVIDERS.
 */
export function loadEnabledProviders() {
  if (cached) return cached;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const pick = (external = {}) =>
    AUTH_PROVIDERS.filter((p) => listedIds.includes(p.id) || external[p.provider] === true);
  if (!url || !key) return Promise.resolve(pick());
  cached = fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
    .then((r) => (r.ok ? r.json() : {}))
    .then((settings) => pick(settings.external || {}))
    .catch(() => {
      cached = null; // try again next time
      return pick();
    });
  return cached;
}
