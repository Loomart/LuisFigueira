import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { logger } from '../../../lib/logger';

/**
 * Contact messages from Supabase. `error` is an i18n key (or '') so the UI can translate it.
 * Fetching only runs while `enabled` is true.
 */
export const useMessages = (enabled) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase
        .from('messages')
        .select('id, created_at, name, email, message')
        .order('created_at', { ascending: false });
      if (err) throw err;
      setMessages(data || []);
    } catch (err) {
      logger.error('Error fetching messages:', err);
      setError('admin.messages.loadError');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) load();
    else setMessages([]);
  }, [enabled, load]);

  /** Returns true on success. */
  const remove = useCallback(async (id) => {
    try {
      const { error: err } = await supabase.from('messages').delete().eq('id', id);
      if (err) throw err;
      setMessages((prev) => prev.filter((m) => m.id !== id));
      return true;
    } catch (err) {
      logger.error('Error deleting message:', err);
      return false;
    }
  }, []);

  return { messages, loading, error, reload: load, remove };
};
