import { useTranslation } from 'react-i18next';
import { useGameSettings } from '../hooks/useGameSettings';

/**
 * Carga los ajustes de un juego y solo monta el juego cuando están listos
 * (muchos juegos los usan para su estado inicial).
 * Uso: <GameSettingsGate gameId="numbers">{(s) => <Numbers settings={s} />}</GameSettingsGate>
 */
const GameSettingsGate = ({ gameId, children }) => {
  const { t } = useTranslation();
  const { settings, loading } = useGameSettings(gameId);
  if (loading) return <p>{t('games.loading')}</p>;
  return children(settings);
};

export default GameSettingsGate;
