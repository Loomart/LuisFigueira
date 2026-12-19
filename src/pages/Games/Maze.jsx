import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useConsent } from '../../context/useConsent';
import { STORAGE_KEYS } from '../../config/constants';
import { useRankedScore } from '../../hooks/usePlayer';
import { useGameSettings } from '../../hooks/useGameSettings';
import { buildMaze, pathBetween, bestTour, cellAt, stepToward } from '../../games/maze/model';
import { SHAPE_SPECS, LEVELS_PER_SHAPE } from '../../games/maze/shapes';
import { LEVELS } from '../../games/maze/levels';
import { THEMES, STAR, themeById } from '../../games/maze/themes';
import './Maze.css';
import { useResumeState } from '../../lib/gameResume';

const U = 40; // unidades del SVG por casilla (el modelo mide en casillas)
const MAX_JUMP = 4; // casillas que puede avanzar el dedo de golpe (si va rápido); más lejos no salta
const HINT_STEPS = 8;
const HINT_MS = 2500;

// Progreso: { levels: { [id]: 1 }, theme }. En localStorage solo con consentimiento de preferencias;
// si no, en memoria mientras la página siga abierta.
let memoryProgress = { levels: {}, theme: THEMES[0].id };
const loadProgress = (canPersist) => {
  if (!canPersist) return memoryProgress;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.MAZE)) || {};
    return {
      levels: { ...memoryProgress.levels, ...(stored.levels || {}) },
      theme: themeById(stored.theme || memoryProgress.theme).id,
    };
  } catch {
    return memoryProgress;
  }
};
const saveProgress = (progress, canPersist) => {
  memoryProgress = progress;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.MAZE, JSON.stringify(progress)); } catch { /* no-op */ }
};

const shapeIndexOf = (index) => Math.floor(index / LEVELS_PER_SHAPE);
let lastSpoken = ''; // la consigna solo se repite cuando cambia (otra temática, o empiezan las estrellas)

const Play = ({ index, theme, hints, onSolved, onPick, onLevels }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const level = LEVELS[index];
  const spec = SHAPE_SPECS[shapeIndexOf(index)];
  const maze = useMemo(() => buildMaze(level), [level]);
  const total = maze.items.length;
  const fresh = useMemo(() => ({ cur: maze.start, got: [], won: false, bump: 0 }), [maze]);
  const [state, setState] = useResumeState('maze', 'state', () => fresh, index);
  const [hint, setHint] = useState(null);
  const svgRef = useRef(null);
  const dragging = useRef(false);
  const hintTimer = useRef(null);
  const left = total - state.got.length;
  const isLast = (index + 1) % LEVELS_PER_SHAPE === 0;

  useEffect(() => {
    const line = t(`games.maze.themes.${theme.id}.${total ? 'goalStars' : 'goal'}`);
    if (line !== lastSpoken) { lastSpoken = line; speak(line); }
    // Solo al empezar el nivel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => clearTimeout(hintTimer.current), []);

  // Al llegar: si es la meta y ya tiene todas las estrellas, gana; si le faltan, se le avisa.
  const prevCur = useRef(state.cur);
  useEffect(() => {
    if (state.cur === prevCur.current) return;
    prevCur.current = state.cur;
    if (state.won) {
      onSolved(index);
      speak(t(`games.maze.themes.${theme.id}.win`), { full: true });
    } else if (state.cur === maze.goal) {
      speak(t('games.maze.needStars'));
    }
  }, [state, maze.goal, index, onSolved, speak, t, theme.id]);

  const moveTo = useCallback((target) => {
    setState((s) => {
      if (s.won || target < 0 || target === s.cur) return s;
      const path = pathBetween(maze.links, s.cur, target);
      if (!path || path.length - 1 > MAX_JUMP) return s;
      const got = s.got.slice();
      path.forEach((c) => { if (maze.items.includes(c) && !got.includes(c)) got.push(c); });
      const won = target === maze.goal && got.length === maze.items.length;
      return { ...s, cur: target, got, won };
    });
    setHint(null);
  }, [maze, setState]);

  const pointCell = (e) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!ctm) return -1;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return cellAt(maze, p.x / U, p.y / U);
  };
  const onPointerDown = (e) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    moveTo(pointCell(e));
  };
  const onPointerMove = (e) => { if (dragging.current) moveTo(pointCell(e)); };
  const onPointerUp = () => { dragging.current = false; };

  const onKeyDown = (e) => {
    const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = stepToward(maze, state.cur, dir[0], dir[1]);
    if (next >= 0) moveTo(next);
    else setState((s) => ({ ...s, bump: s.bump + 1 })); // pared: el personaje tiembla
  };

  const restart = () => { setState(fresh); setHint(null); prevCur.current = maze.start; };

  // Pista: los próximos pasos hacia la siguiente estrella (en el mejor orden) o hacia la meta.
  const showHint = () => {
    const rest = maze.items.filter((c) => !state.got.includes(c));
    const { order } = bestTour(maze.links, state.cur, maze.goal, rest);
    const next = order.length ? order[0] : maze.goal;
    const path = pathBetween(maze.links, state.cur, next) || [];
    setHint(path.slice(0, HINT_STEPS + 1));
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(null), HINT_MS);
  };

  const trail = useMemo(() => pathBetween(maze.links, maze.start, state.cur) || [], [maze, state.cur]);
  const pts = (cells) => cells.map((c) => `${maze.cells[c].x},${maze.cells[c].y}`).join(' ');
  const W = maze.width * U;
  const H = maze.height * U;
  const hero = maze.cells[state.cur];
  const goal = maze.cells[maze.goal];
  const round = level.shape === 'round';

  return (
    <div className="mz-play" style={{ '--shape-color': spec.color }}>
      <div className="mz-hud">
        <button type="button" className="mz-btn mz-btn--ghost" onClick={onLevels}>
          <span aria-hidden="true">▦</span> {t('games.maze.levels')}
        </button>
        <span className="mz-level-name">
          {t('games.maze.level', { n: (index % LEVELS_PER_SHAPE) + 1 })}
          <span className="mz-chip">{t(`games.maze.shapes.${spec.id}`)}</span>
        </span>
      </div>

      <p className="mz-goal">
        <span aria-hidden="true">{theme.hero} → {total ? `${STAR} → ` : ''}{theme.goal}</span>{' '}
        {t(`games.maze.themes.${theme.id}.${total ? 'goalStars' : 'goal'}`)}
      </p>
      {total > 0 && (
        <p className="mz-stars" aria-live="polite">
          <span aria-hidden="true">
            {maze.items.map((c) => <span key={c} className={state.got.includes(c) ? 'on' : ''}>{STAR}</span>)}
          </span>{' '}
          {left ? t('games.maze.starsLeft', { count: left }) : t('games.maze.starsDone')}
        </p>
      )}

      <div className="mz-board-wrap">
        <svg
          ref={svgRef}
          className="mz-board"
          viewBox={`0 0 ${W} ${H}`}
          style={{ '--floor': theme.floor, '--wall': theme.wall, '--trail': theme.trail }}
          tabIndex={0}
          role="application"
          aria-label={t('games.maze.boardLabel')}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {round
            ? <circle className="mz-floor" cx={W / 2} cy={H / 2} r={W / 2 - 0.1 * U} />
            : <rect className="mz-floor" x={0.1 * U} y={0.1 * U} width={W - 0.2 * U} height={H - 0.2 * U} rx={0.25 * U} />}
          <g transform={`scale(${U})`}>
            {hint && <polyline className="mz-hint" points={pts(hint)} />}
            {trail.length > 1 && <polyline className="mz-trail" points={pts(trail)} />}
            <path className="mz-walls" d={maze.walls} />
          </g>
          <text
            className={`mz-emoji mz-goal-icon${left ? ' is-locked' : ''}`}
            x={goal.x * U}
            y={goal.y * U}
            fontSize={(round ? 1.05 : 0.72) * U}
          >{theme.goal}</text>
          {maze.items.filter((c) => !state.got.includes(c)).map((c) => (
            <text key={c} className="mz-emoji mz-star" x={maze.cells[c].x * U} y={maze.cells[c].y * U} fontSize={0.6 * U}>{STAR}</text>
          ))}
          <g className="mz-hero" style={{ transform: `translate(${hero.x * U}px, ${hero.y * U}px)` }}>
            <text
              key={state.bump}
              className={`mz-emoji${state.bump ? ' is-bump' : ''}${state.won ? ' is-happy' : ''}`}
              x={0}
              y={0}
              fontSize={0.74 * U}
            >{theme.hero}</text>
          </g>
        </svg>
        {state.won && (
          <div className="mz-win" role="status">
            <p className="mz-win-title"><span aria-hidden="true">🎉 {theme.hero}{theme.goal}</span> {t(`games.maze.themes.${theme.id}.win`)}</p>
            <div className="mz-win-actions">
              {!isLast && (
                <button type="button" className="mz-btn mz-btn--primary" onClick={() => onPick(index + 1)}>
                  {t('games.maze.next')} ▶
                </button>
              )}
              <button type="button" className="mz-btn" onClick={restart}>⟲ {t('games.maze.again')}</button>
              <button type="button" className="mz-btn" onClick={onLevels}>▦ {t('games.maze.levels')}</button>
            </div>
            {isLast && <p className="mz-win-text">{t('games.maze.allDone')}</p>}
          </div>
        )}
      </div>

      <div className="mz-controls">
        {/* La pista solo sale si el panel la enciende (apagada por defecto). */}
        {hints && (
          <button type="button" className="mz-btn" onClick={showHint} disabled={state.won}>
            <span aria-hidden="true">💡</span> {t('games.maze.hint')}
          </button>
        )}
        <button type="button" className="mz-btn" onClick={restart}>
          <span aria-hidden="true">⟲</span> {t('games.maze.reset')}
        </button>
      </div>
      <p className="mz-help">{t('games.maze.help')}</p>
    </div>
  );
};

const LevelSelect = ({ progress, canPersist, tab, onTab, onPick, onTheme }) => {
  const { t } = useTranslation();
  const solved = (lv) => !!progress.levels[lv.id];
  const done = LEVELS.filter(solved).length;
  const spec = SHAPE_SPECS[tab];
  const first = tab * LEVELS_PER_SHAPE;
  const levels = LEVELS.slice(first, first + LEVELS_PER_SHAPE);
  const next = first + levels.findIndex((lv) => !solved(lv));
  return (
    <div className="mz-menu">
      <p className="mz-intro"><span aria-hidden="true">🧭</span> {t('games.maze.intro')}</p>
      <p className="mz-progress">{t('games.maze.progress', { done, total: LEVELS.length })}</p>
      {!canPersist && <p className="mz-note">{t('games.maze.noSave')}</p>}

      <h3 className="mz-subtitle">{t('games.maze.themePick')}</h3>
      <div className="mz-themes" role="group" aria-label={t('games.maze.themePick')}>
        {THEMES.map((th) => (
          <button
            key={th.id}
            type="button"
            className={`mz-theme${th.id === progress.theme ? ' is-on' : ''}`}
            style={{ '--floor': th.floor, '--wall': th.wall }}
            aria-pressed={th.id === progress.theme}
            aria-label={t(`games.maze.themes.${th.id}.name`)}
            onClick={() => onTheme(th.id)}
          >
            <span aria-hidden="true">{th.hero}</span>
            <span className="mz-theme-goal" aria-hidden="true">{th.goal}</span>
          </button>
        ))}
      </div>

      <h3 className="mz-subtitle">{t('games.maze.shapePick')}</h3>
      <div className="mz-tabs" role="group" aria-label={t('games.maze.shapePick')}>
        {SHAPE_SPECS.map((sp, si) => {
          const n = LEVELS.slice(si * LEVELS_PER_SHAPE, (si + 1) * LEVELS_PER_SHAPE).filter(solved).length;
          return (
            <button
              key={sp.id}
              type="button"
              className={`mz-tab${si === tab ? ' is-on' : ''}`}
              style={{ '--shape-color': sp.color }}
              aria-pressed={si === tab}
              onClick={() => onTab(si)}
            >
              <ShapeIcon shape={sp.id} />
              <span className="mz-tab-name">{t(`games.maze.shapes.${sp.id}`)}</span>
              <span className="mz-tab-count">{n}/{LEVELS_PER_SHAPE}</span>
            </button>
          );
        })}
      </div>

      <ul className="mz-grid" style={{ '--shape-color': spec.color }}>
        {levels.map((lv, k) => {
          const i = first + k;
          const ok = solved(lv);
          const label = `${t('games.maze.level', { n: k + 1 })}${ok ? `, ${t('games.maze.solved')}` : ''}${lv.items ? `, ${t('games.maze.withStars', { count: lv.items })}` : ''}`;
          return (
            <li key={lv.id}>
              <button
                type="button"
                className={`mz-cell${ok ? ' is-done' : ''}${i === next ? ' is-next' : ''}`}
                onClick={() => onPick(i)}
                aria-label={label}
              >
                <span className="mz-cell-n" aria-hidden="true">{k + 1}</span>
                <span className="mz-cell-mark" aria-hidden="true">{ok ? '✔' : lv.items ? STAR.repeat(lv.items) : '\u00a0'}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

// Dibujito de cada forma para las pestañas.
const ShapeIcon = ({ shape }) => (
  <svg className="mz-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
    {shape === 'square' && <path d="M3 3h18v18H3zM3 9h6M15 3v12M9 15h6v6M21 9h-6" />}
    {shape === 'hex' && <path d="M12 2l8.7 5v10L12 22l-8.7-5V7zM12 7l4.3 2.5M7.7 14.5L12 17" />}
    {shape === 'round' && <path d="M12 2a10 10 0 1 0 0.01 0M12 7a5 5 0 1 0 5 5M12 2v5M17 12h5" />}
  </svg>
);

const Maze = () => {
  const { consent } = useConsent() || { consent: { preferences: false } };
  const canPersist = !!consent?.preferences;
  const { settings } = useGameSettings('maze');
  const [progress, setProgress] = useState(() => loadProgress(canPersist));
  const [index, setIndex] = useResumeState('maze', 'level', null);
  // Pestaña: al entrar, la primera forma con niveles sin superar; después, la elegida o la del último nivel.
  const firstOpen = (p) => {
    const i = LEVELS.findIndex((lv) => !p.levels[lv.id]);
    return i < 0 ? 0 : shapeIndexOf(i);
  };
  const [tab, setTab] = useState(() => firstOpen(loadProgress(canPersist)));
  const tabChosen = useRef(false);
  const chooseTab = (si) => { tabChosen.current = true; setTab(si); };

  useEffect(() => {
    const p = loadProgress(canPersist);
    setProgress(p);
    if (!tabChosen.current) setTab(firstOpen(p));
  }, [canPersist]);

  // Rankings: laberintos superados (solo cuenta con un jugador con sesión).
  useRankedScore('maze', LEVELS.filter((lv) => progress.levels[lv.id]).length);

  const update = useCallback((fn) => {
    setProgress((prev) => {
      const next = fn(prev);
      if (next !== prev) saveProgress(next, canPersist);
      return next;
    });
  }, [canPersist]);

  const onSolved = useCallback((i) => update((prev) => (
    prev.levels[LEVELS[i].id] ? prev : { ...prev, levels: { ...prev.levels, [LEVELS[i].id]: 1 } }
  )), [update]);
  const onTheme = (id) => update((prev) => (prev.theme === id ? prev : { ...prev, theme: id }));

  const pick = (i) => { setIndex(i); chooseTab(shapeIndexOf(i)); };
  if (index == null) {
    return <LevelSelect progress={progress} canPersist={canPersist} tab={tab} onTab={chooseTab} onPick={pick} onTheme={onTheme} />;
  }
  return (
    <Play
      key={index}
      index={index}
      theme={themeById(progress.theme)}
      hints={settings.hints > 0}
      onSolved={onSolved}
      onPick={pick}
      onLevels={() => setIndex(null)}
    />
  );
};

export default Maze;
