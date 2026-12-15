import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import GameSettingsGate from '../../components/GameSettingsGate';
import { createGame } from '../../games/scoutBoy';
import './PolarGangstersAdventure.css'; // mismo contenedor (.pga) que el otro juego de plataformas

// Sprites del scout: { nombre: url } (idle, jump, run-0001...).
const files = import.meta.glob('../../assets/images/scoutBoy/*.png', { eager: true, query: '?url', import: 'default' });
const ASSETS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.png', ''), url])
);

const ScoutBoy = ({ settings }) => {
  const { t } = useTranslation();
  const ref = useRef(null);

  useEffect(() => {
    const k = (key) => t(`games.scoutBoy.${key}`);
    const tx = { title: t('games.items.scoutBoy.title'), play: k('play'), controls: k('controls') };
    const game = createGame({ parent: ref.current, assets: ASSETS, tx, settings });
    return () => game.destroy(true);
  }, [settings, t]);

  return <div className="pga" ref={ref} role="application" aria-label={t('games.items.scoutBoy.title')} />;
};

const ScoutBoyAdventure = () => (
  <GameSettingsGate gameId="scoutBoy">{(settings) => <ScoutBoy settings={settings} />}</GameSettingsGate>
);

export default ScoutBoyAdventure;
