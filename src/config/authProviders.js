/**
 * Quick sign-in buttons for player accounts (Supabase Auth).
 *
 * A button only shows when its id is listed in the VITE_AUTH_PROVIDERS build
 * variable (comma-separated, in the order wanted), e.g.
 *   VITE_AUTH_PROVIDERS=google,apple,microsoft,facebook,discord,github,reddit,amazon
 * so a provider that is not set up in Supabase yet never shows a broken button.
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

const enabledIds = (import.meta.env.VITE_AUTH_PROVIDERS || '')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

/** Providers turned on for this build, in the order listed in VITE_AUTH_PROVIDERS. */
export const enabledProviders = enabledIds
  .map((id) => AUTH_PROVIDERS.find((p) => p.id === id))
  .filter(Boolean);
