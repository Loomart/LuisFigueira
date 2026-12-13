import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './ShapeSorter.css';

const SHAPES = [
  { id: 'circle', el: <circle cx="50" cy="50" r="40" /> },
  { id: 'square', el: <rect x="12" y="12" width="76" height="76" rx="4" /> },
  { id: 'triangle', el: <polygon points="50,10 92,88 8,88" /> },
  { id: 'star', el: <polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38" /> },
  { id: 'hexagon', el: <polygon points="50,6 89,28 89,72 50,94 11,72 11,28" /> },
  { id: 'pentagon', el: <polygon points="50,8 93,39 77,90 23,90 7,39" /> },
  { id: 'diamond', el: <polygon points="50,5 85,50 50,95 15,50" /> },
  { id: 'octagon', el: <polygon points="32,8 68,8 92,32 92,68 68,92 32,92 8,68 8,32" /> },
  { id: 'cross', el: <polygon points="36,8 64,8 64,36 92,36 92,64 64,64 64,92 36,92 36,64 8,64 8,36 36,36" /> },
  { id: 'heart', el: <path d="M50 90 C10 58 6 32 22 20 C36 10 48 20 50 30 C52 20 64 10 78 20 C94 32 90 58 50 90Z" /> },
  { id: 'oval', el: <ellipse cx="50" cy="50" rx="42" ry="26" /> },
  { id: 'trapezoid', el: <polygon points="28,20 72,20 94,80 6,80" /> },
];

const COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#1abc9c', '#e84393', '#34495e', '#8d6e63'];

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const newRound = (size) => {
  const colors = shuffle(COLORS);
  return shuffle(SHAPES).slice(0, size).map((sh, i) => ({ ...sh, color: colors[i] }));
};

const Svg = ({ shape, filled }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true" fill={filled ? shape.color : 'none'}
    stroke={filled ? 'rgba(0,0,0,0.25)' : shape.color} strokeWidth={filled ? 3 : 4}
    strokeDasharray={filled ? undefined : '8 6'} strokeLinejoin="round">
    {shape.el}
  </svg>
);

const ShapeSorter = ({ settings }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [shapes, setShapes] = useState(() => newRound(settings.shapesPerRound));
  const [order, setOrder] = useState(() => shuffle(shapes));
  const [slotOrder, setSlotOrder] = useState(() => shuffle(shapes));
  const [placed, setPlaced] = useState([]);
  const [drag, setDrag] = useState(null); // { id, x, y }
  const [wrong, setWrong] = useState(null);
  const start = useRef({ x: 0, y: 0 });
  const misses = useRef({});
  const [hintId, setHintId] = useState(null);

  const done = placed.length === shapes.length;
  const name = (id) => t(`games.shapeSorter.shapes.${id}`);

  // Instrucción hablada al empezar cada ronda.
  useEffect(() => {
    speak(t('games.shapeSorter.hint'));
  }, [shapes, speak, t]);

  const onDown = (e, id) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    setDrag({ id, x: 0, y: 0 });
    setWrong(null);
  };

  const onMove = (e) => {
    if (!drag) return;
    setDrag({ ...drag, x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  };

  const onUp = (e) => {
    if (!drag) return;
    const slot = document.elementsFromPoint(e.clientX, e.clientY)
      .find((el) => el.dataset?.slot);
    if (slot && slot.dataset.slot === drag.id) {
      setPlaced((p) => [...p, drag.id]);
      setHintId(null);
      speak(placed.length + 1 === shapes.length
        ? `${name(drag.id)}! ${t('games.shapeSorter.wellDone')}`
        : `${name(drag.id)}!`);
    } else if (slot) {
      setWrong(drag.id);
      misses.current[drag.id] = (misses.current[drag.id] || 0) + 1;
      if (misses.current[drag.id] >= 2) setHintId(drag.id); // el hueco correcto pulsa
      speak(t('games.shapeSorter.tryAgain'));
    }
    setDrag(null);
  };

  const reset = () => {
    const next = newRound(settings.shapesPerRound);
    setShapes(next);
    setOrder(shuffle(next));
    setSlotOrder(shuffle(next));
    setPlaced([]);
    setWrong(null);
    setHintId(null);
    misses.current = {};
  };

  return (
    <div className="ss">
      <div className="ss-top">
        <button
          type="button"
          className="ss-round-btn"
          onClick={() => speak(t('games.shapeSorter.hint'))}
          aria-label={t('games.shapeSorter.listen')}
        >
          🔊
        </button>
        <div className="ss-stars" role="status" aria-label={`${placed.length}/${shapes.length}`}>
          {shapes.map((sh, i) => (
            <span key={sh.id} className={i < placed.length ? 'on' : ''}>⭐</span>
          ))}
        </div>
      </div>

      <div className="ss-slots">
        {slotOrder.map((s) => (
          <div key={s.id} className={`ss-slot ${hintId === s.id ? 'ss-hint' : ''}`} data-slot={s.id}>
            <Svg shape={s} filled={placed.includes(s.id)} />
          </div>
        ))}
      </div>

      <div className="ss-tray">
        {order.map((s) => {
          const isPlaced = placed.includes(s.id);
          const isDrag = drag?.id === s.id;
          return (
            <div key={s.id} className="ss-cell">
              {!isPlaced && (
                <div
                  className={`ss-piece ${isDrag ? 'ss-dragging' : ''} ${wrong === s.id ? 'ss-wrong' : ''}`}
                  style={isDrag ? { transform: `translate(${drag.x}px, ${drag.y}px)` } : undefined}
                  onPointerDown={(e) => onDown(e, s.id)}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={() => setDrag(null)}
                  role="img"
                  aria-label={t(`games.shapeSorter.shapes.${s.id}`)}
                >
                  <Svg shape={s} filled />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {done && (
        <div className="ss-done">
          <span className="ss-trophy" role="img" aria-label={t('games.shapeSorter.wellDone')}>🏆</span>
          <button type="button" className="ss-round-btn" onClick={reset} aria-label={t('games.shapeSorter.playAgain')}>
            🔄
          </button>
        </div>
      )}
    </div>
  );
};

const ShapeSorterWithSettings = () => (
  <GameSettingsGate gameId="shapeSorter">{(settings) => <ShapeSorter settings={settings} />}</GameSettingsGate>
);

export default ShapeSorterWithSettings;
