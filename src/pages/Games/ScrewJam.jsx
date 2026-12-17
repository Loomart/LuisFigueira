import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useConsent } from '../../context/useConsent';
import { STORAGE_KEYS } from '../../config/constants';
import { createBoard, WIDTH, HEIGHT } from '../../games/screwJam';
import { LEVELS, TIERS, LEVELS_PER_TIER } from '../../games/screwJam/levels';
import './ScrewJam.css';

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
  const tier = TIERS[Math.floor(index / LEVELS_PER_TIER)];
  const boxRef = useRef(null);
  const boardRef = useRef(null);
  const [state, setState] = useState({ left: 0, total: 0, canUndo: false, stuck: false });
  const [won, setWon] = useState(false);
  const [notice, setNotice] = useState(false);
  const noticeTimer = useRef(0);
  const cbRef = useRef({});
  cbRef.current = { index, onSolved, speak, t };

  useEffect(() => {
    const board = createBoard({
      parent: boxRef.current,
      onChange: (s) => setState(s),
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
  }, []);

  useEffect(() => {
    setWon(false);
    setNotice(false);
    boardRef.current?.load(level);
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

const LevelSelect = ({ progress, canPersist, onPick }) => {
  const { t } = useTranslation();
  const solvedCount = Object.keys(progress).length;
  const next = LEVELS.findIndex((_, i) => !progress[i + 1]);
  return (
    <div className="sj-menu">
      <p className="sj-intro"><span aria-hidden="true">🔩🧰</span> {t('games.screwJam.goal')}</p>
      <p className="sj-progress">{t('games.screwJam.progress', { done: solvedCount, total: LEVELS.length })}</p>
      {!canPersist && <p className="sj-note">{t('games.screwJam.noSave')}</p>}
      {TIERS.map((tier, ti) => (
        <div key={tier.id} className="sj-tier" style={{ '--tier-color': tier.color }}>
          <h3 className="sj-tier-title">{t(`games.screwJam.tiers.${tier.id}`)}</h3>
          <ul className="sj-grid">
            {LEVELS.slice(ti * LEVELS_PER_TIER, (ti + 1) * LEVELS_PER_TIER).map((lv, k) => {
              const i = ti * LEVELS_PER_TIER + k;
              const done = !!progress[i + 1];
              const label = `${t('games.screwJam.level', { n: i + 1 })}${done ? `, ${t('games.screwJam.solved')}` : ''}`;
              return (
                <li key={i}>
                  <button
                    type="button"
                    className={`sj-cell${done ? ' is-done' : ''}${i === next ? ' is-next' : ''}`}
                    onClick={() => onPick(i)}
                    aria-label={label}
                  >
                    <span className="sj-cell-n" aria-hidden="true">{i + 1}</span>
                    <span className="sj-cell-mark" aria-hidden="true">{done ? '✔' : '\u00a0'}</span>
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

const ScrewJam = () => {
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
  return <Play index={index} onSolved={onSolved} onPick={setIndex} onLevels={() => setIndex(null)} />;
};

export default ScrewJam;
