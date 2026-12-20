import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useCanPersist } from '../../hooks/useCanPersist';
import { STORAGE_KEYS } from '../../config/constants';
import { useRankedScore } from '../../hooks/usePlayer';
import { createBoard } from '../../games/trafficJam';
import { LEVELS, TIERS, LEVELS_PER_TIER, starsFor } from '../../games/trafficJam/levels';
import './TrafficJam.css';
import { useResumeState } from '../../lib/gameResume';

// Progreso: { [nº de nivel]: menos movimientos conseguidos }. Se guarda en localStorage solo con
// consentimiento de preferencias; si no, vive en memoria mientras la página siga abierta.
let memoryProgress = {};
const loadProgress = (canPersist) => {
  if (!canPersist) return memoryProgress;
  try {
    return { ...memoryProgress, ...(JSON.parse(localStorage.getItem(STORAGE_KEYS.TRAFFIC_JAM)) || {}) };
  } catch {
    return memoryProgress;
  }
};
const saveProgress = (progress, canPersist) => {
  memoryProgress = progress;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.TRAFFIC_JAM, JSON.stringify(progress)); } catch { /* no-op */ }
};

const Stars = ({ count, label }) => (
  <span className="tj-stars" role="img" aria-label={label}>
    {[1, 2, 3].map((n) => <span key={n} className={n <= count ? 'on' : ''} aria-hidden="true">★</span>)}
  </span>
);

const Play = ({ index, progress, onSolved, onPick, onLevels }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const level = LEVELS[index];
  const tier = TIERS[level.tier];
  const boxRef = useRef(null);
  const boardRef = useRef(null);
  const [state, setState] = useState({ moves: 0, canUndo: false });
  const [won, setWon] = useState(null); // { moves, stars, best }
  // Movimientos del nivel a medias: al volver se rehacen y se sigue donde se dejó.
  const [history, setHistory] = useResumeState('trafficJam', 'moves', [], index);
  const firstIndex = useRef(index); // lo guardado es del nivel con el que se abrió el juego
  const cbRef = useRef({});
  cbRef.current = { index, onSolved, speak, t, history };

  useEffect(() => {
    const board = createBoard({
      parent: boxRef.current,
      onChange: (s) => { setState(s); setHistory(s.history); },
      onWin: ({ moves }) => {
        const { index: i, onSolved: solved, speak: say, t: tr } = cbRef.current;
        const stars = starsFor(moves, LEVELS[i].min);
        setWon({ moves, stars });
        solved(i, moves);
        say(tr('games.trafficJam.wellDone'), { full: true });
      },
    });
    boardRef.current = board;
    return () => { boardRef.current = null; board.destroy(); };
  }, [setHistory]);

  useEffect(() => {
    setWon(null);
    boardRef.current?.load(level.board, index === firstIndex.current ? cbRef.current.history : []);
    const { speak: say, t: tr } = cbRef.current;
    if (index === 0) say(tr('games.trafficJam.goal'));
  }, [index, level.board]);

  const best = progress[index + 1];
  const isLast = index === LEVELS.length - 1;

  return (
    <div className="tj-play" style={{ '--tier-color': tier.color }}>
      <div className="tj-hud">
        <button type="button" className="tj-btn tj-btn--ghost" onClick={onLevels}>
          <span aria-hidden="true">▦</span> {t('games.trafficJam.levels')}
        </button>
        <span className="tj-level-name">
          {t('games.trafficJam.level', { n: index + 1 })}
          <span className="tj-tier-chip">{t(`games.trafficJam.tiers.${tier.id}`)}</span>
        </span>
      </div>

      <div className="tj-stats" aria-live="polite">
        <span className="tj-moves">{t('games.trafficJam.moves', { count: state.moves })}</span>
        <span className="tj-target">🏁 {t('games.trafficJam.target', { count: level.min })}</span>
        {best != null && <span className="tj-best">{t('games.trafficJam.best', { count: best })}</span>}
      </div>

      <div className="tj-board-wrap">
        <div
          className="tj-board"
          ref={boxRef}
          role="application"
          aria-label={t('games.trafficJam.boardLabel')}
        />
        {won && (
          <div className="tj-win" role="status">
            <p className="tj-win-title">🎉 {t('games.trafficJam.wellDone')}</p>
            <Stars count={won.stars} label={t('games.trafficJam.starsLabel', { count: won.stars })} />
            <p className="tj-win-text">
              {t('games.trafficJam.solvedIn', { count: won.moves })}
              {won.moves <= level.min && <><br />{t('games.trafficJam.perfect')}</>}
            </p>
            <div className="tj-win-actions">
              {!isLast && (
                <button type="button" className="tj-btn tj-btn--primary" onClick={() => onPick(index + 1)}>
                  {t('games.trafficJam.next')} ▶
                </button>
              )}
              <button type="button" className="tj-btn" onClick={() => { setWon(null); boardRef.current?.reset(); }}>
                ⟲ {t('games.trafficJam.again')}
              </button>
              <button type="button" className="tj-btn" onClick={onLevels}>
                ▦ {t('games.trafficJam.levels')}
              </button>
            </div>
            {isLast && <p className="tj-win-text">{t('games.trafficJam.allDone')}</p>}
          </div>
        )}
      </div>

      <p className="tj-help">{t('games.trafficJam.help')}</p>

      <div className="tj-controls">
        <button type="button" className="tj-btn" onClick={() => boardRef.current?.undo()} disabled={!state.canUndo}>
          <span aria-hidden="true">↶</span> {t('games.trafficJam.undo')}
        </button>
        <button type="button" className="tj-btn" onClick={() => { setWon(null); boardRef.current?.reset(); }}>
          <span aria-hidden="true">⟲</span> {t('games.trafficJam.reset')}
        </button>
      </div>
    </div>
  );
};

const LevelSelect = ({ progress, canPersist, onPick }) => {
  const { t } = useTranslation();
  const solvedCount = Object.keys(progress).length;
  const next = LEVELS.findIndex((_, i) => progress[i + 1] == null);
  return (
    <div className="tj-menu">
      <p className="tj-intro">
        <span aria-hidden="true">🚗💨</span> {t('games.trafficJam.goal')}
      </p>
      <p className="tj-progress">{t('games.trafficJam.progress', { done: solvedCount, total: LEVELS.length })}</p>
      {!canPersist && <p className="tj-note">{t('games.trafficJam.noSave')}</p>}
      {TIERS.map((tier, ti) => (
        <div key={tier.id} className="tj-tier" style={{ '--tier-color': tier.color }}>
          <h3 className="tj-tier-title">{t(`games.trafficJam.tiers.${tier.id}`)}</h3>
          <ul className="tj-grid">
            {LEVELS.slice(ti * LEVELS_PER_TIER, (ti + 1) * LEVELS_PER_TIER).map((lv, k) => {
              const i = ti * LEVELS_PER_TIER + k;
              const best = progress[i + 1];
              const stars = best != null ? starsFor(best, lv.min) : 0;
              const label = best != null
                ? `${t('games.trafficJam.level', { n: i + 1 })}, ${t('games.trafficJam.starsLabel', { count: stars })}`
                : t('games.trafficJam.level', { n: i + 1 });
              return (
                <li key={i}>
                  <button
                    type="button"
                    className={`tj-cell${best != null ? ' is-done' : ''}${i === next ? ' is-next' : ''}`}
                    onClick={() => onPick(i)}
                    aria-label={label}
                  >
                    <span className="tj-cell-n" aria-hidden="true">{i + 1}</span>
                    <span className="tj-cell-stars" aria-hidden="true">
                      {[1, 2, 3].map((n) => <span key={n} className={n <= stars ? 'on' : ''}>★</span>)}
                    </span>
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

const TrafficJam = () => {
  const canPersist = useCanPersist();
  const [progress, setProgress] = useState(() => loadProgress(canPersist));
  const [index, setIndex] = useResumeState('trafficJam', 'level', null);

  useEffect(() => { setProgress(loadProgress(canPersist)); }, [canPersist]);

  // Rankings: levels solved (only counts with a signed-in player).
  useRankedScore('trafficJam', LEVELS.filter((_, i) => progress[i + 1] != null).length);

  const onSolved = useCallback((i, moves) => {
    setProgress((prev) => {
      const best = prev[i + 1];
      if (best != null && best <= moves) return prev;
      const next = { ...prev, [i + 1]: moves };
      saveProgress(next, canPersist);
      return next;
    });
  }, [canPersist]);

  if (index == null) return <LevelSelect progress={progress} canPersist={canPersist} onPick={setIndex} />;
  return (
    <Play
      index={index}
      progress={progress}
      onSolved={onSolved}
      onPick={setIndex}
      onLevels={() => setIndex(null)}
    />
  );
};

export default TrafficJam;
