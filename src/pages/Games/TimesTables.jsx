import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useCanPersist } from '../../hooks/useCanPersist';
import { useRankedScore } from '../../hooks/usePlayer';
import GameSettingsGate from '../../components/GameSettingsGate';
import { STORAGE_KEYS } from '../../config/constants';
import { numberWord } from '../../lib/voice/text';
import {
  ALL_TABLES, PRESETS, MODES, makeRounds, makeOptions, facts,
  mergeKnown, knownCount, hasMedal, cleanTables, cleanProgress,
} from '../../games/timesTables/engine';
import './TimesTables.css';
import { useResumeState } from '../../lib/gameResume';

// Tablas de multiplicar para peques. Un grown-up elige las tablas (del 1 al 5, del 1 al 10 o
// sueltas) y si se ven bolitas para contar. Tres modos: ver la tabla (toca cada cuenta y la oye),
// elegir la respuesta entre varias y escribirla con un teclado de números.
// Cada multiplicación acertada a la primera se apunta; con todas las de una tabla, medalla 🏅.

const COLORS = ['#d63031', '#0984e3', '#00875a', '#c0570b', '#8e44ad', '#00838f', '#c2185b'];
const MODE_EMOJI = { learn: '📖', choose: '🔢', type: '⌨️' };
const MISSES_BEFORE_ANSWER = 3; // al escribir: tras 3 fallos se enseña la respuesta
const GREAT_PERCENT = 80; // aciertos a la primera para el trofeo 🏆 (si no, 💪 a seguir practicando)

const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

// Preferencias: { tables, dots, progress }. En localStorage solo con consentimiento de
// preferencias; si no, en memoria mientras la página siga abierta.
let memoryPrefs = null;
const cleanPrefs = (raw) => ({
  tables: cleanTables(raw?.tables),
  dots: raw?.dots !== false,
  progress: cleanProgress(raw?.progress),
});
const loadPrefs = (canPersist) => {
  if (!canPersist) return memoryPrefs || cleanPrefs(null);
  try {
    return cleanPrefs(JSON.parse(localStorage.getItem(STORAGE_KEYS.TIMES_TABLES)) || memoryPrefs);
  } catch {
    return memoryPrefs || cleanPrefs(null);
  }
};
const savePrefs = (prefs, canPersist) => {
  memoryPrefs = prefs;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.TIMES_TABLES, JSON.stringify(prefs)); } catch { /* no-op */ }
};

// Lo que se dice: "Tres por cuatro, doce." / "¿Cuánto es tres por cuatro?"
const useLines = () => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);
  const w = useCallback((n) => numberWord(n, lang), [lang]);
  return useMemo(() => ({
    fact: (q) => t('games.timesTables.fact', { a: capitalize(w(q.table)), b: w(q.factor), c: w(q.answer) }),
    question: (q) => t('games.timesTables.question', { a: w(q.table), b: w(q.factor) }),
  }), [t, w]);
};

// Bolitas: `table` filas de `factor` (3 × 4 = 3 grupos de 4), cada fila de un color.
const Dots = ({ q, reveal }) => {
  const { t } = useTranslation();
  return (
    <div
      className={`tt-dots${q.factor > 6 || q.table > 6 ? ' tt-dots-small' : ''}`}
      style={{ '--tt-cols': q.factor }}
      role="img"
      aria-label={t('games.timesTables.dotsLabel', { rows: q.table, cols: q.factor })}
    >
      {Array.from({ length: q.table }, (_, r) => (
        <div key={r} className="tt-dots-row" style={{ '--tt-dot': COLORS[r % COLORS.length] }}>
          {Array.from({ length: q.factor }, (_, c) => <span key={c} />)}
          {reveal && <b className="tt-dots-sum">{q.factor * (r + 1)}</b>}
        </div>
      ))}
    </div>
  );
};

const Equation = ({ q, value, state }) => (
  <div className={`tt-eq${state ? ` tt-eq-${state}` : ''}`}>
    <span>{q.table}</span>
    <span className="tt-op">×</span>
    <span>{q.factor}</span>
    <span className="tt-op">=</span>
    <span className="tt-slot">{value}</span>
  </div>
);

/* ------------------------------------------------------------------ ver la tabla */

const Learn = ({ tables, maxFactor, dots, onBack }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const lines = useLines();
  const [table, setTable] = useState(tables[0]);
  const [shown, setShown] = useState([]); // factores ya destapados
  const [current, setCurrent] = useState(null);
  const list = facts(table, maxFactor);

  const pickTable = (tb) => { setTable(tb); setShown([]); setCurrent(null); };
  const tap = (q) => {
    setShown((s) => (s.includes(q.factor) ? s : [...s, q.factor]));
    setCurrent(q);
    speak(lines.fact(q));
  };

  return (
    <div className="tt">
      <div className="tt-head">
        <button type="button" className="tt-back" onClick={onBack}>
          <span aria-hidden="true">◀</span> {t('games.timesTables.menu')}
        </button>
        <span className="tt-title">{MODE_EMOJI.learn} {t('games.timesTables.tableOf', { n: table })}</span>
      </div>
      {tables.length > 1 && (
        <div className="tt-chips" role="group" aria-label={t('games.timesTables.pickTables')}>
          {tables.map((tb) => (
            <button
              key={tb}
              type="button"
              className={`tt-chip${tb === table ? ' is-on' : ''}`}
              aria-pressed={tb === table}
              onClick={() => pickTable(tb)}
            >
              {tb}
            </button>
          ))}
        </div>
      )}
      <p className="tt-help">{t('games.timesTables.learnHelp')}</p>
      <div className="tt-learn">
        <ul className="tt-list">
          {list.map((q) => {
            const open = shown.includes(q.factor);
            return (
              <li key={q.factor}>
                <button
                  type="button"
                  className={`tt-row${current?.factor === q.factor ? ' is-current' : ''}`}
                  onClick={() => tap(q)}
                  aria-label={open ? `${q.table} × ${q.factor} = ${q.answer}` : `${q.table} × ${q.factor}`}
                >
                  <span>{q.table} × {q.factor} =</span>
                  <span className={`tt-row-answer${open ? ' is-open' : ''}`}>{open ? q.answer : '?'}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {dots && current && <Dots q={current} reveal />}
      </div>
      <div className="tt-actions">
        <button type="button" className="tt-btn" onClick={() => setShown(list.map((q) => q.factor))}>
          👀 {t('games.timesTables.showAll')}
        </button>
        <button type="button" className="tt-btn" onClick={() => { setShown([]); setCurrent(null); }}>
          🙈 {t('games.timesTables.hideAll')}
        </button>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ practicar */

const Practice = ({ gameKey, mode, tables, settings, dots, onFinish, onBack }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const lines = useLines();
  // La partida a medias se recuerda (por `game`, la clave de partida) para seguir donde se dejó.
  const [rounds] = useResumeState('timesTables', 'rounds', () => makeRounds(tables, settings.maxFactor, settings.rounds), gameKey);
  const [index, setIndex] = useResumeState('timesTables', 'index', 0, gameKey);
  const q = rounds[index];
  const [options, setOptions] = useResumeState('timesTables', 'options', () => makeOptions(q, settings.options), `${gameKey}.${index}`);
  const [wrongs, setWrongs] = useState([]);
  const [typed, setTyped] = useState('');
  const [solved, setSolved] = useState(null); // 'right' | 'shown'
  const [shake, setShake] = useState(false);
  const [caption, setCaption] = useState('');
  const [savedResults, setSavedResults] = useResumeState('timesTables', 'results', [], gameKey);
  const results = useRef(savedResults);
  const timer = useRef(null);
  const shakeTimer = useRef(null);
  const pending = useRef(0); // identifica el avance pendiente (un fin de frase tardío no avanza dos veces)
  const praises = t('games.timesTables.praise', { returnObjects: true });

  const prompt = lines.question(q);
  useEffect(() => { speak(prompt); }, [prompt, index, speak]);

  useEffect(() => () => {
    pending.current += 1;
    clearTimeout(timer.current);
    clearTimeout(shakeTimer.current);
  }, []);

  const next = () => {
    if (index + 1 >= rounds.length) { onFinish(results.current); return; }
    const nq = rounds[index + 1];
    setIndex(index + 1);
    setOptions(makeOptions(nq, settings.options));
    setWrongs([]);
    setTyped('');
    setSolved(null);
    setCaption('');
  };

  // Dice la frase y pasa a la siguiente al terminarla (con tope por si el navegador nunca avisa).
  const finishQuestion = (kind, line, first) => {
    results.current.push({ table: q.table, factor: q.factor, first });
    setSavedResults(results.current.slice());
    setSolved(kind);
    setCaption(`${q.table} × ${q.factor} = ${q.answer}`);
    const id = ++pending.current;
    const go = () => {
      if (pending.current !== id) return;
      pending.current += 1;
      clearTimeout(timer.current);
      next();
    };
    const spoke = speak(line, { onEnd: () => { timer.current = setTimeout(go, kind === 'shown' ? 1600 : 800); } });
    timer.current = setTimeout(go, spoke ? 9000 : 3500);
  };

  const right = (first) => {
    const praise = Array.isArray(praises) ? praises[index % praises.length] : '';
    finishQuestion('right', `${praise} ${lines.fact(q)}`, first);
  };

  const miss = () => {
    setShake(true);
    clearTimeout(shakeTimer.current);
    shakeTimer.current = setTimeout(() => setShake(false), 400);
  };

  const choose = (v) => {
    if (solved || wrongs.includes(v)) return;
    if (v === q.answer) { right(wrongs.length === 0); return; }
    setWrongs((w) => [...w, v]);
    miss();
    speak(t('games.timesTables.tryAgain'));
  };

  const submit = () => {
    if (solved || !typed) return;
    const v = Number(typed);
    if (v === q.answer) { right(wrongs.length === 0); return; }
    const misses = [...wrongs, v];
    setWrongs(misses);
    setTyped('');
    miss();
    if (misses.length >= MISSES_BEFORE_ANSWER) {
      finishQuestion('shown', lines.fact(q), false);
    } else {
      speak(t('games.timesTables.tryAgain'));
    }
  };

  const press = (key) => {
    if (solved) return;
    if (key === 'del') setTyped((s) => s.slice(0, -1));
    else if (key === 'ok') submit();
    else setTyped((s) => (s.length >= 3 ? s : (s === '0' ? key : s + key)));
  };

  // Teclado físico (y mando: A = Espacio = OK) al escribir.
  const pressRef = useRef(press);
  pressRef.current = press;
  useEffect(() => {
    if (mode !== 'type') return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) pressRef.current(e.key);
      else if (e.key === 'Backspace') pressRef.current('del');
      else if (e.key === 'Enter' || e.key === ' ') pressRef.current('ok');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  const slot = solved ? q.answer : (mode === 'type' ? (typed || '?') : '?');

  return (
    <div className="tt">
      <div className="tt-head">
        <button type="button" className="tt-back" onClick={onBack}>
          <span aria-hidden="true">◀</span> {t('games.timesTables.menu')}
        </button>
        <span className="tt-title">{t('games.timesTables.progress', { n: index + 1, total: rounds.length })}</span>
      </div>
      <div className="tt-bar" aria-hidden="true">
        <span style={{ width: `${(index * 100) / rounds.length}%` }} />
      </div>
      <button
        type="button"
        className="tt-bubble"
        onClick={() => { if (!solved) speak(prompt); }}
        aria-label={t('games.timesTables.listenAgain')}
      >
        <span aria-hidden="true">🔊</span>
        <Equation q={q} value={slot} state={solved === 'right' ? 'right' : (solved === 'shown' ? 'shown' : (shake ? 'shake' : null))} />
      </button>
      {dots && <Dots q={q} reveal={!!solved} />}
      {mode === 'choose' ? (
        <div className="tt-options" style={{ '--tt-cols': options.length === 4 ? 2 : Math.min(3, options.length) }}>
          {options.map((v, k) => {
            const classes = ['tt-tile'];
            if (solved && v === q.answer) classes.push('tt-right');
            if (solved && v !== q.answer) classes.push('tt-dim');
            if (wrongs.includes(v)) classes.push('tt-wrong');
            return (
              <button
                key={v}
                type="button"
                className={classes.join(' ')}
                style={{ '--tt-color': COLORS[(v + k) % COLORS.length] }}
                onClick={() => choose(v)}
                disabled={wrongs.includes(v)}
              >
                {v}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="tt-pad" role="group" aria-label={t('games.timesTables.keypad')}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map((k) => (
            <button
              key={k}
              type="button"
              className={`tt-key${k === 'ok' ? ' tt-key-ok' : ''}${k === 'del' ? ' tt-key-del' : ''}`}
              onClick={() => press(k)}
              disabled={!!solved || (k === 'ok' && !typed)}
              aria-label={k === 'del' ? t('games.timesTables.delete') : (k === 'ok' ? t('games.timesTables.check') : k)}
            >
              {k === 'del' ? '⌫' : (k === 'ok' ? '✔' : k)}
            </button>
          ))}
        </div>
      )}
      <p className="tt-caption" aria-live="polite">{caption}</p>
    </div>
  );
};

/* ------------------------------------------------------------------ fin de partida */

const Done = ({ results, medals, onAgain, onMenu }) => {
  const { t, i18n } = useTranslation();
  const speak = useSpeech();
  const lang = (i18n.language || 'en').slice(0, 2);
  const right = results.filter((r) => r.first).length;
  const great = right * 100 >= results.length * GREAT_PERCENT;
  const line = [great ? t('games.timesTables.wellDone') : t('games.timesTables.keepGoing'),
    ...medals.map((n) => t('games.timesTables.newMedal', { n: numberWord(n, lang) }))].join(' ');

  useEffect(() => { speak(line); }, [line, speak]);

  return (
    <div className="tt">
      <div className="tt-trophy" aria-hidden="true">{great ? '🏆' : '💪'}</div>
      <p className="tt-done-title">{great ? t('games.timesTables.wellDone') : t('games.timesTables.keepGoing')}</p>
      <p className="tt-done-score">{t('games.timesTables.score', { right, total: results.length })}</p>
      {medals.length > 0 && (
        <div className="tt-medals">
          {medals.map((n) => (
            <span key={n} className="tt-medal">🏅 {t('games.timesTables.tableOf', { n })}</span>
          ))}
        </div>
      )}
      <div className="tt-actions">
        <button type="button" className="tt-btn" onClick={onMenu}>◀ {t('games.timesTables.menu')}</button>
        <button type="button" className="tt-btn tt-btn-main" onClick={onAgain}>🔄 {t('games.timesTables.playAgain')}</button>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ menú */

const Menu = ({ prefs, maxFactor, canPersist, onChange, onPlay }) => {
  const { t } = useTranslation();
  const { tables, dots, progress } = prefs;
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const toggle = (tb) => {
    const next = tables.includes(tb) ? tables.filter((x) => x !== tb) : [...tables, tb].sort((a, b) => a - b);
    if (next.length) onChange({ tables: next });
  };

  return (
    <div className="tt tt-menu">
      <p className="tt-intro">{t('games.timesTables.intro')}</p>

      <div className="tt-box" role="group" aria-labelledby="tt-pick">
        <h3 id="tt-pick">{t('games.timesTables.pickTables')}</h3>
        <div className="tt-presets">
          {Object.entries(PRESETS).map(([id, list]) => (
            <button
              key={id}
              type="button"
              className={`tt-preset${same(tables, list) ? ' is-on' : ''}`}
              aria-pressed={same(tables, list)}
              onClick={() => onChange({ tables: [...list] })}
            >
              {t(`games.timesTables.presets.${id}`)}
            </button>
          ))}
        </div>
        <div className="tt-chips tt-chips-grid">
          {ALL_TABLES.map((tb) => {
            const medal = hasMedal(progress, tb, maxFactor);
            const known = knownCount(progress, tb, maxFactor);
            return (
              <button
                key={tb}
                type="button"
                className={`tt-chip${tables.includes(tb) ? ' is-on' : ''}`}
                aria-pressed={tables.includes(tb)}
                onClick={() => toggle(tb)}
                title={t('games.timesTables.known', { known, total: maxFactor })}
              >
                <span className="tt-chip-n">{tb}</span>
                <span className="tt-chip-meta">{medal ? '🏅' : `${known}/${maxFactor}`}</span>
              </button>
            );
          })}
        </div>
        <label className="tt-switch">
          <input type="checkbox" checked={dots} onChange={(e) => onChange({ dots: e.target.checked })} />
          <span>{t('games.timesTables.dots')}</span>
        </label>
      </div>

      <div className="tt-modes">
        {MODES.map((m) => (
          <button key={m} type="button" className={`tt-mode tt-mode-${m}`} onClick={() => onPlay(m)}>
            <span className="tt-mode-emoji" aria-hidden="true">{MODE_EMOJI[m]}</span>
            <span className="tt-mode-text">
              <strong>{t(`games.timesTables.modes.${m}.title`)}</strong>
              <small>{t(`games.timesTables.modes.${m}.hint`)}</small>
            </span>
          </button>
        ))}
      </div>
      {!canPersist && <p className="tt-note">{t('games.timesTables.noSave')}</p>}
    </div>
  );
};

/* ------------------------------------------------------------------ juego */

const TimesTables = ({ settings }) => {
  const canPersist = useCanPersist();
  const [prefs, setPrefs] = useState(() => loadPrefs(canPersist));
  const [screen, setScreen] = useResumeState('timesTables', 'screen', { name: 'menu' });
  const [game, setGame] = useResumeState('timesTables', 'game', 0); // clave para empezar una partida nueva

  useEffect(() => { setPrefs(loadPrefs(canPersist)); }, [canPersist]);
  // Clasificación: multiplicaciones aprendidas (acertadas a la primera), de todas las tablas.
  useRankedScore('timesTables', Object.values(prefs.progress).reduce((n, list) => n + list.length, 0));

  const update = useCallback((patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next, canPersist);
      return next;
    });
  }, [canPersist]);

  const finish = (mode, results) => {
    const before = prefs.progress;
    const after = mergeKnown(before, results);
    const medals = ALL_TABLES.filter((tb) => !hasMedal(before, tb, settings.maxFactor) && hasMedal(after, tb, settings.maxFactor));
    update({ progress: after });
    setScreen({ name: 'done', mode, results, medals });
  };

  const menu = () => setScreen({ name: 'menu' });
  const play = (mode) => { setGame((g) => g + 1); setScreen({ name: mode }); };

  if (screen.name === 'learn') {
    return <Learn tables={prefs.tables} maxFactor={settings.maxFactor} dots={prefs.dots} onBack={menu} />;
  }
  if (screen.name === 'choose' || screen.name === 'type') {
    return (
      <Practice
        key={game}
        gameKey={game}
        mode={screen.name}
        tables={prefs.tables}
        settings={settings}
        dots={prefs.dots}
        onFinish={(results) => finish(screen.name, results)}
        onBack={menu}
      />
    );
  }
  if (screen.name === 'done') {
    return <Done results={screen.results} medals={screen.medals} onAgain={() => play(screen.mode)} onMenu={menu} />;
  }
  return <Menu prefs={prefs} maxFactor={settings.maxFactor} canPersist={canPersist} onChange={update} onPlay={play} />;
};

const TimesTablesWithSettings = () => (
  <GameSettingsGate gameId="timesTables">
    {(settings) => <TimesTables settings={settings} />}
  </GameSettingsGate>
);

export default TimesTablesWithSettings;
