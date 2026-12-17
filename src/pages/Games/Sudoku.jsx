import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useConsent } from '../../context/useConsent';
import { STORAGE_KEYS } from '../../config/constants';
import { geometry, parseLevel, conflicts } from '../../games/sudoku/model';
import { LEVELS, TIERS, LEVELS_PER_TIER } from '../../games/sudoku/levels';
import './Sudoku.css';

// Símbolos de los tableros pequeños (dibujos en vez de números). Nombres en games.sudoku.symbols.<id>.
const SYMBOLS = {
  fruit: [
    { id: 'apple', emoji: '🍎' },
    { id: 'banana', emoji: '🍌' },
    { id: 'grapes', emoji: '🍇' },
    { id: 'kiwi', emoji: '🥝' },
  ],
  animals: [
    { id: 'dog', emoji: '🐶' },
    { id: 'cat', emoji: '🐱' },
    { id: 'frog', emoji: '🐸' },
    { id: 'pig', emoji: '🐷' },
    { id: 'rabbit', emoji: '🐰' },
    { id: 'monkey', emoji: '🐵' },
  ],
};

// Progreso: { [nº de nivel]: 1 } (niveles resueltos). Se guarda en localStorage solo con consentimiento
// de preferencias; si no, vive en memoria mientras la página siga abierta.
let memoryProgress = {};
const loadProgress = (canPersist) => {
  if (!canPersist) return memoryProgress;
  try {
    return { ...memoryProgress, ...(JSON.parse(localStorage.getItem(STORAGE_KEYS.SUDOKU)) || {}) };
  } catch {
    return memoryProgress;
  }
};
const saveProgress = (progress, canPersist) => {
  memoryProgress = progress;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.SUDOKU, JSON.stringify(progress)); } catch { /* no-op */ }
};

const tierOf = (index) => TIERS[Math.floor(index / LEVELS_PER_TIER)];

const Play = ({ index, onSolved, onPick, onLevels }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const tier = tierOf(index);
  const { size, puzzle, solution } = useMemo(() => parseLevel(LEVELS[index]), [index]);
  const geo = geometry(size);
  const start = useMemo(() => ({ values: puzzle.slice(), notes: puzzle.map(() => 0) }), [puzzle]);
  const [game, setGame] = useState(start);
  const [history, setHistory] = useState([]);
  const [sel, setSel] = useState(() => Math.max(0, puzzle.findIndex((v) => !v)));
  const [notesMode, setNotesMode] = useState(false);
  const [won, setWon] = useState(false);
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

  const symbol = (v) => (tier.pictures ? SYMBOLS[tier.pictures][v - 1].emoji : String(v));
  const symbolName = (v) => (tier.pictures ? t(`games.sudoku.symbols.${SYMBOLS[tier.pictures][v - 1].id}`) : String(v));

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
              className={`sd-key${done ? ' is-done' : ''}${tier.pictures ? ' is-picture' : ''}`}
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

      <p className="sd-help">{t(tier.pictures ? 'games.sudoku.helpPictures' : 'games.sudoku.help', { n: size })}</p>
    </div>
  );
};

const LevelSelect = ({ progress, canPersist, onPick }) => {
  const { t } = useTranslation();
  const solvedCount = Object.keys(progress).length;
  const next = LEVELS.findIndex((_, i) => !progress[i + 1]);
  return (
    <div className="sd-menu">
      <p className="sd-intro"><span aria-hidden="true">🧩</span> {t('games.sudoku.goal')}</p>
      <p className="sd-progress">{t('games.sudoku.progress', { done: solvedCount, total: LEVELS.length })}</p>
      {!canPersist && <p className="sd-note">{t('games.sudoku.noSave')}</p>}
      {TIERS.map((tier, ti) => (
        <div key={tier.id} className="sd-tier" style={{ '--tier-color': tier.color }}>
          <h3 className="sd-tier-title">
            {t(`games.sudoku.tiers.${tier.id}`)}
            <span className="sd-tier-size">
              {tier.size}×{tier.size} {tier.pictures ? SYMBOLS[tier.pictures].slice(0, 3).map((s) => s.emoji).join('') : '123'}
            </span>
          </h3>
          <ul className="sd-grid">
            {LEVELS.slice(ti * LEVELS_PER_TIER, (ti + 1) * LEVELS_PER_TIER).map((lv, k) => {
              const i = ti * LEVELS_PER_TIER + k;
              const done = !!progress[i + 1];
              const label = `${t('games.sudoku.level', { n: i + 1 })}${done ? `, ${t('games.sudoku.solved')}` : ''}`;
              return (
                <li key={i}>
                  <button
                    type="button"
                    className={`sd-cell-btn${done ? ' is-done' : ''}${i === next ? ' is-next' : ''}`}
                    onClick={() => onPick(i)}
                    aria-label={label}
                  >
                    <span className="sd-cell-n" aria-hidden="true">{i + 1}</span>
                    <span className="sd-cell-mark" aria-hidden="true">{done ? '✔' : '\u00a0'}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
};

const Sudoku = () => {
  const { consent } = useConsent() || { consent: { preferences: false } };
  const canPersist = !!consent?.preferences;
  const [progress, setProgress] = useState(() => loadProgress(canPersist));
  const [index, setIndex] = useState(null);

  useEffect(() => { setProgress(loadProgress(canPersist)); }, [canPersist]);

  const onSolved = useCallback((i) => {
    setProgress((prev) => {
      if (prev[i + 1]) return prev;
      const next = { ...prev, [i + 1]: 1 };
      saveProgress(next, canPersist);
      return next;
    });
  }, [canPersist]);

  if (index == null) return <LevelSelect progress={progress} canPersist={canPersist} onPick={setIndex} />;
  return <Play key={index} index={index} onSolved={onSolved} onPick={setIndex} onLevels={() => setIndex(null)} />;
};

export default Sudoku;
