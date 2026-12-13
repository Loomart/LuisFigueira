import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { logger } from '../lib/logger';
import { GAME_SETTINGS, defaultsFor, sanitizeSettings } from '../data/gameSettings';

/**
 * Ajustes de los juegos (tabla `game_settings`: una fila por juego con un jsonb).
 * La lectura es pública; la escritura la impone RLS (permiso `edit_content`).
 * Si Supabase falla o no está configurado, se usan los valores por defecto para
 * que los juegos funcionen igualmente.
 */

/** Ajustes de un juego (usado por los propios juegos). */
export const useGameSettings = (gameId) => {
  const [settings, setSettings] = useState(() => defaultsFor(gameId));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('game_settings')
          .select('settings')
          .eq('id', gameId)
          .single();
        // Sin fila todavía (PGRST116) = valores por defecto, no es un error.
        if (error && error.code !== 'PGRST116') throw error;
        if (!cancelled) setSettings(sanitizeSettings(gameId, data?.settings));
      } catch (err) {
        logger.error(`Error fetching settings for ${gameId}:`, err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [gameId]);

  return { settings, loading };
};

/** Ajustes de todos los juegos + guardado (usado por el panel admin). */
export const useAllGameSettings = () => {
  const [all, setAll] = useState(() =>
    Object.fromEntries(Object.keys(GAME_SETTINGS).map((id) => [id, defaultsFor(id)]))
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error: err } = await supabase.from('game_settings').select('id, settings');
        if (err) throw err;
        if (cancelled) return;
        const byId = Object.fromEntries((data || []).map((r) => [r.id, r.settings]));
        setAll(Object.fromEntries(Object.keys(GAME_SETTINGS).map((id) => [id, sanitizeSettings(id, byId[id])])));
      } catch (err) {
        logger.error('Error fetching game settings:', err);
        if (!cancelled) setError('admin.gameSettings.loadError');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /** Guarda los ajustes de un juego. Devuelve true si todo fue bien. */
  const save = useCallback(async (gameId, values) => {
    const clean = sanitizeSettings(gameId, values);
    try {
      // .select().single() falla si RLS no deja escribir ninguna fila.
      const { data, error: err } = await supabase
        .from('game_settings')
        .upsert({ id: gameId, settings: clean, updated_at: new Date().toISOString() })
        .select('settings')
        .single();
      if (err) throw err;
      setAll((prev) => ({ ...prev, [gameId]: sanitizeSettings(gameId, data.settings) }));
      return true;
    } catch (err) {
      logger.error(`Error saving settings for ${gameId}:`, err);
      return false;
    }
  }, []);

  return { all, loading, error, save };
};
