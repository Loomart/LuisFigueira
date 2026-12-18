import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchNews } from '../../lib/crypto/api';
import { timeAgo } from './format';

const REFRESH_MS = 2 * 60_000;

/** Related news, refreshed every 2 minutes while the tab is visible. */
export default function NewsPanel({ coin, locale }) {
  const { t } = useTranslation();
  const [scope, setScope] = useState('all'); // 'all' | 'coin'
  const [articles, setArticles] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ok | error
  const [updatedAt, setUpdatedAt] = useState(null);
  const [, setTick] = useState(0);
  const lastLoad = useRef(0);

  const query = scope === 'coin' && coin ? coin.name : null;

  const load = useCallback(async (signal) => {
    try {
      const list = await fetchNews({ query, signal });
      setArticles(list);
      setStatus('ok');
      setUpdatedAt(new Date());
      lastLoad.current = Date.now();
    } catch (err) {
      if (err.name !== 'AbortError') setStatus((s) => (s === 'ok' ? 'ok' : 'error'));
    }
  }, [query]);

  useEffect(() => {
    const ctrl = new AbortController();
    setStatus('loading');
    load(ctrl.signal);
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load(ctrl.signal);
    }, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastLoad.current > REFRESH_MS) load(ctrl.signal);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      ctrl.abort();
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  // Re-render the "x min ago" labels every 30 s.
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <aside className="cx-card cx-news" aria-labelledby="cx-news-title">
      <div className="cx-news-head">
        <h2 id="cx-news-title">{t('crypto.news.title')}</h2>
        <span className="cx-live" title={t('crypto.news.autoRefresh')}>
          <span className="cx-live-dot" aria-hidden="true" /> {t('crypto.news.live')}
        </span>
      </div>
      <div className="cx-seg cx-seg-small" role="group" aria-label={t('crypto.news.scope')}>
        <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>{t('crypto.news.all')}</button>
        <button type="button" aria-pressed={scope === 'coin'} onClick={() => setScope('coin')} disabled={!coin}>
          {coin ? coin.symbol.toUpperCase() : '—'}
        </button>
      </div>
      <p className="cx-muted cx-small">
        {updatedAt ? t('crypto.news.updated', { time: timeAgo(updatedAt, locale) }) : '\u00a0'}
        {' · '}
        {t('crypto.news.english')}
      </p>

      {status === 'loading' && articles.length === 0 && (
        <ul className="cx-news-list" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => <li key={i} className="cx-skeleton cx-news-skel" />)}
        </ul>
      )}
      {status === 'error' && articles.length === 0 && <p className="cx-error">{t('crypto.news.error')}</p>}
      {status !== 'loading' && status !== 'error' && articles.length === 0 && <p className="cx-muted">{t('crypto.news.empty')}</p>}

      {articles.length > 0 && (
        <ul className="cx-news-list" aria-live="polite">
          {articles.map((a) => (
            <li key={a.id}>
              <a href={a.link} target="_blank" rel="noopener noreferrer" className="cx-news-item">
                {a.image && <img src={a.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                <span className="cx-news-text">
                  <span className="cx-news-title">{a.title}</span>
                  <span className="cx-news-meta">
                    {a.source}
                    {a.date && <> · <time dateTime={a.date.toISOString()}>{timeAgo(a.date, locale)}</time></>}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="cx-source">
        {t('crypto.news.source')}{' '}
        <a href="https://cryptocurrency.cv" target="_blank" rel="noopener noreferrer">cryptocurrency.cv</a>
      </p>
    </aside>
  );
}
