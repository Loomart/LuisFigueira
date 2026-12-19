import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { QUESTIONS } from '../../games/quizRocket/questions';
import {
  HELPS, LADDER, MAX_PLAYERS, SAFE_STEPS, STEPS, answer, applyHelp, correctSlot, land, newGame,
  nextTurn, ranking, starsAt,
} from '../../games/quizRocket/engine';
import './QuizRocket.css';
import { useResumeState } from '../../lib/gameResume';

// "Cohete sabio": concurso de preguntas por turnos para 1-4 jugadores en el mismo aparato.
// Cada cohete sube su escalera de 12 peldaños; las estaciones guardan las estrellas.
// Reglas en src/games/quizRocket/engine.js; guía en src/games/quizRocket/GAME.md.

const COLOR_HEX = { red: '#f43f5e', blue: '#3b82f6', green: '#22c55e', yellow: '#eab308' };
const LETTERS = ['A', 'B', 'C', 'D'];
const HELP_EMOJI = { half: '✂️', martians: '👽', swap: '🔄' };
const SUSPENSE_MS = 1100;
const EMOJI = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.emoji]));
const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

const Rocket = ({ color, size = '1em', out = false }) => (
  <span className={`qr-rocket${out ? ' qr-out' : ''}`} style={{ '--c': COLOR_HEX[color], fontSize: size }} aria-hidden="true">🚀</span>
);

const Ladder = ({ game, t }) => (
  <ol className="qr-ladder" aria-label={t('games.quizRocket.ladder')}>
    {LADDER.map((stars, i) => {
      const step = STEPS - i;
      const here = game.players.filter((p) => p.step === step);
      const target = game.phase === 'ask' && game.players[game.turn].step + 1 === step;
      const safe = SAFE_STEPS.includes(step);
      return (
        <li key={step} className={`qr-rung${safe ? ' qr-safe' : ''}${target ? ' qr-target' : ''}`}
          title={safe ? t('games.quizRocket.station') : undefined}>
          <span className="qr-rung-n">{step}</span>
          <span className="qr-rung-stars">{starsAt(step)} ⭐</span>
          <span className="qr-rung-icon" aria-hidden="true">{step === STEPS ? '🌟' : safe ? '🛰️' : ''}</span>
          <span className="qr-rung-who">
            {here.map((p) => <Rocket key={p.color} color={p.color} out={!!p.done} />)}
          </span>
        </li>
      );
    })}
    <li className="qr-ground">
      <span aria-hidden="true">🌍</span>
      <span className="qr-rung-who">{game.players.filter((p) => p.step === 0).map((p) => <Rocket key={p.color} color={p.color} out={!!p.done} />)}</span>
    </li>
  </ol>
);

const QuizRocket = () => {
  const { t } = useTranslation();
  const speak = useSpeech();
  // La partida (jugadores, fase y pregunta) se recuerda para seguir donde se dejó al volver.
  const [players, setPlayers] = useResumeState('quizRocket', 'players', 2);
  const [stage, setStage] = useResumeState('quizRocket', 'stage', 'setup'); // setup | handoff | play | over
  const [game, setGame] = useResumeState('quizRocket', 'game', null);
  const [picked, setPicked] = useState(null); // casilla elegida mientras dura el suspense
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const tq = useCallback((id) => t(`games.quizRocket.questions.${id}`, { returnObjects: true }), [t]);
  const name = useCallback((color) => t(`games.quizRocket.colors.${color}`), [t]);
  const rules = t('games.quizRocket.rules');

  const readQuestion = useCallback((g, withAnswers) => {
    const { q, a } = tq(g.question.id);
    if (!withAnswers) { speak(q); return; }
    const lines = [q, ...g.question.order.map((idx, slot) => (g.question.hidden.includes(slot) ? null : a[idx])).filter(Boolean)];
    const sayFrom = (i) => { if (i < lines.length) speak(lines[i], { onEnd: () => sayFrom(i + 1) }); };
    sayFrom(0);
  }, [speak, tq]);

  const showTurn = useCallback((g) => {
    setGame(g);
    setPicked(null);
    if (g.players.length > 1) {
      setStage('handoff');
      speak(t('games.quizRocket.turn', { player: name(g.players[g.turn].color) }));
    } else {
      setStage('play');
      readQuestion(g, false);
    }
  }, [speak, t, name, readQuestion, setGame, setStage]);

  const start = () => showTurn(newGame({ players }));

  const go = () => { setStage('play'); readQuestion(game, false); };

  const pick = (slot) => {
    if (picked !== null || game.phase !== 'ask' || game.question.hidden.includes(slot)) return;
    setPicked(slot);
    timer.current = setTimeout(() => {
      const next = answer(game, slot);
      setGame(next);
      setPicked(null);
      const p = next.players[next.last.seat];
      if (!next.last.ok) {
        const { a } = tq(next.question.id);
        speak(t('games.quizRocket.wrongWas', { answer: a[0] }), { full: true });
      } else if (p.done === 'top') speak(t('games.quizRocket.top'), { full: true });
      else speak(t('games.quizRocket.correct'));
    }, SUSPENSE_MS);
  };

  const onLand = () => {
    const next = land(game);
    if (next === game) return;
    setGame(next);
    speak(t('games.quizRocket.landed', { count: next.last.stars }), { full: true });
  };

  const onHelp = (help) => {
    if (picked !== null) return;
    const next = applyHelp(game, help);
    setGame(next);
    if (help === 'swap' && next !== game) readQuestion(next, false);
  };

  const onNext = () => {
    const next = nextTurn(game);
    if (next.phase === 'over') {
      setGame(next);
      setStage('over');
      const { winners } = ranking(next);
      if (next.players.length === 1) speak(t('games.quizRocket.solo', { count: next.players[0].stars }), { full: true });
      else if (winners.length > 1) speak(t('games.quizRocket.tie'), { full: true });
      else speak(t('games.quizRocket.wins', { player: name(next.players[winners[0]].color) }), { full: true });
      return;
    }
    showTurn(next);
  };

  const toSetup = () => { clearTimeout(timer.current); setGame(null); setPicked(null); setStage('setup'); };

  if (stage === 'setup') {
    return (
      <div className="qr qr-setup">
        <div className="qr-logo" aria-hidden="true"><span>🌍</span><span className="qr-logo-rocket">🚀</span><span>🌟</span></div>
        <button type="button" className="qr-rules" onClick={() => speak(rules, { full: true })}>
          <span aria-hidden="true">🔊</span> {rules}
        </button>
        <div className="qr-count">
          <span className="qr-count-label">{t('games.quizRocket.howMany')}</span>
          <div className="qr-pick">
            {Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1).map((k) => (
              <button key={k} type="button" className={players === k ? 'qr-on' : ''} aria-pressed={players === k}
                aria-label={t('games.quizRocket.players', { count: k })} onClick={() => setPlayers(k)}>
                {['red', 'blue', 'green', 'yellow'].slice(0, k).map((c) => <Rocket key={c} color={c} />)}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="qr-go" onClick={start}>🚀 {t('games.quizRocket.play')}</button>
      </div>
    );
  }

  if (stage === 'over') {
    const { order, winners } = ranking(game);
    const solo = game.players.length === 1;
    return (
      <div className="qr qr-over">
        <div className="qr-trophy" aria-hidden="true">{solo ? '🌟' : '🏆'}</div>
        <p className="qr-big">
          {solo ? t('games.quizRocket.solo', { count: game.players[0].stars })
            : winners.length > 1 ? t('games.quizRocket.tie')
              : t('games.quizRocket.wins', { player: name(game.players[winners[0]].color) })}
        </p>
        {!solo && (
          <ol className="qr-ranking">
            {order.map((s) => {
              const p = game.players[s];
              return (
                <li key={s} style={{ '--c': COLOR_HEX[p.color] }}>
                  <span aria-hidden="true">{winners.includes(s) ? '🥇' : '🙂'}</span>
                  <Rocket color={p.color} /> {capitalize(name(p.color))} · {p.stars} ⭐
                </li>
              );
            })}
          </ol>
        )}
        <div className="qr-actions">
          <button type="button" className="qr-go" onClick={start}>🔄 {t('games.quizRocket.playAgain')}</button>
          <button type="button" className="qr-ghost" onClick={toSetup}>🏠 {t('games.quizRocket.changePlayers')}</button>
        </div>
      </div>
    );
  }

  const player = game.players[game.turn];
  const color = COLOR_HEX[player.color];

  if (stage === 'handoff') {
    return (
      <div className="qr qr-handoff" style={{ '--c': color }}>
        <Ladder game={game} t={t} />
        <div className="qr-handoff-main">
          <Rocket color={player.color} size="4rem" />
          <p className="qr-big">{t('games.quizRocket.turn', { player: name(player.color) })}</p>
          <p className="qr-sub">{t('games.quizRocket.forStars', { step: player.step + 1, total: STEPS, stars: starsAt(player.step + 1) })}</p>
          <button type="button" className="qr-go" onClick={go} autoFocus>{t('games.quizRocket.ready')}</button>
        </div>
      </div>
    );
  }

  const q = game.question;
  const { q: text, a } = tq(q.id);
  const reveal = game.phase === 'reveal';
  const last = game.last;
  const good = correctSlot(q);
  const nextLabel = game.players.every((p) => p.done) ? t('games.quizRocket.results') : t('games.quizRocket.next');

  return (
    <div className="qr qr-play" style={{ '--c': color }}>
      <Ladder game={game} t={t} />
      <div className="qr-main">
        <div className="qr-top">
          <span className="qr-who"><Rocket color={player.color} /> {capitalize(name(player.color))}</span>
          <span className="qr-sub">{t('games.quizRocket.forStars', { step: player.step + (reveal && last.ok ? 0 : 1), total: STEPS, stars: starsAt(player.step + (reveal && last.ok ? 0 : 1)) })}</span>
          <button type="button" className="qr-exit" onClick={toSetup} aria-label={t('games.quizRocket.changePlayers')}>🏠</button>
        </div>

        <button type="button" className="qr-question" onClick={() => readQuestion(game, true)} aria-label={`${t('games.quizRocket.listen')}: ${text}`}>
          <span className="qr-q-emoji" aria-hidden="true">{EMOJI[q.id]}</span>
          <span className="qr-q-text">{text}</span>
          <span className="qr-q-speak" aria-hidden="true">🔊</span>
        </button>

        <div className="qr-answers">
          {q.order.map((idx, slot) => {
            const hidden = q.hidden.includes(slot);
            let cls = 'qr-answer';
            if (hidden) cls += ' qr-hidden';
            if (picked === slot) cls += ' qr-picked';
            if (reveal && !last.landed && slot === good) cls += ' qr-good';
            if (reveal && !last.landed && !last.ok && slot === last.pick) cls += ' qr-bad';
            const vote = q.poll && !hidden ? q.poll[slot] : null;
            return (
              <button key={slot} type="button" className={cls} disabled={hidden || reveal || picked !== null}
                onClick={() => pick(slot)} aria-label={hidden ? LETTERS[slot] : t('games.quizRocket.answer', { letter: LETTERS[slot], text: a[idx] })}>
                <span className="qr-letter">{LETTERS[slot]}</span>
                <span className="qr-a-text">{hidden ? '' : a[idx]}</span>
                {vote !== null && (
                  <span className="qr-vote" aria-label={`${vote}%`}>
                    <span className="qr-vote-bar" style={{ width: `${vote}%` }} />
                    <span className="qr-vote-n">👽 {vote}%</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {!reveal ? (
          <div className="qr-tools">
            <div className="qr-helps" role="group" aria-label={t('games.quizRocket.helps')}>
              {HELPS.map((h) => (
                <button key={h} type="button" className="qr-help" disabled={!player.helps[h] || picked !== null}
                  onClick={() => onHelp(h)} title={t(`games.quizRocket.help.${h}`)} aria-label={t(`games.quizRocket.help.${h}`)}>
                  <span aria-hidden="true">{HELP_EMOJI[h]}</span>
                  <small>{t(`games.quizRocket.help.${h}`)}</small>
                </button>
              ))}
            </div>
            {player.step > 0 && (
              <button type="button" className="qr-land" onClick={onLand} disabled={picked !== null}>
                🪂 {t('games.quizRocket.land', { stars: player.stars })}
              </button>
            )}
          </div>
        ) : (
          <div className={`qr-result${last.ok === false ? ' qr-result-bad' : ''}`} aria-live="polite">
            <p className="qr-big">
              {last.landed ? t('games.quizRocket.landed', { count: last.stars })
                : last.ok ? (player.done === 'top' ? t('games.quizRocket.top') : t('games.quizRocket.correct'))
                  : t('games.quizRocket.wrongWas', { answer: a[0] })}
            </p>
            {last.ok === false && <p className="qr-sub">{t('games.quizRocket.fell', { stars: player.stars })}</p>}
            <button type="button" className="qr-go" onClick={onNext} autoFocus>{nextLabel} ➜</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizRocket;
