import { Suspense, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../../components/Modal';
import { gameCategories, games } from '../../data/games';
import GameCover from './GameCover';
import './Games.css';

const sections = gameCategories
  .map((category) => ({ ...category, games: games.filter((g) => g.category === category.id) }))
  .filter((section) => section.games.length > 0);

if (import.meta.env.DEV) {
  const categoryIds = new Set(gameCategories.map((c) => c.id));
  games
    .filter((g) => !categoryIds.has(g.category))
    .forEach((g) => console.warn(`[games] "${g.id}" has unknown category "${g.category}" and is not shown.`));
}

const Games = () => {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState(null);
  const [openIds, setOpenIds] = useState(
    () => new Set(sections.filter((s) => s.defaultOpen).map((s) => s.id)),
  );
  const closeModal = useCallback(() => setSelectedId(null), []);

  const toggleSection = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const selected = games.find((g) => g.id === selectedId);
  const GameComponent = selected?.component;

  return (
    <section className="games page">
      <div className="games-content">
        <h1>{t('games.title')}</h1>
        <p className="games-subtitle">{t('games.subtitle')}</p>

        <div className="games-sections">
          {sections.map((section) => {
            const isOpen = openIds.has(section.id);
            const headerId = `games-section-${section.id}`;
            const panelId = `${headerId}-panel`;
            return (
              <div
                key={section.id}
                className={`games-section${isOpen ? ' is-open' : ''}`}
                style={{ '--section-color': section.color }}
              >
                <h2 className="games-section-heading">
                  <button
                    type="button"
                    id={headerId}
                    className="games-section-toggle"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleSection(section.id)}
                  >
                    <span className="games-section-icon" aria-hidden="true">{section.emoji}</span>
                    <span className="games-section-text">
                      <span className="games-section-title">{t(`games.categories.${section.id}.title`)}</span>
                      <span className="games-section-description">
                        {t(`games.categories.${section.id}.description`)}
                      </span>
                    </span>
                    <span className="games-section-count">{t('games.count', { count: section.games.length })}</span>
                    <span className="games-section-chevron" aria-hidden="true" />
                  </button>
                </h2>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={headerId}
                  className="games-section-panel"
                  inert={!isOpen}
                >
                  <div className="games-section-panel-inner">
                    <ul className="games-list">
                      {section.games.map((game) => (
                        <li key={game.id}>
                          <button type="button" className="game-card" onClick={() => setSelectedId(game.id)}>
                            <GameCover cover={game.cover} />
                            <span className="game-card-body">
                              <span className="game-title">{t(`games.items.${game.id}.title`)}</span>
                              <span className="game-description">{t(`games.items.${game.id}.description`)}</span>
                              <span className="game-play" aria-hidden="true">
                                {t('games.play')} <span className="game-play-arrow">▶</span>
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selected && (
        <Modal title={t(`games.items.${selected.id}.title`)} onClose={closeModal}>
          {GameComponent ? (
            <Suspense fallback={<p>{t('games.loading')}</p>}>
              <GameComponent onClose={closeModal} />
            </Suspense>
          ) : (
            <p className="game-coming-soon">{t('games.comingSoon')}</p>
          )}
        </Modal>
      )}
    </section>
  );
};

export default Games;
