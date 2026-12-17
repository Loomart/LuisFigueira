import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './SpotTheDifference.css';

// Para niños de 5 años: dos dibujos casi iguales, uno junto al otro.
// La voz dice "¡Busca las 3 diferencias!" y el niño toca donde ve algo distinto,
// en cualquiera de los dos dibujos. Cada acierto se rodea en los dos dibujos y la
// voz cuenta ("1", "2"...). Si tarda o falla varias veces, una diferencia late.
//
// Los dibujos se componen con un fondo SVG y emojis colocados encima, así que las
// diferencias salen al azar en cada ronda: algo que falta, algo que cambia por otra
// cosa o algo que cambia de color (en uno de los dos dibujos, también al azar).

const W = 400;
const H = 300;

// Fondos de cada escena (coordenadas del viewBox 400x300).
const sky = (color = '#bae6fd') => <rect width={W} height={H} fill={color} />;

const BACKGROUNDS = {
  park: (
    <>
      {sky()}
      <path d="M0 175 Q100 140 200 170 T400 160 V300 H0 Z" fill="#86efac" />
      <path d="M0 230 Q150 205 260 225 T400 220 V300 H0 Z" fill="#4ade80" />
    </>
  ),
  beach: (
    <>
      {sky()}
      <rect y="125" width={W} height="75" fill="#38bdf8" />
      <path d="M0 150 Q50 140 100 150 T200 150 T300 150 T400 150" stroke="#e0f2fe" strokeWidth="3" fill="none" />
      <path d="M0 200 Q100 185 200 198 T400 192 V300 H0 Z" fill="#fde68a" />
    </>
  ),
  farm: (
    <>
      {sky()}
      <path d="M0 155 Q120 130 240 150 T400 140 V300 H0 Z" fill="#a3e635" />
      <path d="M0 240 H400" stroke="#a16207" strokeWidth="4" strokeDasharray="14 8" />
    </>
  ),
  space: (
    <>
      {sky('#1e1b4b')}
      {[[20, 20], [130, 30], [250, 20], [380, 100], [30, 230], [160, 110], [260, 120], [350, 210], [200, 230], [90, 100], [280, 180], [15, 290]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#fef9c3" />
      ))}
    </>
  ),
  sea: (
    <>
      <defs>
        <linearGradient id="std-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7dd3fc" />
          <stop offset="1" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#std-sea)" />
      <path d="M0 255 Q100 240 200 252 T400 248 V300 H0 Z" fill="#fcd34d" />
    </>
  ),
  kitchen: (
    <>
      {sky('#fef3c7')}
      <rect x="150" y="25" width="100" height="90" rx="6" fill="#bae6fd" stroke="#a16207" strokeWidth="6" />
      <path d="M200 25 V115 M150 70 H250" stroke="#a16207" strokeWidth="4" />
      <rect y="190" width={W} height="110" fill="#d97706" />
      <rect y="190" width={W} height="10" fill="#b45309" />
    </>
  ),
};

// Cosas de cada escena: [id, emoji, x, y, tamaño, cambio por (o null), puede cambiar de color].
// Los cambios no usan emojis que ya estén en la escena.
const SCENES = {
  park: [
    ['sun', '☀️', 345, 45, 46, '🌙', true],
    ['cloud', '☁️', 90, 40, 44, null, false],
    ['cloud2', '☁️', 220, 55, 36, null, false],
    ['bird', '🐦', 270, 105, 30, '🦆', true],
    ['kite', '🪁', 55, 110, 38, '🎈', true],
    ['tree', '🌳', 110, 175, 80, '🌲', true],
    ['butterfly', '🦋', 195, 140, 30, '🐝', true],
    ['house', '🏠', 310, 170, 70, '🏰', true],
    ['dog', '🐶', 200, 230, 46, '🐱', true],
    ['ball', '⚽', 260, 262, 30, '🏀', false],
    ['flower', '🌷', 40, 255, 36, '🌻', true],
    ['flower2', '🌼', 370, 265, 32, '🌹', true],
    ['mushroom', '🍄', 125, 268, 30, '🐌', true],
  ],
  beach: [
    ['sun', '☀️', 55, 45, 44, '🌙', true],
    ['cloud', '☁️', 190, 40, 40, null, false],
    ['bird', '🐦', 300, 60, 30, '🦜', true],
    ['boat', '⛵', 250, 140, 46, '🚤', true],
    ['dolphin', '🐬', 110, 160, 40, '🐳', true],
    ['palm', '🌴', 360, 180, 80, '🌵', true],
    ['umbrella', '⛱️', 200, 215, 60, null, true],
    ['crab', '🦀', 70, 250, 36, '🐢', true],
    ['bucket', '🪣', 145, 265, 34, '⚽', true],
    ['icecream', '🍦', 250, 268, 32, '🍉', true],
    ['shell', '🐚', 305, 272, 30, '⭐', true],
  ],
  farm: [
    ['sun', '🌞', 50, 45, 44, '🌈', true],
    ['cloud', '☁️', 170, 40, 38, null, false],
    ['barn', '🏡', 310, 115, 80, null, true],
    ['tree', '🌳', 195, 125, 60, '🌲', true],
    ['corn', '🌽', 30, 140, 38, '🥕', true],
    ['cow', '🐮', 75, 195, 48, '🐴', true],
    ['pig', '🐷', 180, 210, 42, '🐰', true],
    ['chicken', '🐔', 275, 215, 36, '🦆', true],
    ['tractor', '🚜', 360, 205, 48, '🚗', true],
    ['sheep', '🐑', 100, 268, 40, '🐐', false],
    ['chick', '🐤', 300, 268, 28, '🐸', true],
  ],
  space: [
    ['moon', '🌙', 60, 50, 44, '🌞', true],
    ['comet', '☄️', 175, 55, 40, null, true],
    ['planet', '🪐', 320, 60, 60, null, true],
    ['star', '⭐', 40, 145, 30, '🌟', true],
    ['rocket', '🚀', 200, 150, 60, null, true],
    ['sparkle', '✨', 355, 150, 32, '💫', true],
    ['ufo', '🛸', 90, 210, 48, null, true],
    ['alien', '👽', 300, 220, 44, '🤖', true],
    ['earth', '🌍', 215, 262, 44, '🌕', true],
    ['satellite', '🛰️', 370, 268, 36, null, false],
  ],
  sea: [
    ['fish', '🐠', 70, 60, 40, '🦈', true],
    ['fish2', '🐟', 300, 50, 36, '🐬', true],
    ['puffer', '🐡', 190, 95, 40, '🦑', true],
    ['whale', '🐳', 330, 140, 60, null, true],
    ['octopus', '🐙', 80, 160, 48, null, true],
    ['turtle', '🐢', 205, 190, 46, '🦭', true],
    ['plant', '🌿', 30, 250, 46, null, true],
    ['crab', '🦀', 130, 268, 36, '🦞', true],
    ['shell', '🐚', 260, 275, 28, '⭐', true],
    ['plant2', '🌱', 370, 258, 40, null, true],
  ],
  kitchen: [
    ['clock', '🕰️', 60, 65, 48, '⏰', true],
    ['picture', '🖼️', 335, 65, 52, null, true],
    ['plant', '🪴', 200, 165, 46, null, true],
    ['cat', '🐱', 360, 165, 46, '🐶', true],
    ['apple', '🍎', 45, 220, 36, '🍐', true],
    ['banana', '🍌', 110, 228, 38, '🥕', true],
    ['milk', '🥛', 170, 222, 40, '🧃', false],
    ['bread', '🍞', 240, 232, 40, '🥐', true],
    ['cupcake', '🧁', 310, 238, 38, '🍰', true],
    ['cookie', '🍪', 85, 272, 32, '🍩', true],
    ['strawberry', '🍓', 200, 274, 30, '🍒', true],
    ['cup', '☕', 365, 265, 34, '🍵', true],
  ],
};

const SCENE_IDS = Object.keys(SCENES);
const objectsOf = (sceneId) =>
  SCENES[sceneId].map(([id, emoji, x, y, size, alt, color]) => ({ id, emoji, x, y, size, alt, color }));

// Radio de toque: generoso, para dedos pequeños.
const radiusOf = (obj) => Math.max(obj.size * 0.65, 26);

const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Una ronda: una escena distinta de la anterior y `count` cosas que cambian.
const newRound = (count, prevScene) => {
  const pool = SCENE_IDS.length > 1 ? SCENE_IDS.filter((s) => s !== prevScene) : SCENE_IDS;
  const scene = pool[rand(pool.length)];
  const objects = objectsOf(scene);
  const diffs = shuffle(objects).slice(0, Math.min(count, objects.length)).map((obj) => {
    const kinds = ['missing'];
    if (obj.alt) kinds.push('swap', 'swap');
    if (obj.color) kinds.push('color');
    return { id: obj.id, kind: kinds[rand(kinds.length)], side: rand(2) ? 'left' : 'right' };
  });
  return { scene, objects, diffs };
};

const Picture = ({ side, round, found, hintId, misses, onTap, label }) => {
  const svgRef = useRef(null);
  const byId = Object.fromEntries(round.objects.map((o) => [o.id, o]));

  const handlePointer = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    onTap(side, ((e.clientX - rect.left) / rect.width) * W, ((e.clientY - rect.top) / rect.height) * H);
  };

  return (
    <svg
      ref={svgRef}
      className="std-picture"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={label}
      onPointerDown={handlePointer}
    >
      <defs>
        <filter id={`std-recolor-${side}`}>
          <feColorMatrix type="hueRotate" values="150" />
        </filter>
      </defs>
      {BACKGROUNDS[round.scene]}
      {round.objects.map((obj) => {
        const diff = round.diffs.find((d) => d.id === obj.id && d.side === side);
        if (diff?.kind === 'missing') return null;
        return (
          <text
            key={obj.id}
            x={obj.x}
            y={obj.y}
            fontSize={obj.size}
            textAnchor="middle"
            dominantBaseline="central"
            filter={diff?.kind === 'color' ? `url(#std-recolor-${side})` : undefined}
          >
            {diff?.kind === 'swap' ? obj.alt : obj.emoji}
          </text>
        );
      })}
      {hintId && !found.includes(hintId) && (
        <circle className="std-hint" cx={byId[hintId].x} cy={byId[hintId].y} r={radiusOf(byId[hintId])} />
      )}
      {found.map((id) => (
        <circle key={id} className="std-found" cx={byId[id].x} cy={byId[id].y} r={radiusOf(byId[id])} pathLength="100" />
      ))}
      {misses.filter((m) => m.side === side).map((m) => (
        <text key={m.key} className="std-miss" x={m.x} y={m.y} textAnchor="middle" dominantBaseline="central" fontSize="30">✖</text>
      ))}
    </svg>
  );
};

const SpotTheDifference = ({ settings }) => {
  const { t } = useTranslation();
  const { rounds: ROUNDS, differences: DIFFS, hintSeconds: HINT_SECONDS } = settings;
  const speak = useSpeech();
  const [round, setRound] = useState(() => newRound(DIFFS, null));
  const [roundNo, setRoundNo] = useState(1);
  const [found, setFound] = useState([]);
  const [missCount, setMissCount] = useState(0);
  const [misses, setMisses] = useState([]);
  const [hintId, setHintId] = useState(null);
  const [finished, setFinished] = useState(false);
  const timer = useRef(null);
  const missKey = useRef(0);
  // Identifica el avance pendiente, para que un fin de frase tardío no avance dos veces.
  const pending = useRef(0);

  const total = round.diffs.length;
  const solved = found.length >= total;
  const prompt = t('games.spotTheDifference.prompt', { count: total });

  // La voz da la consigna al empezar cada ronda.
  useEffect(() => {
    if (!finished) speak(prompt);
  }, [round, finished, prompt, speak]);

  // Pista: si pasa un rato sin encontrar nada, una diferencia empieza a latir.
  useEffect(() => {
    if (solved || finished || hintId) return undefined;
    const id = setTimeout(() => {
      setHintId(round.diffs.find((d) => !found.includes(d.id))?.id ?? null);
    }, HINT_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [round, found, solved, finished, hintId, HINT_SECONDS]);

  useEffect(() => () => {
    pending.current += 1;
    clearTimeout(timer.current);
  }, []);

  const startRound = (next, no) => {
    setRound(next);
    setRoundNo(no);
    setFound([]);
    setMissCount(0);
    setMisses([]);
    setHintId(null);
  };

  const advance = () => {
    if (roundNo >= ROUNDS) {
      setFinished(true);
      speak(t('games.spotTheDifference.wellDone'));
      return;
    }
    startRound(newRound(DIFFS, round.scene), roundNo + 1);
  };

  const tap = (side, x, y) => {
    if (solved) return;
    const byId = Object.fromEntries(round.objects.map((o) => [o.id, o]));
    const hit = round.diffs.find((d) => {
      const o = byId[d.id];
      return Math.hypot(o.x - x, o.y - y) <= radiusOf(o);
    });
    if (hit) {
      if (found.includes(hit.id)) return;
      const now = [...found, hit.id];
      setFound(now);
      setHintId(null);
      setMisses([]);
      if (now.length < total) {
        // La voz cuenta las que lleva.
        speak(String(now.length));
        return;
      }
      // Todas: lo celebra y pasa a la siguiente cuando la voz termina,
      // con un tope por si el navegador nunca avisa del final.
      const id = ++pending.current;
      const go = () => {
        if (pending.current !== id) return;
        pending.current += 1;
        clearTimeout(timer.current);
        advance();
      };
      const spoke = speak(t('games.spotTheDifference.allFound'), { onEnd: () => { timer.current = setTimeout(go, 1200); } });
      timer.current = setTimeout(go, spoke ? 8000 : 3000);
      return;
    }
    // Fallo: una ✖ que se desvanece donde ha tocado. Tras 3 fallos, pista.
    const key = ++missKey.current;
    setMisses((m) => [...m.slice(-3), { key, side, x, y }]);
    setTimeout(() => setMisses((m) => m.filter((mm) => mm.key !== key)), 700);
    const n = missCount + 1;
    setMissCount(n);
    if (n >= 3 && !hintId) setHintId(round.diffs.find((d) => !found.includes(d.id))?.id ?? null);
  };

  const restart = () => {
    pending.current += 1;
    clearTimeout(timer.current);
    setFinished(false);
    startRound(newRound(DIFFS, round.scene), 1);
  };

  const stars = (
    <div className="std-stars" aria-label={t('games.spotTheDifference.progress', { round: Math.min(roundNo, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < roundNo - 1 || finished || (solved && i === roundNo - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="std">
        {stars}
        <div className="std-trophy" role="img" aria-label={t('games.spotTheDifference.wellDone')}>🏆</div>
        <button type="button" className="std-round-btn" onClick={restart} aria-label={t('games.spotTheDifference.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  const pictureProps = { round, found, hintId, misses, onTap: tap };

  return (
    <div className="std">
      {/* Estrellas (rondas) y lupas (diferencias) en una sola fila, para que en el
          móvil quepan los dos dibujos. Cada lupa se pone en verde al encontrar una. */}
      <div className="std-status">
        {stars}
        <span className="std-divider" aria-hidden="true" />
        <div className="std-count" aria-live="polite" aria-label={t('games.spotTheDifference.foundCount', { found: found.length, total })}>
          {round.diffs.map((d, i) => (
            <span key={d.id} className={i < found.length ? 'on' : ''}>{i < found.length ? '✅' : '🔍'}</span>
          ))}
        </div>
      </div>

      {/* El bocadillo repite la consigna al tocarlo; no hace falta leer. */}
      <button
        type="button"
        className={`std-bubble${solved ? ' std-bubble-solved' : ''}`}
        onClick={() => { if (!solved) speak(prompt); }}
        aria-label={`${t('games.spotTheDifference.listen')}: ${prompt}`}
      >
        <span className="std-bubble-icon" aria-hidden="true">🔊</span>
        <span className="std-bubble-text">{solved ? t('games.spotTheDifference.allFound') : prompt}</span>
      </button>

      <div className="std-pictures">
        <Picture side="left" label={t('games.spotTheDifference.left')} {...pictureProps} />
        <Picture side="right" label={t('games.spotTheDifference.right')} {...pictureProps} />
      </div>
    </div>
  );
};

const SpotTheDifferenceWithSettings = () => (
  <GameSettingsGate gameId="spotTheDifference">{(settings) => <SpotTheDifference settings={settings} />}</GameSettingsGate>
);

export default SpotTheDifferenceWithSettings;
