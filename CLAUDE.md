# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev`: Vite dev server (port 5173).
- `npm run build`: Production build to `dist/`; also copies `dist/index.html` to `dist/404.html` (SPA fallback for GitHub Pages).
- `npm run preview`: Preview the production build.
- `npm run lint`: ESLint.
- `npm run verify:traffic-jam`: re-solves the 40 Traffic Jam levels (BFS) and checks they are solvable, their stored minimum is right and difficulty never drops.
- `npm run verify:screw-jam`: checks the 124 Screws levels are solvable, not stuck from the start and never get easier.
- `npm run verify:sudoku`: checks the 124 Sudoku levels (31 per tier) have exactly one solution, are solvable by logic alone with their tier's techniques, never get easier and keep the ids that saved progress uses.
- `npm run voice:inventory` / `npm run voice:check`: rebuild / check the list of every spoken phrase (`scripts/voice/phrases.json`) that `scripts/voice/generate.py` records with Kokoro.
- There is no test framework or test files. `.github/workflows/ci.yml` runs lint, build, the three `verify:*` scripts and `voice:check` on every pull request; keep them green.

### Environment variables (Vite, `import.meta.env`)
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`: if missing, `src/lib/supabase.js` exports a stub client that returns "Servicio no disponible" errors, so the app still runs without Supabase.
- `VITE_ALLOW_SIGNUP`: set to `'true'` to allow sign-up on the Admin page.

## Architecture

React 19 + Vite static SPA (React Router, i18next, CSS variables). **There is no backend in this repo.** The browser talks to Supabase directly (contact form insert into `messages`, auth, `profiles`, message listing in Admin). `supabase/schema.sql` holds the initial schema (destructive: it drops and recreates tables, new projects only) and `supabase/security_fix.sql` the idempotent RLS/security migration; run the latter on existing projects.

Deployment: GitHub Pages via `.github/workflows/deploy.yml` (Node 20, `npm ci`, build with the two Supabase vars) and Vercel via `vercel.json` (SPA rewrite and a strict CSP; `connect-src` only allows `'self'` and `https://*.supabase.co`, so new external origins need a CSP update).

### Key flows
- **Admin** (`src/pages/Admin/`): `index.jsx` orchestrates; UI lives in `components/`, data/permissions in `hooks/` (`useMessages`, `useUsers`, `useAdminPermissions`). Data is fetched by the *real* role; the admin "view as" simulator only changes what is shown. Real enforcement is Supabase RLS, so never rely on client checks. Admin strings are under `admin.*` in the locale files.
- **Providers** (`src/main.jsx`): `ConsentProvider` → `AuthProvider` → `App`. Routes are in `src/App.jsx` and use Spanish paths (`/cv`, `/certificaciones`, `/contacto`), plus a hidden admin route `/panel-privado-8743` and `/games`. `ProtectedRoute` deliberately does not redirect: `pages/Admin` renders its own login and "limited access" states.
- **Auth/RBAC**: `AuthContext` resolves (or creates) the user's row in `profiles`; `useRBAC` reads `role`/`permissions`. Roles (`admin`, `support`, `editor`, `user`) and their permissions are defined in `src/config/rbac.js`.
- **Contact form** (`src/hooks/useContactForm.js`): honeypot field `hp`, client-side rate limiting in localStorage (`RATE_LIMITS`, `STORAGE_KEYS` in `src/config/constants.js`), then a direct Supabase insert.
- **Games page** (`src/pages/Games/index.jsx`): accordion sections built from `gameCategories` and `games` in `src/data/games.js`. To add a game, add an entry with a `category` and a `cover` (gradient + emoji or imported sprite, drawn by `GameCover.jsx`), plus `games.items.<id>` in all four locales. New sections need `games.categories.<id>` too.
- **Tap the Fly** (`src/pages/Games/TapTheFly.jsx`, engine and canvas drawings in `src/games/tapTheFly/`): timed canvas arcade game (countdown plus bonus seconds from the clock fly; ladybugs subtract points). Best score and mute are saved under `STORAGE_KEYS.TAP_THE_FLY_PREFS` only with preferences consent. Strings under `games.tapTheFly.*`. Its own background music (`src/games/tapTheFly/music.js`, an original comic chase piece, 152→~182 bpm as the game speeds up) replaces the lounge track while the game is open via `backgroundMusic.setGameTrack()`; the in-game 🎵 button is the same `MusicControl` (`variant="game"`) and the game's mute button silences it too.
- **Polar Gangsters, quick play** (`src/pages/Games/PolarGangsters.jsx`, rules in `src/games/polarGangstersQuick/engine.js`): React-only 3-lane game; a bear throws saws, power-ups (shield, heart, magnet), its own music (`createIceTrack`) via `backgroundMusic.setGameTrack()`, and it reuses the Adventure's `sfx.js`. Best time per goal and mute under `STORAGE_KEYS.POLAR_GANGSTERS_PREFS` only with preferences consent. Read `src/games/polarGangstersQuick/GAME.md` before changing it.
- **Traffic Jam** (`src/games/trafficJam/`, `src/pages/Games/TrafficJam.jsx`): sliding-car puzzle; React draws the level menu and HUD, Phaser only the board. Levels are generated and checked by `scripts/trafficJam/`; read `src/games/trafficJam/GAME.md` before changing levels or rules.
- **Screws** (`src/games/screwJam/`, `src/pages/Games/ScrewJam.jsx`): unscrew-and-sort puzzle; React draws the menu and HUD, Phaser (2.5D) only the table. Levels are generated and checked by `scripts/screwJam/` (`npm run verify:screw-jam`); read `src/games/screwJam/GAME.md` before changing levels or rules.
- **Sudoku** (`src/games/sudoku/`, `src/pages/Games/Sudoku.jsx`): React-only grid puzzle (4×4 and 6×6 with pictures, 9×9 advanced and expert; 124 levels in four tabs). Levels are generated and checked by `scripts/sudoku/` (`npm run verify:sudoku`); read `src/games/sudoku/GAME.md` before changing levels or rules.
- **Play time limit** (`src/lib/playTime.js`, `src/components/PlayTime/`): optional daily limit set by a grown-up from the "Play time" button on `/games` (behind a multiplication question). Time only counts while a game modal is open and the tab is visible; a toast and a spoken line warn 1 minute before; then the Games page unmounts the game and shows `TimeUpScreen` until tomorrow or until a grown-up adds minutes. Stored in localStorage (`STORAGE_KEYS.PLAY_TIME`) only with preferences consent, otherwise in memory. Strings under `games.playTime.*`.
- **Background music** (`src/lib/backgroundMusic.js`, `src/components/MusicControl/`): site-wide calm lounge/lofi track synthesized with Web Audio (original, no audio files, no CSP change). Starts on the first tap/key (autoplay rules); header button with play/pause and volume; preference saved under `STORAGE_KEYS.MUSIC` only with preferences consent. Pausing suspends the `AudioContext`, so it resumes at the same spot. It pauses while any game makes sound and resumes after 1.2 s of silence: `src/lib/gameAudio.js` detects speech by itself (`speechSynthesis.speaking`), and game audio modules call `pingGameSound(seconds)` per effect or `holdGameAudio`/`releaseGameAudio` for their own music. **A new game with sound must call these.** A game can instead swap in its own track with `backgroundMusic.setGameTrack(track)` (null to return): it shares play/pause/volume, is not paused by game effects and only drops to 30 % while the voice speaks (`isVoiceBusy`). Strings under `music.*`.
- **Voice** (`src/lib/voice/`, `src/hooks/useSpeech.js`, `scripts/voice/`): `useSpeech` plays pre-recorded Kokoro/Piper mp3s from `public/voice/<lang>/<female|male>/<key>.mp3` (key = `voiceKey(text)`, list in each folder's `index.json`, fetched lazily per language and voice) and falls back to `speechSynthesis` for any phrase without audio. A line is looked up whole, then by sentences, then by `parts` (`voiceLine` in `text.js`, for combinatorial lines such as Same/Different pairs and Tap the Fly scores spelled by `numberParts`). `full` lines are not cut by normal ones; voice holds `holdGameAudio('voice')` so the music pauses. Female/male choice lives in the music panel (`VoicePicker`), saved under `STORAGE_KEYS.VOICE` only with preferences consent; strings under `voice.*`. **Any new or changed spoken line must be added to `scripts/voice/inventory.mjs`** (each game has a block mirroring how it builds its lines), then `npm run voice:inventory` and regenerate audio (`scripts/voice/README.md`). In dev, the console logs `[voz] sin audio: …` for lines played without audio.
- **Theme**: `useTheme` sets `data-theme` on `<html>`. CSS variables live in `src/styles/global.css` and `card-theme.css`. Using the system preference or persisting the theme depends on cookie consent (`ConsentContext`).
- **i18n**: `src/i18n/i18n.js` loads `es`, `en`, `pt` and `fr` from `src/i18n/locales/*/translation.json`, with fallback `en`. Initial language: the user's saved pick from the selector (localStorage `i18nextLng`, else the cookie), else the first supported entry of `navigator.languages`, else `en`; `<html lang>` follows the current language. Any user-facing string must be added to all four files. Word lists that differ per language (alphabet letters with their spoken names, vowel words) live in the locale files too. Spoken prompts use `useSpeech` (see **Voice** below).

## Gotchas

- `npm run lint` is clean; keep it that way.
- `server.js` and `api/` no longer exist. Don't reintroduce `express`, `cors`, `dotenv` or `create-react-app`; they were removed to clear `npm audit` findings.
- Comments and UI strings mix Spanish and English.
- **Polar Gangsters: Adventure** (Phaser, `src/games/polarGangsters/`): read `src/games/polarGangsters/GAME.md` before touching it, and update that file (including its changelog) with every change to the game.
