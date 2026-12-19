import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import AnalogClock from '../../games/clock/AnalogClock';
import DigitalClock from '../../games/clock/DigitalClock';
import {
  LEVELS, MODES, levelById, randomTime, optionsFor, sameTime, timeId, sayTime, toTotal, fromTotal,
} from '../../games/clock/time';
import './Clock.css';
import { useResumeState } from '../../lib/gameResume';

// "¿Qué hora es?": aprender a leer el reloj de agujas y relacionarlo con el digital.
// Tres modos (leer el reloj, poner las agujas, buscar el reloj de una hora digital) y
// cuatro niveles (en punto, y media, y cuarto / menos cuarto, de 5 en 5 minutos).
// Ver src/games/clock/GAME.md.

const START = { h: 12, m: 0 }; // las agujas empiezan arriba al poner la hora
const WRONGS_FOR_HELP = 2; // tras estos fallos al poner la hora, se ven las agujas buenas en gris (si hay pistas)

const newQuestion = (mode, level, options, used) => {
  const avoid = mode === 'set' ? [START, ...used] : used;
  const target = randomTime(level, avoid);
  return { target, options: mode === 'set' ? [] : optionsFor(target, level, options) };
};

const ModeIcon = ({ mode }) => {
  const sample = { h: 3, m: 0 };
  if (mode === 'match') {
    return (
      <span className="clk-mode-art">
        <DigitalClock time={sample} className="clk-digital-mini" label="" />
        <span aria-hidden="true">➜</span>
        <AnalogClock time={sample} className="clk-analog-mini" label="" />
      </span>
    );
  }
  return (
    <span className="clk-mode-art">
      <AnalogClock time={sample} className="clk-analog-mini" label="" />
      <span aria-hidden="true">{mode === 'read' ? '❓' : '👆'}</span>
    </span>
  );
};

const Clock = ({ settings }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);
  const speak = useSpeech();
  const ROUNDS = settings.rounds;
  const showMinutes = settings.minuteLabels > 0;
  const hintsOn = settings.hints > 0;

  const [screen, setScreen] = useResumeState('clock', 'screen', 'menu'); // 'menu' | 'play' | 'done'
  const [levelId, setLevelId] = useResumeState('clock', 'levelId', LEVELS[0].id);
  const [mode, setMode] = useResumeState('clock', 'mode', 'read');
  const level = levelById(levelId);
  const [q, setQ] = useResumeState('clock', 'q', null);
  const [round, setRound] = useResumeState('clock', 'round', 1);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [shake, setShake] = useState(null);
  const [hands, setHands] = useState(START);
  const [misses, setMisses] = useState(0);
  const used = useRef([]);
  const timer = useRef(null);
  const shakeTimer = useRef(null);

  const said = (time) => sayTime(time, lang);
  const prompt = q
    ? mode === 'read'
      ? t('games.clock.prompt.read')
      : `${t(`games.clock.prompt.${mode}`)} ${said(q.target)}`
    : '';

  useEffect(() => {
    if (screen === 'play' && q) speak(prompt);
  }, [q, screen, prompt, speak]);

  useEffect(() => () => {
    clearTimeout(timer.current);
    clearTimeout(shakeTimer.current);
  }, []);

  const ask = useCallback((m, lvl) => {
    const next = newQuestion(m, lvl, settings.options, used.current);
    used.current = [...used.current, next.target].slice(-6);
    setQ(next);
    setSolved(false);
    setWrongs([]);
    setMisses(0);
    setHands(START);
  }, [settings.options, setQ]);

  const start = (m, lvl = level) => {
    clearTimeout(timer.current);
    used.current = [];
    setMode(m);
    setLevelId(lvl.id);
    setRound(1);
    ask(m, lvl);
    setScreen('play');
  };

  const advance = () => {
    if (round >= ROUNDS) {
      setScreen('done');
      speak(t('games.clock.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    ask(mode, level);
  };

  const win = () => {
    setSolved(true);
    speak(`${t('games.clock.correct')} ${said(q.target)}`);
    timer.current = setTimeout(advance, 3200);
  };

  const wobble = (id) => {
    setShake(id);
    clearTimeout(shakeTimer.current);
    shakeTimer.current = setTimeout(() => setShake(null), 400);
  };

  const choose = (time) => {
    if (solved) return;
    if (sameTime(time, q.target)) return win();
    setWrongs((w) => (w.includes(timeId(time)) ? w : [...w, timeId(time)]));
    wobble(timeId(time));
    speak(t('games.clock.tryAgain'));
  };

  const check = () => {
    if (solved) return;
    if (sameTime(hands, q.target)) return win();
    setMisses((n) => n + 1);
    wobble('hands');
    speak(t('games.clock.tryAgainSet'));
  };

  const nudge = (minutes) => !solved && setHands((h) => fromTotal(toTotal(h) + minutes));

  const stars = (
    <div className="clk-stars" aria-label={t('games.clock.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || screen === 'done' || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (screen === 'menu') {
    return (
      <div className="clk">
        <h3 className="clk-heading">{t('games.clock.chooseLevel')}</h3>
        <div className="clk-levels" role="radiogroup" aria-label={t('games.clock.chooseLevel')}>
          {LEVELS.map((l) => {
            const example = { h: l.example[0], m: l.example[1] };
            return (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={l.id === levelId}
                className={`clk-level${l.id === levelId ? ' clk-level-on' : ''}`}
                onClick={() => { setLevelId(l.id); speak(said(example)); }}
              >
                <AnalogClock time={example} className="clk-analog-mini" label="" />
                <span>{t(`games.clock.levels.${l.id}`)}</span>
              </button>
            );
          })}
        </div>
        <h3 className="clk-heading">{t('games.clock.chooseMode')}</h3>
        <div className="clk-modes">
          {MODES.map((m) => (
            <button key={m} type="button" className="clk-mode" onClick={() => start(m)}>
              <ModeIcon mode={m} />
              <strong>{t(`games.clock.modes.${m}.title`)}</strong>
              <small>{t(`games.clock.modes.${m}.hint`)}</small>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (screen === 'done') {
    const nextLevel = LEVELS[LEVELS.findIndex((l) => l.id === levelId) + 1];
    return (
      <div className="clk">
        {stars}
        <div className="clk-trophy" role="img" aria-label={t('games.clock.wellDone')}>🏆</div>
        <div className="clk-end-buttons">
          <button type="button" className="clk-round-btn" onClick={() => setScreen('menu')} aria-label={t('games.clock.menu')} title={t('games.clock.menu')}>🏠</button>
          <button type="button" className="clk-round-btn" onClick={() => start(mode)} aria-label={t('games.clock.playAgain')} title={t('games.clock.playAgain')}>🔄</button>
          {nextLevel && (
            <button
              type="button"
              className="clk-round-btn clk-next"
              onClick={() => start(mode, nextLevel)}
              aria-label={`${t('games.clock.nextLevel')}: ${t(`games.clock.levels.${nextLevel.id}`)}`}
              title={`${t('games.clock.nextLevel')}: ${t(`games.clock.levels.${nextLevel.id}`)}`}
            >
              ⏭️
            </button>
          )}
        </div>
      </div>
    );
  }

  const listen = (
    <button type="button" className="clk-listen" onClick={() => speak(prompt)} aria-label={`${t('games.clock.listen')}: ${prompt}`}>
      🔊
    </button>
  );

  return (
    <div className={`clk clk-play clk-mode-${mode}`}>
      <div className="clk-top">
        <button type="button" className="clk-back" onClick={() => { clearTimeout(timer.current); setScreen('menu'); }} aria-label={t('games.clock.menu')} title={t('games.clock.menu')}>
          🏠
        </button>
        {stars}
      </div>

      {mode === 'read' && (
        <>
          <button type="button" className={`clk-question${solved ? ' clk-pop' : ''}`} onClick={() => speak(prompt)} aria-label={`${t('games.clock.listen')}: ${prompt}`}>
            <AnalogClock time={q.target} minuteLabels={showMinutes} className="clk-analog-big" label={t('games.clock.analogLabel')} />
          </button>
          <div className="clk-options">
            {q.options.map((time) => {
              const id = timeId(time);
              const classes = ['clk-option'];
              if (solved && sameTime(time, q.target)) classes.push('clk-right');
              if (wrongs.includes(id)) classes.push('clk-faded');
              if (shake === id) classes.push('clk-shake');
              return (
                <button key={id} type="button" className={classes.join(' ')} onClick={() => choose(time)} disabled={wrongs.includes(id)}>
                  <DigitalClock time={time} />
                </button>
              );
            })}
          </div>
        </>
      )}

      {mode === 'match' && (
        <>
          <div className={`clk-target${solved ? ' clk-pop' : ''}`}>
            <DigitalClock time={q.target} className="clk-digital-big" />
            {listen}
          </div>
          <div className="clk-options clk-options-analog">
            {q.options.map((time) => {
              const id = timeId(time);
              const classes = ['clk-option', 'clk-option-analog'];
              if (solved && sameTime(time, q.target)) classes.push('clk-right');
              if (wrongs.includes(id)) classes.push('clk-faded');
              if (shake === id) classes.push('clk-shake');
              return (
                <button
                  key={id}
                  type="button"
                  className={classes.join(' ')}
                  onClick={() => choose(time)}
                  disabled={wrongs.includes(id)}
                  aria-label={said(time)}
                >
                  <AnalogClock time={time} minuteLabels={false} label="" />
                </button>
              );
            })}
          </div>
        </>
      )}

      {mode === 'set' && (
        <>
          <div className={`clk-target${solved ? ' clk-pop' : ''}`}>
            <DigitalClock time={q.target} className="clk-digital-big" />
            {listen}
          </div>
          <div className={`clk-setter${shake === 'hands' ? ' clk-shake' : ''}${solved ? ' clk-right-ring' : ''}`}>
            <AnalogClock
              time={hands}
              minuteLabels={showMinutes}
              ghost={hintsOn && !solved && misses >= WRONGS_FOR_HELP ? q.target : null}
              onChange={solved ? undefined : setHands}
              snap={level.step}
              className="clk-analog-big"
              label={`${t('games.clock.analogLabel')}: ${said(hands)}`}
            />
          </div>
          <div className="clk-controls">
            <div className="clk-control clk-control-hour">
              <button type="button" onClick={() => nudge(-60)} aria-label={t('games.clock.hourMinus')} disabled={solved}>−</button>
              <span>{t('games.clock.hourHand')}</span>
              <button type="button" onClick={() => nudge(60)} aria-label={t('games.clock.hourPlus')} disabled={solved}>+</button>
            </div>
            <div className="clk-control clk-control-minute">
              <button type="button" onClick={() => nudge(-level.step)} aria-label={t('games.clock.minuteMinus')} disabled={solved || level.step >= 60}>−</button>
              <span>{t('games.clock.minuteHand')}</span>
              <button type="button" onClick={() => nudge(level.step)} aria-label={t('games.clock.minutePlus')} disabled={solved || level.step >= 60}>+</button>
            </div>
          </div>
          <button type="button" className="clk-check" onClick={check} disabled={solved}>
            ✔ {t('games.clock.check')}
          </button>
        </>
      )}

      <div className="clk-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
    </div>
  );
};

const ClockWithSettings = () => (
  <GameSettingsGate gameId="clock">{(settings) => <Clock settings={settings} />}</GameSettingsGate>
);

export default ClockWithSettings;
