import { STORAGE_KEYS } from '../config/constants';

/**
 * Who is playing on this device: 'kid' (Peques) or 'adult' (Mayores), or null
 * before a grown-up picks one. The Games page shows only the games whose
 * `audience` includes it. Switching to 'adult' sits behind the grown-up
 * question; switching to 'kid' does not.
 * Saved in localStorage only with preferences consent; otherwise it lives in
 * memory and is asked again after a reload.
 */
export const PROFILES = ['kid', 'adult'];
export const PROFILE_EMOJI = { kid: '🧸', adult: '🎯' };

const load = () => {
  try {
    const value = localStorage.getItem(STORAGE_KEYS.GAME_PROFILE);
    return PROFILES.includes(value) ? value : null;
  } catch {
    return null;
  }
};

let profile = load();
let persist = false;
const listeners = new Set();

const save = () => {
  try {
    if (persist && profile) localStorage.setItem(STORAGE_KEYS.GAME_PROFILE, profile);
    else localStorage.removeItem(STORAGE_KEYS.GAME_PROFILE);
  } catch {
    /* no storage */
  }
};

export const gameProfile = {
  get: () => profile,

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  set(next) {
    if (!PROFILES.includes(next) || next === profile) return;
    profile = next;
    save();
    listeners.forEach((l) => l());
  },

  /** With consent the current pick is saved; without it, any saved pick is removed. */
  setPersist(value) {
    persist = Boolean(value);
    save();
  },
};
