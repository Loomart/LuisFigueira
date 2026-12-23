import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GameErrorBoundary from '../../components/GameErrorBoundary';
import Modal from '../../components/Modal';
import { isChristmasSeason } from '../../config/christmas';
import { STORAGE_KEYS } from '../../config/constants';
import { stories, storyCategories, storyIds } from '../../data/stories';
import { useLevelProgress } from '../../games/shared/levelProgress';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { trackDetail } from '../../lib/activity';
import { useResumeState } from '../../lib/gameResume';
import StoryCover from './StoryCover';
import StoryReader from './StoryReader';
import './Stories.css';

const byCategory = Object.fromEntries(storyCategories.map((c) => [c.id, stories.filter((s) => s.category === c.id)]));

// «Navidad y Reyes» solo está del 1 de diciembre al 6 de enero; el 7 desaparece sola y vuelve al año siguiente.
const visibleCategories = () => storyCategories.filter((c) => c.season !== 'christmas' || isChristmasSeason());

/** «Cuentos»: categorías, estantería con las portadas y el lector en un modal. */
const Stories = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('stories.title'));
  const categories = visibleCategories();
  const [saved, setCategory] = useResumeState('stories', 'category', categories[0].id);
  const category = categories.find((c) => c.id === saved) || categories[0];
  const { progress, markDone } = useLevelProgress(STORAGE_KEYS.STORIES, storyIds);
  const [openId, setOpenId] = useState(null);
  const [maximized, setMaximized] = useState(false);
  const close = useCallback(() => setOpenId(null), []);

  // Estadísticas de tiempo: qué cuento está abierto (solo el id, ver src/lib/activity.js).
  useEffect(() => {
    trackDetail(openId || '');
    return () => trackDetail('');
  }, [openId]);

  const shelf = byCategory[category.id];
  const open = stories.find((s) => s.id === openId);
  // El siguiente de la misma categoría, mejor si aún no se ha leído.
  const another = () => {
    const list = byCategory[open.category];
    const from = list.indexOf(open);
    const rest = [...list.slice(from + 1), ...list.slice(0, from)];
    setOpenId((rest.find((s) => !progress[s.id]) || rest[0]).id);
  };

  return (
    <section className="stories page">
      <div className="stories-content">
        <h1>{t('stories.title')}</h1>
        <p className="stories-subtitle">{t('stories.subtitle')}</p>

        <div className="stories-tabs" role="group" aria-label={t('stories.categoriesLabel')}>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`stories-tab${c === category ? ' is-on' : ''}`}
              style={{ '--story-color': c.color }}
              aria-pressed={c === category}
              onClick={() => setCategory(c.id)}
            >
              <span className="stories-tab-icon" aria-hidden="true">{c.emoji}</span>
              {t(`stories.categories.${c.id}.title`)}
            </button>
          ))}
        </div>

        <div className="stories-shelf-head">
          <h2>{t(`stories.categories.${category.id}.title`)}</h2>
          <p>{t(`stories.categories.${category.id}.description`)}</p>
          <span className="stories-count">
            {t('stories.readCount', { done: shelf.filter((s) => progress[s.id]).length, total: shelf.length })}
          </span>
        </div>

        <ul className="stories-shelf" style={{ '--story-color': category.color }}>
          {shelf.map((s) => (
            <li key={s.id}>
              <button type="button" className="story-card" onClick={() => setOpenId(s.id)}>
                <StoryCover cover={s.cover} />
                <span className="story-card-text">
                  <span className="story-card-title">{t(`stories.books.${s.id}.title`)}</span>
                  <span className="story-card-about">{t(`stories.books.${s.id}.description`)}</span>
                </span>
                {progress[s.id] && <span className="story-card-read" role="img" aria-label={t('stories.read')}>⭐</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {open && (
        <Modal
          title={t(`stories.books.${open.id}.title`)}
          onClose={close}
          className="story-modal"
          maximizable
          maximized={maximized}
          onMaximizedChange={setMaximized}
        >
          <GameErrorBoundary key={open.id} onClose={close}>
            <StoryReader id={open.id} onFinished={markDone} onAnother={another} onClose={close} />
          </GameErrorBoundary>
        </Modal>
      )}
    </section>
  );
};

export default Stories;
