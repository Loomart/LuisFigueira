# Player accounts, scores and rankings: setup

The site is static (GitHub Pages / Vercel), so sign-in and scores use **Supabase Auth** and the
Supabase database the site already uses. No secret goes in this repo: OAuth client secrets are
typed only into the Supabase dashboard. The browser only ever gets the public anon key.

Until you do the steps below nothing changes for visitors except the new **🏆 Rankings** and
**👤 Player** buttons on `/games`; only providers you list in `VITE_AUTH_PROVIDERS` get a button.

## 1. Database (once)

Supabase → SQL Editor → paste and run `supabase/players.sql` (after `security_fix.sql`, which
you already ran). It is safe to run again.

It creates `players` (nickname only), `scores` (best score per game) and the functions
`submit_score`, `leaderboard`, `my_rank` and `delete_my_account`.

### Game progress (once, after `players.sql`)

Run `supabase/game_progress.sql` too. It only adds the `game_progress` table (one row per player with
levels solved and records, readable and writable only by that player; deleted with the account). Without
it the games still work, but progress stays in each browser as before.

Each account keeps its own progress even on a shared device: the browser notes which account its saved
progress belongs to, and when another account signs in it puts the previous one's aside (restored when it
signs in again), never mixing them.

## 2. Auth URLs (once)

Supabase → Authentication → URL Configuration:

- **Site URL**: `https://luis-figueira.net`
- **Redirect URLs**: add `https://luis-figueira.net/games**` and, for testing,
  `http://localhost:5173/games**` (plus your Vercel URL if you use it).
  The header's **Sign in** button (any page) comes back to the page it was pressed on,
  so also add `https://luis-figueira.net/crypto**` (and the localhost one). A page that
  is not listed falls back to the Site URL, which the app moves to `/games`.

Every provider below asks for a **callback / redirect URI**. It is always:

```
https://<your-project-ref>.supabase.co/auth/v1/callback
```

(The exact value is shown on each provider's page in Supabase.)

## 3. Email sign-in (change the two email templates)

Supabase → Authentication → Sign In / Providers → **Email**: on.

The default email link only works in the **same browser** where the email was asked for. On a
phone the link often opens in the email app's own browser, and then nothing happens. So change
the link to one that works in any browser, and add the 6-digit code as a fallback.

Supabase → Authentication → Emails. In **both** the **Magic Link** and the **Confirm signup**
templates (new players get the second one), replace the whole body with:

```html
<h2>Your code: {{ .Token }}</h2>
<p><a href="{{ .SiteURL }}/games?player=1&token_hash={{ .TokenHash }}&type=email">Tap here to sign in</a></p>
<p>Or type the code on the games page.</p>
```

(`{{ .SiteURL }}` is the Site URL from step 2, so it must be `https://luis-figueira.net`.)

The built-in email sender is limited to a few emails per hour; for real use set up custom SMTP
(Authentication → Emails → SMTP settings), e.g. Resend, Postmark or Brevo.

## 4. Quick sign-in providers

For each one: create an OAuth app in the provider's developer site with the callback URL above,
then paste its **Client ID** and **Client Secret** into Supabase → Authentication → Sign In /
Providers. Recommended order (most used on websites first):

| Button | Supabase provider | Where to create the app | Notes |
|---|---|---|---|
| Google | Google | Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web) | Configure the consent screen first; privacy policy URL: `https://luis-figueira.net/privacidad`. |
| Apple | Apple | developer.apple.com → Identifiers (Services ID) + Keys (Sign in with Apple key) | Needs a paid Apple Developer account. The secret is a JWT made from the key and **expires every 6 months**. |
| Microsoft | Azure | portal.azure.com → Microsoft Entra ID → App registrations | Account type: "personal Microsoft accounts and work/school". Azure tenant URL can stay empty. |
| Facebook | Facebook | developers.facebook.com → My Apps → Create app (Consumer) → Facebook Login | Needs a privacy-policy URL and app review to go public. |
| Discord | Discord | discord.com/developers/applications → OAuth2 | |
| GitHub | GitHub | github.com/settings/developers → OAuth Apps | |
| Reddit | **custom** `custom:reddit` | reddit.com/prefs/apps → create app, type "web app" | See below. Not tested. |
| Amazon | **custom** `custom:amazon` | developer.amazon.com → Login with Amazon → Security profile → Web settings | See below. Not tested. |

### Reddit and Amazon (custom OAuth providers)

Supabase has no built-in Reddit or Amazon login, so they are "custom OAuth providers"
(Authentication → Sign In / Providers → **New Provider** → Manual configuration (OAuth2)).
Free Supabase projects allow up to 3 custom providers.

**Reddit**
- Identifier: `custom:reddit`
- Authorization URL: `https://www.reddit.com/api/v1/authorize`
- Token URL: `https://www.reddit.com/api/v1/access_token`
- Userinfo URL: `https://oauth.reddit.com/api/v1/me`
- Scopes: `identity`
- **Email optional: on** (Reddit never shares the email)

**Amazon**
- Identifier: `custom:amazon`
- Authorization URL: `https://www.amazon.com/ap/oa`
- Token URL: `https://api.amazon.com/auth/o2/token`
- Userinfo URL: `https://api.amazon.com/user/profile`
- Scopes: `profile`

Both were configured from the providers' public docs but could not be tried end to end. Try each
one before listing it in `VITE_AUTH_PROVIDERS`; if one fails, just leave it out.

## 5. Turn the buttons on

Google, Apple, Microsoft, Facebook, Discord and GitHub buttons appear **by themselves** as soon as
the provider is switched on (with its Client ID and Secret) in Supabase. No rebuild needed:
the site asks Supabase which providers are on.

Reddit and Amazon (custom providers) may not be reported by Supabase, so list them in a GitHub
variable: repository → Settings → Secrets and variables → Actions → **Variables** tab →
New repository variable:

```
VITE_AUTH_PROVIDERS = reddit,amazon
```

Then re-run the deploy (Actions → Deploy to GitHub Pages → Run workflow). On Vercel add the same
variable in Project → Settings → Environment Variables. Locally put it in `.env.local`.

## How it works / privacy

- **A grown-up signs in** (the panel opens behind the same multiplication question as Play time)
  and ticks a parental-consent box before a player is created; the consent time is stored.
- **Nicknames have no free text**: animal + word + number from fixed lists
  (`src/data/playerNames.js`, checked again by the database). No real names, photos or ages.
- **Rankings are public** but only show nickname, animal and score (`leaderboard()`); emails stay in
  `auth.users` (and `profiles`, which only admins can read).
- **Delete**: Player → "Delete account and scores" erases the account, nickname and all scores
  (admin accounts are refused).
- **Scores**: Tap the Fly = best score in one game; Traffic Jam, Screws and Sudoku = levels solved.
  The database keeps the best value and rejects unknown games or out-of-range numbers, but
  scores come from the browser, so a determined adult could still fake one.
  Progress saved on the device before signing in counts for whoever signs in on that device.
