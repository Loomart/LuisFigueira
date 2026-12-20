import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { logger } from '../../../lib/logger';

/**
 * Boletos del sorteo de Navidad (RPC raffle_admin_report / raffle_admin_set_winning,
 * solo admin; ver supabase/raffle_admin.sql). `error` es una clave i18n (o '').
 */
export const useRaffle = (enabled) => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase.rpc('raffle_admin_report');
      if (err) throw err;
      setReport(data);
    } catch (err) {
      logger.error('Error fetching raffle report:', err);
      setError(/raffle_admin|function/i.test(String(err?.message)) ? 'admin.raffle.notInstalled' : 'admin.raffle.loadError');
    } finally {
      setLoading(false);
    }
  }, []);

  // number: 5 cifras, o null para quitar el primer premio. Devuelve true si se guardó.
  const setWinning = useCallback(async (number) => {
    setSaving(true);
    setError('');
    try {
      const { error: err } = await supabase.rpc('raffle_admin_set_winning', { p_number: number });
      if (err) throw err;
      await load();
      return true;
    } catch (err) {
      logger.error('Error setting raffle winning number:', err);
      setError('admin.raffle.saveError');
      return false;
    } finally {
      setSaving(false);
    }
  }, [load]);

  useEffect(() => {
    if (enabled) load();
    else setReport(null);
  }, [enabled, load]);

  return { report, loading, saving, error, reload: load, setWinning };
};
