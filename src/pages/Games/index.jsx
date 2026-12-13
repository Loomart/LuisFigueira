import { useTranslation } from 'react-i18next';

const Games = () => {
  const { t } = useTranslation();

  return (
    <div className="games-container">
      <h1>{t('games.title')}</h1>
      <p>{t('games.subtitle')}</p>
    </div>
  );
};

export default Games;
