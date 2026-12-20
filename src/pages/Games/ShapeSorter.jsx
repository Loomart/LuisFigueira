import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { useResumeState } from '../../lib/gameResume';
import './ShapeSorter.css';

// Para niños de 2-5 años: cada forma de color va a su contorno punteado.
// Se puede arrastrar o, si arrastrar cuesta, tocar la forma y luego el hueco.
// La voz dice el nombre de la forma al cogerla y al encajarla.

// Formas en orden de familiaridad: el ajuste `shapeCount` usa las N primeras.
// Nombres: games.shapeSorter.shapes.<id>
const SHAPES = [
  { id: 'circle', el: <circle cx="50" cy="50" r="40" /> },
  { id: 'square', el: <rect x="12" y="12" width="76" height="76" rx="4" /> },
  { id: 'triangle', el: <polygon points="50,10 92,88 8,88" /> },
  { id: 'star', el: <polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38" /> },
  { id: 'heart', el: <path d="M50 90 C10 58 6 32 22 20 C36 10 48 20 50 30 C52 20 64 10 78 20 C94 32 90 58 50 90Z" /> },
  { id: 'oval', el: <ellipse cx="50" cy="50" rx="42" ry="26" /> },
  { id: 'diamond', el: <polygon points="50,5 85,50 50,95 15,50" /> },
  { id: 'cross', el: <polygon points="36,8 64,8 64,36 92,36 92,64 64,64 64,92 36,92 36,64 8,64 8,36 36,36" /> },
  { id: 'pentagon', el: <polygon points="50,8 93,39 77,90 23,90 7,39" /> },
  { id: 'hexagon', el: <polygon points="50,6 89,28 89,72 50,94 11,72 11,28" /> },
  { id: 'octagon', el: <polygon points="32,8 68,8 92,32 92,68 68,92 32,92 8,68 8,32" /> },
  { id: 'trapezoid', el: <polygon points="28,20 72,20 94,80 6,80" /> },
];

// Colores vivos que se ven bien tanto en el tema claro como en el oscuro.
const COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#1abc9c', '#e84393', '#ff7675', '#00b8d4'];

// Distancia (en tamaños de hueco) a la que una forma soltada aún encaja.
const SNAP = 0.8;

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Ronda guardable (solo ids y colores, sin JSX): formas, orden de la bandeja y de los huecos.
const newRound = (size, poolSize) => {
  const colors = shuffle(COLORS);
  const pool = SHAPES.slice(0, Math.max(size, poolSize));
  const shapes = shuffle(pool).slice(0, size).map((sh, i) => ({ id: sh.id, color: colors[i] }));
  const ids = shapes.map((sh) => sh.id);
  return { shapes, order: shuffle(ids), slots: shuffle(ids) };
};

const BY_ID = Object.fromEntries(SHAPES.map((sh) => [sh.id, sh]));

const Svg = ({ shape, filled }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true" fill={filled ? shape.color : 'none'}
    stroke={filled ? 'rgba(0,0,0,0.25)' : shape.color} strokeWidth={filled ? 3 : 5}
    strokeDasharray={filled ? undefined : '9 6'} strokeLinejoin="round" strokeLinecap="round">
    {shape.el}
  </svg>
);

// Hueco donde cae la forma: el que está bajo el dedo o bajo el centro de la
// forma; si no, el más cercano a ese centro, si está lo bastante cerca.
const findSlot = (pointer, pieceRect) => {
  const center = { x: pieceRect.left + pieceRect.width / 2, y: pieceRect.top + pieceRect.height / 2 };
  const slots = [...document.querySelectorAll('[data-slot]')];
  let best = null;
  let bestDist = Infinity;
  for (const el of slots) {
    const r = el.getBoundingClientRect();
    const inside = (p) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
    if (inside(pointer) || inside(center)) return el.dataset.slot;
    const d = Math.hypot(center.x - (r.left + r.width / 2), center.y - (r.top + r.height / 2));
    if (d < bestDist && d < r.width * SNAP) {
      best = el.dataset.slot;
      bestDist = d;
    }
  }
  return best;
};

const ShapeSorter = ({ settings }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const size = settings.shapesPerRound;
  // Ronda y formas ya encajadas se recuerdan al salir y volver (lo demás es de un instante).
  const scope = `${size}-${settings.shapeCount}`;
  const [round, setRound] = useResumeState('shapeSorter', 'round', () => newRound(size, settings.shapeCount), scope);
  const [placed, setPlaced] = useResumeState('shapeSorter', 'placed', [], scope);
  const shapes = round.shapes.map((sh) => ({ ...BY_ID[sh.id], color: sh.color }));
  const byId = Object.fromEntries(shapes.map((sh) => [sh.id, sh]));
  const order = round.order.map((id) => byId[id]);
  const slotOrder = round.slots.map((id) => byId[id]);
  const [justPlaced, setJustPlaced] = useState(null);
  const [drag, setDrag] = useState(null); // { id, pointerId, x, y }
  const [selected, setSelected] = useState(null); // forma tocada, esperando su hueco
  const [wrong, setWrong] = useState(null);
  const start = useRef({ x: 0, y: 0 });
  const wrongTimer = useRef(null);

  const done = placed.length === shapes.length;
  const name = (id) => t(`games.shapeSorter.shapes.${id}`);

  // Instrucción hablada al empezar cada ronda.
  useEffect(() => {
    speak(t('games.shapeSorter.hint'));
  }, [round, speak, t]);

  useEffect(() => () => clearTimeout(wrongTimer.current), []);

  const tryPlace = (id, slotId) => {
    if (slotId === id) {
      setSelected(null);
      const total = placed.length + 1;
      setPlaced([...placed, id]);
      setJustPlaced(id);
      const said = t('games.shapeSorter.named', { shape: name(id) });
      speak(total === shapes.length ? `${said} ${t('games.shapeSorter.wellDone')}` : said);
      return;
    }
    // Si iba por toques, la forma sigue elegida para probar otro hueco.
    // Reinicia la sacudida aunque sea la misma forma dos veces seguidas.
    setWrong(null);
    requestAnimationFrame(() => setWrong(id));
    clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => setWrong(null), 450);
    speak(t('games.shapeSorter.tryAgain'));
  };

  const pick = (id) => {
    setSelected(id);
    speak(name(id));
  };

  const onDown = (e, id) => {
    if (drag || done) return; // un solo dedo a la vez
    e.currentTarget.setPointerCapture?.(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    setDrag({ id, pointerId: e.pointerId, x: 0, y: 0, moved: false });
    setWrong(null);
    if (selected !== id) {
      setSelected(null);
      speak(name(id));
    }
  };

  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const x = e.clientX - start.current.x;
    const y = e.clientY - start.current.y;
    setDrag({ ...drag, x, y, moved: drag.moved || Math.hypot(x, y) > 10 });
  };

  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const { id, moved } = drag;
    setDrag(null);
    if (!moved) {
      // Un toque sin arrastrar selecciona la forma (o la suelta si ya lo estaba).
      // El nombre ya se ha dicho al tocarla.
      setSelected(selected === id ? null : id);
      return;
    }
    const slotId = findSlot({ x: e.clientX, y: e.clientY }, e.currentTarget.getBoundingClientRect());
    if (slotId) tryPlace(id, slotId);
  };

  const onSlot = (slotId) => {
    if (drag || !selected || placed.includes(slotId)) return; // no mientras se arrastra
    tryPlace(selected, slotId);
  };

  const onKeyPiece = (e, id) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (selected === id) setSelected(null);
    else pick(id);
  };

  const reset = () => {
    setRound(newRound(size, settings.shapeCount));
    setPlaced([]);
    setJustPlaced(null);
    setSelected(null);
    setWrong(null);
  };

  return (
    <div
      className={`ss ${size > 6 ? 'ss-many' : ''}`}
      // Columnas: todas en una fila hasta 6; con más, dos filas. En pantallas estrechas se reparten solas.
      style={{ '--ss-cols': size <= 6 ? size : Math.ceil(size / 2) }}
    >
      <div className="ss-top">
        <button
          type="button"
          className="ss-round-btn"
          onClick={() => speak(t('games.shapeSorter.hint'))}
          aria-label={t('games.shapeSorter.listen')}
        >
          🔊
        </button>
        <div
          className="ss-stars"
          role="status"
          aria-label={t('games.shapeSorter.progress', { placed: placed.length, total: shapes.length })}
        >
          {shapes.map((sh, i) => (
            <span key={sh.id} className={i < placed.length ? 'on' : ''}>⭐</span>
          ))}
        </div>
      </div>

      <div className="ss-slots">
        {slotOrder.map((s) => {
          const isPlaced = placed.includes(s.id);
          const classes = ['ss-slot'];
          if (selected && !isPlaced) classes.push('ss-slot-open');
          if (justPlaced === s.id) classes.push('ss-pop');
          return (
            <button
              key={s.id}
              type="button"
              className={classes.join(' ')}
              data-slot={s.id}
              onClick={() => onSlot(s.id)}
              disabled={isPlaced}
              tabIndex={selected && !isPlaced ? 0 : -1}
              aria-label={isPlaced ? name(s.id) : t('games.shapeSorter.slot')}
            >
              <Svg shape={s} filled={isPlaced} />
            </button>
          );
        })}
      </div>

      {done ? (
        <div className="ss-done">
          <span className="ss-trophy" role="img" aria-label={t('games.shapeSorter.wellDone')}>🏆</span>
          <button type="button" className="ss-round-btn" onClick={reset} aria-label={t('games.shapeSorter.playAgain')}>
            🔄
          </button>
        </div>
      ) : (
        <div className="ss-tray">
          {order.map((s) => {
            const isPlaced = placed.includes(s.id);
            const isDrag = drag?.id === s.id;
            const classes = ['ss-piece'];
            if (isDrag) classes.push('ss-dragging');
            if (selected === s.id) classes.push('ss-selected');
            if (wrong === s.id) classes.push('ss-wrong');
            return (
              <div key={s.id} className="ss-cell">
                {!isPlaced && (
                  <div
                    data-id={s.id}
                    className={classes.join(' ')}
                    style={isDrag ? { transform: `translate(${drag.x}px, ${drag.y}px) scale(1.1)` } : undefined}
                    onPointerDown={(e) => onDown(e, s.id)}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={(e) => { if (e.pointerId === drag?.pointerId) setDrag(null); }}
                    onKeyDown={(e) => onKeyPiece(e, s.id)}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected === s.id}
                    aria-label={name(s.id)}
                  >
                    <Svg shape={s} filled />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const ShapeSorterWithSettings = () => (
  <GameSettingsGate gameId="shapeSorter">{(settings) => <ShapeSorter settings={settings} />}</GameSettingsGate>
);

export default ShapeSorterWithSettings;
