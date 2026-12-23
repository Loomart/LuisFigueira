import { useEffect, useMemo, useRef, useState } from 'react';
import { kidSfx } from '../games/shared/kidSfx';
import { Art } from './art';
import { Backdrop } from './art/backdrops';
import { isAlive } from './art/registry';
import { actionOf, artProps, goalsOf } from './pageFormat';
import './Scene.css';

const DROP_RADIUS = 85;
const TARGET_GAP = 45; // sitios más juntos que esto comparten círculo
const GROW_TAPS = 3;
const POPS = ['❤️', '⭐', '✨', '🎵'];
const HINGED = new Set(['door', 'doors', 'barndoor', 'curtain']);

/** Punto de la pantalla en coordenadas del dibujo. */
const toSvg = (svg, e) => {
  const m = svg?.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return [p.x, p.y];
};

/**
 * Un elemento de la escena. Según sus opciones se puede arrastrar a su sitio (`drag`), deslizar (`slide`),
 * soplar (`blow`), destapar (`hide`), cambiar (`swap`), hacer crecer (`grow`), girar (`spin`) o tocar (`note`).
 * Los personajes sin acción saltan al tocarlos. Con teclado, Intro o Espacio hacen la acción entera.
 */
const Item = ({ item, n, svgRef, onGoal, onSlide, goalsDone, goalsTotal, slideAt, still }) => {
  const [k, x, y, s = 1, o = {}] = item;
  const act = actionOf(o);
  const [at, setAt] = useState(null); // posición mientras se mueve o ya colocado
  const [held, setHeld] = useState(false);
  const [done, setDone] = useState(false);
  const [taps, setTaps] = useState(0);
  const [bump, setBump] = useState(0); // cada toque repite la animación
  const [on, setOn] = useState(false); // swap
  const grab = useRef(null);

  const all = goalsTotal > 0 && goalsDone >= goalsTotal;
  const reached = (v) => (v === true ? all : goalsDone >= v);
  const hidden = (o.when !== undefined && !reached(o.when)) || (o.until !== undefined && reached(o.until));

  const finish = () => {
    if (done) return;
    setDone(true);
    onGoal(n);
  };

  const place = () => {
    setAt(act === 'drag' ? o.drag : o.slide);
    if (act === 'slide') onSlide(1);
    kidSfx.pop();
    setBump((b) => b + 1);
    finish();
  };

  const tap = () => {
    setBump((b) => b + 1);
    switch (act) {
      case 'hide': if (!done) { kidSfx.pop(); finish(); } else kidSfx.hop(); break;
      case 'swap': setOn((v) => !v); kidSfx.pop(); finish(); break;
      case 'grow': {
        const next = done ? 0 : taps + 1;
        setTaps(next);
        kidSfx.step(next + 2);
        if (next >= GROW_TAPS) finish();
        else if (done) setDone(false);
        break;
      }
      case 'blow': {
        kidSfx.whoosh();
        const next = taps + 1;
        setTaps(next);
        if (next >= o.blow) finish();
        break;
      }
      case 'spin': setTaps((v) => v + 1); kidSfx.whistle(); finish(); break;
      case 'note': kidSfx.step(o.note); finish(); break;
      default: kidSfx.hop();
    }
  };

  const move = act === 'drag' || act === 'slide';
  const target = act === 'drag' ? o.drag : o.slide;
  const along = (p) => {
    const dx = target[0] - x;
    const dy = target[1] - y;
    const t = Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy)));
    return { t, p: [x + dx * t, y + dy * t] };
  };

  const down = (e) => {
    if (done || e.button > 0) return;
    const p = toSvg(svgRef.current, e);
    if (!p) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ }
    const from = at || [x, y];
    grab.current = [p[0] - from[0], p[1] - from[1]];
    setHeld(true);
    kidSfx.click();
  };
  const drag = (e) => {
    if (!grab.current) return;
    const p = toSvg(svgRef.current, e);
    if (!p) return;
    const q = [p[0] - grab.current[0], p[1] - grab.current[1]];
    if (act === 'slide') {
      const a = along(q);
      setAt(a.p);
      onSlide(a.t);
      if (a.t > 0.93) { grab.current = null; setHeld(false); place(); }
    } else setAt(q);
  };
  const up = () => {
    if (!grab.current) return;
    grab.current = null;
    setHeld(false);
    if (act === 'slide') return; // se queda donde está y se puede seguir
    const p = at || [x, y];
    if (Math.hypot(p[0] - target[0], p[1] - target[1]) < DROP_RADIUS) place();
    else { setAt(null); if (at) kidSfx.oops(); }
  };

  if (hidden) return null;

  const swapped = act === 'swap' && on ? o.swap : null;
  const kind = swapped?.k || k;
  const props = { ...artProps(o), ...swapped };
  delete props.k; delete props.x; delete props.y; delete props.s; delete props.o;
  let pos = at || [x, y];
  if (swapped) pos = [swapped.x ?? x, swapped.y ?? y];
  let size = swapped?.s ?? s;
  if (act === 'grow') size *= 1 + ((o.grow - 1) * Math.min(taps, GROW_TAPS)) / GROW_TAPS;
  if (done && o.tos && at) size = o.tos;

  const goal = !!act;
  const active = !still && !o.still && (goal || isAlive(k) || o.pop) && !(move && done && o.gone);
  let opacity = swapped?.o ?? o.o ?? 1;
  if (o.fade === 'in') opacity *= slideAt;
  if (o.fade === 'out') opacity *= 1 - slideAt;
  const gone = (done && o.gone) || (act === 'blow' && done && !o.stay);

  const cls = ['st-item'];
  if (active) cls.push('is-active');
  if (goal && !done && !still) cls.push('is-goal');
  if (held) cls.push('is-held');
  const blown = act === 'blow' && gone;
  if (gone && !blown) cls.push('is-gone');
  if (move) cls.push('is-drag');

  const events = active ? {
    role: 'button',
    tabIndex: 0,
    'aria-label': o.text ? String(o.text) : undefined,
    onKeyDown: (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (move && !done) place(); else tap();
    },
    ...(move && !done
      ? { onPointerDown: down, onPointerMove: drag, onPointerUp: up, onPointerCancel: up }
      : { onClick: tap }),
  } : { 'aria-hidden': true };

  const cover = act === 'hide' ? o.hide : null;
  const popped = o.pop || POPS[n % POPS.length];
  const fall = o.fade ? { opacity, transition: 'none' } : { opacity: gone ? undefined : opacity };

  return (
    <g className={cls.join(' ')} style={{ transform: `translate(${pos[0]}px, ${pos[1]}px)`, ...fall }} {...events}>
      {act === 'slide' && !done && !still && (
        <g className="st-track" style={{ transform: `translate(${x - pos[0]}px, ${y - pos[1]}px)` }} aria-hidden="true">
          <path d={`M0 -30L${target[0] - x} ${target[1] - y - 30}`} />
          <circle cx={target[0] - x} cy={target[1] - y - 30} r="16" />
        </g>
      )}
      <g className={blown ? 'st-blown' : o.float ? 'st-float' : undefined}>
        <g key={bump} className={bump ? (act === 'blow' && !gone ? 'st-shake' : 'st-jump') : goal && !cover && !still ? 'st-call' : undefined}>
          <g
            className="st-size"
            style={{ transform: `rotate(${(o.r || 0) + (act === 'spin' ? taps * 360 : 0)}deg) scale(${size * (o.flip ? -1 : 1)}, ${size})` }}
          >
            {(move || act === 'blow' || act === 'swap') && !still && !(move && done) && <circle className="st-hit" cy={-28 / size} r={40 / size} />}
            {!cover || done || HINGED.has(cover) || still ? <Art k={kind} {...props} /> : <g className="st-peek"><Art k={kind} {...props} /></g>}
          </g>
        </g>
        {cover && (
          <g transform={`translate(${o.cx || 0} ${o.cy || 0}) scale(${o.cs || s})`} className={still ? undefined : 'st-cover-call'}>
            <g className={`st-cover${done ? (HINGED.has(cover) ? ' is-hinged' : ' is-lifted') : ''}`}><Art k={cover} {...o.co} /></g>
          </g>
        )}
        {bump > 0 && !move && <text key={`p${bump}`} className="st-pop" y={-110 * Math.min(size, 1.4)} textAnchor="middle" fontSize="38">{popped}</text>}
      </g>
    </g>
  );
};

/**
 * Una página ilustrada. `onDone` se llama una vez cuando se ha hecho todo lo que se podía hacer.
 * `still`: dibujo quieto (portadas).
 */
const Scene = ({ page, onDone, still, label }) => {
  const svgRef = useRef(null);
  const [doneSet, setDoneSet] = useState(() => new Set());
  const [slideAt, setSlideAt] = useState(0);
  const goals = useMemo(() => goalsOf(page), [page]);
  const complete = goals.length > 0 && doneSet.size >= goals.length;
  const told = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => { onDoneRef.current = onDone; });

  useEffect(() => {
    if (!complete || told.current) return undefined;
    told.current = true;
    const id = setTimeout(() => { kidSfx.win(); onDoneRef.current?.(); }, 350);
    return () => clearTimeout(id);
  }, [complete]);

  const onGoal = (n) => setDoneSet((prev) => (prev.has(n) ? prev : new Set(prev).add(n)));
  const targets = still ? [] : page.i
    .map((it, n) => ({ n, to: it[4]?.drag }))
    .filter(({ n, to }) => to && !doneSet.has(n))
    .filter(({ to }, i, list) => !list.slice(0, i).some((q) => Math.hypot(q.to[0] - to[0], q.to[1] - to[1]) < TARGET_GAP));

  return (
    <svg
      ref={svgRef}
      className={`st-scene${still ? ' is-still' : ''}`}
      viewBox="0 0 800 500"
      preserveAspectRatio="xMidYMid slice"
      role={still ? undefined : 'group'}
      aria-label={label}
      aria-hidden={still || undefined}
    >
      <Backdrop bg={page.bg} />
      {page.i.map((item, n) => (
        <Item
          key={n}
          n={n}
          item={item}
          svgRef={svgRef}
          onGoal={onGoal}
          onSlide={setSlideAt}
          slideAt={slideAt}
          goalsDone={doneSet.size}
          goalsTotal={goals.length}
          still={still}
        />
      ))}
      {targets.map(({ n, to }) => <circle key={`t${n}`} className="st-target" cx={to[0]} cy={to[1] - 25} r="42" />)}
      {complete && (
        <g className="st-burst" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <text key={i} x={60 + i * 52} y="30" fontSize={24 + (i % 3) * 8} style={{ animationDelay: `${(i % 5) * 0.12}s` }}>{['⭐', '✨', '🌟'][i % 3]}</text>
          ))}
        </g>
      )}
    </svg>
  );
};

export default Scene;
