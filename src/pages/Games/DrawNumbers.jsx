import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './DrawNumbers.css';

// Juego para 3-6 años: se muestra un número punteado y el niño lo dibuja
// encima con el dedo o el ratón. Al pulsar ✔ se comprueba, de forma
// generosa, que haya cubierto el número sin pintar fuera de él.
const SIZE = 400;
const COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6'];
const MAX_OUTSIDE = 0.45;

const SETS = {
  numbers: Array.from({ length: 10 }, (_, i) => String(i)),
  vowels: ['A', 'E', 'I', 'O', 'U'],
};
const MODES = [
  { id: 'numbers', icon: '🔢' },
  { id: 'vowels', icon: '🔤' },
];

const nextSymbol = (mode, prev) => {
  const set = SETS[mode];
  let s = set[Math.floor(Math.random() * set.length)];
  while (s === prev) s = set[Math.floor(Math.random() * set.length)];
  return s;
};

const FONT = `bold 340px "Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif`;

const drawGlyph = (ctx, digit, mode, brush) => {
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const y = SIZE * 0.8;
  if (mode === 'guide') {
    ctx.fillStyle = 'rgba(120, 130, 150, 0.18)';
    ctx.fillText(String(digit), SIZE / 2, y);
    ctx.setLineDash([4, 16]);
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(90, 100, 120, 0.85)';
    ctx.strokeText(String(digit), SIZE / 2, y);
    ctx.setLineDash([]);
  } else {
    // Máscara tolerante: relleno + contorno grueso.
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brush;
    ctx.fillText(String(digit), SIZE / 2, y);
    ctx.strokeText(String(digit), SIZE / 2, y);
  }
};

// Devuelve true si el dibujo cubre el número sin salirse demasiado.
const checkDrawing = (digit, drawCanvas, brush, minCoverage) => {
  const mask = document.createElement('canvas');
  mask.width = SIZE;
  mask.height = SIZE;
  const mctx = mask.getContext('2d');
  drawGlyph(mctx, digit, 'mask', brush);
  const m = mctx.getImageData(0, 0, SIZE, SIZE).data;
  const d = drawCanvas.getContext('2d').getImageData(0, 0, SIZE, SIZE).data;

  // Cobertura: usamos el relleno fino (sin el contorno grueso) como objetivo.
  const core = document.createElement('canvas');
  core.width = SIZE;
  core.height = SIZE;
  const cctx = core.getContext('2d');
  cctx.font = FONT;
  cctx.textAlign = 'center';
  cctx.fillStyle = '#000';
  cctx.fillText(String(digit), SIZE / 2, SIZE * 0.8);
  const c = cctx.getImageData(0, 0, SIZE, SIZE).data;

  let target = 0;
  let hit = 0;
  let ink = 0;
  let outside = 0;
  for (let y = 0; y < SIZE; y += 2) {
    for (let x = 0; x < SIZE; x += 2) {
      const a = (y * SIZE + x) * 4 + 3;
      const inked = d[a] > 40;
      if (c[a] > 128) {
        target++;
        // Cuenta como cubierto si hay tinta cerca (el trazo es más fino que el número).
        if (inked) hit++;
      }
      if (inked) {
        ink++;
        if (m[a] < 128) outside++;
      }
    }
  }
  if (!target || !ink) return false;
  return hit / target >= minCoverage && outside / ink <= MAX_OUTSIDE;
};

const DrawNumbers = ({ settings }) => {
  const { t } = useTranslation();
  const ROUNDS = settings.rounds;
  const BRUSH = settings.brushSize;
  const speak = useSpeech();
  const guideRef = useRef(null);
  const drawRef = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const timer = useRef(null);

  const [mode, setMode] = useState('numbers');
  const [digit, setDigit] = useState(() => nextSymbol('numbers', ''));
  const [round, setRound] = useState(1);
  const [color, setColor] = useState(COLORS[0]);
  const [status, setStatus] = useState('idle'); // idle | ok | retry
  const [hasInk, setHasInk] = useState(false);
  const [finished, setFinished] = useState(false);

  const word = (s) => (mode === 'numbers' ? t(`games.numbers.words.${s}`) : s);
  const promptText = () => t(mode === 'numbers' ? 'games.drawNumbers.prompt' : 'games.drawNumbers.promptVowel', { number: word(digit), letter: digit });

  const clearDrawing = useCallback(() => {
    drawRef.current?.getContext('2d').clearRect(0, 0, SIZE, SIZE);
    setHasInk(false);
  }, []);

  // Guía y petición hablada al cambiar de número.
  useEffect(() => {
    if (finished) return;
    const g = guideRef.current?.getContext('2d');
    if (g) drawGlyph(g, digit, 'guide', BRUSH);
    speak(promptText());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digit, mode, finished, speak, t]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const pos = (e) => {
    const r = drawRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * SIZE,
      y: ((e.clientY - r.top) / r.height) * SIZE,
    };
  };

  const dot = (p) => {
    const ctx = drawRef.current.getContext('2d');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, BRUSH / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const onDown = (e) => {
    if (status === 'ok') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    setStatus('idle');
    const p = pos(e);
    last.current = p;
    dot(p);
    setHasInk(true);
  };

  const onMove = (e) => {
    if (!drawing.current) return;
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
    last.current = p;
  };

  const onUp = () => {
    drawing.current = false;
  };

  const advance = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      speak(t('games.drawNumbers.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    setDigit((d) => nextSymbol(mode, d));
    setStatus('idle');
    clearDrawing();
  };

  const check = () => {
    if (!hasInk || status === 'ok') return;
    if (checkDrawing(digit, drawRef.current, BRUSH, settings.minCoverage / 100)) {
      setStatus('ok');
      speak(`${word(digit)}! ${t('games.drawNumbers.wellDone')}`);
      timer.current = setTimeout(advance, 2200);
    } else {
      setStatus('retry');
      speak(t('games.drawNumbers.tryAgain'));
    }
  };

  const restart = (m = mode) => {
    clearTimeout(timer.current);
    setMode(m);
    setDigit(nextSymbol(m, ''));
    setRound(1);
    setStatus('idle');
    setHasInk(false);
    setFinished(false);
    clearDrawing();
  };

  const stars = (
    <div className="dn-stars" aria-label={t('games.numbers.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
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
          onClick={() => speak(promptText())}
          aria-label={t('games.drawNumbers.listen')}
        >
          🔊
        </button>
        <span className="dn-digit" aria-hidden="true">{digit}</span>
      </div>

      <div className={`dn-board ${status === 'ok' ? 'dn-ok' : ''} ${status === 'retry' ? 'dn-retry' : ''}`}>
        <canvas ref={guideRef} width={SIZE} height={SIZE} className="dn-canvas" aria-hidden="true" />
        <canvas
          ref={drawRef}
          width={SIZE}
          height={SIZE}
          className="dn-canvas dn-draw"
          role="img"
          aria-label={t(mode === 'numbers' ? 'games.drawNumbers.canvas' : 'games.drawNumbers.canvasVowel', { number: digit, letter: digit })}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
      </div>

      <div className="dn-colors" role="group" aria-label={t('games.drawNumbers.colors')}>
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className={`dn-color ${c === color ? 'sel' : ''}`}
            style={{ background: c }}
            onClick={() => setColor(c)}
            aria-pressed={c === color}
            aria-label={c}
          />
        ))}
      </div>

      <div className="dn-actions">
        <button type="button" className="dn-btn" onClick={() => { clearDrawing(); setStatus('idle'); }} aria-label={t('games.drawNumbers.clear')} disabled={status === 'ok'}>🧽</button>
        <button type="button" className="dn-btn dn-check" onClick={check} aria-label={t('games.drawNumbers.check')} disabled={!hasInk || status === 'ok'}>✔️</button>
      </div>

      <div className="dn-celebrate" aria-live="polite">
        {status === 'ok' ? '🎉' : status === 'retry' ? t('games.drawNumbers.tryAgain') : ''}
      </div>
    </div>
  );
};

const DrawNumbersWithSettings = () => (
  <GameSettingsGate gameId="drawNumbers">{(settings) => <DrawNumbers settings={settings} />}</GameSettingsGate>
);

export default DrawNumbersWithSettings;
