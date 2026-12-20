import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { logger } from '../../../lib/logger';

/**
 * Contact messages from Supabase. `error` is an i18n key (or '') so the UI can translate it.
 * Fetching only runs while `enabled` is true.
 * `inboxReady` is false while supabase/messages_inbox.sql has not been run (no read/unread or folders).
 */
export const useMessages = (enabled) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [inboxReady, setInboxReady] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let res = await supabase
        .from('messages')
        .select('id, created_at, name, email, message, read_at, folder')
        .order('created_at', { ascending: false });
      let ready = true;
      if (res.error) {
        // Columns missing: the inbox SQL was not run yet. Fall back to the plain list.
        ready = false;
        res = await supabase
          .from('messages')
          .select('id, created_at, name, email, message')
          .order('created_at', { ascending: false });
      }
      if (res.error) throw res.error;
      setInboxReady(ready);
      setMessages(
        (res.data || []).map((m) => (ready ? m : { ...m, read_at: m.created_at, folder: 'inbox' }))
      );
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

  /** Updates read_at / folder of the given ids. Returns true on success. */
  const update = useCallback(async (ids, patch) => {
    if (!ids.length) return true;
    try {
      const { error: err } = await supabase.from('messages').update(patch).in('id', ids);
      if (err) throw err;
      const set = new Set(ids);
      setMessages((prev) => prev.map((m) => (set.has(m.id) ? { ...m, ...patch } : m)));
      return true;
    } catch (err) {
      logger.error('Error updating messages:', err);
      return false;
    }
  }, []);

  const setRead = useCallback(
    (ids, read) => update(ids, { read_at: read ? new Date().toISOString() : null }),
    [update]
  );
  const moveTo = useCallback((ids, folder) => update(ids, { folder }), [update]);

  return { messages, loading, error, inboxReady, reload: load, remove, setRead, moveTo };
};
