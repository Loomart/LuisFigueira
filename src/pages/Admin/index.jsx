import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/useAuth';
import { PERMISSIONS } from '../../config/rbac';
import { logger } from '../../lib/logger';
import Notification from '../../components/Notification';
import LoginForm from './components/LoginForm';
import AdminHeader from './components/AdminHeader';
import AdminNav from './components/AdminNav';
import MessagesPanel from './components/MessagesPanel';
import UsersPanel from './components/UsersPanel';
import GameSettingsPanel from './components/GameSettingsPanel';
import PredictorPanel from './components/PredictorPanel';
import VisitsPanel from './components/VisitsPanel';
import RafflePanel from './components/RafflePanel';
import SponsorsPanel from './components/SponsorsPanel';
import ConstructionPanel from './components/ConstructionPanel';
import IncidentsPanel from './components/IncidentsPanel';
import { useAllGameSettings } from '../../hooks/useGameSettings';
import { useAdminPermissions } from './hooks/useAdminPermissions';
import { useMessages } from './hooks/useMessages';
import { useUsers } from './hooks/useUsers';
import { usePredictor } from './hooks/usePredictor';
import { useVisits } from './hooks/useVisits';
import { useRaffle } from './hooks/useRaffle';
import { useIncidents } from './hooks/useIncidents';
import './Admin.css';

// Its own component so the predictor API is only called while this section is open.
const PredictorSection = ({ onNotice }) => {
  const data = usePredictor(true);
  return <PredictorPanel data={data} onNotice={onNotice} />;
};

// Igual: el informe de visitas solo se pide mientras esta sección está abierta.
const VisitsSection = () => <VisitsPanel data={useVisits(true)} />;

// Igual: los boletos del sorteo solo se piden con la pestaña abierta.
const RaffleSection = () => <RafflePanel data={useRaffle(true)} />;
const IncidentsSection = () => <IncidentsPanel data={useIncidents(true)} />;

/**
 * Admin page. Renders its own login / limited-access states (ProtectedRoute does not redirect).
 * Data is fetched according to the REAL role; the "view as" simulator only changes what is shown.
 * Real enforcement is done server-side by Supabase RLS (see supabase/security_fix.sql).
 */
const Admin = () => {
  const { t } = useTranslation();
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  // La sección y el juego activos viven en la URL (?s=games&g=numbers): se conservan al recargar.
  const [params, setParams] = useSearchParams();
  const [notice, setNotice] = useState(null);
  const closeNotice = useCallback(() => setNotice(null), []);

  const perms = useAdminPermissions();
  const { can, realCan, activeRole } = perms;

  const messagesData = useMessages(Boolean(user) && realCan(PERMISSIONS.VIEW_MESSAGES));
  const gameSettings = useAllGameSettings();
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

  const handleDeleteUser = async (id) => {
    const ok = await usersData.removeUser(id);
    setNotice(ok
      ? { type: 'success', message: t('admin.users.deleted') }
      : { type: 'error', message: t('admin.users.deleteError') });
  };

  const handleSaveGameSettings = async (gameId, values) => {
    const ok = await gameSettings.save(gameId, values);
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

  const hasAccess = can(PERMISSIONS.ACCESS_ADMIN_PANEL);

  // Secciones del menú visibles para el rol mostrado.
  const sections = [
    can(PERMISSIONS.VIEW_MESSAGES) && { id: 'messages', icon: '📬', badge: messagesData.inboxReady ? messagesData.messages.filter((m) => !m.read_at).length : messagesData.messages.length },
    can(PERMISSIONS.MANAGE_USERS) && { id: 'users', icon: '👥' },
    can(PERMISSIONS.EDIT_CONTENT) && { id: 'games', icon: '🎮' },
    // Solo admin: la API del predictor vuelve a comprobarlo con la sesión.
    can(PERMISSIONS.SYSTEM_SETTINGS) && { id: 'predictor', icon: '🔮' },
    // Solo admin: la función time_report() de Supabase vuelve a comprobarlo.
    can(PERMISSIONS.SYSTEM_SETTINGS) && { id: 'visits', icon: '📊' },
    // Solo admin: raffle_admin_report() de Supabase vuelve a comprobarlo.
    can(PERMISSIONS.SYSTEM_SETTINGS) && { id: 'raffle', icon: '🎟️' },
    // Solo admin: incident_list() de Supabase vuelve a comprobarlo.
    can(PERMISSIONS.SYSTEM_SETTINGS) && { id: 'incidents', icon: '🐞' },
    // Solo admin: la política RLS de site_flags (is_admin) vuelve a comprobarlo.
    can(PERMISSIONS.SYSTEM_SETTINGS) && { id: 'sponsors', icon: '🍯' },
    can(PERMISSIONS.SYSTEM_SETTINGS) && { id: 'construction', icon: '🚧' },
  ].filter(Boolean);
  const requested = params.get('s');
  const active = sections.some((x) => x.id === requested) ? requested : sections[0]?.id;

  const selectSection = (id) => setParams({ s: id });
  const showPredictor = Boolean(user) && hasAccess && active === 'predictor' && realCan(PERMISSIONS.SYSTEM_SETTINGS);
  const showVisits = Boolean(user) && hasAccess && active === 'visits' && realCan(PERMISSIONS.SYSTEM_SETTINGS);
  const showRaffle = Boolean(user) && hasAccess && active === 'raffle' && realCan(PERMISSIONS.SYSTEM_SETTINGS);
  const showIncidents = Boolean(user) && hasAccess && active === 'incidents' && realCan(PERMISSIONS.SYSTEM_SETTINGS);
  const showSponsors = Boolean(user) && hasAccess && active === 'sponsors' && realCan(PERMISSIONS.SYSTEM_SETTINGS);
  const showConstruction = Boolean(user) && hasAccess && active === 'construction' && realCan(PERMISSIONS.SYSTEM_SETTINGS);
  const selectGame = (g) => setParams({ s: 'games', g }, { replace: true });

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
        <div className="admin-layout">
          {sections.length > 0 && <AdminNav items={sections} active={active} onSelect={selectSection} />}
          <main className="admin-content">
            {active === 'messages' && (
              <MessagesPanel
                messages={messagesData.messages}
                loading={messagesData.loading}
                error={messagesData.error}
                can={can}
                onDelete={handleDeleteMessage}
                inboxReady={messagesData.inboxReady}
                onSetRead={messagesData.setRead}
                onMoveTo={messagesData.moveTo}
              />
            )}
            {active === 'users' && (
              <UsersPanel
                users={usersData.users}
                loading={usersData.loading}
                error={usersData.error}
                currentUserId={user.id}
                onChangeRole={handleChangeRole}
                onDelete={handleDeleteUser}
              />
            )}
            {active === 'games' && (
              <GameSettingsPanel
                all={gameSettings.all}
                loading={gameSettings.loading}
                error={gameSettings.error}
                selected={params.get('g')}
                onSelect={selectGame}
                onSave={handleSaveGameSettings}
              />
            )}
            {showPredictor && <PredictorSection onNotice={setNotice} />}
            {showVisits && <VisitsSection />}
            {showRaffle && <RaffleSection />}
            {showSponsors && <SponsorsPanel onNotice={setNotice} />}
            {showConstruction && <ConstructionPanel onNotice={setNotice} />}
            {showIncidents && <IncidentsSection />}
            {!active && <p className="admin-muted">{t('admin.noModules')}</p>}
          </main>
        </div>
      )}
    </div>
  );
};

export default Admin;
