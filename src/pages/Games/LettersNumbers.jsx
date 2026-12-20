import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useCanPersist } from '../../hooks/useCanPersist';
import { useRankedScore } from '../../hooks/usePlayer';
import GameSettingsGate from '../../components/GameSettingsGate';
import { STORAGE_KEYS } from '../../config/constants';
import { numberWord } from '../../lib/voice/text';
import { GROUPS, LEVELS, makeQuestion, answerOf } from '../../games/lettersNumbers/levels';
import './LettersNumbers.css';
import { useResumeState } from '../../lib/gameResume';

// "Letras y números": el paso siguiente al abecedario de 4 años, para 5-6 años.
// Ocho niveles en dos grupos: letras (buscar, la que falta, antes/después, ordenar) y
// números del 1 al 50 (buscar, decenas y unidades, antes/después, ordenar).
// La voz hace cada pregunta; el bocadillo la repite. Al acertar se oye la respuesta
// ("¡Sí! Jota de jirafa.", "¡Sí! Veintitrés.").
// Las letras y su nombre hablado salen de games.alphabet.letters del idioma (el español tiene Ñ).

const COLORS = ['#d63031', '#0984e3', '#00875a', '#c0570b', '#8e44ad', '#00838f', '#c2185b'];

const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

// Progreso: { [id del nivel]: 1 } (niveles superados). En localStorage solo con consentimiento de
// preferencias; si no, en memoria mientras la página siga abierta.
let memoryProgress = {};
const loadProgress = (canPersist) => {
  if (!canPersist) return memoryProgress;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.LETTERS_NUMBERS)) || {};
    const known = Object.fromEntries(LEVELS.filter((lv) => stored[lv.id]).map((lv) => [lv.id, 1]));
    return { ...memoryProgress, ...known };
  } catch {
    return memoryProgress;
  }
};
const saveProgress = (progress, canPersist) => {
  memoryProgress = progress;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.LETTERS_NUMBERS, JSON.stringify(progress)); } catch { /* no-op */ }
};

const Play = ({ index, settings, letters, onSolved, onNext, onLevels }) => {
  const { t, i18n } = useTranslation();
  const speak = useSpeech();
  const lang = (i18n.language || 'en').slice(0, 2);
  const level = LEVELS[index];
  const isLetters = level.group === 'letters';
  const isOrder = level.kind === 'order';
  // Ordenar lleva más toques por ronda: la mitad de rondas.
  const ROUNDS = isOrder ? Math.max(2, Math.ceil(settings.rounds / 2)) : settings.rounds;
  const config = { ...settings, letterCount: letters.length };

  const [q, setQ] = useResumeState('lettersNumbers', 'q', () => makeQuestion(level, config), level.id);
  const [round, setRound] = useResumeState('lettersNumbers', 'round', 1, level.id);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [placed, setPlaced] = useState([]); // ordenar: los ya colocados, en orden
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useState(false);
  const [caption, setCaption] = useState('');
  const timer = useRef(null);
  const shakeTimer = useRef(null);
  const pending = useRef(0); // identifica el avance pendiente (un fin de frase tardío no avanza dos veces)

  // Cómo se ve y cómo se dice cada valor.
  const shown = (v) => (isLetters ? letters[v].letter : String(v));
  const said = (v) => (isLetters ? letters[v].name : numberWord(v, lang));

  // Pregunta hablada y pregunta escrita (con la letra o las cifras). Buscar no la escribe: se escucha.
  const question = (fmt) => {
    switch (level.kind) {
      case 'find':
        return isLetters
          ? t('games.alphabet.prompt', { name: fmt(q.answer) })
          : t('games.lettersNumbers.findNumber', { number: fmt(q.answer) });
      case 'missing': return t('games.lettersNumbers.missingLetter');
      case 'beforeAfter':
        return isLetters
          ? t(`games.lettersNumbers.${q.dir}Letter`, { name: fmt(q.base) })
          : t(`games.lettersNumbers.${q.dir}Number`, { number: fmt(q.base) });
      case 'count': return t('games.lettersNumbers.count');
      case 'order': return t(`games.lettersNumbers.${level.id}`);
      default: return '';
    }
  };
  const prompt = question(said);
  const written = level.kind === 'find' ? t('games.lettersNumbers.listen') : question(shown);

  useEffect(() => {
    if (!finished) speak(prompt);
  }, [q, finished, prompt, speak]);

  useEffect(() => () => {
    pending.current += 1;
    clearTimeout(timer.current);
    clearTimeout(shakeTimer.current);
  }, []);

  const nextRound = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      onSolved(index);
      speak(t('games.lettersNumbers.levelDone'));
      return;
    }
    setRound((r) => r + 1);
    setQ(makeQuestion(level, config, answerOf(q)));
    setSolved(false);
    setWrongs([]);
    setPlaced([]);
    setCaption('');
  };

  // Acierto: dice la frase y pasa de ronda al terminarla (con tope por si el navegador nunca avisa).
  const win = (line, text) => {
    setSolved(true);
    setCaption(text);
    const id = ++pending.current;
    const go = () => {
      if (pending.current !== id) return;
      pending.current += 1;
      clearTimeout(timer.current);
      nextRound();
    };
    const spoke = speak(line, { onEnd: () => { timer.current = setTimeout(go, 900); } });
    timer.current = setTimeout(go, spoke ? 9000 : 3000);
  };

  const miss = (v) => {
    setShake(v);
    speak(t('games.lettersNumbers.tryAgain'));
    clearTimeout(shakeTimer.current);
    shakeTimer.current = setTimeout(() => setShake(null), 400);
  };

  const correctLine = (fmt) => (isLetters
    ? t('games.alphabet.correct', { name: capitalize(fmt(q.answer)), word: letters[q.answer].word })
    : t('games.lettersNumbers.correctNumber', { number: capitalize(fmt(q.answer)) }));

  const choose = (v) => {
    if (solved || wrongs.includes(v)) return;
    if (v === q.answer) {
      win(correctLine(said), correctLine(shown));
    } else {
      setWrongs((w) => [...w, v]);
      miss(v);
    }
  };

  const tapOrder = (v) => {
    if (solved || placed.includes(v)) return;
    const expected = q.items.filter((x) => !placed.includes(x)).sort((a, b) => a - b)[0];
    if (v !== expected) { miss(v); return; }
    const next = [...placed, v];
    setPlaced(next);
    if (next.length === q.items.length) {
      win(t('games.lettersNumbers.orderDone'), t('games.lettersNumbers.orderDone'));
    } else {
      speak(said(v));
    }
  };

  const restart = () => {
    pending.current += 1;
    clearTimeout(timer.current);
    setQ(makeQuestion(level, config, answerOf(q)));
    setRound(1);
    setSolved(false);
    setWrongs([]);
    setPlaced([]);
    setCaption('');
    setFinished(false);
  };

  const header = (
    <div className="ln-head">
      <button type="button" className="ln-back" onClick={onLevels}>
        <span aria-hidden="true">◀</span> {t('games.lettersNumbers.levels')}
      </button>
      <span className="ln-level-name">
        <span aria-hidden="true">{level.emoji}</span> {t('games.lettersNumbers.level', { n: index + 1 })} · {t(`games.lettersNumbers.names.${level.id}`)}
      </span>
    </div>
  );

  const stars = (
    <div className="ln-stars" aria-label={t('games.lettersNumbers.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    const hasNext = index + 1 < LEVELS.length;
    return (
      <div className="ln">
        {header}
        {stars}
        <div className="ln-trophy" role="img" aria-label={t('games.lettersNumbers.levelDone')}>🏆</div>
        <p className="ln-done-text">{t('games.lettersNumbers.levelDone')}</p>
        <div className="ln-end-actions">
          <button type="button" className="ln-btn" onClick={restart}>🔄 {t('games.lettersNumbers.playAgain')}</button>
          {hasNext && (
            <button type="button" className="ln-btn ln-btn-main" onClick={onNext}>
              {t('games.lettersNumbers.nextLevel')} ▶
            </button>
          )}
        </div>
      </div>
    );
  }

  // Ficha de una letra (mayúscula y minúscula) o de un número.
  const face = (v) => (isLetters ? (
    <>
      <span className="ln-upper">{shown(v)}</span>
      <span className="ln-lower">{shown(v).toLocaleLowerCase()}</span>
    </>
  ) : <span className="ln-number">{v}</span>);

  const options = q.options && (
    <div className="ln-options" style={{ '--ln-cols': q.options.length === 4 ? 2 : Math.min(3, q.options.length) }}>
      {q.options.map((v, k) => {
        const classes = ['ln-tile'];
        if (solved && v === q.answer) classes.push('ln-right');
        if (solved && v !== q.answer) classes.push('ln-dim');
        if (wrongs.includes(v)) classes.push('ln-wrong');
        if (shake === v) classes.push('ln-shake');
        return (
          <button
            key={v}
            type="button"
            className={classes.join(' ')}
            style={{ '--ln-color': COLORS[(v + k) % COLORS.length] }}
            onClick={() => choose(v)}
            disabled={wrongs.includes(v)}
            aria-label={shown(v)}
          >
            {face(v)}
          </button>
        );
      })}
    </div>
  );

  // Hueco: "?" hasta acertar; después, la respuesta.
  const gap = q.answer != null && (
    <span className={`ln-slot ln-gap${solved ? ' ln-gap-filled' : ''}`}>{solved ? shown(q.answer) : '?'}</span>
  );

  let board = null;
  if (level.kind === 'missing') {
    board = (
      <div className="ln-row" aria-label={q.row.map((v, i) => (i === q.gap ? '?' : shown(v))).join(', ')}>
        {q.row.map((v, i) => (i === q.gap ? <span key={v}>{gap}</span> : <span key={v} className="ln-slot">{shown(v)}</span>))}
      </div>
    );
  } else if (level.kind === 'beforeAfter') {
    const base = <span className="ln-slot ln-base">{shown(q.base)}</span>;
    board = (
      <div className="ln-row" aria-hidden="true">
        {q.dir === 'before' ? <>{gap}<span className="ln-arrow">→</span>{base}</> : <>{base}<span className="ln-arrow">→</span>{gap}</>}
      </div>
    );
  } else if (level.kind === 'count') {
    board = (
      <div className="ln-count" role="img" aria-label={t('games.lettersNumbers.countLabel', { tens: q.tens, units: q.units })}>
        {Array.from({ length: q.tens }, (_, i) => (
          <div key={`t${i}`} className="ln-ten">
            {Array.from({ length: 10 }, (_, j) => <span key={j}>{q.item}</span>)}
            <span className="ln-ten-badge">10</span>
          </div>
        ))}
        {q.units > 0 && (
          <div className="ln-units">
            {Array.from({ length: q.units }, (_, j) => <span key={j}>{q.item}</span>)}
          </div>
        )}
      </div>
    );
  } else if (isOrder) {
    board = (
      <>
        <div className="ln-row ln-slots" aria-label={placed.map(shown).join(', ')}>
          {q.items.map((_, i) => (
            <span key={i} className={`ln-slot${placed[i] != null ? ' ln-slot-filled' : ''}`}>
              {placed[i] != null ? shown(placed[i]) : '\u00a0'}
            </span>
          ))}
        </div>
        <div className="ln-options ln-order">
          {q.items.map((v, k) => {
            const done = placed.includes(v);
            const classes = ['ln-tile', 'ln-tile-small'];
            if (done) classes.push('ln-used');
            if (shake === v) classes.push('ln-shake');
            return (
              <button
                key={v}
                type="button"
                className={classes.join(' ')}
                style={{ '--ln-color': COLORS[(v + k) % COLORS.length] }}
                onClick={() => tapOrder(v)}
                disabled={done}
                aria-label={shown(v)}
              >
                {face(v)}
              </button>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <div className="ln">
      {header}
      {stars}
      {/* Repite la pregunta. Tras acertar no hace nada: cortaría la frase y su fin adelantaría la ronda. */}
      <button
        type="button"
        className={`ln-bubble${solved ? ' ln-bubble-solved' : ''}`}
        onClick={() => { if (!solved) speak(prompt); }}
        aria-label={t('games.lettersNumbers.listenAgain')}
      >
        <span className="ln-bubble-icon" aria-hidden="true">🔊</span>
        <span>{written}</span>
      </button>
      {board}
      {options}
      <p className="ln-caption" aria-live="polite">{caption}</p>
    </div>
  );
};

// Menú: dos grupos (letras y números) de cuatro niveles; el siguiente sin superar, destacado.
const LevelSelect = ({ progress, canPersist, onPick }) => {
  const { t } = useTranslation();
  const done = LEVELS.filter((lv) => progress[lv.id]).length;
  const next = LEVELS.findIndex((lv) => !progress[lv.id]);
  return (
    <div className="ln-menu">
      <p className="ln-intro">{t('games.lettersNumbers.intro')}</p>
      <p className="ln-progress">{t('games.lettersNumbers.menuProgress', { done, total: LEVELS.length })}</p>
      {!canPersist && <p className="ln-note">{t('games.lettersNumbers.noSave')}</p>}
      {GROUPS.map((group) => (
        <div key={group} className={`ln-group ln-group-${group}`} role="group" aria-labelledby={`ln-group-${group}`}>
          <h3 className="ln-group-title" id={`ln-group-${group}`}>{t(`games.lettersNumbers.groups.${group}`)}</h3>
          <ul className="ln-levels">
            {LEVELS.map((lv, i) => (lv.group !== group ? null : (
              <li key={lv.id}>
                <button
                  type="button"
                  className={`ln-level${progress[lv.id] ? ' is-done' : ''}${i === next ? ' is-next' : ''}`}
                  onClick={() => onPick(i)}
                >
                  <span className="ln-level-n" aria-hidden="true">{i + 1}</span>
                  <span className="ln-level-emoji" aria-hidden="true">{lv.emoji}</span>
                  <span className="ln-level-text">
                    <strong>{t(`games.lettersNumbers.names.${lv.id}`)}</strong>
                    <small>{t(`games.lettersNumbers.hints.${lv.id}`)}</small>
                  </span>
                  <span className="ln-level-mark">
                    {progress[lv.id] ? <span aria-label={t('games.lettersNumbers.solved')}>✔</span> : null}
                  </span>
                </button>
              </li>
            )))}
          </ul>
        </div>
      ))}
    </div>
  );
};

const LettersNumbers = ({ settings }) => {
  const { t } = useTranslation();
  const canPersist = useCanPersist();
  const [progress, setProgress] = useState(() => loadProgress(canPersist));
  const [index, setIndex] = useResumeState('lettersNumbers', 'level', null);
  const raw = t('games.alphabet.letters', { returnObjects: true });
  const letters = Array.isArray(raw) ? raw : [];

  useEffect(() => { setProgress(loadProgress(canPersist)); }, [canPersist]);
  useRankedScore('lettersNumbers', LEVELS.filter((lv) => progress[lv.id]).length);

  const onSolved = useCallback((i) => {
    setProgress((prev) => {
      const { id } = LEVELS[i];
      if (prev[id]) return prev;
      const next = { ...prev, [id]: 1 };
      saveProgress(next, canPersist);
      return next;
    });
  }, [canPersist]);

  if (index == null || letters.length < 5) return <LevelSelect progress={progress} canPersist={canPersist} onPick={setIndex} />;
  return (
    <Play
      key={index}
      index={index}
      settings={settings}
      letters={letters}
      onSolved={onSolved}
      onNext={() => setIndex(index + 1)}
      onLevels={() => setIndex(null)}
    />
  );
};

// La clave por idioma reinicia el juego al cambiar de idioma (cambia el abecedario).
const LettersNumbersWithSettings = () => {
  const { i18n } = useTranslation();
  return (
    <GameSettingsGate gameId="lettersNumbers">
      {(settings) => <LettersNumbers key={i18n.language} settings={settings} />}
    </GameSettingsGate>
  );
};

export default LettersNumbersWithSettings;
