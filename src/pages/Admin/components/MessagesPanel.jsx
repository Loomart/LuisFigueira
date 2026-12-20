import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PERMISSIONS } from '../../../config/rbac';
import Modal from '../../../components/Modal';

const FOLDERS = ['inbox', 'raffle', 'archived'];

// A stored email is user input: only a plain address becomes a mailto link, so `a@b.c?bcc=x`,
// commas or line breaks can never add recipients or headers when the admin presses Reply.
const SAFE_EMAIL = /^[^@\s,;?&<>"'()[\]\\]+@[^@\s,;?&<>"'()[\]\\]+\.[^@\s,;?&<>"'()[\]\\]+$/;
const safeMailto = (email, query = '') =>
  SAFE_EMAIL.test(email || '') ? `mailto:${email}${query}` : null;

const MessagesPanel = ({ messages, loading, error, can, onDelete, inboxReady = true, onSetRead, onMoveTo }) => {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [folder, setFolder] = useState('all'); // all | inbox | raffle | archived
  const [onlyUnread, setOnlyUnread] = useState(false);

  const isUnread = (m) => !m.read_at;
  const counts = useMemo(() => {
    const c = { all: 0, inbox: 0, raffle: 0, archived: 0, unread: {} };
    c.unread = { all: 0, inbox: 0, raffle: 0, archived: 0 };
    messages.forEach((m) => {
      const f = FOLDERS.includes(m.folder) ? m.folder : 'inbox';
      c[f] += 1;
      c.all += 1;
      if (isUnread(m)) {
        c.unread[f] += 1;
        c.unread.all += 1;
      }
    });
    return c;
  }, [messages]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (folder !== 'all' && (m.folder || 'inbox') !== folder) return false;
      if (folder === 'all' && m.folder === 'archived') return false; // archived only in its own tab
      if (onlyUnread && m.read_at) return false;
      if (!q) return true;
      return [m.name, m.email, m.message].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [messages, query, folder, onlyUnread]);

  const markAllRead = () =>
    onSetRead(filtered.filter(isUnread).map((m) => m.id), true);

  const handleReply = (msg) => {
    const subject = t('admin.messages.replySubject');
    const body = t('admin.messages.replyBody', { name: msg.name });
    const href = safeMailto(msg.email, `?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    if (href) window.location.href = href;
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

      {inboxReady && messages.length > 0 && (
        <div className="message-toolbar">
          <div className="message-folders" role="tablist" aria-label={t('admin.messages.folders')}>
            {['all', ...FOLDERS].map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={folder === f}
                className={`message-folder${folder === f ? ' is-active' : ''}`}
                onClick={() => setFolder(f)}
              >
                {t(`admin.messages.folder.${f}`)} <span className="count-badge">{counts[f]}</span>
                {counts.unread[f] > 0 && <span className="unread-dot" title={t('admin.messages.unread')}>{counts.unread[f]}</span>}
              </button>
            ))}
          </div>
          <label className="message-unread-filter">
            <input type="checkbox" checked={onlyUnread} onChange={(e) => setOnlyUnread(e.target.checked)} />
            {t('admin.messages.onlyUnread')}
          </label>
          <button type="button" className="action-btn" onClick={markAllRead} disabled={!filtered.some(isUnread)}>
            {t('admin.messages.markAllRead')}
          </button>
        </div>
      )}
      {!inboxReady && messages.length > 0 && (
        <p className="admin-muted">{t('admin.messages.inboxSetup')}</p>
      )}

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
          <article key={msg.id} className={`message-card${inboxReady && isUnread(msg) ? ' is-unread' : ''}`}>
            <div className="message-header">
              <span className="message-name">
                {inboxReady && isUnread(msg) && <span className="unread-pill">{t('admin.messages.new')}</span>} {msg.name}
              </span>
              <time className="message-date" dateTime={msg.created_at}>{formatDate(msg.created_at)}</time>
            </div>
            <a className="message-email" href={safeMailto(msg.email) || undefined}>{msg.email}</a>
            <p className="message-body">{msg.message}</p>

            <div className="message-actions">
              {inboxReady && (
                <>
                  <button type="button" className="action-btn" onClick={() => onSetRead([msg.id], isUnread(msg))}>
                    {isUnread(msg) ? t('admin.messages.markRead') : t('admin.messages.markUnread')}
                  </button>
                  <select
                    className="admin-input message-move"
                    value={FOLDERS.includes(msg.folder) ? msg.folder : 'inbox'}
                    onChange={(e) => onMoveTo([msg.id], e.target.value)}
                    aria-label={t('admin.messages.moveTo')}
                  >
                    {FOLDERS.map((f) => (
                      <option key={f} value={f}>{t('admin.messages.folder.' + f)}</option>
                    ))}
                  </select>
                </>
              )}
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
