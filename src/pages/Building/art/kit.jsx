/* Piezas sueltas con las que se montan los dibujos de los tutoriales (lienzo de 320 × 180). Sin textos traducibles: solo cifras. */
export const C = {
  sky: '#e6eef4', wall: '#f1ece2', ground: '#b99a74', soil: '#a07c55', cement: '#9aa3ad', wet: '#7f8892', sand: '#e3bd76', gravel: '#8d8f94',
  lime: '#f7f7f2', brick: '#c8663f', brickDark: '#a94f2d', block: '#aab0b6', steel: '#5d6a78', wood: '#c58f55', woodDark: '#8c5e31',
  blue: '#2f74c0', ink: '#26303c', red: '#cf3b33', green: '#2d8a4e', water: '#58a9dc', white: '#ffffff', yellow: '#f2b632', film: '#3f4a57',
};
const range = (n) => Array.from({ length: n }, (_, i) => i);

export const Scene = ({ ground = 150, sky = C.sky, floor = C.ground, children }) => (
  <svg viewBox="0 0 320 180" aria-hidden="true" focusable="false">
    <rect width="320" height="180" fill={sky} />
    {ground < 180 && <rect y={ground} width="320" height={180 - ground} fill={floor} />}
    {children}
  </svg>
);
/** Montón con grano. `seed` mueve los puntos. */
export const Pile = ({ x, y = 150, w, h, color, dots = 'rgba(0,0,0,.18)', r = 1.3 }) => (
  <g>
    <path d={`M${x - w / 2} ${y}Q${x - w / 4} ${y - h * 0.75} ${x} ${y - h}Q${x + w / 4} ${y - h * 0.75} ${x + w / 2} ${y}Z`} fill={color} />
    {range(14).map((i) => { const k = ((i * 37) % 100) / 100; const up = ((i * 53) % 100) / 100; return <circle key={i} cx={x + (k - 0.5) * w * 0.8 * (1 - up)} cy={y - 3 - up * h * 0.8} r={r} fill={dots} />; })}
  </g>
);
export const Bucket = ({ x, y = 150, fill, s = 1, color = C.film }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-15 -30Q0 -52 15 -30" fill="none" stroke={C.steel} strokeWidth="2" />
    {fill && <path d="M-15 -30Q0 -43 15 -30Z" fill={fill} />}
    <path d="M-16 -31H16L12 0H-12Z" fill={color} /><rect x="-17.5" y="-33" width="35" height="4" rx="2" fill={C.ink} />
  </g>
);
export const Bag = ({ x, y = 150, color = C.cement, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-20 -50Q0 -46 20 -50L22 0Q0 -4 -22 0Z" fill="#d9cdb8" /><rect x="-20" y="-36" width="40" height="20" fill={color} />
    <text y="-21.5" textAnchor="middle" fontSize="12" fontWeight="700" fill={C.white}>25 kg</text>
  </g>
);
export const Shovel = ({ x, y, rot = 30, load }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x="-2.5" y="-92" width="5" height="72" fill={C.wood} /><rect x="-10" y="-97" width="20" height="6" rx="3" fill={C.woodDark} />
    <path d="M-12 -22H12V-6Q0 8 -12 -6Z" fill={C.steel} />{load && <path d="M-10 -18Q0 -30 10 -18L8 -5Q0 2 -8 -5Z" fill={load} />}
  </g>
);
export const Trowel = ({ x, y, rot = 0, load }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    {load && <path d="M-44 -2Q-30 -18 -8 -3Z" fill={load} />}
    <path d="M-50 0L-6 -7V7Z" fill={C.steel} /><path d="M-6 0H4V-8H10" fill="none" stroke={C.steel} strokeWidth="3.5" /><rect x="9" y="-12" width="30" height="8" rx="4" fill={C.wood} />
  </g>
);
export const Level = ({ x, y, w = 110, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect width={w} height="12" rx="2" fill={C.yellow} /><rect x={w / 2 - 12} y="2.5" width="24" height="7" rx="3.5" fill="#c9f27a" />
    <circle cx={w / 2} cy="6" r="2.8" fill={C.white} stroke={C.green} /><path d={`M${w / 2 - 5} 2.5v7M${w / 2 + 5} 2.5v7`} stroke={C.ink} strokeWidth=".8" />
  </g>
);
/** Hiladas a matajunta; `rows` de abajo arriba desde `y`. `steps`: cuántas piezas menos por hilada (esquina en escalera). */
export const Bricks = ({ x, y, cols, rows, w = 30, h = 13, j = 2, color = C.brick, steps = 0, mortar = C.cement }) => {
  const total = cols * (w + j) - j;
  return (
    <g>
      {!steps && <rect x={x} y={y - rows * (h + j)} width={total} height={rows * (h + j)} fill={mortar} />}
      {range(rows).map((r) => {
        const top = y - (r + 1) * (h + j) + j; const end = total - r * steps * (w + j);
        const cuts = r % 2 ? [0, ...range(cols).map((i) => w / 2 + j / 2 + i * (w + j))] : range(cols).map((i) => i * (w + j));
        return cuts.map((c, i) => {
          const next = Math.min(i + 1 < cuts.length ? cuts[i + 1] - j : end, end);
          return next - c > 2 && <rect key={`${r}-${i}`} x={x + c} y={top} width={next - c} height={h} fill={(r * 3 + i) % 4 === 1 ? C.brickDark : color} fillOpacity={color === C.brick ? 1 : 0.95} />;
        });
      })}
    </g>
  );
};
export const Mixer = ({ x, y = 150, rot = -25, fill, spin }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-34 -6L-8 -58M34 -6L8 -58M-34 -6H34" stroke={C.blue} strokeWidth="6" fill="none" /><circle cx="-32" cy="-7" r="9" fill={C.ink} /><circle cx="-32" cy="-7" r="3.5" fill={C.cement} />
    <g transform={`translate(0 -66) rotate(${rot})`}>
      <path d="M-26 -36H26L36 4Q30 32 0 32Q-30 32 -36 4Z" fill={C.yellow} /><path d="M-36 4H36" stroke="#c98f12" strokeWidth="4" />
      <ellipse cy="-36" rx="26" ry="8" fill={C.ink} />{fill && <ellipse cy="-34.5" rx="21" ry="5" fill={fill} />}
    </g>
    {spin && <path d="M40 -104A52 52 0 0 1 52 -52m-8 7l8 -7l7 8" fill="none" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />}
  </g>
);
export const Barrow = ({ x, y = 150, load = C.wet }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-28 -36Q0 -52 30 -36Z" fill={load} /><path d="M-34 -37H36L22 -12H-20Z" fill={C.green} /><path d="M20 -18L62 -32M-10 -12L26 -2V-14" stroke={C.steel} strokeWidth="4" fill="none" />
    <circle cx="-22" cy="-9" r="9" fill={C.ink} /><circle cx="-22" cy="-9" r="3" fill={C.cement} />
  </g>
);
export const Drops = ({ x, y, n = 5, gap = 9 }) => range(n).map((i) => (
  <path key={i} d={`M${x + i * gap} ${y + (i % 2) * 9}q5 8 0 11q-5 -3 0 -11`} fill={C.water} />
));
export const Arrow = ({ d, color = C.ink, head }) => (
  <g fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /><path d={head} /></g>
);
/** Cota con su medida. */
export const Dim = ({ x1, y1, x2, y2, label, dx = 0, dy = 0 }) => {
  const flat = Math.abs(y2 - y1) < Math.abs(x2 - x1); const k = 4;
  return (
    <g stroke={C.ink} strokeWidth="1.5">
      <path d={flat ? `M${x1} ${y1}H${x2}M${x1} ${y1 - k}v${2 * k}M${x2} ${y1 - k}v${2 * k}` : `M${x1} ${y1}V${y2}M${x1 - k} ${y1}h${2 * k}M${x1 - k} ${y2}h${2 * k}`} />
      <Tag x={(x1 + x2) / 2 + dx} y={(y1 + y2) / 2 + dy} label={label} />
    </g>
  );
};
export const Tag = ({ x, y, label, color = C.ink }) => {
  const w = label.length * 7 + 12;
  return <g stroke="none"><rect x={x - w / 2} y={y - 9.5} width={w} height="19" rx="5" fill={C.white} /><text x={x} y={y + 4.4} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={color}>{label}</text></g>;
};
export const Mark = ({ x, y, ok = true }) => (
  <g transform={`translate(${x} ${y})`}><circle r="12" fill={ok ? C.green : C.red} /><path d={ok ? 'M-5 0l4 4l7 -8' : 'M-4.5 -4.5l9 9m0 -9l-9 9'} stroke={C.white} strokeWidth="3" fill="none" strokeLinecap="round" /></g>
);
export const Clock = ({ x, y, label }) => (
  <g transform={`translate(${x} ${y})`}><circle r="17" fill={C.white} stroke={C.ink} strokeWidth="3" /><path d="M0 -10V0L7 5" stroke={C.ink} strokeWidth="3" fill="none" strokeLinecap="round" />{label && <Tag x={0} y={31} label={label} />}</g>
);
export const Line = ({ d, color = C.red, w = 2, dash }) => <path d={d} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" />;
export const Stake = ({ x, y = 150, h = 30 }) => <path d={`M${x - 3} ${y - h}h6v${h + 6}l-3 8l-3 -8Z`} fill={C.woodDark} />;
export const Box = ({ x, y, w, h, fill, r = 0, ...rest }) => <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} {...rest} />;
/** Regla de aluminio o tabla, de canto. */
export const Rule = ({ x, y, w, rot = 0, color = '#c9d1d8' }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect width={w} height="9" rx="1.5" fill={color} stroke={C.steel} /></g>;
export const Float = ({ x, y, rot = 0, color = C.wood }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x="-26" y="0" width="52" height="7" rx="1.5" fill={color} /><path d="M-13 0V-9H13V0" fill="none" stroke={C.woodDark} strokeWidth="5" strokeLinejoin="round" /></g>
);
export const Pebbles = ({ x, y, w, h }) => range(Math.round((w * h) / 45)).map((i) => (
  <ellipse key={i} cx={x + 4 + ((i * 0.7549) % 1) * (w - 8)} cy={y + 3 + ((i * 0.5698) % 1) * Math.max(1, h - 6)} rx="3.6" ry="2.6" fill={i % 3 ? C.gravel : '#6f7278'} />
));
/** Cepillo o brocha de mango largo. */
export const Brush = ({ x, y, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x="-2.5" y="-50" width="5" height="38" fill={C.wood} /><rect x="-14" y="-14" width="28" height="7" fill={C.woodDark} /><path d="M-13 -7H13L11 5H-11Z" fill={C.yellow} /></g>
);
