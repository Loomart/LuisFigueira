import { useTranslation } from 'react-i18next';
import { ROLES } from '../../../config/rbac';

const UsersPanel = ({ users, loading, error, currentUserId, onChangeRole, onDelete }) => {
  const { t, i18n } = useTranslation();

  return (
    <section className="dashboard-section" aria-labelledby="admin-users-title">
      <div className="section-head">
        <div>
          <h2 id="admin-users-title">{t('admin.users.title')}</h2>
          <p className="admin-muted">{t('admin.users.subtitle')}</p>
        </div>
      </div>

      {error && <p className="admin-error" role="alert">{t(error)}</p>}
      {loading && <p className="admin-muted">{t('admin.loading')}</p>}
      {!loading && !error && users.length === 0 && <p className="admin-muted">{t('admin.users.empty')}</p>}

      {users.length > 0 && (
        <div className="users-table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>{t('admin.users.email')}</th>
                <th>{t('admin.users.created')}</th>
                <th>{t('admin.users.role')}</th>
                <th aria-label={t('admin.users.delete')} />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentUserId; // never let someone lock themselves out
                return (
                  <tr key={u.id}>
                    <td>
                      {u.email}
                      {isSelf && <span className="self-tag">{t('admin.users.you')}</span>}
                    </td>
                    <td className="admin-muted">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString(i18n.language) : '—'}
                    </td>
                    <td>
                      <select
                        value={u.role}
                        onChange={(e) => onChangeRole(u.id, e.target.value)}
                        className="role-select"
                        disabled={isSelf}
                        aria-label={`${t('admin.users.role')} · ${u.email}`}
                      >
                        {Object.values(ROLES).map((r) => (
                          <option key={r} value={r}>{t(`admin.roles.${r}`)}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={isSelf || u.role === 'admin'}
                        title={u.role === 'admin' ? t('admin.users.deleteAdminHint') : undefined}
                        onClick={() => {
                          if (window.confirm(t('admin.users.deleteConfirm', { email: u.email }))) onDelete(u.id);
                        }}
                        aria-label={`${t('admin.users.delete')} · ${u.email}`}
                      >
                        🗑️ {t('admin.users.delete')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default UsersPanel;
