import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { logger } from '../lib/logger';
import { DEFAULT_SETTINGS, LIMITS } from '../data/whatIsIt';

const SETTINGS_ID = 'whatIsIt';

const clamp = (n, [min, max], fallback) => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
};

const fromRow = (row) => ({
  seconds: clamp(row?.seconds_per_item, LIMITS.seconds, DEFAULT_SETTINGS.seconds),
  rounds: clamp(row?.items_per_game, LIMITS.rounds, DEFAULT_SETTINGS.rounds),
});

/**
 * Ajustes del juego "¿Qué es?" (tabla `game_settings`). La lectura es pública;
 * la escritura la impone RLS (permiso `edit_content`). Si Supabase falla o no
 * está configurado, se usan los valores por defecto para que el juego funcione.
 */
export const useGameSettings = () => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error: err } = await supabase
          .from('game_settings')
          .select('seconds_per_item, items_per_game')
          .eq('id', SETTINGS_ID)
          .single();
        if (err) throw err;
        if (!cancelled) setSettings(fromRow(data));
      } catch (err) {
        logger.error('Error fetching game settings:', err);
        if (!cancelled) setError('admin.gameSettings.loadError');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /** Returns true on success. */
  const save = useCallback(async (next) => {
    const clean = {
      seconds: clamp(next.seconds, LIMITS.seconds, DEFAULT_SETTINGS.seconds),
      rounds: clamp(next.rounds, LIMITS.rounds, DEFAULT_SETTINGS.rounds),
    };
    try {
      // .select().single() falla si RLS no deja actualizar ninguna fila.
      const { data, error: err } = await supabase
        .from('game_settings')
        .update({
          seconds_per_item: clean.seconds,
          items_per_game: clean.rounds,
          updated_at: new Date().toISOString(),
        })
        .eq('id', SETTINGS_ID)
        .select('seconds_per_item, items_per_game')
        .single();
      if (err) throw err;
      setSettings(fromRow(data));
      setError('');
      return true;
    } catch (err) {
      logger.error('Error saving game settings:', err);
      return false;
    }
  }, []);

  return { settings, loading, error, save };
};
