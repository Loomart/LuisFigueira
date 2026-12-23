import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { kidSfx } from '../../games/shared/kidSfx';
import { useResumeState } from '../../lib/gameResume';
import Scene from '../../stories/Scene';
import { hintsOf } from '../../stories/pageFormat';

// Cada cuento es un trozo aparte: se descarga al abrirlo.
const files = import.meta.glob('../../stories/books/*.js');
const loadBook = (id) => files[`../../stories/books/${id}.js`]().then((m) => m.default);

/** Letras de una página en el idioma de la web (inglés si faltara). */
const linesOf = (page, language) => (page[language?.slice(0, 2)] || page.en).split('|');

/** El libro abierto: dibujo que se toca, texto, flechas y la página final. */
const Book = ({ id, pages, onFinished, onAnother, onClose }) => {
  const { t, i18n } = useTranslation();
  const total = pages.length;
  // Página por la que se iba; un cuento terminado se vuelve a abrir por el principio.
  const [saved, setSaved] = useResumeState('stories', `page.${id}`, 0);
  const [at, setAt] = useState(saved < total ? saved : 0);
  const [caps, setCaps] = useResumeState('stories', 'caps', false);
  const [played, setPlayed] = useState(false);
  const textRef = useRef(null);
  const ended = at >= total;

  const go = useCallback((n) => {
    const next = Math.max(0, Math.min(total, n));
    if (next === at) return;
    setAt(next);
    setSaved(next);
    setPlayed(false);
    if (next === total) { kidSfx.win(); onFinished(id); } else kidSfx.page();
  }, [at, id, onFinished, setSaved, total]);

  useEffect(() => { textRef.current?.scrollTo?.(0, 0); }, [at]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(at + 1);
      else if (e.key === 'ArrowLeft') go(at - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [at, go]);

  if (ended) {
    return (
      <div className="story-end">
        <span className="story-end-icon" aria-hidden="true">📖✨</span>
        <h3>{t('stories.end')}</h3>
        <p>{t('stories.endText')}</p>
        <div className="story-end-buttons">
          <button type="button" className="story-btn" onClick={() => go(0)}><span aria-hidden="true">🔁</span> {t('stories.again')}</button>
          <button type="button" className="story-btn is-main" onClick={onAnother}><span aria-hidden="true">📚</span> {t('stories.another')}</button>
          <button type="button" className="story-btn" onClick={onClose}>{t('stories.back')}</button>
        </div>
      </div>
    );
  }

  const page = pages[at];
  return (
    <div className="story-reader">
      <div className="story-stage" key={at}>
        <Scene page={page} label={t('stories.picture', { page: at + 1 })} onDone={() => setPlayed(true)} />
      </div>
      <div className="story-side">
        <p className={`story-hint${played ? ' is-done' : ''}`} role="status">
          <span aria-hidden="true">{played ? '🌟' : '👆'}</span>{' '}
          {played ? t('stories.done') : hintsOf(page).map((h) => t(`stories.hints.${h}`)).join(' · ')}
        </p>
        <div className={`story-text${caps ? ' is-caps' : ''}`} ref={textRef} aria-live="polite">
          {linesOf(page, i18n.language).map((line, n) => <p key={`${at}-${n}`}>{line}</p>)}
        </div>
        <div className="story-nav">
          <button type="button" className="story-arrow" onClick={() => go(at - 1)} disabled={at === 0} aria-label={t('stories.prev')}>◀</button>
          <span className="story-dots" role="img" aria-label={t('stories.pageOf', { page: at + 1, total })}>
            {pages.map((_, n) => <i key={n} className={n === at ? 'is-on' : n < at ? 'is-past' : undefined} />)}
          </span>
          <button
            type="button"
            className="story-caps"
            aria-pressed={caps}
            aria-label={t('stories.caps')}
            title={t('stories.caps')}
            onClick={() => setCaps(!caps)}
          >
            {caps ? 'abc' : 'ABC'}
          </button>
          <button type="button" className={`story-arrow is-next${played ? ' is-calling' : ''}`} onClick={() => go(at + 1)} aria-label={t('stories.next')}>▶</button>
        </div>
      </div>
    </div>
  );
};

/** Carga el cuento y lo abre. */
const StoryReader = ({ id, ...rest }) => {
  const { t } = useTranslation();
  const [pages, setPages] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    let live = true;
    setFailed(false);
    loadBook(id)
      .then((b) => { if (live) setPages(b.pages); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [id]);
  useEffect(() => load(), [load]);

  if (failed) {
    return (
      <div className="story-end">
        <p role="alert">{t('stories.loadError')}</p>
        <button type="button" className="story-btn is-main" onClick={load}>{t('stories.retry')}</button>
      </div>
    );
  }
  if (!pages) return <p className="story-loading">{t('stories.loading')}</p>;
  return <Book id={id} pages={pages} {...rest} />;
};

export default StoryReader;
