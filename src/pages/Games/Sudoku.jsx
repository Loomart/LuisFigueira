import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useConsent } from '../../context/useConsent';
import { STORAGE_KEYS } from '../../config/constants';
import { useRankedScore } from '../../hooks/usePlayer';
import { geometry, parseLevel, conflicts } from '../../games/sudoku/model';
import { LEVELS, TIERS, LEVELS_PER_TIER, LEGACY_IDS } from '../../games/sudoku/levels';
import './Sudoku.css';
import { useResumeState } from '../../lib/gameResume';

// Símbolos de los tableros pequeños (dibujos en vez de números). Nombres en games.sudoku.symbols.<id>.
// Cada dificultad con dibujos tiene varios juegos (tiers.js) y los niveles los usan por turnos.
const SYMBOLS = {
  fruit: [
    { id: 'apple', emoji: '🍎' },
    { id: 'banana', emoji: '🍌' },
    { id: 'grapes', emoji: '🍇' },
    { id: 'kiwi', emoji: '🥝' },
  ],
  vehicles: [
    { id: 'car', emoji: '🚗' },
    { id: 'bike', emoji: '🚲' },
    { id: 'rocket', emoji: '🚀' },
    { id: 'train', emoji: '🚂' },
  ],
  sweets: [
    { id: 'iceCream', emoji: '🍦' },
    { id: 'donut', emoji: '🍩' },
    { id: 'cookie', emoji: '🍪' },
    { id: 'cupcake', emoji: '🧁' },
  ],
  animals: [
    { id: 'dog', emoji: '🐶' },
    { id: 'cat', emoji: '🐱' },
    { id: 'frog', emoji: '🐸' },
    { id: 'pig', emoji: '🐷' },
    { id: 'rabbit', emoji: '🐰' },
    { id: 'monkey', emoji: '🐵' },
  ],
  sea: [
    { id: 'fish', emoji: '🐟' },
    { id: 'octopus', emoji: '🐙' },
    { id: 'crab', emoji: '🦀' },
    { id: 'whale', emoji: '🐳' },
    { id: 'turtle', emoji: '🐢' },
    { id: 'dolphin', emoji: '🐬' },
  ],
  bugs: [
    { id: 'bee', emoji: '🐝' },
    { id: 'ladybug', emoji: '🐞' },
    { id: 'butterfly', emoji: '🦋' },
    { id: 'snail', emoji: '🐌' },
    { id: 'caterpillar', emoji: '🐛' },
    { id: 'ant', emoji: '🐜' },
  ],
};

// Progreso: { [id del nivel]: 1 } (niveles resueltos). Se guarda en localStorage solo con consentimiento
// de preferencias; si no, vive en memoria mientras la página siga abierta. Hasta tener 124 niveles se
// guardaba por número (1..24); esas claves se pasan a su id con LEGACY_IDS.
let memoryProgress = {};
const migrate = (stored) => {
  const out = {};
  Object.keys(stored || {}).forEach((key) => {
    const id = /^\d+$/.test(key) ? LEGACY_IDS[Number(key) - 1] : key;
    if (id) out[id] = 1;
  });
  return out;
};
const loadProgress = (canPersist) => {
  if (!canPersist) return memoryProgress;
  try {
    return { ...memoryProgress, ...migrate(JSON.parse(localStorage.getItem(STORAGE_KEYS.SUDOKU))) };
  } catch {
    return memoryProgress;
  }
};
const saveProgress = (progress, canPersist) => {
  memoryProgress = progress;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.SUDOKU, JSON.stringify(progress)); } catch { /* no-op */ }
};

const tierIndexOf = (index) => Math.floor(index / LEVELS_PER_TIER);
const tierOf = (index) => TIERS[tierIndexOf(index)];
// Juego de dibujos del nivel (o null si son números).
const picturesOf = (index) => {
  const sets = tierOf(index).pictures;
  return sets ? SYMBOLS[sets[(index % LEVELS_PER_TIER) % sets.length]] : null;
};

const Play = ({ index, onSolved, onPick, onLevels }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const tier = tierOf(index);
  const pics = picturesOf(index);
  const { size, puzzle, solution } = useMemo(() => parseLevel(LEVELS[index]), [index]);
  const geo = geometry(size);
  const start = useMemo(() => ({ values: puzzle.slice(), notes: puzzle.map(() => 0) }), [puzzle]);
  // El tablero a medias se recuerda (por nivel) para seguir donde se dejó al volver al juego.
  const [game, setGame] = useResumeState('sudoku', 'game', () => start, index);
  const [history, setHistory] = useResumeState('sudoku', 'history', [], index);
  const [sel, setSel] = useResumeState('sudoku', 'sel', () => Math.max(0, puzzle.findIndex((v) => !v)), index);
  const [notesMode, setNotesMode] = useResumeState('sudoku', 'notesMode', false, index);
  const [won, setWon] = useResumeState('sudoku', 'won', false, index);
  const cellRefs = useRef([]);
  const focusBoard = useRef(false);

  useEffect(() => {
    if (index === 0) speak(t('games.sudoku.goal'));
    // Solo al empezar el primer nivel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Al mover la selección con el teclado, el foco sigue a la casilla.
  useEffect(() => {
    if (focusBoard.current) cellRefs.current[sel]?.focus();
  }, [sel]);

  const symbol = (v) => (pics ? pics[v - 1].emoji : String(v));
  const symbolName = (v) => (pics ? t(`games.sudoku.symbols.${pics[v - 1].id}`) : String(v));

  const commit = (next) => {
    setHistory((h) => [...h, game]);
    setGame(next);
    if (next.values.every((v, i) => v === solution[i])) {
      setWon(true);
      onSolved(index);
      speak(t('games.sudoku.wellDone'), { full: true });
    }
  };

  const put = (v) => {
    if (won || puzzle[sel]) return;
    const values = game.values.slice();
    const notes = game.notes.slice();
    if (notesMode && tier.notes) {
      if (values[sel]) return;
      notes[sel] ^= 1 << v;
    } else if (values[sel] === v) {
      values[sel] = 0; // tocar otra vez el mismo símbolo lo borra
    } else {
      values[sel] = v;
      notes[sel] = 0;
      for (const p of geo.peers[sel]) notes[p] &= ~(1 << v);
    }
    commit({ values, notes });
  };

  const erase = () => {
    if (won || puzzle[sel] || (!game.values[sel] && !game.notes[sel])) return;
    const values = game.values.slice();
    const notes = game.notes.slice();
    values[sel] = 0;
    notes[sel] = 0;
    commit({ values, notes });
  };

  const undo = () => {
    if (!history.length || won) return;
    setGame(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  const restart = () => {
    setGame(start);
    setHistory([]);
    setWon(false);
    setNotesMode(false);
    setSel(Math.max(0, puzzle.findIndex((v) => !v)));
  };

  const onKeyDown = (e) => {
    const r = Math.floor(sel / size);
    const c = sel % size;
    const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (move) {
      e.preventDefault();
      focusBoard.current = true;
      setSel(((r + move[0] + size) % size) * size + ((c + move[1] + size) % size));
      return;
    }
    const n = Number(e.key);
    if (n >= 1 && n <= size) { e.preventDefault(); put(n); return; }
    if (['Backspace', 'Delete', '0'].includes(e.key)) { e.preventDefault(); erase(); return; }
    if ((e.key === 'n' || e.key === 'N') && tier.notes) { setNotesMode((m) => !m); return; }
    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undo(); }
  };

  const bad = useMemo(() => conflicts(game.values, size), [game.values, size]);
  const selValue = game.values[sel];
  const selRow = Math.floor(sel / size);
  const selCol = sel % size;
  const counts = useMemo(() => {
    const out = new Array(size + 1).fill(0);
    game.values.forEach((v) => { out[v] += 1; });
    return out;
  }, [game.values, size]);
  const filled = counts.slice(1).reduce((a, b) => a + b, 0);
  const left = size * size - filled;
  const isLast = index === LEVELS.length - 1;
  const notesOn = notesMode && tier.notes;

  return (
    <div className="sd-play" style={{ '--tier-color': tier.color }}>
      <div className="sd-hud">
        <button type="button" className="sd-btn sd-btn--ghost" onClick={onLevels}>
          <span aria-hidden="true">▦</span> {t('games.sudoku.levels')}
        </button>
        <span className="sd-level-name">
          {t('games.sudoku.level', { n: index + 1 })}
          <span className="sd-tier-chip">{t(`games.sudoku.tiers.${tier.id}`)}</span>
        </span>
      </div>

      <p className="sd-stats" aria-live="polite">{t('games.sudoku.left', { count: left })}</p>

      <div className="sd-board-wrap">
        <div
          className={`sd-board sd-board--${size}`}
          style={{ '--n': size }}
          role="group"
          aria-label={t('games.sudoku.boardLabel', { n: size })}
          onKeyDown={onKeyDown}
        >
          {game.values.map((v, i) => {
            const r = Math.floor(i / size);
            const c = i % size;
            const given = !!puzzle[i];
            const zone = r === selRow || c === selCol || geo.boxOf[i] === geo.boxOf[sel];
            const cls = [
              'sd-cell',
              given ? 'is-given' : v ? 'is-mine' : '',
              i === sel ? 'is-sel' : zone ? 'is-zone' : '',
              v && v === selValue && i !== sel ? 'is-same' : '',
              bad.has(i) ? 'is-conflict' : '',
              (c + 1) % geo.bw === 0 && c < size - 1 ? 'edge-r' : '',
              (r + 1) % geo.bh === 0 && r < size - 1 ? 'edge-b' : '',
            ].filter(Boolean).join(' ');
            const label = t('games.sudoku.cell', {
              row: r + 1,
              col: c + 1,
              value: v ? symbolName(v) : t('games.sudoku.empty'),
            }) + (given ? `, ${t('games.sudoku.clue')}` : '') + (bad.has(i) ? `, ${t('games.sudoku.repeated')}` : '');
            return (
              <button
                key={i}
                ref={(el) => { cellRefs.current[i] = el; }}
                type="button"
                className={cls}
                tabIndex={i === sel ? 0 : -1}
                aria-label={label}
                aria-pressed={i === sel}
                onClick={() => { focusBoard.current = false; setSel(i); }}
              >
                {v ? (
                  <span className="sd-value" aria-hidden="true">{symbol(v)}</span>
                ) : game.notes[i] ? (
                  <span className="sd-notes" aria-hidden="true">
                    {Array.from({ length: size }, (_, k) => (
                      <span key={k}>{game.notes[i] & (1 << (k + 1)) ? k + 1 : ''}</span>
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        {won && (
          <div className="sd-win" role="status">
            <p className="sd-win-title">🎉 {t('games.sudoku.wellDone')}</p>
            <div className="sd-win-actions">
              {!isLast && (
                <button type="button" className="sd-btn sd-btn--primary" onClick={() => onPick(index + 1)}>
                  {t('games.sudoku.next')} ▶
                </button>
              )}
              <button type="button" className="sd-btn" onClick={restart}>⟲ {t('games.sudoku.again')}</button>
              <button type="button" className="sd-btn" onClick={onLevels}>▦ {t('games.sudoku.levels')}</button>
            </div>
            {isLast && <p className="sd-win-text">{t('games.sudoku.allDone')}</p>}
          </div>
        )}
      </div>

      <div className={`sd-pad sd-pad--${size}${notesOn ? ' is-notes' : ''}`} role="group" aria-label={t('games.sudoku.padLabel')}>
        {Array.from({ length: size }, (_, k) => {
          const v = k + 1;
          const done = counts[v] >= size;
          return (
            <button
              key={v}
              type="button"
              className={`sd-key${done ? ' is-done' : ''}${pics ? ' is-picture' : ''}`}
              onClick={() => put(v)}
              disabled={won}
              aria-label={notesOn ? t('games.sudoku.noteKey', { value: symbolName(v) }) : symbolName(v)}
            >
              <span aria-hidden="true">{symbol(v)}</span>
              <span className="sd-key-count" aria-hidden="true">{done ? '✔' : size - counts[v]}</span>
            </button>
          );
        })}
        <button type="button" className="sd-key sd-key--erase" onClick={erase} disabled={won} aria-label={t('games.sudoku.erase')}>
          <span aria-hidden="true">⌫</span>
        </button>
      </div>

      <div className="sd-controls">
        <button type="button" className="sd-btn" onClick={undo} disabled={!history.length || won}>
          <span aria-hidden="true">↶</span> {t('games.sudoku.undo')}
        </button>
        {tier.notes && (
          <button
            type="button"
            className={`sd-btn${notesOn ? ' sd-btn--primary' : ''}`}
            onClick={() => setNotesMode((m) => !m)}
            aria-pressed={notesOn}
          >
            <span aria-hidden="true">✏️</span> {t('games.sudoku.notes')}
          </button>
        )}
        <button type="button" className="sd-btn" onClick={restart}>
          <span aria-hidden="true">⟲</span> {t('games.sudoku.reset')}
        </button>
      </div>

      <p className="sd-help">{t(pics ? 'games.sudoku.helpPictures' : 'games.sudoku.help', { n: size })}</p>
    </div>
  );
};

// Menú: una pestaña por dificultad (31 niveles cada una) para que en el móvil no haya que bajar mucho.
const LevelSelect = ({ progress, canPersist, tab, onTab, onPick }) => {
  const { t } = useTranslation();
  const solvedCount = LEVELS.filter((lv) => progress[lv.id]).length;
  const tier = TIERS[tab];
  const first = tab * LEVELS_PER_TIER;
  const levels = LEVELS.slice(first, first + LEVELS_PER_TIER);
  const next = first + levels.findIndex((lv) => !progress[lv.id]);
  return (
    <div className="sd-menu">
      <p className="sd-intro"><span aria-hidden="true">🧩</span> {t('games.sudoku.goal')}</p>
      <p className="sd-progress">{t('games.sudoku.progress', { done: solvedCount, total: LEVELS.length })}</p>
      {!canPersist && <p className="sd-note">{t('games.sudoku.noSave')}</p>}
      <div className="sd-tabs" role="group" aria-label={t('games.sudoku.tierPick')}>
        {TIERS.map((tr, ti) => {
          const done = LEVELS.slice(ti * LEVELS_PER_TIER, (ti + 1) * LEVELS_PER_TIER).filter((lv) => progress[lv.id]).length;
          return (
            <button
              key={tr.id}
              type="button"
              className={`sd-tab${ti === tab ? ' is-on' : ''}`}
              style={{ '--tier-color': tr.color }}
              aria-pressed={ti === tab}
              onClick={() => onTab(ti)}
            >
              <span className="sd-tab-name">{t(`games.sudoku.tiers.${tr.id}`)}</span>
              <span className="sd-tab-count">{done}/{LEVELS_PER_TIER}</span>
            </button>
          );
        })}
      </div>
      <div className="sd-tier" style={{ '--tier-color': tier.color }}>
        <h3 className="sd-tier-title">
          {t(`games.sudoku.tiers.${tier.id}`)}
          <span className="sd-tier-size">
            {tier.size}×{tier.size} {tier.pictures ? tier.pictures.map((set) => SYMBOLS[set][0].emoji).join('') : '123'}
          </span>
        </h3>
        <ul className="sd-grid">
          {levels.map((lv, k) => {
            const i = first + k;
            const done = !!progress[lv.id];
            const pics = picturesOf(i);
            const label = `${t('games.sudoku.level', { n: i + 1 })}${done ? `, ${t('games.sudoku.solved')}` : ''}`;
            return (
              <li key={lv.id}>
                <button
                  type="button"
                  className={`sd-cell-btn${done ? ' is-done' : ''}${i === next ? ' is-next' : ''}`}
                  onClick={() => onPick(i)}
                  aria-label={label}
                >
                  <span className="sd-cell-n" aria-hidden="true">{i + 1}</span>
                  <span className="sd-cell-mark" aria-hidden="true">{done ? '✔' : pics ? pics[0].emoji : '\u00a0'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

const Sudoku = () => {
  const { consent } = useConsent() || { consent: { preferences: false } };
  const canPersist = !!consent?.preferences;
  const [progress, setProgress] = useState(() => loadProgress(canPersist));
  const [index, setIndex] = useResumeState('sudoku', 'level', null);
  // Pestaña del menú: al entrar, la de la primera dificultad con niveles sin resolver; después, la que
  // elija el jugador o la del último nivel jugado.
  const firstOpenTier = (p) => {
    const i = LEVELS.findIndex((lv) => !p[lv.id]);
    return i < 0 ? TIERS.length - 1 : tierIndexOf(i);
  };
  const [tab, setTab] = useState(() => firstOpenTier(loadProgress(canPersist)));
  const tabChosen = useRef(false);
  const chooseTab = (ti) => { tabChosen.current = true; setTab(ti); };

  useEffect(() => {
    const p = loadProgress(canPersist);
    setProgress(p);
    if (!tabChosen.current) setTab(firstOpenTier(p));
  }, [canPersist]);

  // Rankings: levels solved (only counts with a signed-in player).
  useRankedScore('sudoku', LEVELS.filter((lv) => progress[lv.id]).length);

  const onSolved = useCallback((i) => {
    setProgress((prev) => {
      const { id } = LEVELS[i];
      if (prev[id]) return prev;
      const next = { ...prev, [id]: 1 };
      saveProgress(next, canPersist);
      return next;
    });
  }, [canPersist]);

  const pick = (i) => { setIndex(i); chooseTab(tierIndexOf(i)); };
  if (index == null) return <LevelSelect progress={progress} canPersist={canPersist} tab={tab} onTab={chooseTab} onPick={pick} />;
  return <Play key={index} index={index} onSolved={onSolved} onPick={pick} onLevels={() => setIndex(null)} />;
};

export default Sudoku;
