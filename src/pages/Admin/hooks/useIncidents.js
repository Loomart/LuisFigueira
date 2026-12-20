import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { logger } from '../../../lib/logger';

/**
 * Avisos de problemas (RPC incident_list / incident_resolve, solo admin; ver supabase/incident_reports.sql).
 * `error` es una clave i18n (o '').
 */
export const useIncidents = (enabled) => {
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase.rpc('incident_list', { p_only_open: onlyOpen });
      if (err) throw err;
      setItems(data || []);
    } catch (err) {
      logger.error('Error fetching incident reports:', err);
      setError(/incident_list|function/i.test(String(err?.message)) ? 'admin.incidents.notInstalled' : 'admin.incidents.loadError');
    } finally {
      setLoading(false);
    }
  }, [onlyOpen]);

  useEffect(() => {
    if (enabled) load();
    else setItems([]);
  }, [enabled, load]);

  const setResolved = useCallback(async (id, resolved) => {
    const { error: err } = await supabase.rpc('incident_resolve', { p_id: id, p_resolved: resolved });
    if (err) { logger.error('Error updating incident:', err); setError('admin.incidents.loadError'); return; }
    load();
  }, [load]);

  return { onlyOpen, setOnlyOpen, items, loading, error, reload: load, setResolved };
};
