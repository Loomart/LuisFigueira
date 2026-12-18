// Preferencias del jugador (no confundir con los ajustes del panel admin, `settings`):
// volumen y silencio de música y efectos, tiempo base por nivel y el nivel más alto alcanzado (progreso). Se guardan solo si hay consentimiento
// de cookies de preferencias (lo decide el wrapper con `store`); si no, duran lo que dure la partida.

const clamp = (v, lo, hi, def) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : def);

export const TIME_MIN = 30;
export const TIME_MAX = 180;
export const TIME_STEP = 10;

/**
 * `store`: { load(): objeto|null, save(objeto) }.
 * `defaultTime`: segundos base por defecto (ajuste admin `timeLimit`).
 * `music` / `sfx`: objetos de audio (setVolume, setMuted).
 */
export const createPrefs = ({ store, music, sfx, defaultTime }) => {
  const saved = store?.load?.() || {};
  const state = {
    musicVol: clamp(saved.musicVol, 0, 1, 0.8),
    musicMuted: Boolean(saved.musicMuted),
    sfxVol: clamp(saved.sfxVol, 0, 1, 0.8),
    sfxMuted: Boolean(saved.sfxMuted),
    // null = usar el ajuste del admin.
    timeBase: saved.timeBase == null ? null : clamp(saved.timeBase, TIME_MIN, TIME_MAX, null),
    // Nivel más alto al que se ha llegado (índice desde 0): el menú deja empezar en cualquiera hasta ese.
    reached: Math.floor(clamp(saved.reached, 0, 999, 0)),
  };

  const apply = () => {
    music.setVolume(state.musicVol);
    music.setMuted(state.musicMuted);
    sfx.setVolume(state.sfxVol);
    sfx.setMuted(state.sfxMuted);
  };
  apply();

  return {
    get: (key) => state[key],
    /** Segundos base por nivel (los niveles largos y el jefe los multiplican por su `timeScale`). */
    timeBase: () => state.timeBase ?? defaultTime,
    set(key, value) {
      state[key] = value;
      apply();
      store?.save?.(state);
    },
  };
};
