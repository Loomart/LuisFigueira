import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useCanPersist } from '../../hooks/useCanPersist';
import { STORAGE_KEYS } from '../../config/constants';
import { useRankedScore } from '../../hooks/usePlayer';
import { createBoard, WIDTH, HEIGHT } from '../../games/screwJam';
import { LEVELS, TIERS, tierOf } from '../../games/screwJam/levels';

// Desde «Experto», cuando ya no se puede perder, sale el botón «Terminar solo».
const AUTO_FINISH_FROM = TIERS.find((tr) => tr.id === 'expert').start;
import './ScrewJam.css';
import { useResumeState } from '../../lib/gameResume';

// Progreso: { [nº de nivel]: 1 } (niveles resueltos). Se guarda en localStorage solo con consentimiento
// de preferencias; si no, vive en memoria mientras la página siga abierta.
let memoryProgress = {};
const loadProgress = (canPersist) => {
  if (!canPersist) return memoryProgress;
  try {
    return { ...memoryProgress, ...(JSON.parse(localStorage.getItem(STORAGE_KEYS.SCREW_JAM)) || {}) };
  } catch {
    return memoryProgress;
  }
};
const saveProgress = (progress, canPersist) => {
  memoryProgress = progress;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.SCREW_JAM, JSON.stringify(progress)); } catch { /* no-op */ }
};

const Play = ({ index, onSolved, onPick, onLevels }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const level = LEVELS[index];
  const tier = tierOf(index);
  const boxRef = useRef(null);
  const boardRef = useRef(null);
  const [state, setState] = useState({ left: 0, total: 0, canUndo: false, stuck: false, canFinish: false, finishing: false });
  const [won, setWon] = useState(false);
  const [notice, setNotice] = useState(false);
  const noticeTimer = useRef(0);
  // Tornillos ya sacados del nivel a medias: al volver se rehacen y se sigue donde se dejó.
  const [moves, setMoves] = useResumeState('screwJam', 'moves', [], index);
  const firstIndex = useRef(index); // lo guardado es del nivel con el que se abrió el juego
  const cbRef = useRef({});
  cbRef.current = { index, onSolved, speak, t, moves };

  useEffect(() => {
    const board = createBoard({
      parent: boxRef.current,
      onChange: (s) => { setState(s); setMoves(s.moves); },
      onWin: () => {
        const { index: i, onSolved: solved, speak: say, t: tr } = cbRef.current;
        setWon(true);
        solved(i);
        say(tr('games.screwJam.wellDone'), { full: true });
      },
      onNotice: () => {
        setNotice(true);
        clearTimeout(noticeTimer.current);
        noticeTimer.current = setTimeout(() => setNotice(false), 4000);
      },
    });
    boardRef.current = board;
    return () => { clearTimeout(noticeTimer.current); boardRef.current = null; board.destroy(); };
  }, [setMoves]);

  useEffect(() => {
    setWon(false);
    setNotice(false);
    boardRef.current?.load(level, {
      autoFinish: index >= AUTO_FINISH_FROM,
      moves: index === firstIndex.current ? cbRef.current.moves : [],
    });
    const { speak: say, t: tr } = cbRef.current;
    if (index === 0) say(tr('games.screwJam.goal'));
  }, [index, level]);

  const restart = () => { setWon(false); setNotice(false); boardRef.current?.reset(); };
  const isLast = index === LEVELS.length - 1;

  return (
    <div className="sj-play" style={{ '--tier-color': tier.color }}>
      <div className="sj-hud">
        <button type="button" className="sj-btn sj-btn--ghost" onClick={onLevels}>
          <span aria-hidden="true">▦</span> {t('games.screwJam.levels')}
        </button>
        <span className="sj-level-name">
          {t('games.screwJam.level', { n: index + 1 })}
          <span className="sj-tier-chip">{t(`games.screwJam.tiers.${tier.id}`)}</span>
        </span>
      </div>

      <div className="sj-stats" aria-live="polite">
        <span>🔩 {t('games.screwJam.left', { count: state.left })}</span>
        {!won && (state.canFinish || state.finishing) && (
          <button
            type="button"
            className="sj-btn sj-btn--primary sj-finish"
            onClick={() => boardRef.current?.finish()}
            disabled={state.finishing}
            title={t('games.screwJam.finishHint')}
          >
            <span aria-hidden="true">🪄</span> {t(state.finishing ? 'games.screwJam.finishing' : 'games.screwJam.finish')}
          </button>
        )}
      </div>

      <div className="sj-board-wrap" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
        <div className="sj-board" ref={boxRef} role="application" aria-label={t('games.screwJam.boardLabel')} />
        {won && (
          <div className="sj-win" role="status">
            <p className="sj-win-title">🎉 {t('games.screwJam.wellDone')}</p>
            <div className="sj-win-actions">
              {!isLast && (
                <button type="button" className="sj-btn sj-btn--primary" onClick={() => onPick(index + 1)}>
                  {t('games.screwJam.next')} ▶
                </button>
              )}
              <button type="button" className="sj-btn" onClick={restart}>⟲ {t('games.screwJam.again')}</button>
              <button type="button" className="sj-btn" onClick={onLevels}>▦ {t('games.screwJam.levels')}</button>
            </div>
            {isLast && <p className="sj-win-text">{t('games.screwJam.allDone')}</p>}
          </div>
        )}
        {!won && state.stuck && (
          <div className="sj-win sj-stuck" role="alert">
            <p className="sj-win-title">🧰 {t('games.screwJam.stuckTitle')}</p>
            <p className="sj-win-text">{t('games.screwJam.stuckText')}</p>
            <div className="sj-win-actions">
              <button type="button" className="sj-btn sj-btn--primary" onClick={() => boardRef.current?.undo()} disabled={!state.canUndo}>
                ↶ {t('games.screwJam.undo')}
              </button>
              <button type="button" className="sj-btn" onClick={restart}>⟲ {t('games.screwJam.reset')}</button>
            </div>
          </div>
        )}
      </div>

      <p className="sj-notice" role="status" aria-live="polite">{notice ? t('games.screwJam.noBox') : '\u00a0'}</p>
      <p className="sj-help">{t('games.screwJam.help')}</p>

      <div className="sj-controls">
        <button type="button" className="sj-btn" onClick={() => boardRef.current?.undo()} disabled={!state.canUndo}>
          <span aria-hidden="true">↶</span> {t('games.screwJam.undo')}
        </button>
        <button type="button" className="sj-btn" onClick={restart}>
          <span aria-hidden="true">⟲</span> {t('games.screwJam.reset')}
        </button>
      </div>
    </div>
  );
};

// Menú de niveles: una sección plegable por dificultad (124 niveles no caben de golpe en un móvil).
// Se abre la que tiene el nivel que se acaba de jugar o, si no, la del siguiente sin resolver.
const LevelSelect = ({ progress, canPersist, onPick, focusIndex }) => {
  const { t } = useTranslation();
  const solvedCount = Object.keys(progress).length;
  const next = LEVELS.findIndex((_, i) => !progress[i + 1]);
  const [open, setOpen] = useState(() => tierOf(focusIndex ?? Math.max(next, 0)).id);
  const openRef = useRef(null);

  useEffect(() => {
    // Lleva a la vista el nivel que toca (sin animación: puede marear).
    openRef.current?.querySelector('.is-current, .is-next')?.scrollIntoView?.({ block: 'nearest' });
  }, [open]);

  return (
    <div className="sj-menu">
      <p className="sj-intro"><span aria-hidden="true">🔩🧰</span> {t('games.screwJam.goal')}</p>
      <p className="sj-progress">{t('games.screwJam.progress', { done: solvedCount, total: LEVELS.length })}</p>
      {!canPersist && <p className="sj-note">{t('games.screwJam.noSave')}</p>}
      {TIERS.map((tier) => {
        const isOpen = open === tier.id;
        const levels = LEVELS.slice(tier.start, tier.start + tier.count);
        const done = levels.filter((_, k) => progress[tier.start + k + 1]).length;
        const panelId = `sj-tier-${tier.id}`;
        return (
          <div key={tier.id} className={`sj-tier${isOpen ? ' is-open' : ''}`} style={{ '--tier-color': tier.color }} ref={isOpen ? openRef : null}>
            <h3 className="sj-tier-title">
              <button
                type="button"
                className="sj-tier-toggle"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : tier.id)}
              >
                <span>{t(`games.screwJam.tiers.${tier.id}`)}</span>
                <span className="sj-tier-meta">
                  <span aria-hidden="true">{done === tier.count ? '★ ' : ''}{done}/{tier.count}</span>
                  <span className="sj-sr">{t('games.screwJam.tierProgress', { done, total: tier.count })}</span>
                  <span className="sj-tier-chevron" aria-hidden="true">▾</span>
                </span>
              </button>
            </h3>
            {isOpen && (
              <ul className="sj-grid" id={panelId}>
                {levels.map((lv, k) => {
                  const i = tier.start + k;
                  const solved = !!progress[i + 1];
                  const label = `${t('games.screwJam.level', { n: i + 1 })}${solved ? `, ${t('games.screwJam.solved')}` : ''}`;
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        className={`sj-cell${solved ? ' is-done' : ''}${i === next ? ' is-next' : ''}${i === focusIndex ? ' is-current' : ''}`}
                        onClick={() => onPick(i)}
                        aria-label={label}
                      >
                        <span className="sj-cell-n" aria-hidden="true">{i + 1}</span>
                        <span className="sj-cell-mark" aria-hidden="true">{solved ? '✔' : '\u00a0'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
};

const ScrewJam = () => {
  const canPersist = useCanPersist();
  const [progress, setProgress] = useState(() => loadProgress(canPersist));
  const [index, setIndex] = useResumeState('screwJam', 'level', null);
  const [lastIndex, setLastIndex] = useState(null);
  const pick = useCallback((i) => { setIndex(i); setLastIndex(i); }, [setIndex]);

  useEffect(() => { setProgress(loadProgress(canPersist)); }, [canPersist]);

  // Rankings: levels solved (only counts with a signed-in player).
  useRankedScore('screwJam', LEVELS.filter((_, i) => progress[i + 1]).length);

  const onSolved = useCallback((i) => {
    setProgress((prev) => {
      if (prev[i + 1]) return prev;
      const next = { ...prev, [i + 1]: 1 };
      saveProgress(next, canPersist);
      return next;
    });
  }, [canPersist]);

  if (index == null) return <LevelSelect progress={progress} canPersist={canPersist} onPick={pick} focusIndex={lastIndex} />;
  return <Play index={index} onSolved={onSolved} onPick={pick} onLevels={() => setIndex(null)} />;
};

export default ScrewJam;
