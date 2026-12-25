import { useEffect, useState } from 'react';
import useSpeech from '../../../hooks/useSpeech';
import { humanSpeaks } from '../../../games/wolfVillage/bots';
import { alive, canVote, targets, winnersOf } from '../../../games/wolfVillage/engine';
import { ROLES } from '../../../games/wolfVillage/roles';
import { useWv } from './hooks';
import { PassAround, Ring, RoleCard, SecretCard } from './parts';

// Pantallas públicas: reparto, anochecer, amanecer, debate, votaciones y final.

const Deaths = ({ s, deaths }) => {
  const { t } = useWv();
  return deaths.map((d) => (
    <div key={d.seat} className="wv-death">
      <p className="wv-ask">{d.spared ? t('spared', { name: s.players[d.seat].name }) : t('fell', { name: s.players[d.seat].name })}</p>
      {!d.spared && (d.role ? <><RoleCard role={d.role} small />{s.step.id === 'news' && <p className="wv-dim">{t(`cause.${d.cause}`)}</p>}</> : <p className="wv-dim">{t('hidden')}</p>)}
      {d.role === 'elder' && s.powersLost && ['vote', 'poison', 'hunter'].includes(d.cause) && <p className="wv-note">{t('powersLost')}</p>}
    </div>
  ));
};

const Clock = () => {
  const { t } = useWv();
  const [sec, setSec] = useState(0);
  useEffect(() => { const id = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(id); }, []);
  return <p className="wv-dim">⏱️ {t('debate.timer')}: {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</p>;
};

const Debate = ({ s, me, act, setGame }) => {
  const { t } = useWv();
  const [kind, setKind] = useState(null);
  const solo = s.mode === 'solo';
  const canTalk = solo && me >= 0 && s.players[me].alive && !s.spoke;
  const speakAs = (line) => { setKind(null); setGame(humanSpeaks(s, { seat: me, ...line })); };
  const others = alive(s).filter((i) => i !== me);
  return (
    <>
      <Ring s={s} me={me} can={kind ? others : []} onPick={(target) => speakAs({ kind, target })}>
        <span className="wv-center-pic" aria-hidden="true">🗣️</span><span>{t('debate.title')}</span>
      </Ring>
      <div className="wv-panel">
        {!solo && <><p className="wv-ask">{t('debate.group')}</p><Clock /></>}
        {solo && (
          <ul className="wv-talk" aria-live="polite">
            {(s.talk || []).map((l, i) => (
              <li key={i} className={l.seat === me ? 'is-me' : ''}>
                <span className="wv-talk-face" aria-hidden="true">{s.players[l.seat].face}</span>
                <span><strong>{s.players[l.seat].name}</strong> {t(`talk.${l.kind}.${l.v}`, { name: l.target === undefined ? '' : s.players[l.target].name })}</span>
              </li>
            ))}
          </ul>
        )}
        {canTalk && (kind ? (
          <><p className="wv-ask">{t(`debate.${kind}`)} <small>{t('debate.who')}</small></p><button type="button" className="wv-ghost" onClick={() => setKind(null)}>{t('back')}</button></>
        ) : (
          <>
            <p className="wv-dim">{t('debate.speak')}</p>
            <div className="wv-actions is-talk">
              {['accuse', 'vouch', 'seerWolf', 'seerGood'].map((k) => <button key={k} type="button" className="wv-ghost" onClick={() => setKind(k)}>{t(`debate.${k}`)}</button>)}
              <button type="button" className="wv-ghost" onClick={() => speakAs({ kind: 'quiet' })}>{t('debate.quiet')}</button>
            </div>
          </>
        ))}
        {solo && me >= 0 && s.players[me].alive && !canVote(s).includes(me) && <p className="wv-note">🚫 {t('vote.noVote')}</p>}
        {!kind && <button type="button" className="wv-go" onClick={() => act({})}>🗳️ {t('debate.toVote')}</button>}
      </div>
    </>
  );
};

const VoteNotes = ({ s }) => {
  const { t, list } = useWv();
  const name = (i) => s.players[i].name;
  const out = alive(s).filter((i) => !canVote(s).includes(i));
  return (
    <>
      {s.sheriff !== null && s.players[s.sheriff].alive && canVote(s).includes(s.sheriff) && <p className="wv-note">⭐ {t('vote.sheriff', { name: name(s.sheriff) })}</p>}
      {s.ravenOn !== null && s.players[s.ravenOn].alive && !s.secondVote && <p className="wv-note">📜 {t('vote.raven', { name: name(s.ravenOn) })}</p>}
      {s.voters ? <p className="wv-note">🐐 {t('vote.only', { names: list(canVote(s).map(name)) })}</p>
        : out.length > 0 && <p className="wv-note">🚫 {t('vote.notVoting', { names: list(out.map(name)) })}</p>}
    </>
  );
};

/** Elegir a alguien en público: votación, Alguacil, flecha del Cazador, insignia o quién vota mañana. */
const Choose = ({ s, me, act }) => {
  const { t, list } = useWv();
  const [marks, setMarks] = useState([]);
  const { id, seats, second } = s.step;
  const solo = s.mode === 'solo';
  const many = id === 'scapegoat';
  const can = targets(s).filter((i) => !(solo && id === 'vote' && i === me));
  const pick = (i) => setMarks((m) => (m.includes(i) ? m.filter((x) => x !== i) : many ? [...m, i] : [i]));
  const title = id === 'vote' ? t(second ? 'vote.second' : 'vote.title') : id === 'election' ? t('election.title') : t(`roles.${s.players[seats[0]].role}.name`);
  const pic = { vote: '🗳️', election: '⭐', heir: '⭐', hunter: '🏹', scapegoat: '🐐' }[id];
  const ask = id === 'vote' || id === 'election' ? t(`${id}.${solo ? 'solo' : 'group'}`) : t(`ask.${id}`, { name: s.players[seats[0]].name });
  return (
    <>
      <Ring s={s} me={me} can={can} marks={marks} onPick={pick}>
        <span className="wv-center-pic" aria-hidden="true">{pic}</span><span>{id === 'heir' ? t('badge.sheriff') : title}</span>
      </Ring>
      <div className="wv-panel">
        <p className="wv-ask">{ask}</p>
        {id === 'vote' && <VoteNotes s={s} />}
        <div className="wv-actions">
          {id === 'vote' && (solo
            ? <button type="button" className="wv-ghost" onClick={() => act({})}>{t('vote.abstain')}</button>
            : <button type="button" className="wv-ghost" onClick={() => act({ tie: true })}>⚖️ {t('vote.tie')}</button>)}
          <button type="button" className="wv-go" disabled={!marks.length} onClick={() => act(many ? { targets: marks } : { target: marks[0] })}>
            {t('confirm')}{marks.length ? `: ${list(marks.map((i) => s.players[i].name))}` : ''}
          </button>
        </div>
      </div>
    </>
  );
};

const Over = ({ s, me, onAgain, onMenu }) => {
  const { t } = useWv();
  const won = winnersOf(s);
  return (
    <div className="wv-panel wv-over">
      <span className="wv-dark-pic" aria-hidden="true">{{ village: '🏡', wolves: '🐺', lovers: '💘', nobody: '🌫️' }[s.winner] || ROLES[s.winner].emoji}</span>
      <p className="wv-big">{t(`win.${s.winner}`)}</p>
      {me >= 0 && <p className="wv-ask">{t(won.includes(me) ? 'over.youWin' : 'over.youLose')}</p>}
      <div className="wv-actions">
        <button type="button" className="wv-ghost" onClick={onMenu}>{t('over.menu')}</button>
        <button type="button" className="wv-go" onClick={onAgain}>{t('over.again')}</button>
      </div>
      <h3>{t('over.who')}</h3>
      <ul className="wv-who">
        {s.players.map((p, i) => (
          <li key={i} className={`wv-${ROLES[p.role].side}${won.includes(i) ? ' is-on' : ''}`}>
            <span aria-hidden="true">{ROLES[p.role].emoji}</span>
            <span><strong>{p.name}</strong> · {p.first !== p.role ? `${t(`roles.${p.first}.name`)} → ` : ''}{t(`roles.${p.role}.name`)}{(p.infected || p.turned) ? ' 🐺' : ''}{p.lover !== null ? ' ❤️' : ''}</span>
            <small>{won.includes(i) ? `🏆 ${t('over.won')} · ` : ''}{p.alive ? t('over.alive') : t(`cause.${p.cause}`)}</small>
          </li>
        ))}
      </ul>
    </div>
  );
};

const DayStep = ({ s, me, act, setGame, onAgain, onMenu }) => {
  const { t } = useWv();
  const speak = useSpeech();
  const { id, deaths = [], bear, second } = s.step;
  const solo = s.mode === 'solo';
  const human = me >= 0 ? s.players[me] : null;
  const bearHere = s.deck.includes('bearTamer') && s.players.some((p) => p.alive && p.role === 'bearTamer');

  useEffect(() => {
    if (id === 'over') { speak(t(`win.${s.winner}`), { full: true }); return; }
    if (solo) return; // en solitario no hace falta narrador para todo
    if (id === 'dawn') {
      const line = t(`say.${deaths.length > 1 ? 'dawnMany' : deaths.length ? 'dawnOne' : 'dawnNobody'}`);
      speak(line, { onEnd: () => { if (bear) speak(t('say.bear')); } });
    } else if (id === 'vote') speak(t(second ? 'say.secondVote' : 'say.vote'));
    else if (['nightfall', 'look', 'election', 'debate'].includes(id)) speak(t(`say.${id}`));
    // Cada paso se monta de nuevo: se dice una sola vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const next = <button type="button" className="wv-go" onClick={() => act({})}>{t('next')}</button>;
  switch (id) {
    case 'deal': case 'look':
      if (!solo) return <PassAround s={s} title={t(`${id}.group`)} onDone={() => act({})} />;
      return (
        <>
          <Ring s={s} me={me}><span className="wv-center-pic" aria-hidden="true">🤫</span></Ring>
          <div className="wv-panel">
            <p className="wv-ask">{t(`${id}.solo`, { name: human.name })}</p>
            <SecretCard s={s} seat={me} />
            {id === 'deal' && s.players.map((p, i) => (p.role === 'trustedVillager' && i !== me ? <p key={i} className="wv-note">🕊️ {t('deal.trusted', { name: p.name })}</p> : null))}
            {id === 'deal' && human.group > 0 && <p className="wv-note">👁️ {t('deal.groups')}</p>}
            {next}
          </div>
        </>
      );
    case 'nightfall':
      return (
        <div className="wv-dark">
          <span className="wv-dark-pic" aria-hidden="true">🌙</span>
          <p className="wv-big">{t('say.nightfall')}</p>
          <p className="wv-dim">{t(solo ? 'solosleep' : 'sleepHint')}</p>
          {next}
        </div>
      );
    case 'dawn': case 'news':
      return (
        <>
          <Ring s={s} me={me} marks={deaths.map((d) => d.seat)}><span className="wv-center-pic" aria-hidden="true">{id === 'dawn' ? '🌅' : '📯'}</span><span>{t(id)}</span></Ring>
          <div className="wv-panel" aria-live="polite">
            {id === 'dawn' && !deaths.length && <p className="wv-ask">{t('quietNight')}</p>}
            <Deaths s={s} deaths={deaths} />
            {id === 'dawn' && (bear || bearHere) && <p className="wv-note">🐻 {t(bear ? 'bearGrowls' : 'bearQuiet')}</p>}
            {next}
          </div>
        </>
      );
    case 'debate': return <Debate s={s} me={me} act={act} setGame={setGame} />;
    case 'voteResult': {
      const { seat, goat, votes, count } = s.result;
      const name = (i) => s.players[i].name;
      return (
        <>
          <Ring s={s} me={me} counts={count} marks={seat !== null ? [seat] : goat !== null ? [goat] : []}><span className="wv-center-pic" aria-hidden="true">🗳️</span><span>{t('voteResult.title')}</span></Ring>
          <div className="wv-panel">
            <p className="wv-ask">{seat !== null ? t('voteResult.out', { name: name(seat) }) : goat !== null ? t('voteResult.goat', { name: name(goat) }) : t('voteResult.tie')}</p>
            {votes && <ul className="wv-votes">{Object.entries(votes).map(([v, x]) => <li key={v}><strong>{name(v)}</strong> {x === null ? t('voteResult.blank') : t('voteResult.votedFor', { name: name(x) })}{s.sheriff === Number(v) ? ' ×2' : ''}</li>)}</ul>}
            {next}
          </div>
        </>
      );
    }
    case 'servant':
      return (
        <>
          <Ring s={s} me={me} marks={[s.step.target]}><span className="wv-center-pic" aria-hidden="true">🧹</span><span>{t('roles.servant.name')}</span></Ring>
          <div className="wv-panel">
            <p className="wv-ask">{t('ask.servant', { name: s.players[s.step.target].name })}</p>
            <div className="wv-actions">
              <button type="button" className="wv-ghost" onClick={() => act({ take: true })}>{t('servantYes')}</button>
              <button type="button" className="wv-go" onClick={() => act({})}>{t('servantNo')}</button>
            </div>
          </div>
        </>
      );
    case 'over': return <Over s={s} me={me} onAgain={onAgain} onMenu={onMenu} />;
    default: return <Choose s={s} me={me} act={act} />;
  }
};

export default DayStep;
