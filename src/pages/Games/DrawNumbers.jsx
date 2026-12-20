import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeState } from '../../lib/gameResume';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './DrawNumbers.css';

// Juego para 3-6 años: se muestra un camino de puntos con la forma del número
// (o de la vocal) y el niño lo repasa con el dedo o el ratón.
// - Cada trazo tiene un punto verde de inicio con su número y una flecha.
// - Los puntos se vuelven verdes al pasar cerca: se ve lo que falta.
// - Al levantar el dedo, si ya está todo repasado, se da por bueno solo
//   (el botón ✔ sigue ahí para quien quiera pulsarlo).
// Las formas están dibujadas a mano (no con una fuente), así la guía, la
// comprobación y las flechas coinciden en todos los navegadores.
const SIZE = 400;
const TRACK = 68; // ancho del camino gris
const HIT = TRACK / 2; // un punto del camino cuenta como repasado si hay tinta a esta distancia
const OFF_TRACK = TRACK / 2 + 18; // tinta más lejos que esto cuenta como "fuera"
const MAX_OUTSIDE = 0.3; // proporción de tinta fuera permitida (garabatear todo el cuadro da ~0.5)
const STEP = 5; // separación (px) entre puntos de muestreo del camino
const DOT_EVERY = 5; // se dibuja un punto guía cada DOT_EVERY muestras (~25 px)
const COLORS = [
  { id: 'red', hex: '#e74c3c' },
  { id: 'blue', hex: '#3498db' },
  { id: 'green', hex: '#2ecc71' },
  { id: 'yellow', hex: '#f1c40f' },
  { id: 'purple', hex: '#9b59b6' },
];

// --- Formas: cada símbolo es una lista de trazos, en el orden en que se escriben.
const pts = (...n) => {
  const out = [];
  for (let i = 0; i < n.length; i += 2) out.push({ x: n[i], y: n[i + 1] });
  return out;
};
// Arco de elipse de a0 a a1 (grados; 0 = derecha, 90 = abajo).
const arc = (cx, cy, rx, ry, a0, a1) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 4));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
  });
};
// Reparte puntos cada STEP px a lo largo de la línea.
const densify = (line) => {
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.ceil(len / STEP);
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
};

const RAW_SHAPES = {
  0: [arc(200, 200, 90, 140, -90, -450)],
  1: [pts(150, 120, 210, 60, 210, 340)],
  2: [[...arc(200, 140, 80, 80, -165, 25), ...pts(115, 340, 295, 340)]],
  3: [[...arc(195, 128, 68, 68, -150, 90), ...arc(195, 268, 74, 72, -90, 150)]],
  4: [pts(225, 60, 110, 250, 300, 250), pts(240, 140, 240, 340)],
  5: [[...pts(150, 60, 140, 185), ...arc(200, 258, 88, 85, -140, 145)], pts(150, 60, 280, 60)],
  6: [[...arc(275, 245, 150, 185, -100, -180), ...arc(200, 262, 80, 78, 180, -180)]],
  7: [pts(110, 60, 290, 60, 170, 340)],
  8: [arc(200, 128, 66, 64, -90, -450), arc(200, 266, 80, 74, -90, -450)],
  9: [[...arc(195, 138, 78, 78, 0, -360), ...pts(262, 340)]],
  A: [pts(200, 60, 100, 340), pts(200, 60, 300, 340), pts(140, 232, 260, 232)],
  E: [pts(280, 60, 130, 60, 130, 340, 280, 340), pts(130, 200, 255, 200)],
  I: [pts(200, 60, 200, 340)],
  O: [arc(200, 200, 115, 140, -90, -450)],
  U: [[...pts(110, 60, 110, 235), ...arc(200, 235, 90, 105, 180, 0), ...pts(290, 60)]],
};
const SHAPES = Object.fromEntries(Object.entries(RAW_SHAPES).map(([k, strokes]) => [k, strokes.map(densify)]));

const SETS = {
  numbers: Array.from({ length: 10 }, (_, i) => String(i)),
  vowels: ['A', 'E', 'I', 'O', 'U'],
};
const MODES = [
  { id: 'numbers', icon: '🔢' },
  { id: 'vowels', icon: '🔤' },
];

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Baraja: no se repite un símbolo hasta haber salido todos, ni dos seguidos.
const takeSymbol = (deck, mode, prev) => {
  if (!deck.current.length) {
    let next = shuffle(SETS[mode]);
    if (next.length > 1 && next[0] === prev) next = [...next.slice(1), next[0]];
    deck.current = next;
  }
  return deck.current.shift();
};

const emptyCoverage = (symbol) => SHAPES[symbol].map((s) => new Uint8Array(s.length));

// Dibuja el camino: carril gris, puntos (verdes si ya están repasados),
// y el punto de inicio numerado con una flecha en cada trazo pendiente.
const drawGuide = (ctx, symbol, coverage, minCoverage) => {
  const strokes = SHAPES[symbol];
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = 'rgba(128, 140, 170, 0.22)';
  ctx.lineWidth = TRACK;
  strokes.forEach((s) => {
    ctx.beginPath();
    s.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  });

  // Donde el camino pasa dos veces (el 6, el 8...) no se pintan puntos encimados.
  const placed = [];
  strokes.forEach((s, si) => {
    s.forEach((p, i) => {
      if (i % DOT_EVERY && i !== s.length - 1) return;
      if (placed.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 14)) return;
      placed.push(p);
      const on = coverage[si][i];
      ctx.fillStyle = on ? '#2ecc71' : 'rgba(110, 122, 150, 0.95)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, on ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Inicio de cada trazo que aún falta; el primero pendiente, más grande.
  const done = (si) => strokeFraction(coverage[si]) >= minCoverage;
  const firstPending = strokes.findIndex((_, si) => !done(si));
  // Se pintan al revés para que el trazo activo quede encima (p. ej. el 5,
  // cuyos dos trazos empiezan en el mismo punto).
  strokes.map((s, si) => [s, si]).reverse().forEach(([s, si]) => {
    if (done(si)) return;
    const active = si === firstPending;
    const start = s[0];
    const ahead = s[Math.min(s.length - 1, 9)];
    const ang = Math.atan2(ahead.y - start.y, ahead.x - start.x);
    ctx.globalAlpha = active ? 1 : 0.55;

    // Flecha: indica hacia dónde ir.
    const tip = s[Math.min(s.length - 1, 15)];
    const base = s[Math.min(s.length - 1, 11)];
    const tAng = Math.atan2(tip.y - base.y, tip.x - base.x);
    ctx.fillStyle = '#27ae60';
    ctx.beginPath();
    ctx.moveTo(tip.x + 16 * Math.cos(tAng), tip.y + 16 * Math.sin(tAng));
    ctx.lineTo(tip.x + 13 * Math.cos(tAng + 2.4), tip.y + 13 * Math.sin(tAng + 2.4));
    ctx.lineTo(tip.x + 13 * Math.cos(tAng - 2.4), tip.y + 13 * Math.sin(tAng - 2.4));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(start.x + 20 * Math.cos(ang), start.y + 20 * Math.sin(ang));
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();

    const r = active ? 20 : 15;
    ctx.fillStyle = '#2ecc71';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(start.x, start.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (strokes.length > 1) {
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${active ? 22 : 17}px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(si + 1), start.x, start.y + 1);
    }
    ctx.globalAlpha = 1;
  });
};

function strokeFraction(arr) {
  let n = 0;
  for (let i = 0; i < arr.length; i++) n += arr[i];
  return n / arr.length;
}

const DrawNumbers = ({ settings }) => {
  const { t } = useTranslation();
  const ROUNDS = settings.rounds;
  const BRUSH = settings.brushSize;
  const MIN_COVERAGE = settings.minCoverage / 100;
  const speak = useSpeech();
  const guideRef = useRef(null);
  const drawRef = useRef(null);
  const pointer = useRef(null); // puntero que está dibujando (ignora un segundo dedo)
  const last = useRef(null);
  const timer = useRef(null);
  const pending = useRef(0); // evita que un fin de frase tardío avance dos veces
  const deck = useRef(null);
  const coverage = useRef(null);
  const ink = useRef({ total: 0, outside: 0 });

  // Modo, símbolo, ronda, baraja, color y final se recuerdan al salir y volver
  // (el trazo a medias no: se repasa de nuevo el mismo símbolo).
  const [mode, setMode] = useResumeState('drawNumbers', 'mode', 'numbers', ROUNDS);
  // Inicializador sin efectos (StrictMode lo llama dos veces): baraja inicial.
  const [first] = useState(() => shuffle(SETS.numbers));
  const [savedDeck, setSavedDeck] = useResumeState('drawNumbers', 'deck', () => first.slice(1), ROUNDS);
  if (deck.current === null) deck.current = savedDeck.slice();
  const [symbol, setSymbol] = useResumeState('drawNumbers', 'symbol', first[0], ROUNDS);
  const [round, setRound] = useResumeState('drawNumbers', 'round', 1, ROUNDS);
  const [color, setColor] = useResumeState('drawNumbers', 'color', COLORS[0].hex, ROUNDS);
  const [status, setStatus] = useState('idle'); // idle | ok | retry (falta camino) | messy (mucha tinta fuera)
  const [hasInk, setHasInk] = useState(false);
  const [finished, setFinished] = useResumeState('drawNumbers', 'finished', false, ROUNDS);

  if (!coverage.current || coverage.current.symbol !== symbol) {
    coverage.current = { symbol, strokes: emptyCoverage(symbol) };
  }

  const word = (s) => (mode === 'numbers' ? t(`games.numbers.words.${s}`) : s);
  const promptText = () => t(mode === 'numbers' ? 'games.drawNumbers.prompt' : 'games.drawNumbers.promptVowel', { number: word(symbol), letter: symbol });

  const redrawGuide = useCallback(() => {
    const g = guideRef.current?.getContext('2d');
    if (g) drawGuide(g, symbol, coverage.current.strokes, MIN_COVERAGE);
  }, [symbol, MIN_COVERAGE]);

  const clearDrawing = useCallback(() => {
    drawRef.current?.getContext('2d').clearRect(0, 0, SIZE, SIZE);
    coverage.current = { symbol, strokes: emptyCoverage(symbol) };
    ink.current = { total: 0, outside: 0 };
    pointer.current = null;
    setHasInk(false);
    redrawGuide();
  }, [symbol, redrawGuide]);

  // Guía nueva en cuanto cambia el símbolo (antes de pintar, sin parpadeo).
  useLayoutEffect(() => {
    if (!finished) redrawGuide();
  }, [redrawGuide, finished]);

  // Petición hablada al cambiar de símbolo.
  useEffect(() => {
    if (!finished) speak(promptText());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, mode, round, finished, speak, t]);

  useEffect(() => () => {
    pending.current += 1;
    clearTimeout(timer.current);
  }, []);

  const pos = (e) => {
    const r = drawRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * SIZE,
      y: ((e.clientY - r.top) / r.height) * SIZE,
    };
  };

  // Marca los puntos del camino cercanos a p y cuenta si la tinta se sale.
  const track = (p) => {
    const strokes = SHAPES[symbol];
    let nearest = Infinity;
    strokes.forEach((s, si) => {
      const cov = coverage.current.strokes[si];
      for (let i = 0; i < s.length; i++) {
        const d = Math.hypot(s[i].x - p.x, s[i].y - p.y);
        if (d < nearest) nearest = d;
        if (d <= HIT) cov[i] = 1;
      }
    });
    ink.current.total += 1;
    if (nearest > OFF_TRACK) ink.current.outside += 1;
  };

  const trackSegment = (a, b) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / STEP));
    for (let k = 1; k <= n; k++) track({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  };

  const isComplete = () => coverage.current.strokes.every((c) => strokeFraction(c) >= MIN_COVERAGE);
  const isTidy = () => ink.current.total > 0 && ink.current.outside / ink.current.total <= MAX_OUTSIDE;

  const onDown = (e) => {
    if (status === 'ok' || pointer.current !== null) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointer.current = e.pointerId;
    if (status !== 'idle') setStatus('idle');
    const p = pos(e);
    last.current = p;
    const ctx = drawRef.current.getContext('2d');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, BRUSH / 2, 0, Math.PI * 2);
    ctx.fill();
    track(p);
    redrawGuide();
    setHasInk(true);
  };

  const onMove = (e) => {
    if (pointer.current !== e.pointerId) return;
    const p = pos(e);
    const ctx = drawRef.current.getContext('2d');
    ctx.strokeStyle = color;
    ctx.lineWidth = BRUSH;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    trackSegment(last.current, p);
    last.current = p;
    redrawGuide();
  };

  const advance = () => {
    if (round >= ROUNDS) {
      // La felicitación de la última ronda ya ha sonado: no se repite.
      setFinished(true);
      return;
    }
    const next = takeSymbol(deck, mode, symbol);
    setSavedDeck(deck.current.slice());
    coverage.current = { symbol: next, strokes: emptyCoverage(next) };
    setRound(round + 1);
    setSymbol(next);
    setStatus('idle');
    drawRef.current?.getContext('2d').clearRect(0, 0, SIZE, SIZE);
    ink.current = { total: 0, outside: 0 };
    pointer.current = null;
    setHasInk(false);
  };

  const succeed = () => {
    setStatus('ok');
    // Pasa al siguiente cuando la voz termina, con un tope por si no avisa.
    const id = ++pending.current;
    const go = () => {
      if (pending.current !== id) return;
      pending.current += 1;
      clearTimeout(timer.current);
      advance();
    };
    const spoke = speak(`${word(symbol)}! ${t('games.drawNumbers.wellDone')}`, {
      onEnd: () => { timer.current = setTimeout(go, 700); },
    });
    timer.current = setTimeout(go, spoke ? 6000 : 2200);
  };

  // Demasiada tinta fuera del camino: se borra y se vuelve a empezar.
  const retryMessy = () => {
    setStatus('messy');
    speak(t('games.drawNumbers.tryAgainMessy'));
    clearDrawing();
  };

  // Al levantar el dedo: si ya está todo repasado, se comprueba solo.
  const onUp = (e) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    if (status === 'ok' || !isComplete()) return;
    if (isTidy()) succeed();
    else retryMessy();
  };

  // Gesto interrumpido por el navegador: no cuenta como levantar el dedo.
  const onCancel = (e) => {
    if (pointer.current === e.pointerId) pointer.current = null;
  };

  const check = () => {
    // Mientras un dedo sigue dibujando, ✔ no hace nada (lo decide al levantarlo).
    if (!hasInk || status === 'ok' || pointer.current !== null) return;
    if (!isTidy()) retryMessy();
    else if (!isComplete()) {
      setStatus('retry');
      speak(t('games.drawNumbers.tryAgain'));
    } else succeed();
  };

  const restart = (m = mode) => {
    pending.current += 1;
    clearTimeout(timer.current);
    if (m !== mode) deck.current = [];
    const next = takeSymbol(deck, m, symbol);
    setSavedDeck(deck.current.slice());
    coverage.current = { symbol: next, strokes: emptyCoverage(next) };
    setMode(m);
    setSymbol(next);
    setRound(1);
    setStatus('idle');
    setFinished(false);
    drawRef.current?.getContext('2d').clearRect(0, 0, SIZE, SIZE);
    ink.current = { total: 0, outside: 0 };
    pointer.current = null;
    setHasInk(false);
  };

  const stars = (
    <div className="dn-stars" role="img" aria-label={t('games.numbers.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (status === 'ok' && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  const modes = (
    <div className="dn-modes" role="group" aria-label={t('games.drawNumbers.mode')}>
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          className={`dn-mode ${m.id === mode ? 'sel' : ''}`}
          onClick={() => m.id !== mode && restart(m.id)}
          aria-pressed={m.id === mode}
          aria-label={t(`games.drawNumbers.modes.${m.id}`)}
        >
          {m.icon}
        </button>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="dn">
        {modes}
        {stars}
        <div className="dn-trophy" role="img" aria-label={t('games.drawNumbers.wellDone')}>🏆</div>
        <button type="button" className="dn-btn" onClick={() => restart()} aria-label={t('games.drawNumbers.playAgain')}>🔄</button>
      </div>
    );
  }

  return (
    <div className="dn">
      {modes}
      {stars}

      <div className="dn-top">
        <button
          type="button"
          className="dn-btn"
          onClick={() => { if (status !== 'ok') speak(promptText()); }}
          aria-label={t('games.drawNumbers.listen')}
        >
          🔊
        </button>
        <span className="dn-digit" aria-hidden="true">{symbol}</span>
      </div>

      <div className={`dn-board ${status === 'ok' ? 'dn-ok' : ''} ${status === 'retry' || status === 'messy' ? 'dn-retry' : ''}`}>
        <canvas ref={guideRef} width={SIZE} height={SIZE} className="dn-canvas" aria-hidden="true" />
        <canvas
          ref={drawRef}
          width={SIZE}
          height={SIZE}
          className="dn-canvas dn-draw"
          role="img"
          aria-label={t(mode === 'numbers' ? 'games.drawNumbers.canvas' : 'games.drawNumbers.canvasVowel', { number: symbol, letter: symbol })}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onCancel}
        />
        {status === 'ok' && <div className="dn-burst" aria-hidden="true">🎉</div>}
      </div>

      <div className="dn-colors" role="group" aria-label={t('games.drawNumbers.colors')}>
        {COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`dn-color ${c.hex === color ? 'sel' : ''}`}
            style={{ background: c.hex }}
            onClick={() => setColor(c.hex)}
            aria-pressed={c.hex === color}
            aria-label={t(`games.colors.names.${c.id}`)}
          />
        ))}
      </div>

      <div className="dn-actions">
        <button type="button" className="dn-btn" onClick={() => { clearDrawing(); setStatus('idle'); }} aria-label={t('games.drawNumbers.clear')} disabled={status === 'ok' || !hasInk}>🧽</button>
        <button type="button" className="dn-btn dn-check" onClick={check} aria-label={t('games.drawNumbers.check')} disabled={!hasInk || status === 'ok'}>✔️</button>
      </div>

      <div className="dn-celebrate" aria-live="polite">
        {status === 'ok' ? t('games.drawNumbers.wellDone') : status === 'retry' ? t('games.drawNumbers.tryAgain') : status === 'messy' ? t('games.drawNumbers.tryAgainMessy') : ''}
      </div>
    </div>
  );
};

const DrawNumbersWithSettings = () => (
  <GameSettingsGate gameId="drawNumbers">{(settings) => <DrawNumbers settings={settings} />}</GameSettingsGate>
);

export default DrawNumbersWithSettings;
