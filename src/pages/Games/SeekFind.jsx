import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useCanPersist } from '../../hooks/useCanPersist';
import GameSettingsGate from '../../components/GameSettingsGate';
import { STORAGE_KEYS } from '../../config/constants';
import { useResumeState } from '../../lib/gameResume';
import { LEVELS, PAGES, PAGE_COLORS, levelOf, pageOf, thingOf, makeBoard, hitTest } from '../../games/seekFind/engine';
import './SeekFind.css';

// «Busca y encuentra»: una lámina llena de dibujos en blanco y negro, un poco torcidos, y una lista
// al lado con los que hay que encontrar. Al tocar uno de la lista, se pinta de colores y se rodea.
// Láminas de temas (granja, zoo, mar…) y de colores (busca todo lo que es rojo: el tablero sigue en
// gris, así que hay que saber de qué color es cada cosa). Tres niveles: 20, 35 y 54 dibujos.
// Reglas en src/games/seekFind/engine.js; ver src/games/seekFind/GAME.md.

const CELL = 60; // unidades del viewBox por casilla
const keyOf = (level, page) => `${level}:${page}`;

// Progreso: { 'nivel:lámina': 1 } (láminas completas). En localStorage con consentimiento de
// preferencias o cuenta sincronizada; si no, en memoria mientras la página siga abierta.
let memoryProgress = {};
const loadProgress = (canPersist) => {
  if (!canPersist) return memoryProgress;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.SEEK_FIND)) || {};
    const known = {};
    LEVELS.forEach((lv) => PAGES.forEach((p) => {
      const k = keyOf(lv.id, p.id);
      if (stored[k]) known[k] = 1;
    }));
    return { ...memoryProgress, ...known };
  } catch {
    return memoryProgress;
  }
};
const saveProgress = (progress, canPersist) => {
  memoryProgress = progress;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.SEEK_FIND, JSON.stringify(progress)); } catch { /* no-op */ }
};

// En una pantalla vertical (móvil de pie) la lámina se gira: filas por columnas.
const portraitQuery = '(max-width: 700px) and (orientation: portrait)';
const usePortrait = () => {
  const [portrait, setPortrait] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(portraitQuery).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(portraitQuery);
    if (!mq) return undefined;
    const on = () => setPortrait(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return !!portrait;
};

const Board = ({ board, found, done, hint, misses, gray, portrait, label, onTap }) => {
  const svgRef = useRef(null);
  const W = (portrait ? board.rows : board.cols) * CELL;
  const H = (portrait ? board.cols : board.rows) * CELL;
  // Posición en el dibujo (girado o no) de una casilla (x, y) del tablero.
  const at = (x, y) => (portrait ? [y * CELL, x * CELL] : [x * CELL, y * CELL]);

  const handlePointer = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W / CELL;
    const py = ((e.clientY - rect.top) / rect.height) * H / CELL;
    const [x, y] = portrait ? [py, px] : [px, py];
    onTap(x, y, e.clientX, e.clientY);
  };

  const drawItem = (it, cls) => {
    const [cx, cy] = at(it.x, it.y);
    // El giro va en el grupo: así la animación del acierto (CSS) no se lo pisa.
    return (
      <g key={it.id} transform={`translate(${cx} ${cy}) rotate(${it.rot})`}>
        <text className={cls} fontSize={it.size * CELL} textAnchor="middle" dominantBaseline="central">
          {thingOf(it.id).emoji}
        </text>
      </g>
    );
  };

  const isFound = (id) => found.includes(id);
  const greyItems = board.items.filter((it) => !done && !isFound(it.id));
  const colourItems = board.items.filter((it) => done || isFound(it.id));

  return (
    <svg
      ref={svgRef}
      className="sf-board"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={label}
      onPointerDown={handlePointer}
      style={{ aspectRatio: `${W} / ${H}`, width: portrait ? '100%' : `min(100%, calc(66vh * ${W / H}))` }}
    >
      <defs>
        {/* Gris con un contorno oscuro alrededor, como un libro para colorear. */}
        <filter id="sf-gray" colorInterpolationFilters="sRGB" x="-10%" y="-10%" width="120%" height="120%">
          <feColorMatrix in="SourceGraphic" type="saturate" values="0" result="gray" />
          <feComponentTransfer in="gray" result="soft">
            <feFuncR type="linear" slope="0.85" intercept="0.1" />
            <feFuncG type="linear" slope="0.85" intercept="0.1" />
            <feFuncB type="linear" slope="0.85" intercept="0.1" />
          </feComponentTransfer>
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.3" result="fat" />
          <feFlood floodColor="#1f2937" result="ink" />
          <feComposite in="ink" in2="fat" operator="in" result="outline" />
          <feMerge>
            <feMergeNode in="outline" />
            <feMergeNode in="soft" />
          </feMerge>
        </filter>
      </defs>
      <rect className="sf-paper" width={W} height={H} />
      <g filter={gray ? 'url(#sf-gray)' : undefined}>{greyItems.map((it) => drawItem(it))}</g>
      <g>{colourItems.map((it) => drawItem(it, isFound(it.id) ? 'sf-pop' : undefined))}</g>
      {found.map((id) => {
        const it = board.items.find((i) => i.id === id);
        if (!it) return null;
        const [cx, cy] = at(it.x, it.y);
        return <circle key={`c-${id}`} className="sf-ring" cx={cx} cy={cy} r={CELL * 0.48} pathLength="100" />;
      })}
      {hint && (() => {
        const it = board.items.find((i) => i.id === hint);
        if (!it) return null;
        const [cx, cy] = at(it.x, it.y);
        return <circle className="sf-hint" cx={cx} cy={cy} r={CELL * 0.5} />;
      })()}
      {misses.map((m) => {
        const [cx, cy] = at(m.x, m.y);
        return <text key={m.key} className="sf-miss" x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={CELL * 0.45}>✖</text>;
      })}
    </svg>
  );
};

const Play = ({ levelId, pageId, scope, settings, onSolved, onNext, onMenu }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const portrait = usePortrait();
  const page = pageOf(pageId);
  const level = levelOf(levelId);
  const [board, setBoard] = useResumeState('seekFind', 'board', () => makeBoard(pageId, levelId), scope);
  const [found, setFound] = useResumeState('seekFind', 'found', [], scope);
  const [misses, setMisses] = useState([]);
  const [missRun, setMissRun] = useState(0);
  const missKey = useRef(0);
  const total = board.targets.length;
  const done = found.length >= total;
  const isColor = page.kind === 'color';
  const prompt = isColor ? t(`games.seekFind.colorPrompt.${page.id}`) : t('games.seekFind.prompt');
  const nameOf = (id) => t(`games.seekFind.things.${id}`);
  const hint = settings.hints && !done && missRun >= 3 ? board.targets.find((id) => !found.includes(id)) : null;

  // La voz da la consigna al empezar (también al volver a una lámina a medias).
  useEffect(() => {
    if (!done) speak(prompt);
    // Solo al abrir esta lámina.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board]);

  useEffect(() => {
    if (done) onSolved(levelId, pageId);
  }, [done, levelId, pageId, onSolved]);

  const tap = (x, y) => {
    if (done) return;
    const it = hitTest(board, x, y);
    if (it && board.targets.includes(it.id)) {
      if (found.includes(it.id)) return;
      const now = [...found, it.id];
      setFound(now);
      setMisses([]);
      setMissRun(0);
      if (now.length >= total) speak(t('games.seekFind.pageDone'), { full: true });
      else speak(nameOf(it.id));
      return;
    }
    // Fallo: una ✖ que se desvanece. Sin castigo.
    const key = ++missKey.current;
    setMissRun((n) => n + 1);
    setMisses((m) => [...m.slice(-3), { key, x, y }]);
    setTimeout(() => setMisses((m) => m.filter((mm) => mm.key !== key)), 700);
  };

  const again = () => {
    setBoard(makeBoard(pageId, levelId));
    setFound([]);
    setMissRun(0);
  };

  // Lista: en las de temas, los dibujos que hay que buscar (en color; tocarlos los nombra).
  // En las de colores, huecos del color que se van llenando con lo encontrado.
  const list = isColor
    ? board.targets.map((_, i) => {
      const id = found[i];
      return (
        <li key={i} className={`sf-slot${id ? ' is-found' : ''}`} style={{ '--sf-swatch': PAGE_COLORS[page.color] }}>
          {id ? <span role="img" aria-label={nameOf(id)}>{thingOf(id).emoji}</span> : <span className="sf-swatch" aria-hidden="true" />}
        </li>
      );
    })
    : board.targets.map((id) => (
      <li key={id} className={`sf-slot${found.includes(id) ? ' is-found' : ''}`}>
        <button type="button" onClick={() => speak(t('games.seekFind.find', { thing: nameOf(id) }))} aria-label={nameOf(id)}>
          <span aria-hidden="true">{thingOf(id).emoji}</span>
          {found.includes(id) && <span className="sf-check" aria-hidden="true">✔</span>}
        </button>
      </li>
    ));

  return (
    <div className={`sf-play${portrait ? ' is-portrait' : ''}`}>
      <div className="sf-top">
        <button type="button" className="sf-icon-btn" onClick={() => onMenu(done)} aria-label={t('games.seekFind.menu')}>🏠</button>
        <h3 className="sf-title">
          {t(`games.seekFind.pages.${page.id}`)} <small>· {t(`games.seekFind.levels.${level.id}`)}</small>
        </h3>
        <button
          type="button"
          className={`sf-bubble${done ? ' is-done' : ''}`}
          onClick={() => speak(done ? t('games.seekFind.pageDone') : prompt)}
          aria-label={`${t('games.seekFind.listen')}: ${done ? t('games.seekFind.pageDone') : prompt}`}
        >
          <span aria-hidden="true">🔊</span>
          <span>{done ? t('games.seekFind.pageDone') : prompt}</span>
        </button>
        <span className="sf-count" aria-live="polite">{t('games.seekFind.foundCount', { found: found.length, total })}</span>
      </div>

      {done && (
        <div className="sf-done">
          <span className="sf-trophy" aria-hidden="true">🏆</span>
          <button type="button" className="sf-icon-btn" onClick={again} aria-label={t('games.seekFind.again')}>🔄</button>
          <button type="button" className="sf-icon-btn sf-next" onClick={onNext} aria-label={t('games.seekFind.next')}>➡️</button>
        </div>
      )}

      <div className="sf-sheet">
        <Board
          board={board}
          found={found}
          done={done}
          hint={hint}
          misses={misses}
          gray={isColor || !settings.colorBoard}
          portrait={portrait}
          label={t('games.seekFind.board')}
          onTap={tap}
        />
        <ul className={`sf-list${isColor ? ' is-color' : ''}`} aria-label={t('games.seekFind.list')}>{list}</ul>
      </div>
    </div>
  );
};

// Menú: pestañas de nivel y láminas (temas y colores); la que está completa lleva ✔.
const Menu = ({ levelId, progress, canPersist, onLevel, onPick }) => {
  const { t } = useTranslation();
  const done = PAGES.filter((p) => progress[keyOf(levelId, p.id)]).length;
  const groups = ['theme', 'color'];
  return (
    <div className="sf-menu">
      <p className="sf-intro">{t('games.seekFind.intro')}</p>
      <div className="sf-tabs" role="tablist">
        {LEVELS.map((lv) => (
          <button
            key={lv.id}
            type="button"
            role="tab"
            aria-selected={lv.id === levelId}
            className={`sf-tab${lv.id === levelId ? ' is-on' : ''}`}
            onClick={() => onLevel(lv.id)}
          >
            <span aria-hidden="true">{lv.emoji}</span> {t(`games.seekFind.levels.${lv.id}`)}
            <small>{t(`games.seekFind.levelHint.${lv.id}`)}</small>
          </button>
        ))}
      </div>
      <p className="sf-progress">{t('games.seekFind.menuProgress', { done, total: PAGES.length })}</p>
      {!canPersist && <p className="sf-note">{t('games.seekFind.noSave')}</p>}
      {groups.map((g) => (
        <div key={g} className="sf-group">
          <h3 className="sf-group-title">{t(`games.seekFind.groups.${g}`)}</h3>
          <ul className="sf-pages">
            {PAGES.filter((p) => p.kind === g).map((p) => {
              const solved = !!progress[keyOf(levelId, p.id)];
              return (
                <li key={p.id}>
                  <button type="button" className={`sf-page${solved ? ' is-done' : ''}`} onClick={() => onPick(p.id)}>
                    {p.kind === 'color'
                      ? <span className="sf-page-swatch" style={{ background: p.cover }} aria-hidden="true" />
                      : <span className="sf-page-emoji" aria-hidden="true">{p.cover}</span>}
                    <span className="sf-page-name">{t(`games.seekFind.pages.${p.id}`)}</span>
                    {solved && <span className="sf-page-mark" aria-label={t('games.seekFind.solved')}>✔</span>}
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

const SeekFind = ({ settings }) => {
  const canPersist = useCanPersist();
  const [progress, setProgress] = useState(() => loadProgress(canPersist));
  const [levelId, setLevelId] = useResumeState('seekFind', 'level', 'easy');
  const [pageId, setPageId] = useResumeState('seekFind', 'page', null);
  // Sube al dejar una lámina terminada: la próxima vez que se abra sale una nueva.
  const [run, setRun] = useResumeState('seekFind', 'run', 0);

  useEffect(() => { setProgress(loadProgress(canPersist)); }, [canPersist]);

  const onSolved = useCallback((lv, pg) => {
    setProgress((prev) => {
      const k = keyOf(lv, pg);
      if (prev[k]) return prev;
      const next = { ...prev, [k]: 1 };
      saveProgress(next, canPersist);
      return next;
    });
  }, [canPersist]);

  if (!pageOf(pageId)) {
    return <Menu levelId={levelOf(levelId).id} progress={progress} canPersist={canPersist} onLevel={setLevelId} onPick={setPageId} />;
  }
  const scope = `${keyOf(levelId, pageId)}:${run}`;
  const nextPage = () => {
    const i = PAGES.findIndex((p) => p.id === pageId);
    setRun(run + 1);
    setPageId(PAGES[(i + 1) % PAGES.length].id);
  };
  return (
    <Play
      key={scope}
      levelId={levelOf(levelId).id}
      pageId={pageId}
      scope={scope}
      settings={settings}
      onSolved={onSolved}
      onNext={nextPage}
      onMenu={(done) => { if (done) setRun(run + 1); setPageId(null); }}
    />
  );
};

const SeekFindWithSettings = () => (
  <GameSettingsGate gameId="seekFind">{(settings) => <SeekFind settings={settings} />}</GameSettingsGate>
);

export default SeekFindWithSettings;
