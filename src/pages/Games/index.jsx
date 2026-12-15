import { Suspense, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../../components/Modal';
import { games } from '../../data/games';
import './Games.css';

const Games = () => {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState(null);
  const closeModal = useCallback(() => setSelectedId(null), []);

  const selected = games.find((g) => g.id === selectedId);
  const GameComponent = selected?.component;

  return (
    <section className="games page">
      <div className="games-content">
        <h1>{t('games.title')}</h1>
        <p className="games-subtitle">{t('games.subtitle')}</p>

        <ul className="games-list">
          {games.map((game) => (
            <li key={game.id}>
              <button type="button" className="game-card" onClick={() => setSelectedId(game.id)}>
                <span className="game-emoji" aria-hidden="true">{game.emoji}</span>
                <span className="game-title">{t(`games.items.${game.id}.title`)}</span>
                <span className="game-description">{t(`games.items.${game.id}.description`)}</span>
              </button>
            </li>
          ))}
        </ul>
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
