import { useTranslation } from 'react-i18next';

/**
 * Menú lateral del panel (barra horizontal en móvil).
 * `items`: [{ id, icon, badge? }] ya filtrados por permisos.
 */
const AdminNav = ({ items, active, onSelect }) => {
  const { t } = useTranslation();

  return (
    <nav className="admin-nav" aria-label={t('admin.nav.label')}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`admin-nav-item ${item.id === active ? 'active' : ''}`}
          onClick={() => onSelect(item.id)}
          aria-current={item.id === active ? 'page' : undefined}
        >
          <span className="admin-nav-icon" aria-hidden="true">{item.icon}</span>
          <span className="admin-nav-label">{t(`admin.nav.${item.id}`)}</span>
          {item.badge > 0 && <span className="count-badge">{item.badge}</span>}
        </button>
      ))}
    </nav>
  );
};

export default AdminNav;
