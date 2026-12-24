import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { Bubble, Confetti, PlayTop } from '../../components/LearnKit';
import { STORAGE_KEYS } from '../../config/constants';
import { useResumeState } from '../../lib/gameResume';
import { kidSfx } from '../../games/shared/kidSfx';
import { useSayThen } from '../../games/shared/useRounds';
import { useLevelProgress } from '../../games/shared/levelProgress';
import { Figure, Ground, ShadowFilter } from '../../games/nativity/Board';
import { BOXES } from '../../games/nativity/boxes';
import { BOARD, EXTRA, EXTRAS, LEVEL_IDS, MAX_EXTRAS, PIECE, PIECES, RIDDLES, ZONES, byDepth, clampToBoard, isAtHome, trayOf } from '../../games/nativity/pieces';
import './Nativity.css';

// «Monta el belén»: siete zonas para colocar cada figura en su sombra, tres rondas de adivinanzas y «Mi belén»,
// donde se mueve todo libremente. Ver src/games/nativity/GAME.md.

const GAME = 'nativity';
const TAP = 8; // píxeles: menos que esto es un toque, no un arrastre
const FULL = `0 0 ${BOARD.w} ${BOARD.h}`;

/** Punto de la pantalla en coordenadas del SVG. */
const toSvg = (svg, e) => {
  const m = svg?.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return [p.x, p.y];
};
const onKeys = (fn) => (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  fn();
};

// ---------- Montar una zona ----------
const Build = ({ zone, title, progress, onSolved, onBack, onNext }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const svg = useRef(null);
  const [placed, setPlaced] = useResumeState(GAME, 'placed', [], zone.id);
  const [done, setDone] = useState(false);
  const [drag, setDrag] = useState(null); // { id, x, y, dx, dy, moved }
  const [picked, setPicked] = useState(null); // elegida con un toque: el siguiente toque dice dónde va
  const [bumps, setBumps] = useState({});
  const [vx, vy, vw, vh] = zone.view;

  const tray = useMemo(() => trayOf(zone.id), [zone.id]);
  const cols = tray.length > 5 ? 4 : tray.length;
  const slotW = vw / cols;
  const slotH = vw * 0.19;
  const trayH = Math.ceil(tray.length / cols) * slotH + vw * 0.03;
  const slotOf = (piece, i) => {
    const [bx, by, bw, bh] = BOXES[piece.k];
    const s = Math.min((slotW * 0.84) / bw, (slotH * 0.84) / bh, piece.s);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, tray.length - row * cols);
    const cx = vx + (vw - inRow * slotW) / 2 + (col + 0.5) * slotW;
    const cy = vy + vh + vw * 0.015 + (row + 0.5) * slotH;
    return { x: cx - (bx + bw / 2) * s * (piece.flip ? -1 : 1), y: cy - (by + bh / 2) * s, s, cx, cy };
  };

  const prompt = t('games.nativity.prompt');
  useEffect(() => { speak(prompt); }, [prompt, speak]);

  const others = PIECES.filter((p) => p.zone !== zone.id && progress[p.zone]);
  const here = done ? PIECES.filter((p) => p.zone === zone.id) : placed.map((id) => PIECE[id]).filter(Boolean);
  const bump = (id) => setBumps((b) => ({ ...b, [id]: (b[id] || 0) + 1 }));

  const place = (id) => {
    const now = [...placed, id];
    setPicked(null);
    bump(id);
    if (now.length < tray.length) {
      kidSfx.step(now.length);
      setPlaced(now);
      speak(t(`games.nativity.facts.${id}`));
      return;
    }
    // Zona terminada: se guarda y queda lista para volver a montarla otro día.
    setPlaced([]);
    setDone(true);
    kidSfx.win();
    onSolved();
    speak(t('games.nativity.zoneDone'), { full: true });
  };
  const miss = () => { kidSfx.oops(); setPicked(null); };
  const pick = (id) => {
    kidSfx.click();
    setPicked(id);
    speak(t(`games.nativity.names.${id}`));
  };

  const down = (piece, home) => (e) => {
    if (e.button > 0 || drag) return;
    const p = toSvg(svg.current, e);
    if (!p) return;
    e.preventDefault();
    e.stopPropagation();
    try { svg.current.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ }
    // En la caja puede verse más pequeña: al cogerla crece alrededor del dedo.
    const k = piece.s / home.s;
    setDrag({ id: piece.id, pointer: e.pointerId, x: home.x, y: home.y, dx: (home.x - p[0]) * k, dy: (home.y - p[1]) * k, sx: e.clientX, sy: e.clientY, moved: false });
  };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const p = toSvg(svg.current, e);
    if (!p) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > TAP;
    if (moved && !drag.moved) { kidSfx.click(); speak(t(`games.nativity.names.${drag.id}`)); }
    if (moved) setDrag({ ...drag, moved, x: p[0] + drag.dx, y: p[1] + drag.dy });
  };
  const up = (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const { id, x, y, moved } = drag;
    setDrag(null);
    if (e.type === 'pointercancel') return;
    if (!moved) { pick(id); return; }
    if (isAtHome(PIECE[id], x, y, zone.view)) place(id);
    else if (y < vy + vh) miss(); // soltarla en la caja no es un fallo
  };

  const tapShadow = (id) => () => {
    if (!picked) return;
    if (picked === id) place(id); else miss();
  };

  const waiting = tray.filter((p) => !done && !placed.includes(p.id));
  return (
    <div className="lk">
      <PlayTop title={title} onBack={onBack} backLabel={t('games.nativity.menu')} />
      <Bubble onListen={() => speak(done ? t('games.nativity.zoneDone') : prompt)}>{done ? t('games.nativity.zoneDone') : prompt}</Bubble>
      {done && <Confetti />}
      {done && (
        <div className="lk-actions">
          <button type="button" className="lk-btn" onClick={() => { setDone(false); speak(prompt); }}>🔄 {t('games.lettersNumbers.playAgain')}</button>
          <button type="button" className="lk-btn lk-btn-main" onClick={onNext}>{t('games.lettersNumbers.nextLevel')} ▶</button>
        </div>
      )}
      <svg
        ref={svg}
        className="nv-board"
        viewBox={`${vx} ${vy} ${vw} ${vh + (done ? 0 : trayH)}`}
        style={{ width: `min(100%, calc(64vh * ${vw / (vh + (done ? 0 : trayH))}))` }}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        role="group"
        aria-label={title}
      >
        <defs><ShadowFilter /><clipPath id="nv-view"><rect x={vx} y={vy} width={vw} height={vh} /></clipPath></defs>
        <g clipPath="url(#nv-view)">
          <Ground />
          {waiting.slice().sort(byDepth).map((p) => (
            <Figure key={p.id} piece={p} shadow className={`nv-shadow${picked ? ' is-target' : ''}`} onClick={tapShadow(p.id)} aria-hidden="true" />
          ))}
          {[...others, ...here].sort(byDepth).map((p) => (
            <Figure
              key={p.id}
              piece={p}
              bump={bumps[p.id]}
              mood={p.zone === zone.id ? 'joy' : undefined}
              className={p.zone === zone.id ? 'nv-touch' : 'nv-still'}
              onClick={() => { kidSfx.hop(); bump(p.id); speak(t(`games.nativity.facts.${p.id}`)); }}
            />
          ))}
        </g>
        {!done && (
          <g>
            <rect x={vx} y={vy + vh} width={vw} height={trayH} className="nv-tray" />
            {tray.map((p, i) => {
              const home = slotOf(p, i);
              const inTray = !placed.includes(p.id) && !(drag?.id === p.id && drag.moved);
              return (
                <g key={p.id}>
                  <rect className={`nv-slot${picked === p.id ? ' is-picked' : ''}`} x={home.cx - slotW * 0.46} y={home.cy - slotH * 0.46} width={slotW * 0.92} height={slotH * 0.92} rx={slotH * 0.14} />
                  {inTray && (
                    <Figure
                      piece={p}
                      x={home.x}
                      y={home.y}
                      s={home.s}
                      className="nv-drag"
                      role="button"
                      tabIndex={0}
                      aria-label={t(`games.nativity.names.${p.id}`)}
                      onPointerDown={down(p, home)}
                      onKeyDown={onKeys(() => place(p.id))}
                    />
                  )}
                </g>
              );
            })}
          </g>
        )}
        {drag?.moved && <Figure piece={PIECE[drag.id]} x={drag.x} y={drag.y} className="nv-held" />}
      </svg>
    </div>
  );
};

// ---------- Tablero entero que se puede mover con el dedo en el móvil ----------
const WideBoard = ({ svgRef, label, start = 0.3, children, ...events }) => {
  const { t } = useTranslation();
  const box = useRef(null);
  useEffect(() => { if (box.current) box.current.scrollLeft = (box.current.scrollWidth - box.current.clientWidth) * start; }, [start]);
  return (
    <div className="nv-wide-wrap">
      <p className="lk-muted lk-small nv-swipe">↔️ {t('games.nativity.swipe')}</p>
      <div className="nv-wide" ref={box}>
        <svg ref={svgRef} viewBox={FULL} role="group" aria-label={label} {...events}>{children}</svg>
      </div>
    </div>
  );
};

// ---------- Adivinanzas ----------
const ALL = PIECES.slice().sort(byDepth);
const shuffled = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const Riddles = ({ level, title, settings, onSolved, onBack, onNext }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const sayThen = useSayThen(speak);
  const total = level.pieces.length;
  const [order, setOrder] = useResumeState(GAME, 'order', () => shuffled(level.pieces), level.id);
  const [at, setAt] = useResumeState(GAME, 'at', 0, level.id);
  const [right, setRight] = useState(false); // acertada: se queda un momento para leer qué hace
  const [misses, setMisses] = useState(0);
  const [bumps, setBumps] = useState({});
  const [done, setDone] = useState(false);
  const target = order[at];
  const riddle = t(`games.nativity.riddles.${target}`);

  useEffect(() => { if (!done) speak(riddle); }, [riddle, done, speak]);

  const tap = (id) => {
    setBumps((b) => ({ ...b, [id]: (b[id] || 0) + 1 }));
    if (right || done) { kidSfx.hop(); return; }
    const fact = t(`games.nativity.facts.${id}`);
    if (id !== target) {
      kidSfx.oops();
      setMisses((m) => m + 1);
      speak(fact); // dice quién es la que ha tocado: también es una pista
      return;
    }
    kidSfx.step(at + 2);
    setRight(true);
    sayThen(fact, () => {
      setRight(false);
      setMisses(0);
      if (at + 1 < total) { setAt(at + 1); return; }
      setAt(0);
      setOrder(shuffled(level.pieces));
      setDone(true);
      kidSfx.win();
      onSolved();
      speak(t('games.nativity.riddlesDone'), { full: true });
    });
  };

  const text = done ? t('games.nativity.riddlesDone') : right ? t(`games.nativity.facts.${target}`) : riddle;
  const hint = settings.hints && misses >= 2 && !right && !done;
  return (
    <div className="lk">
      <PlayTop title={title} onBack={onBack} backLabel={t('games.nativity.menu')} round={done ? total : at + 1} total={total} solved={right || done} />
      <Bubble onListen={() => speak(text)}>{text}</Bubble>
      {done && <Confetti />}
      {done && (
        <div className="lk-actions">
          <button type="button" className="lk-btn" onClick={() => setDone(false)}>🔄 {t('games.lettersNumbers.playAgain')}</button>
          <button type="button" className="lk-btn lk-btn-main" onClick={onNext}>{t('games.lettersNumbers.nextLevel')} ▶</button>
        </div>
      )}
      <WideBoard label={title}>
        <Ground />
        {ALL.map((p) => (
          <Figure
            key={p.id}
            piece={p}
            bump={bumps[p.id]}
            mood={right && p.id === target ? 'joy' : undefined}
            className={`nv-touch${right && p.id === target ? ' is-right' : ''}${hint && p.id === target ? ' is-hint' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={t(`games.nativity.names.${p.id}`)}
            onClick={() => tap(p.id)}
            onKeyDown={onKeys(() => tap(p.id))}
          />
        ))}
      </WideBoard>
    </div>
  );
};

// ---------- Mi belén (libre) ----------
const extraPiece = (e) => ({ ...EXTRA[e.k], ...e });

const Free = ({ title, onBack }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const svg = useRef(null);
  const [moved, setMoved] = useResumeState(GAME, 'moved', {}); // { figura: [x, y] }
  const [extras, setExtras] = useResumeState(GAME, 'extras', []); // [{ id, k, x, y }]
  const [night, setNight] = useResumeState(GAME, 'night', false);
  const [drag, setDrag] = useState(null);
  const [last, setLast] = useState(null); // último añadido tocado: se puede quitar
  const [bumps, setBumps] = useState({});
  const [asking, setAsking] = useState(false);

  useEffect(() => { speak(t('games.nativity.freeHello')); }, [speak, t]);

  const all = [
    ...PIECES.map((p) => (moved[p.id] ? { ...p, x: moved[p.id][0], y: moved[p.id][1], z: 0 } : p)),
    ...extras.filter((e) => EXTRA[e.k]).map(extraPiece),
  ].sort(byDepth);
  const isExtra = (id) => extras.some((e) => e.id === id);
  const put = (id, x, y) => {
    const [cx, cy] = clampToBoard(x, y);
    if (isExtra(id)) setExtras(extras.map((e) => (e.id === id ? { ...e, x: cx, y: cy } : e)));
    else setMoved({ ...moved, [id]: [cx, cy] });
  };

  const tap = (p) => {
    kidSfx.hop();
    setBumps((b) => ({ ...b, [p.id]: (b[p.id] || 0) + 1 }));
    setLast(isExtra(p.id) ? p.id : null);
    if (!isExtra(p.id)) speak(t(`games.nativity.facts.${p.id}`));
  };
  const down = (p) => (e) => {
    if (e.button > 0 || drag) return;
    const q = toSvg(svg.current, e);
    if (!q) return;
    e.preventDefault();
    try { svg.current.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ }
    setDrag({ id: p.id, pointer: e.pointerId, x: p.x, y: p.y, dx: p.x - q[0], dy: p.y - q[1], sx: e.clientX, sy: e.clientY, moved: false });
  };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const q = toSvg(svg.current, e);
    if (!q) return;
    const far = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > TAP;
    if (far) setDrag({ ...drag, moved: true, x: q[0] + drag.dx, y: q[1] + drag.dy });
  };
  const up = (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const p = all.find((a) => a.id === drag.id);
    if (drag.moved && e.type !== 'pointercancel') { put(drag.id, drag.x, drag.y); kidSfx.pop(); setLast(isExtra(drag.id) ? drag.id : null); }
    else if (!drag.moved && p) tap(p);
    setDrag(null);
  };
  const nudge = (p) => (e) => {
    const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (step) { e.preventDefault(); put(p.id, p.x + step[0], p.y + step[1]); return; }
    onKeys(() => tap(p))(e);
  };

  const add = (k) => {
    if (extras.length >= MAX_EXTRAS) { kidSfx.oops(); return; }
    // Aparece en el centro de lo que se está viendo.
    const box = svg.current.parentElement.getBoundingClientRect();
    const c = toSvg(svg.current, { clientX: box.left + box.width / 2, clientY: box.top + box.height * 0.6 }) || [800, 700];
    const n = extras.reduce((m, e) => Math.max(m, Number(e.id.slice(1))), 0) + 1;
    const [x, y] = clampToBoard(c[0] + ((n * 53) % 160) - 80, c[1] + ((n * 37) % 120) - 60);
    setExtras([...extras, { id: `+${n}`, k, x, y }]);
    setLast(`+${n}`);
    kidSfx.pop();
  };
  const remove = () => { setExtras(extras.filter((e) => e.id !== last)); setLast(null); kidSfx.whoosh(); };
  const reset = () => { setMoved({}); setExtras([]); setLast(null); setAsking(false); kidSfx.whoosh(); };

  return (
    <div className="lk">
      <PlayTop title={title} onBack={onBack} backLabel={t('games.nativity.menu')} />
      <Bubble onListen={() => speak(t('games.nativity.freeHello'))}>{t('games.nativity.freeHello')}</Bubble>
      <div className="lk-actions">
        <button type="button" className="lk-pill" onClick={() => { setNight(!night); kidSfx.click(); }} aria-pressed={night}>{night ? '☀️' : '🌙'} {t(`games.nativity.${night ? 'day' : 'night'}`)}</button>
        {last && <button type="button" className="lk-pill" onClick={remove}>🗑️ {t('games.nativity.remove')}</button>}
        {asking
          ? <span className="nv-ask">{t('games.nativity.resetAsk')} <button type="button" className="lk-pill" onClick={reset}>✔ {t('games.nativity.yes')}</button> <button type="button" className="lk-pill" onClick={() => setAsking(false)}>✖ {t('games.nativity.no')}</button></span>
          : <button type="button" className="lk-pill" onClick={() => setAsking(true)}>🔄 {t('games.nativity.reset')}</button>}
      </div>
      <WideBoard svgRef={svg} label={title} start={0} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <Ground night={night} />
        {all.map((p) => {
          const held = drag?.id === p.id && drag.moved;
          return (
            <Figure
              key={p.id}
              piece={p}
              x={held ? drag.x : p.x}
              y={held ? drag.y : p.y}
              bump={bumps[p.id]}
              className={`nv-drag${held ? ' nv-held' : ''}${last === p.id ? ' is-last' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={isExtra(p.id) ? t(`games.nativity.extras.${p.k}`) : t(`games.nativity.names.${p.id}`)}
              onPointerDown={down(p)}
              onKeyDown={nudge(p)}
            />
          );
        })}
      </WideBoard>
      <div className="nv-extras" role="group" aria-label={t('games.nativity.addMore')}>
        <span className="lk-muted">➕ {t('games.nativity.addMore')}</span>
        {EXTRAS.map((e) => {
          const [bx, by, bw, bh] = BOXES[e.k];
          return (
            <button key={e.k} type="button" className="nv-extra" onClick={() => add(e.k)} disabled={extras.length >= MAX_EXTRAS} aria-label={t(`games.nativity.extras.${e.k}`)}>
              <svg viewBox={`${bx - 8} ${by - 8} ${bw + 16} ${bh + 16}`} aria-hidden="true"><Figure piece={{ ...e, x: 0, y: 0, s: 1 }} /></svg>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ---------- Menú ----------
const Menu = ({ progress, canPersist, onPick }) => {
  const { t } = useTranslation();
  const built = ZONES.filter((z) => progress[z.id]).length;
  const next = LEVEL_IDS.find((id) => !progress[id]);
  const complete = built === ZONES.length;
  const row = (l) => (
    <li key={l.id}>
      <button type="button" className={`lk-level${progress[l.id] ? ' is-done' : ''}${l.id === next ? ' is-next' : ''}`} onClick={() => onPick(l.id)}>
        <span className="lk-level-emoji" aria-hidden="true">{l.emoji}</span>
        <span className="lk-level-text"><strong>{t(`games.nativity.levels.${l.id}`)}</strong></span>
        {progress[l.id] && <span className="lk-level-mark" role="img" aria-label={t('games.lettersNumbers.solved')}>⭐</span>}
      </button>
    </li>
  );
  return (
    <div className="lk nv-menu">
      <p className="lk-intro">{t(complete ? 'games.nativity.introDone' : 'games.nativity.intro')}</p>
      <svg className="nv-hero" viewBox={FULL} role="img" aria-label={t('games.nativity.progress', { done: built, total: ZONES.length })}>
        <Ground night={complete} />
        {ALL.filter((p) => progress[p.zone]).map((p) => <Figure key={p.id} piece={p} className="nv-still" />)}
      </svg>
      <p className="lk-muted">{t('games.nativity.progress', { done: built, total: ZONES.length })}</p>
      {!canPersist && <p className="lk-muted lk-small">{t('games.lettersNumbers.noSave')}</p>}
      <h3>{t('games.nativity.groups.build')}</h3>
      <ul className="lk-levels">{ZONES.map(row)}</ul>
      <h3>{t('games.nativity.groups.riddles')}</h3>
      <ul className="lk-levels">{RIDDLES.map(row)}</ul>
      <h3>{t('games.nativity.groups.free')}</h3>
      <ul className="lk-levels">{row({ id: 'free', emoji: '🎨' })}</ul>
    </div>
  );
};

const Nativity = ({ settings }) => {
  const { t } = useTranslation();
  const { progress, markDone, canPersist } = useLevelProgress(STORAGE_KEYS.NATIVITY, LEVEL_IDS);
  const [open, setOpen] = useResumeState(GAME, 'open', null);
  const zone = ZONES.find((z) => z.id === open);
  const riddles = RIDDLES.find((r) => r.id === open);
  const back = () => setOpen(null);
  const common = {
    onBack: back,
    onSolved: () => markDone(open),
    onNext: () => setOpen(LEVEL_IDS[LEVEL_IDS.indexOf(open) + 1] || 'free'),
  };
  const title = open ? `${(zone || riddles)?.emoji || '🎨'} ${t(`games.nativity.levels.${open}`)}` : '';
  if (zone) return <Build key={open} zone={zone} title={title} progress={progress} {...common} />;
  if (riddles) return <Riddles key={open} level={riddles} title={title} settings={settings} {...common} />;
  if (open === 'free') return <Free title={title} onBack={back} />;
  return <Menu progress={progress} canPersist={canPersist} onPick={setOpen} />;
};

const NativityWithSettings = () => (
  <GameSettingsGate gameId="nativity">{(settings) => <Nativity settings={settings} />}</GameSettingsGate>
);

export default NativityWithSettings;
