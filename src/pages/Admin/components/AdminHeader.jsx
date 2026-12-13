import { useTranslation } from 'react-i18next';
import { ROLES } from '../../../config/rbac';

const AdminHeader = ({ email, activeRole, showSimulator, simulatedRole, onSimulate, onSignOut }) => {
  const { t } = useTranslation();

  return (
    <header className="admin-header">
      <div>
        <h1>{t('admin.header.title')}</h1>
        <p className="admin-user">
          {t('admin.header.user')}: {email}
          <span className="admin-user-sep" aria-hidden="true">·</span>
          {t('admin.header.role')}: <span className={`role-badge ${activeRole}`}>{t(`admin.roles.${activeRole}`)}</span>
        </p>
      </div>

      <div className="admin-header-actions">
        {showSimulator && (
          <label className="role-simulator">
            <span>{t('admin.header.viewAs')}</span>
            <select
              value={simulatedRole || ''}
              onChange={(e) => onSimulate(e.target.value || null)}
              className="simulator-select"
            >
              <option value="">{t('admin.header.viewAsReal')}</option>
              {Object.values(ROLES).filter((r) => r !== ROLES.ADMIN).map((r) => (
                <option key={r} value={r}>{t(`admin.roles.${r}`)}</option>
              ))}
            </select>
          </label>
        )}
        <button type="button" onClick={onSignOut} className="admin-logout">{t('admin.header.signOut')}</button>
      </div>
    </header>
  );
};

export default AdminHeader;
