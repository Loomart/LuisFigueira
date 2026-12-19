import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { PAIRS, PLACES } from '../../data/connectPaths';
import './ConnectPaths.css';
import { useResumeState } from '../../lib/gameResume';

// "Cada cosa a su sitio", para niños de 3-6 años: arriba hay una cosa (los juguetes,
// la rueda...) y abajo varios sitios, cada uno al final de su camino. El niño arrastra
// la cosa por el camino que lleva a su sitio. Si se sale del camino, la cosa vuelve
// al principio y empieza otra vez. Al llegar al sitio bueno, la voz explica la relación
// ("Guardamos los juguetes en la caja."); al llegar a otro, dice cuál era y prueba otro.
//
// Los caminos son la misma curva desplazada hacia cada sitio, siempre en el mismo
// orden de izquierda a derecha, así que nunca se cruzan: solo comparten el arranque.
// La primera ronda es recta y las curvas suben poco a poco hasta el ajuste `curves`.

const W = 400;
const H = 560;
const START = { x: 200, y: 64 };
const END_Y = 482;
const PLACE_R = 44;
const ITEM_R = 38;
const SAMPLES = 160;
const WINDOW = 14; // puntos del camino que se miran alrededor del avance (no deja atajos)
const STEP = 4; // el trazo se rellena cada 4 unidades aunque el dedo vaya rápido
const AMPLITUDE = 46;
const COLORS = ['#f59e0b', '#3b82f6', '#ec4899', '#10b981'];

const placeById = Object.fromEntries(PLACES.map((p) => [p.id, p]));

const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Curvas de la ronda: la primera recta y luego más, hasta `max`.
const curvesFor = (round, rounds, max) => (rounds <= 1 ? max : Math.round(((round - 1) / (rounds - 1)) * max));

const buildPath = (endX, curves, sign) => {
  const pts = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES;
    const wiggle = curves ? sign * AMPLITUDE * Math.sin(curves * Math.PI * t) : 0;
    // Se separan pronto (1 - (1 - t)²) para que se vea bien qué camino lleva a cada sitio.
    const spread = 1 - (1 - t) ** 2;
    pts.push({ x: START.x + (endX - START.x) * spread + wiggle, y: START.y + (END_Y - START.y) * t });
  }
  const end = { x: endX, y: END_Y };
  // Se llega cuando el dedo entra en el círculo del sitio.
  const arriveIdx = pts.findIndex((p) => dist(p, end) < PLACE_R * 0.8);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return { pts, arriveIdx, d, end };
};

// No repite cosas en una partida mientras queden sin salir.
const newQuestion = (usedIds, options, curves) => {
  let candidates = PAIRS.filter((p) => !usedIds.includes(p.id));
  if (!candidates.length) candidates = PAIRS.filter((p) => p.id !== usedIds[usedIds.length - 1]);
  const pair = candidates[rand(candidates.length)];
  const others = shuffle(PLACES.filter((pl) => pl.id !== pair.to && !(pair.avoid || []).includes(pl.id)))
    .slice(0, options - 1)
    .map((pl) => pl.id);
  const places = shuffle([pair.to, ...others]);
  const n = places.length;
  const sign = Math.random() < 0.5 ? -1 : 1;
  const paths = places.map((placeId, i) => {
    const endX = n === 1 ? START.x : 62 + (i * (W - 124)) / (n - 1);
    return { placeId, color: COLORS[i % COLORS.length], ...buildPath(endX, curves, sign) };
  });
  return { pair, paths };
};

const ConnectPaths = ({ settings }) => {
  const { t } = useTranslation();
  const { rounds: ROUNDS, options: OPTIONS, curves: MAX_CURVES, pathWidth: TOL } = settings;
  const speak = useSpeech();
  const [q, setQ] = useResumeState('connectPaths', 'q', () => newQuestion([], OPTIONS, curvesFor(1, ROUNDS, MAX_CURVES)));
  const used = useRef([q.pair.id]);
  const [round, setRound] = useResumeState('connectPaths', 'round', 1);
  const [solved, setSolved] = useState(false);
  const [finished, setFinished] = useResumeState('connectPaths', 'finished', false);
  const [tried, setTried] = useState([]); // caminos que ya llevaron a un sitio que no era
  const [item, setItem] = useState(START); // dónde se dibuja la cosa
  const [dragging, setDragging] = useState(false);
  const [trail, setTrail] = useState(null); // { path, upTo }: trozo del camino ya recorrido
  const [shake, setShake] = useState(false);
  const svgRef = useRef(null);
  const drag = useRef(null); // { pointerId, last, alive: Map(path -> avance), moved }
  const timer = useRef(null);
  const shakeTimer = useRef(null);
  // Identifica el avance pendiente, para que un fin de frase tardío no avance dos veces.
  const pending = useRef(0);

  const itemName = (id) => t(`games.connectPaths.items.${id}`);
  const placeName = (id) => t(`games.connectPaths.places.${id}`);
  const prompt = t('games.connectPaths.prompt', { item: itemName(q.pair.id) });

  useEffect(() => {
    if (!finished) speak(prompt);
  }, [q, finished, prompt, speak]);

  useEffect(() => () => {
    pending.current += 1;
    clearTimeout(timer.current);
    clearTimeout(shakeTimer.current);
  }, []);

  const goBack = (withShake) => {
    drag.current = null;
    setDragging(false);
    setItem(START);
    setTrail(null);
    if (withShake) {
      setShake(true);
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), 450);
    }
  };

  const advance = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      speak(t('games.connectPaths.wellDone'));
      return;
    }
    const nextRound = round + 1;
    const next = newQuestion(used.current, OPTIONS, curvesFor(nextRound, ROUNDS, MAX_CURVES));
    used.current = used.current.length >= PAIRS.length ? [next.pair.id] : [...used.current, next.pair.id];
    setRound(nextRound);
    setQ(next);
    setSolved(false);
    setTried([]);
    setItem(START);
    setTrail(null);
  };

  const arrive = (pathIdx) => {
    const path = q.paths[pathIdx];
    drag.current = null;
    setDragging(false);
    if (path.placeId === q.pair.to) {
      setSolved(true);
      // Se queda encima de su sitio, sin taparlo.
      setItem({ x: path.end.x, y: path.end.y - PLACE_R - ITEM_R + 14 });
      setTrail({ path: pathIdx, upTo: SAMPLES });
      const id = ++pending.current;
      const go = () => {
        if (pending.current !== id) return;
        pending.current += 1;
        clearTimeout(timer.current);
        advance();
      };
      const spoke = speak(t('games.connectPaths.correct', { why: t(`games.connectPaths.why.${q.pair.id}`) }), {
        onEnd: () => { timer.current = setTimeout(go, 700); },
      });
      timer.current = setTimeout(go, spoke ? 6000 : 2600);
    } else {
      // Dice a dónde ha llegado, para que aprenda también de los fallos, y cierra ese camino.
      setTried((list) => (list.includes(pathIdx) ? list : [...list, pathIdx]));
      speak(t('games.connectPaths.wrongPlace', { place: placeName(path.placeId) }));
      goBack(true);
    }
  };

  const toSvg = (e) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  const onPointerDown = (e) => {
    if (solved || finished || drag.current) return;
    const p = toSvg(e);
    if (!p || dist(p, START) > ITEM_R + 12) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const alive = new Map();
    q.paths.forEach((_, i) => { if (!tried.includes(i)) alive.set(i, 0); });
    // Lo que sigue el camino es el centro de la cosa, aunque se coja por un lado.
    drag.current = { pointerId: e.pointerId, offset: { x: p.x - START.x, y: p.y - START.y }, last: START, alive, moved: 0 };
    setDragging(true);
  };

  // Mira un punto del dedo contra cada camino que sigue en juego.
  // Devuelve 'off' si ya no está en ninguno, el índice del camino si ha llegado a su sitio, o null.
  const track = (p) => {
    const { alive } = drag.current;
    for (const [i, progress] of alive) {
      const pts = q.paths[i].pts;
      let best = Infinity;
      let bestIdx = progress;
      for (let j = Math.max(0, progress - WINDOW); j <= Math.min(SAMPLES, progress + WINDOW); j++) {
        const d = dist(p, pts[j]);
        if (d < best) { best = d; bestIdx = j; }
      }
      if (best > TOL) alive.delete(i);
      else alive.set(i, bestIdx);
    }
    if (!alive.size) return 'off';
    for (const [i, progress] of alive) {
      if (progress >= q.paths[i].arriveIdx) return i;
    }
    return null;
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const finger = toSvg(e);
    if (!finger) return;
    const p = { x: finger.x - d.offset.x, y: finger.y - d.offset.y };
    const len = dist(d.last, p);
    d.moved += len;
    const steps = Math.max(1, Math.ceil(len / STEP));
    for (let s = 1; s <= steps; s++) {
      const sub = { x: d.last.x + ((p.x - d.last.x) * s) / steps, y: d.last.y + ((p.y - d.last.y) * s) / steps };
      const result = track(sub);
      if (result === 'off') {
        speak(t('games.connectPaths.offPath'));
        goBack(true);
        return;
      }
      if (result !== null) {
        arrive(result);
        return;
      }
    }
    d.last = p;
    setItem(p);
    // Pinta el camino que va más avanzado (al principio comparten el tramo).
    let lead = null;
    for (const [i, progress] of d.alive) if (!lead || progress > lead.upTo) lead = { path: i, upTo: progress };
    setTrail(lead);
  };

  const onPointerUp = (e) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    // Un toque sin arrastrar repite la pregunta; soltar a mitad vuelve al principio.
    if (d.moved < 8) speak(prompt);
    goBack(false);
  };

  const restart = () => {
    pending.current += 1;
    clearTimeout(timer.current);
    const first = newQuestion([], OPTIONS, curvesFor(1, ROUNDS, MAX_CURVES));
    used.current = [first.pair.id];
    setQ(first);
    setRound(1);
    setSolved(false);
    setTried([]);
    setFinished(false);
    goBack(false);
  };

  const roadWidth = Math.round(TOL * 1.5);
  const trailD = useMemo(() => {
    if (!trail) return '';
    const pts = q.paths[trail.path].pts.slice(0, trail.upTo + 1);
    return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  }, [trail, q]);

  const stars = (
    <div className="cp-stars" aria-label={t('games.connectPaths.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="cp">
        {stars}
        <div className="cp-trophy" role="img" aria-label={t('games.connectPaths.wellDone')}>🏆</div>
        <button type="button" className="cp-round-btn" onClick={restart} aria-label={t('games.connectPaths.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  return (
    <div className="cp">
      {stars}

      <button
        type="button"
        className={`cp-bubble${solved ? ' cp-bubble-solved' : ''}`}
        onClick={() => speak(prompt)}
        aria-label={`${t('games.connectPaths.listen')}: ${prompt}`}
      >
        <span aria-hidden="true">🔊</span>
        <span className="cp-bubble-text">{itemName(q.pair.id)}</span>
      </button>

      <svg
        ref={svgRef}
        className="cp-board"
        viewBox={`0 0 ${W} ${H}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="img"
        aria-label={t('games.connectPaths.boardLabel', { item: itemName(q.pair.id) })}
      >
        {q.paths.map((path, i) => {
          const off = tried.includes(i);
          return (
            <g key={`road-${i}`} className={off ? 'cp-road-off' : ''}>
              <path d={path.d} className="cp-road-edge" strokeWidth={roadWidth + 6} />
              <path d={path.d} className="cp-road" stroke={path.color} strokeWidth={roadWidth} />
              <path d={path.d} className="cp-road-dash" />
            </g>
          );
        })}

        {trail && <path d={trailD} className="cp-trail" strokeWidth={roadWidth * 0.55} />}

        {q.paths.map((path, i) => {
          const place = placeById[path.placeId];
          const off = tried.includes(i);
          const good = solved && path.placeId === q.pair.to;
          return (
            <g
              key={`place-${i}`}
              className={`cp-place${off ? ' cp-place-off' : ''}${good ? ' cp-place-good' : ''}`}
              transform={`translate(${path.end.x} ${path.end.y})`}
              onClick={() => { if (!dragging) speak(placeName(path.placeId)); }}
            >
              <title>{placeName(path.placeId)}</title>
              <circle r={PLACE_R} stroke={path.color} />
              {place.fruit ? (
                <>
                  <text className="cp-emoji" y={-10} fontSize={22}>🍌🍇🍊</text>
                  <path d="M-30,2 A30,26 0 0 0 30,2 Z" className="cp-bowl" />
                </>
              ) : (
                <text className="cp-emoji" fontSize={50}>{place.emoji}</text>
              )}
              {off && <text className="cp-emoji" x={26} y={-28} fontSize={22}>❌</text>}
            </g>
          );
        })}

        <g
          className={`cp-item${dragging ? ' cp-item-drag' : ''}${shake ? ' cp-item-shake' : ''}`}
          style={{ transform: `translate(${item.x}px, ${item.y}px)` }}
        >
          <circle r={ITEM_R} />
          <text className="cp-emoji" fontSize={46}>{q.pair.emoji}</text>
        </g>
        {!dragging && !solved && (
          <text className="cp-emoji cp-hand" x={START.x + 34} y={START.y + 44} fontSize={30} aria-hidden="true">👆</text>
        )}
      </svg>

      <p className="cp-why" aria-live="polite">{solved ? t(`games.connectPaths.why.${q.pair.id}`) : ''}</p>
    </div>
  );
};

const ConnectPathsWithSettings = () => (
  <GameSettingsGate gameId="connectPaths">{(settings) => <ConnectPaths settings={settings} />}</GameSettingsGate>
);

export default ConnectPathsWithSettings;
