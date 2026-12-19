import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { logger } from '../../../lib/logger';

/**
 * Informe de tiempo por sección (RPC time_report, solo admin; ver supabase/page_time.sql).
 * `error` es una clave i18n (o '').
 */
export const useVisits = (enabled) => {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase.rpc('time_report', { p_days: days });
      if (err) throw err;
      setReport(data);
    } catch (err) {
      logger.error('Error fetching visit report:', err);
      setError(/time_report|function/i.test(String(err?.message)) ? 'admin.visits.notInstalled' : 'admin.visits.loadError');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    if (enabled) load();
    else setReport(null);
  }, [enabled, load]);

  return { days, setDays, report, loading, error, reload: load };
};
