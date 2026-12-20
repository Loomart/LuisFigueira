import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { logger } from '../../../lib/logger';

/**
 * User profiles (admin only; enforced by RLS). `error` is an i18n key (or '').
 */
export const useUsers = (enabled) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase
        .from('profiles')
        .select('id, email, role, created_at')
        .order('created_at', { ascending: false });
      if (err) throw err;
      setUsers(data || []);
    } catch (err) {
      logger.error('Error fetching users:', err);
      setError('admin.users.loadError');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) load();
    else setUsers([]);
  }, [enabled, load]);

  /** Returns true on success. */
  const updateRole = useCallback(async (userId, role) => {
    try {
      const { error: err } = await supabase.from('profiles').update({ role }).eq('id', userId);
      if (err) throw err;
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
      return true;
    } catch (err) {
      logger.error('Error updating user role:', err);
      return false;
    }
  }, []);

  /** Deletes the account through the admin-only RPC (see supabase/admin_delete_user.sql). */
  const removeUser = useCallback(async (userId) => {
    try {
      const { error: err } = await supabase.rpc('admin_delete_user', { p_user: userId });
      if (err) throw err;
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      return true;
    } catch (err) {
      logger.error('Error deleting user:', err);
      return false;
    }
  }, []);

  return { users, loading, error, reload: load, updateRole, removeUser };
};
