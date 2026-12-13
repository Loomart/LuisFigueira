import { useCallback, useState } from 'react';
import { useRBAC } from '../../../hooks/useRBAC';
import { ROLES, ROLE_DEFINITIONS } from '../../../config/rbac';

/**
 * Permissions for the admin panel, including the admin-only "view as" simulator.
 *
 * - `can(permission)` answers for the role being *displayed* (simulated or real),
 *   so the UI shows what that role would see.
 * - `realCan` always answers for the real role. Use it to decide whether to fetch
 *   data: the server (RLS) enforces access, never the simulator.
 */
export const useAdminPermissions = () => {
  const { role: realRole, can: realCan } = useRBAC();
  const [simulatedRole, setSimulatedRole] = useState(null);

  const isRealAdmin = realRole === ROLES.ADMIN;
  // Only a real admin can simulate; anyone else always sees their own role.
  const activeRole = isRealAdmin && simulatedRole ? simulatedRole : realRole;

  const can = useCallback(
    (permission) => {
      if (!simulatedRole || !isRealAdmin) return realCan(permission);
      if (simulatedRole === ROLES.ADMIN) return true;
      return (ROLE_DEFINITIONS[simulatedRole] || []).includes(permission);
    },
    [simulatedRole, isRealAdmin, realCan]
  );

  return { realRole, activeRole, isRealAdmin, simulatedRole, setSimulatedRole, can, realCan };
};
