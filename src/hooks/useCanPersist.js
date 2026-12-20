import { useConsent } from '../context/useConsent';
import { useProgressSynced } from '../lib/progressSync';

/**
 * ¿Puede un juego guardar su progreso en localStorage? Sí con las cookies de preferencias, y también con
 * un jugador con sesión iniciada: su progreso va con su cuenta (src/lib/progressSync.js).
 */
export const useCanPersist = () => {
  const { consent } = useConsent() || { consent: { preferences: false } };
  const accountSynced = useProgressSynced();
  return !!consent?.preferences || accountSynced;
};
