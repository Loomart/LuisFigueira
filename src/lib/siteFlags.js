import { supabase, supabaseConfigured } from './supabase';
import { logger } from './logger';

/**
 * Interruptores públicos de la web (tabla `site_flags`, supabase/site_flags.sql).
 * Lectura pública; solo el admin escribe (pestaña Patrocinios del panel).
 * Sin fila o con error vale lo que diga DEFAULTS (si no está ahí, apagado). Sin Supabase, todo apagado.
 */
// Páginas y juegos que nacen cerrados al público: siguen así hasta que el admin los abra en Construcción.
const DEFAULTS = { build_ai: true, build_music: true, build_agriculture: true, build_fuel: true, build_building: true, build_f1: true, build_penguins: true };

let cache = null;

const load = async () => {
  if (!supabaseConfigured) return {};
  if (!cache) {
    cache = Promise.resolve(supabase.from('site_flags').select('id, enabled')).then(({ data, error }) => {
      if (error) throw error;
      return { ...DEFAULTS, ...Object.fromEntries((data || []).map((r) => [r.id, Boolean(r.enabled)])) };
    }).catch((err) => {
      logger.error('Error fetching site flags:', err);
      cache = null;
      return { ...DEFAULTS };
    });
  }
  return cache;
};

export const fetchSiteFlag = async (id) => Boolean((await load())[id]);

/** Todos los interruptores a la vez (una sola petición, en caché). */
export const fetchSiteFlags = load;

export const saveSiteFlag = async (id, enabled) => {
  try {
    const { error } = await supabase
      .from('site_flags')
      .upsert({ id, enabled, updated_at: new Date().toISOString() })
      .select('id')
      .single();
    if (error) throw error;
    cache = null;
    return true;
  } catch (err) {
    logger.error(`Error saving site flag ${id}:`, err);
    return false;
  }
};
