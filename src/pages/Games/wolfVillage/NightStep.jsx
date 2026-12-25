import { useEffect, useMemo, useState } from 'react';
import useSpeech from '../../../hooks/useSpeech';
import { packAdvice } from '../../../games/wolfVillage/bots';
import { needed, targets, gamblerMust, apothecarySees } from '../../../games/wolfVillage/engine';
import { ROLES } from '../../../games/wolfVillage/roles';
import { useAfter, useWv } from './hooks';
import { Ring, RoleCard } from './parts';

// El turno de un personaje de noche. En grupo: el anterior cierra los ojos, el narrador llama al siguiente y,
// cuando toca «Estoy despierto», ve su pantalla. En solitario se ve directamente la del jugador.
const SLEEP_MS = 4500;
const roleEmoji = (id) => (id === 'wolves' ? '🐺' : ROLES[id].emoji);
const CAN_PASS = ['tracker', 'gossip', 'loneWolf'];

const Turn = ({ s, me, act }) => {
  const { t, list } = useWv();
  const [marks, setMarks] = useState([]);
  const [heal, setHeal] = useState(null);
  const { id, seats, result, spent, ghost } = s.step;
  const name = (i) => s.players[i].name;
  const seat = seats[0];
  const can = result || spent || ghost ? [] : targets(s);
  const max = id === 'matchmaker' || id === 'fiddler' ? needed(s) : 1;
  const apothecary = id === 'apothecary' && !spent ? s.players[seat] : null;
  const picking = can.length > 0 && !(apothecary && !apothecary.poison);
  const pick = (i) => setMarks((m) => (m.includes(i) ? m.filter((x) => x !== i) : [...m, i].slice(-max)));
  const advice = useMemo(() => (s.mode === 'solo' && id === 'wolves' && seats.length > 1 ? packAdvice(s) : []), [s, id, seats.length]);
  const button = (label, action, cls = 'wv-ghost') => <button type="button" className={cls} onClick={() => act(action)}>{label}</button>;

  let body;
  if (ghost || spent) body = <><p className="wv-ask">{t(ghost ? 'ghost' : 'spent')}</p>{spent && button(t('next'), {}, 'wv-go')}</>;
  else if (result) {
    const names = list((result.group || result.pair || []).map(name));
    body = (
      <>
        {id === 'seer' && <><p className="wv-ask">{t('result.seer', { name: name(result.target), role: t(`roles.${result.role}.name`) })}</p><RoleCard role={result.role} /></>}
        {id === 'tracker' && <p className="wv-ask">{result.yes ? '🐺' : '🍃'} {t(result.yes ? 'result.tracksYes' : 'result.tracksNo', { names })}</p>}
        {id === 'watchman' && <p className="wv-ask">{result.caught ? `😱 ${t('result.caught')}` : t(result.pair.length > 1 ? 'result.girl' : 'result.girlOne', { names })}</p>}
        {button(t('next'), {}, 'wv-go')}
      </>
    );
  } else if (id === 'gambler') {
    body = (
      <>
        <p className="wv-ask">{t('ask.gambler')}</p>
        <div className="wv-cards">{s.extras.map((r, i) => <RoleCard key={i} role={r} onClick={() => act({ card: i })} />)}</div>
        {!gamblerMust(s) && button(t('keep'), { card: null })}
      </>
    );
  } else if (id === 'puppeteer') {
    body = (
      <>
        <p className="wv-ask">{t('ask.puppeteer')}</p>
        <div className="wv-cards">{s.stage.map((r) => <RoleCard key={r} role={r} onClick={() => act({ role: r })} />)}</div>
        {button(t('pass'), {})}
      </>
    );
  } else if (id === 'twins' || id === 'triplets') {
    body = <><p className="wv-ask">{t(`ask.${id}`)}</p><p className="wv-big">{list(seats.map(name))}</p>{button(t('next'), {}, 'wv-go')}</>;
  } else if (['crier', 'watchman', 'alphaWolf', 'halfWolf'].includes(id)) {
    const [yes, no] = {
      crier: [[t('yes'), { use: true }], [t('pass'), {}]],
      watchman: [[`🏮 ${t('peek')}`, { peek: true }], [`😴 ${t('sleepOn')}`, {}]],
      alphaWolf: [[t('yes'), { infect: true }], [t('no'), {}]],
      halfWolf: [[`🐺 ${t('wolfChoice')}`, { wolf: true }], [`🏡 ${t('dog')}`, { wolf: false }]],
    }[id];
    body = (
      <>
        <p className="wv-ask">{t(`ask.${id}`, id === 'alphaWolf' ? { name: name(s.tonight.victim) } : {})}</p>
        <div className="wv-actions">{button(no[0], no[1])}{button(yes[0], yes[1], id === 'halfWolf' ? 'wv-ghost' : 'wv-go')}</div>
      </>
    );
  } else if (apothecary) {
    const seen = apothecarySees(s);
    body = (
      <>
        <p className="wv-ask">{t('ask.apothecary')}</p>
        <p className="wv-dim">{t('potions', { heal: apothecary.heal, poison: apothecary.poison })}</p>
        {apothecary.heal > 0 && (seen.length ? (
          <div className="wv-actions">
            {seen.map((i) => (
              <button key={i} type="button" className={`wv-ghost${heal === i ? ' is-on' : ''}`} aria-pressed={heal === i} onClick={() => setHeal(heal === i ? null : i)}>💚 {t('healBtn', { name: name(i) })}</button>
            ))}
          </div>
        ) : <p className="wv-note">{t('noVictim')}</p>)}
        {apothecary.poison > 0 && <p className="wv-note">☠️ {marks.length ? t('poisonBtn', { name: name(marks[0]) }) : t('poisonPick')}</p>}
        <button type="button" className="wv-go" onClick={() => act({ heal, poison: marks[0] ?? null })}>{heal === null && !marks.length ? t('pass') : t('confirm')}</button>
      </>
    );
  } else {
    body = (
      <>
        <p className="wv-ask">{t(`ask.${id}`)}</p>
        {advice.length > 0 && <p className="wv-note">🐺 {t('advice', { names: list([...new Set(advice.map((a) => name(a.target)))]) })}</p>}
        <div className="wv-actions">
          {CAN_PASS.includes(id) && button(t('pass'), { target: null })}
          <button type="button" className="wv-go" disabled={marks.length !== max} onClick={() => act(max > 1 || id === 'fiddler' || id === 'matchmaker' ? { targets: marks } : { target: marks[0] })}>
            {t('confirm')}{marks.length ? `: ${list(marks.map(name))}` : ''}
          </button>
        </div>
      </>
    );
  }
  return (
    <>
      <Ring s={s} me={me} can={picking ? can : []} marks={result ? result.group || result.pair || (result.target !== undefined ? [result.target] : []) : marks} onPick={pick} secret={s.mode === 'group'}>
        <span className="wv-center-pic" aria-hidden="true">{roleEmoji(id)}</span>
        <span>{id === 'wolves' ? t('sides.wolves.name') : t(`roles.${id}.name`)}</span>
      </Ring>
      <div className="wv-panel">{body}</div>
    </>
  );
};

const NightStep = ({ s, me, act, last }) => {
  const { t } = useWv();
  const speak = useSpeech();
  const group = s.mode === 'group';
  const { id, ghost, sub } = s.step;
  // sleep: el anterior cierra los ojos · call: se llama a este · turn: su pantalla
  const [stage, setStage] = useState(group && !sub ? 'sleep' : 'turn');
  const [wait] = useState(() => 9000 + Math.random() * 5000); // lo que tarda la carta que no tiene nadie
  useEffect(() => {
    if (stage === 'sleep' && last) speak(t(`sleep.${last}`));
    if (stage === 'call') speak(t(`call.${id}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  useAfter(stage === 'sleep' ? SLEEP_MS : null, () => setStage('call'));
  useAfter(ghost && stage !== 'sleep' ? wait : null, () => act({}));
  if (stage === 'turn') return <Turn s={s} me={me} act={act} />;
  return (
    <div className="wv-dark">
      <span className="wv-dark-pic" aria-hidden="true">{stage === 'sleep' ? '🌙' : roleEmoji(id)}</span>
      {stage === 'sleep' ? (
        <>{last && <p className="wv-big">{t(`sleep.${last}`)}</p>}<p className="wv-ask">{t('sleepHint')}</p></>
      ) : (
        <>
          <p className="wv-big" aria-live="polite">{t(`call.${id}`)}</p>
          <p className="wv-dim">{t('openHint')}</p>
          <button type="button" className="wv-go" onClick={() => setStage('turn')}>{t('awake')}</button>
        </>
      )}
    </div>
  );
};

export default NightStep;
