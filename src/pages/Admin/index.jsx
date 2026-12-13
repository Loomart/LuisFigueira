import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/useAuth';
import { PERMISSIONS } from '../../config/rbac';
import { logger } from '../../lib/logger';
import Notification from '../../components/Notification';
import LoginForm from './components/LoginForm';
import AdminHeader from './components/AdminHeader';
import MessagesPanel from './components/MessagesPanel';
import UsersPanel from './components/UsersPanel';
import GameSettingsPanel from './components/GameSettingsPanel';
import { useGameSettings } from '../../hooks/useGameSettings';
import { useAdminPermissions } from './hooks/useAdminPermissions';
import { useMessages } from './hooks/useMessages';
import { useUsers } from './hooks/useUsers';
import './Admin.css';

/**
 * Admin page. Renders its own login / limited-access states (ProtectedRoute does not redirect).
 * Data is fetched according to the REAL role; the "view as" simulator only changes what is shown.
 * Real enforcement is done server-side by Supabase RLS (see supabase/security_fix.sql).
 */
const Admin = () => {
  const { t } = useTranslation();
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(null);
  const closeNotice = useCallback(() => setNotice(null), []);

  const perms = useAdminPermissions();
  const { can, realCan, activeRole } = perms;

  const messagesData = useMessages(Boolean(user) && realCan(PERMISSIONS.VIEW_MESSAGES));
  const gameSettings = useGameSettings();
  const usersData = useUsers(Boolean(user) && realCan(PERMISSIONS.MANAGE_USERS));

  const handleDeleteMessage = async (id) => {
    const ok = await messagesData.remove(id);
    setNotice(ok
      ? { type: 'success', message: t('admin.messages.deleted') }
      : { type: 'error', message: t('admin.messages.deleteError') });
  };

  const handleChangeRole = async (id, role) => {
    const ok = await usersData.updateRole(id, role);
    setNotice(ok
      ? { type: 'success', message: t('admin.users.updated') }
      : { type: 'error', message: t('admin.users.updateError') });
  };

  const handleSaveGameSettings = async (values) => {
    const ok = await gameSettings.save(values);
    setNotice(ok
      ? { type: 'success', message: t('admin.gameSettings.saved') }
      : { type: 'error', message: t('admin.gameSettings.saveError') });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (err) {
      logger.error('Error signing out:', err);
    }
  };

  // Wait for the session to be restored so the login form does not flash.
  if (authLoading) {
    return <div className="admin-login page"><p className="admin-muted">{t('admin.loading')}</p></div>;
  }

  if (!user) return <LoginForm />;

  const showMessages = can(PERMISSIONS.VIEW_MESSAGES);
  const showUsers = can(PERMISSIONS.MANAGE_USERS);
  const showGameSettings = can(PERMISSIONS.EDIT_CONTENT);
  const hasAccess = can(PERMISSIONS.ACCESS_ADMIN_PANEL);

  return (
    <div className="admin-dashboard page">
      <Notification message={notice?.message} type={notice?.type} onClose={closeNotice} />

      <AdminHeader
        email={user.email}
        activeRole={activeRole}
        showSimulator={perms.isRealAdmin}
        simulatedRole={perms.simulatedRole}
        onSimulate={perms.setSimulatedRole}
        onSignOut={handleSignOut}
      />

      {!hasAccess ? (
        <div className="admin-card access-denied">
          <h2>{t('admin.limited.title')}</h2>
          <p>{t('admin.limited.text', { role: t(`admin.roles.${activeRole}`) })}</p>
        </div>
      ) : (
        <div className="dashboard-grid">
          {showMessages && (
            <MessagesPanel
              messages={messagesData.messages}
              loading={messagesData.loading}
              error={messagesData.error}
              can={can}
              onDelete={handleDeleteMessage}
            />
          )}
          {showUsers && (
            <UsersPanel
              users={usersData.users}
              loading={usersData.loading}
              error={usersData.error}
              currentUserId={user.id}
              onChangeRole={handleChangeRole}
            />
          )}
          {showGameSettings && (
            <GameSettingsPanel
              settings={gameSettings.settings}
              loading={gameSettings.loading}
              error={gameSettings.error}
              onSave={handleSaveGameSettings}
            />
          )}
          {!showMessages && !showUsers && !showGameSettings && <p className="admin-muted">{t('admin.noModules')}</p>}
        </div>
      )}
    </div>
  );
};

export default Admin;
