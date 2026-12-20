/** Dibujos en píxeles del Tamagotchi (se pintan como rectángulos SVG, sin imágenes). */

const SHAPES = {
  baby: [
    '....oooo....',
    '..oooooooo..',
    '.oooooooooo.',
    '.oooooooooo.',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    '.oooooooooo.',
    '..oooooooo..',
    '...oo..oo...',
  ],
  child: [
    '..oo....oo..',
    '..ooo..ooo..',
    '.oooooooooo.',
    '.oooooooooo.',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    '.oooooooooo.',
    '.oooooooooo.',
    '..ooo..ooo..',
  ],
  teen: [
    '.oo......oo.',
    '.ooo....ooo.',
    '..oooooooo..',
    '.oooooooooo.',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    '.oooooooooo.',
    'o.oooooooo.o',
    'o..ooo.ooo.o',
    '...oo...oo..',
  ],
  adult: [
    'o..........o',
    'oo..oooo..oo',
    '.oooooooooo.',
    '.oooooooooo.',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    '.oooooooooo.',
    'oo.oooooo.oo',
    'oo..oooo..oo',
    '...oo..oo...',
  ],
};

// Dónde van los ojos (columna izquierda, fila) y la boca (columna, fila) en cada edad.
const FACE = {
  baby: { eyeY: 5, eyeL: 3, eyeR: 8, mouthY: 7 },
  child: { eyeY: 5, eyeL: 3, eyeR: 8, mouthY: 7 },
  teen: { eyeY: 5, eyeL: 3, eyeR: 8, mouthY: 7 },
  adult: { eyeY: 5, eyeL: 3, eyeR: 8, mouthY: 8 },
};

const PALETTES = [
  { body: '#7ee0a0', light: '#c9f5d8', dark: '#2a4a3a' },
  { body: '#ff9ec4', light: '#ffd6e6', dark: '#5a2a3e' },
  { body: '#8ec5ff', light: '#d4e9ff', dark: '#2a3e5a' },
];
const LINE = '#23202e';

const grid = (rows) => rows.map((r) => r.split(''));

const cells = (rows, fn) => {
  const out = [];
  rows.forEach((row, y) => row.forEach((c, x) => { const fill = fn(c, x, y); if (fill) out.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={fill} />); }));
  return out;
};

/** Contorno: casillas vacías pegadas al cuerpo. */
const outlined = (rows) => {
  const h = rows.length;
  const w = rows[0].length + 2;
  const padded = ['.'.repeat(w), ...rows.map((r) => `.${r.padEnd(w - 2, '.')}.`), '.'.repeat(w)];
  const g = grid(padded);
  return g.map((row, y) => row.map((c, x) => {
    if (c === 'o') return 'o';
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] === 'o');
    return near ? 'k' : '.';
  })).slice(0, h + 2);
};

const BODY_CACHE = {};
const bodyOf = (stage) => (BODY_CACHE[stage] ||= (() => {
  const base = SHAPES[stage].map((r) => r.padEnd(12, '.'));
  const g = outlined(base);
  // brillo en el vientre
  return g.map((row, y) => row.map((c, x) => (c === 'o' && y >= 6 && y <= 9 && x >= 5 && x <= 8 ? 'b' : c)));
})());

const Eyes = ({ f, mood }) => {
  const xs = [f.eyeL + 1, f.eyeR + 1];
  const y = f.eyeY + 1;
  if (mood === 'sleep') return xs.map((x) => <rect key={x} x={x} y={y + 0.5} width="2" height="0.7" fill={LINE} />);
  if (mood === 'dead') return xs.map((x) => (
    <g key={x} stroke={LINE} strokeWidth="0.5"><path d={`M${x} ${y}l1.6 1.6M${x + 1.6} ${y}l-1.6 1.6`} /></g>
  ));
  const happy = mood === 'happy';
  return xs.map((x) => (
    <g key={x}>
      <rect x={x} y={y - (happy ? 0 : 0)} width="1.6" height={happy ? 1 : mood === 'tired' ? 1 : 2} fill={LINE} />
      {!happy && mood !== 'tired' && <rect x={x + 0.2} y={y + 0.1} width="0.6" height="0.6" fill="#fff" />}
    </g>
  ));
};

const Mouth = ({ f, mood }) => {
  const y = f.mouthY + 1;
  if (mood === 'sleep') return <rect x="6.5" y={y} width="1.4" height="0.7" fill={LINE} />;
  if (mood === 'happy') return <path d={`M5.5 ${y}h3l-1.5 1.5z`} fill="#c0394f" />;
  if (mood === 'hungry') return <rect x="6.3" y={y} width="1.8" height="1.6" rx="0.8" fill="#c0394f" />;
  if (mood === 'sad' || mood === 'sick' || mood === 'dead') return <path d={`M5.5 ${y + 1}q1.5 -1.4 3 0`} stroke={LINE} strokeWidth="0.5" fill="none" />;
  return <rect x="6" y={y + 0.4} width="2" height="0.6" fill={LINE} />;
};

/** El bicho (o el huevo). `stage`: egg|baby|child|teen|adult. */
export function PetSprite({ stage, kind = 0, mood = 'ok' }) {
  const pal = PALETTES[kind % PALETTES.length];
  if (stage === 'egg') {
    const egg = [
      '...ooo...', '..ooooo..', '.ooooooo.', '.ooooooo.', 'ooooooooo', 'ooooooooo', 'ooooooooo', '.ooooooo.', '..ooooo..',
    ];
    const g = outlined(egg);
    const spots = new Set(['3-3', '6-4', '4-6', '7-7', '2-6']);
    return (
      <svg className="tama-sprite" viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true">
        {cells(g, (c, x, y) => (c === 'k' ? LINE : c === 'o' ? (spots.has(`${x}-${y}`) ? pal.body : '#fff7e0') : null))}
      </svg>
    );
  }
  const g = bodyOf(stage);
  const f = FACE[stage];
  const tint = mood === 'sick' ? '#b9d98a' : mood === 'dead' ? '#d9d9e4' : pal.body;
  const light = mood === 'sick' ? '#dcefb8' : mood === 'dead' ? '#f2f2f8' : pal.light;
  return (
    <svg className="tama-sprite" viewBox="0 0 14 15" shapeRendering="crispEdges" aria-hidden="true">
      {cells(g, (c) => (c === 'k' ? LINE : c === 'o' ? tint : c === 'b' ? light : null))}
      <Eyes f={f} mood={mood} />
      <Mouth f={f} mood={mood} />
      {mood === 'sick' && <rect x="10" y="3" width="2" height="2" fill="#7bd36a" />}
      {mood === 'dead' && <ellipse cx="7" cy="0.9" rx="3" ry="0.7" fill="none" stroke="#ffd45a" strokeWidth="0.5" />}
    </svg>
  );
}

const POOP = ['..o..', '.ooo.', 'ooooo', 'ooooo'];
export function PoopSprite() {
  const g = outlined(POOP);
  return (
    <svg className="tama-poop" viewBox="0 0 7 6" shapeRendering="crispEdges" aria-hidden="true">
      {cells(g, (c) => (c === 'k' ? LINE : c === 'o' ? '#9a6a3a' : null))}
    </svg>
  );
}
