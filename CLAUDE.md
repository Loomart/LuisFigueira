# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev`: Vite dev server (port 5173).
- `npm run build`: Production build to `dist/`; also copies `dist/index.html` to `dist/404.html` (SPA fallback for GitHub Pages).
- `npm run preview`: Preview the production build.
- `npm run lint`: ESLint.
- There is no test framework or test files.

### Environment variables (Vite, `import.meta.env`)
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`: if missing, `src/lib/supabase.js` exports a stub client that returns "Servicio no disponible" errors, so the app still runs without Supabase.
- `VITE_ALLOW_SIGNUP`: set to `'true'` to allow sign-up on the Admin page.

## Architecture

React 19 + Vite static SPA (React Router, i18next, CSS variables). **There is no backend in this repo.** The browser talks to Supabase directly (contact form insert into `messages`, auth, `profiles`, message listing in Admin). `supabase_schema.sql` holds the schema.

Deployment: GitHub Pages via `.github/workflows/deploy.yml` (Node 20, `npm ci`, build with the two Supabase vars) and Vercel via `vercel.json` (SPA rewrite and a strict CSP; `connect-src` only allows `'self'` and `https://*.supabase.co`, so new external origins need a CSP update).

### Key flows
- **Providers** (`src/main.jsx`): `ConsentProvider` → `AuthProvider` → `App`. Routes are in `src/App.jsx` and use Spanish paths (`/cv`, `/certificaciones`, `/contacto`), plus a hidden admin route `/panel-privado-8743` and `/games`. `ProtectedRoute` deliberately does not redirect: `pages/Admin` renders its own login and "limited access" states.
- **Auth/RBAC**: `AuthContext` resolves (or creates) the user's row in `profiles`; `useRBAC` reads `role`/`permissions`. Roles (`admin`, `support`, `editor`, `user`) and their permissions are defined in `src/config/rbac.js`.
- **Contact form** (`src/hooks/useContactForm.js`): honeypot field `hp`, client-side rate limiting in localStorage (`RATE_LIMITS`, `STORAGE_KEYS` in `src/config/constants.js`), then a direct Supabase insert.
- **Theme**: `useTheme` sets `data-theme` on `<html>`. CSS variables live in `src/styles/global.css` and `card-theme.css`. Using the system preference or persisting the theme depends on cookie consent (`ConsentContext`).
- **i18n**: `src/i18n/i18n.js` loads `es`, `en` and `pt` from `src/i18n/locales/*/translation.json`, with fallback `en`. Any user-facing string must be added to all three files.

## Gotchas

- `src/pages/Games/` is mid-refactor. `Games/index.jsx` imports ShapeSorter from `../Games.original/ShapeSorter`. The directory also holds a stray nested Vite project (own `package.json`, `src/ShapeSorter.jsx`) that is not part of the app. `npm run lint` currently reports errors in the Games code.
- `server.js` and `api/` no longer exist. Don't reintroduce `express`, `cors`, `dotenv` or `create-react-app`; they were removed to clear `npm audit` findings.
- Comments and UI strings mix Spanish and English.
