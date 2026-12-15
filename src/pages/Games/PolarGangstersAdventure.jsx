import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { createGame } from '../../games/polarGangsters';
import './PolarGangstersAdventure.css';

// Sprites recortados de la hoja "Polar Gangsters": { nombre: url }.
const files = import.meta.glob('../../assets/images/polarGangsters/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const ASSETS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.webp', ''), url])
);
const HERO_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];

const Adventure = ({ settings }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const ref = useRef(null);

  useEffect(() => {
    const k = (key) => t(`games.polarGangstersAdventure.${key}`);
    const tx = {
      title: t('games.items.polarGangstersAdventure.title'),
      pick: k('pick'),
      controls: k('controls'),
      level: k('level'), // contiene {{n}}; lo rellena el juego
      needKey: k('needKey'),
      orbShield: k('orbShield'),
      orbHeal: k('orbHeal'),
      orbDouble: k('orbDouble'),
      win: k('win'),
      lose: k('lose'),
      again: k('again'),
      timeUp: k('timeUp'),
      heroes: Object.fromEntries(HERO_KEYS.map((h) => [h, t(`games.polarGangsters.heroes.${h}`)])),
    };
    const game = createGame({ parent: ref.current, assets: ASSETS, tx, speak, settings });
    return () => game.destroy(true);
  }, [settings, t, speak]);

  return <div className="pga" ref={ref} role="application" aria-label={t('games.items.polarGangstersAdventure.title')} />;
};

const PolarGangstersAdventure = () => (
  <GameSettingsGate gameId="polarGangstersAdventure">{(settings) => <Adventure settings={settings} />}</GameSettingsGate>
);

export default PolarGangstersAdventure;
