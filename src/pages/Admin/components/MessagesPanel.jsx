import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PERMISSIONS } from '../../../config/rbac';
import Modal from '../../../components/Modal';

const MessagesPanel = ({ messages, loading, error, can, onDelete }) => {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) =>
      [m.name, m.email, m.message].some((v) => (v || '').toLowerCase().includes(q))
    );
  }, [messages, query]);

  const handleReply = (msg) => {
    const subject = t('admin.messages.replySubject');
    const body = t('admin.messages.replyBody', { name: msg.name });
    window.location.href = `mailto:${msg.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const confirmDelete = async () => {
    setDeleting(true);
    await onDelete(pendingDelete.id);
    setDeleting(false);
    setPendingDelete(null);
  };

  const formatDate = (iso) =>
    new Date(iso).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <section className="dashboard-section" aria-labelledby="admin-messages-title">
      <div className="section-head">
        <h2 id="admin-messages-title">
          {t('admin.messages.title')} <span className="count-badge">{messages.length}</span>
        </h2>
        {messages.length > 0 && (
          <input
            type="search"
            className="admin-input search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('admin.messages.search')}
            aria-label={t('admin.messages.search')}
          />
        )}
      </div>

      {error && <p className="admin-error" role="alert">{t(error)}</p>}
      {loading && <p className="admin-muted">{t('admin.loading')}</p>}

      {!loading && !error && messages.length === 0 && (
        <p className="admin-muted">{t('admin.messages.empty')}</p>
      )}
      {!loading && messages.length > 0 && filtered.length === 0 && (
        <p className="admin-muted">{t('admin.messages.noResults')}</p>
      )}

      <div className="messages-list">
        {filtered.map((msg) => (
          <article key={msg.id} className="message-card">
            <div className="message-header">
              <span className="message-name">{msg.name}</span>
              <time className="message-date" dateTime={msg.created_at}>{formatDate(msg.created_at)}</time>
            </div>
            <a className="message-email" href={`mailto:${msg.email}`}>{msg.email}</a>
            <p className="message-body">{msg.message}</p>

            <div className="message-actions">
              {can(PERMISSIONS.REPLY_MESSAGES) && (
                <button type="button" className="action-btn reply" onClick={() => handleReply(msg)}>
                  {t('admin.messages.reply')}
                </button>
              )}
              {can(PERMISSIONS.DELETE_MESSAGES) && (
                <button type="button" className="action-btn delete" onClick={() => setPendingDelete(msg)}>
                  {t('admin.messages.delete')}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {pendingDelete && (
        <Modal title={t('admin.messages.confirmTitle')} onClose={() => !deleting && setPendingDelete(null)}>
          <p>{t('admin.messages.confirmText', { name: pendingDelete.name })}</p>
          <div className="confirm-actions">
            <button type="button" className="admin-logout" onClick={() => setPendingDelete(null)} disabled={deleting}>
              {t('admin.messages.cancel')}
            </button>
            <button type="button" className="action-btn delete" onClick={confirmDelete} disabled={deleting}>
              {t('admin.messages.confirm')}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
};

export default MessagesPanel;
