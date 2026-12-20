// Avisos de problemas de los visitantes (botón de la mariquita). Se envían a Supabase con la
// función report_incident() (supabase/incident_reports.sql) y se leen en el panel privado.
import { supabase } from './supabase';
import { currentDetail } from './activity';
import { gameProfile } from './gameProfile';

export const INCIDENT_KINDS = ['broken', 'blocked', 'wrongMode', 'content', 'other'];
export const MAX_LENGTH = 1000;
export const MIN_LENGTH = 5;
const MIN_INTERVAL_MS = 30000;

// En memoria (sin almacenamiento): basta para frenar el doble clic y los envíos seguidos.
let lastSent = 0;

/** Segundos que faltan para poder enviar otro aviso (0 = ya se puede). */
export const waitSeconds = () => Math.max(0, Math.ceil((MIN_INTERVAL_MS - (Date.now() - lastSent)) / 1000));

/** Devuelve '' si salió bien o el texto del error. */
export const sendIncident = async ({ kind, message, lang }) => {
  const { error } = await supabase.rpc('report_incident', {
    p_kind: kind,
    p_message: message.trim(),
    p_page: window.location.pathname,
    p_game: currentDetail(),
    p_lang: lang || '',
    p_profile: gameProfile.get() || '',
    p_viewport: `${window.innerWidth}x${window.innerHeight}`,
    p_agent: navigator.userAgent.slice(0, 200),
  });
  if (error) return error.message || 'error';
  lastSent = Date.now();
  return '';
};
