import { useEffect, useRef, useState } from 'react';
import { useResumeState } from '../../lib/gameResume';
import { act as step, newGame } from '../../games/wolfVillage/engine';
import { finish, play, run, withBots } from '../../games/wolfVillage/bots';
import { CALLED } from '../../games/wolfVillage/voice';
import { SOLO_NAME, deckOf } from '../../games/wolfVillage/roles';
import { useWv } from './wolfVillage/hooks';
import { Scene } from './wolfVillage/parts';
import Setup from './wolfVillage/Setup';
import NightStep from './wolfVillage/NightStep';
import DayStep from './wolfVillage/DayStep';
import './WolfVillage.css';

// «La aldea de los lobos»: juego de roles ocultos. En solitario contra vecinos del ordenador, o en grupo con
// un solo aparato que hace de narrador. Reglas en src/games/wolfVillage/; guía en su GAME.md.

const FACES = ['👩‍🦰', '👨‍🍳', '👵', '🧔', '👱‍♀️', '👨‍🦰', '👩‍🦱', '🧑‍🎨', '👨‍🔧', '👩‍🏫', '👴', '🧕', '👨‍🚒', '👩‍🦳', '🧑‍🦲', '👩‍🍳', '👨‍🎨', '🧑‍🔬'];
const NEIGHBOURS = ['Nela', 'Bruno', 'Iria', 'Tello', 'Vera', 'Gael', 'Zoe', 'Olmo', 'Mina', 'Hugo', 'Cora', 'Igor', 'Dora', 'Elio'];
const START = { mode: 'solo', count: { solo: 9, group: 8 }, deck: 'classic', custom: {}, names: [] };

const WolfVillage = () => {
  const { t } = useWv();
  // Todo se recuerda para seguir donde se dejó: lo elegido en el menú y la partida entera.
  const [setup, setSetup] = useResumeState('wolfVillage', 'setup', START);
  const [game, setGame] = useResumeState('wolfVillage', 'game', null);
  const [last, setLast] = useState(null); // último personaje llamado esta noche: cierra los ojos antes del siguiente
  const [leaving, setLeaving] = useState(false);

  // En el móvil la pantalla es larga: cada paso empieza a verse desde arriba.
  const top = useRef(null);
  const stepId = game?.step.uid;
  useEffect(() => { if (stepId) top.current?.scrollIntoView({ block: 'start' }); }, [stepId]);

  const start = () => {
    const { mode, names } = setup;
    const n = setup.count[mode];
    const deck = deckOf(setup);
    const seed = Math.floor(Math.random() * 2 ** 31);
    setLast(null);
    if (mode === 'solo') {
      const order = NEIGHBOURS.map((name, i) => ({ name, face: FACES[i], k: Math.random() })).sort((a, b) => a.k - b.k);
      const players = [{ name: setup.soloName?.trim() || SOLO_NAME, face: '🫅', human: true }, ...order.slice(0, n - 1).map(({ name, face }) => ({ name, face }))];
      setGame(run(withBots(newGame({ mode, deck, players, seed }))));
    } else {
      setGame(newGame({ mode, deck, seed, players: Array.from({ length: n }, (_, i) => ({ name: names[i]?.trim() || t('short', { n: i + 1 }), face: FACES[i] })) }));
    }
  };

  if (!game) return <div className="wv"><Setup setup={setup} setSetup={setSetup} onStart={start} /></div>;

  const { id, uid } = game.step;
  const me = game.players.findIndex((p) => p.human);
  const night = CALLED.includes(id) && game.night > 0;
  const act = (action) => {
    if (CALLED.includes(id)) setLast(id);
    if (id === 'nightfall') setLast(null);
    setGame(game.mode === 'solo' ? play(game, action) : step(game, action));
  };
  const dark = night || ['nightfall', 'deal'].includes(id);
  const fallen = me >= 0 && !game.players[me].alive && id !== 'over';

  return (
    <div ref={top} className={`wv wv-game${dark ? '' : ' is-day'}`}>
      <Scene day={!dark} />
      <div className="wv-top">
        <strong>{game.night === 0 ? t('opening') : t(dark ? 'night' : 'day', { n: game.night })}</strong>
        {id !== 'over' && (leaving ? (
          <span className="wv-leave" role="alertdialog" aria-label={t('quit')}>
            {t('quitAsk')}
            <button type="button" className="wv-ghost" onClick={() => { setLeaving(false); setGame(null); }}>{t('yes')}</button>
            <button type="button" className="wv-ghost" onClick={() => setLeaving(false)}>{t('no')}</button>
          </span>
        ) : <button type="button" className="wv-ghost" onClick={() => setLeaving(true)}>{t('quit')}</button>)}
      </div>
      {fallen && (
        <p className="wv-fallen">👻 {t('ghostView')} <button type="button" className="wv-ghost" onClick={() => setGame(finish(game))}>⏩ {t('skipEnd')}</button></p>
      )}
      <div className="wv-stage" key={uid}>
        {night
          ? <NightStep s={game} me={me} act={act} last={last} />
          : <DayStep s={game} me={me} act={act} setGame={setGame} onAgain={start} onMenu={() => setGame(null)} />}
      </div>
    </div>
  );
};

export default WolfVillage;
