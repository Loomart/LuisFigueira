import React from 'react';
import { useLocation } from 'react-router-dom';
import { CHRISTMAS } from '../../config/christmas';

/**
 * Pino de Navidad de fondo, en la esquina inferior derecha: estrella, guirnaldas,
 * bolas, luces que titilan, regalos dorados, rojos y verdes con estrellitas
 * y un poco de confeti. Es decoración: sin eventos de ratón y oculto a lectores.
 * Todo se anima con CSS (opacidad y transform), sin JS por fotograma.
 */

// Estrella de cinco puntas centrada en (cx, cy).
const starPath = (cx, cy, outer, inner) => {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
};

const ORNAMENTS = [
  [122, 118, 6, 'red'], [178, 122, 6, 'gold'], [150, 98, 4.5, 'green'],
  [100, 182, 7, 'gold'], [148, 168, 6, 'red'], [198, 186, 7, 'green'], [124, 205, 5, 'silver'],
  [176, 214, 5.5, 'gold'], [80, 258, 7.5, 'red'], [122, 250, 6.5, 'gold'],
  [168, 262, 7, 'red'], [214, 254, 7.5, 'gold'], [146, 232, 5, 'green'],
];

const LIGHTS = [
  [138, 82], [162, 90], [110, 132], [150, 138], [190, 134], [86, 200], [124, 188],
  [172, 196], [214, 204], [62, 268], [104, 274], [148, 282], [192, 276], [236, 270],
  [96, 236], [204, 232],
];

const GIFTS = [
  // x, y, w, h, caja, cinta
  { x: 26, y: 300, w: 58, h: 46, box: 'gold', ribbon: 'red' },
  { x: 74, y: 286, w: 50, h: 60, box: 'red', ribbon: 'green' },
  { x: 172, y: 292, w: 56, h: 54, box: 'green', ribbon: 'gold' },
  { x: 218, y: 306, w: 50, h: 40, box: 'red', ribbon: 'gold' },
  { x: 122, y: 314, w: 52, h: 32, box: 'gold', ribbon: 'green' },
];

const FILL = { red: 'url(#xtRed)', gold: 'url(#xtGold)', green: 'url(#xtGreen)', silver: 'url(#xtSilver)' };
const RIBBON = { red: '#c8102e', gold: '#f5c542', green: '#1f9d55' };

function Gift({ x, y, w, h, box, ribbon }) {
  const cx = x + w / 2;
  const lid = Math.max(8, h * 0.22);
  return (
    <g>
      <rect x={x} y={y + lid - 2} width={w} height={h - lid + 2} rx="3" fill={FILL[box]} />
      <rect x={x - 3} y={y} width={w + 6} height={lid} rx="3" fill={FILL[box]} />
      <rect x={x - 3} y={y} width={w + 6} height={lid} rx="3" fill="#000" opacity="0.08" />
      <rect x={cx - 4} y={y} width="8" height={h} fill={RIBBON[ribbon]} />
      <rect x={x} y={y + lid + (h - lid) / 2 - 3.5} width={w} height="7" fill={RIBBON[ribbon]} />
      <path d={`M${cx} ${y} C${cx - 14} ${y - 16}, ${cx - 22} ${y - 4}, ${cx} ${y}Z`} fill={RIBBON[ribbon]} />
      <path d={`M${cx} ${y} C${cx + 14} ${y - 16}, ${cx + 22} ${y - 4}, ${cx} ${y}Z`} fill={RIBBON[ribbon]} />
      <circle cx={cx} cy={y} r="3.2" fill="#ffe9a3" />
      <rect x={x + 4} y={y + lid + 2} width="3" height={(h - lid) * 0.6} rx="1.5" fill="#fff" opacity="0.22" />
    </g>
  );
}

const CONFETTI = Array.from({ length: 14 }, (_, i) => i);
const SPARKS = [
  [6, 72], [30, 64], [92, 76], [8, 40], [86, 30], [50, 10], [18, 18], [78, 56],
];

export default function ChristmasTree() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/panel-privado')) return null;

  return (
    <div className="xmas-tree" aria-hidden="true">
      <div className="xmas-tree-glow" />
      <svg className="xmas-tree-svg" viewBox="0 0 300 360" focusable="false">
        <defs>
          <linearGradient id="xtLeaf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2fae63" />
            <stop offset="1" stopColor="#0d5c32" />
          </linearGradient>
          <linearGradient id="xtLeafDark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#23964f" />
            <stop offset="1" stopColor="#0a4a28" />
          </linearGradient>
          <linearGradient id="xtRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff5a68" />
            <stop offset="1" stopColor="#a90f27" />
          </linearGradient>
          <linearGradient id="xtGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff3b0" />
            <stop offset="0.5" stopColor="#f5c542" />
            <stop offset="1" stopColor="#b98314" />
          </linearGradient>
          <linearGradient id="xtGreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3cc178" />
            <stop offset="1" stopColor="#11643a" />
          </linearGradient>
          <linearGradient id="xtSilver" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#9aa8bd" />
          </linearGradient>
          <radialGradient id="xtStarGlow">
            <stop offset="0" stopColor="#fff6c8" stopOpacity="0.95" />
            <stop offset="1" stopColor="#ffd35a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* sombra en el suelo */}
        <ellipse cx="150" cy="346" rx="140" ry="10" fill="#000" opacity="0.12" />

        {/* tronco */}
        <rect x="136" y="276" width="28" height="34" rx="3" fill="#7a4a24" />

        {/* ramas: de abajo arriba */}
        <path d="M150 140 L42 276 Q150 300 258 276 Z" fill="url(#xtLeafDark)" />
        <path d="M150 140 L42 276 Q150 300 258 276 Z" fill="url(#xtLeaf)" opacity="0.55" />
        <path d="M150 88 L66 206 Q150 224 234 206 Z" fill="url(#xtLeaf)" />
        <path d="M150 44 L94 136 Q150 150 206 136 Z" fill="url(#xtLeaf)" />
        {/* ribetes de luz en el borde de cada piso */}
        <path d="M42 276 Q150 300 258 276" fill="none" stroke="#5fd08f" strokeWidth="2" opacity="0.5" />
        <path d="M66 206 Q150 224 234 206" fill="none" stroke="#5fd08f" strokeWidth="2" opacity="0.5" />
        <path d="M94 136 Q150 150 206 136" fill="none" stroke="#5fd08f" strokeWidth="2" opacity="0.5" />

        {/* guirnaldas doradas */}
        <g fill="none" stroke="#f5c542" strokeWidth="2.4" strokeLinecap="round" opacity="0.9">
          <path d="M112 112 Q150 132 190 114" />
          <path d="M82 178 Q150 210 220 176" />
          <path d="M60 246 Q150 284 246 244" />
        </g>

        {/* bolas */}
        {ORNAMENTS.map(([x, y, r, c], i) => (
          <g key={`o${i}`}>
            <circle cx={x} cy={y} r={r} fill={FILL[c]} />
            <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.32} fill="#fff" opacity="0.55" />
          </g>
        ))}

        {/* luces que titilan */}
        {LIGHTS.map(([x, y], i) => (
          <circle
            key={`l${i}`}
            className={`xmas-light c${i % 3}`}
            cx={x}
            cy={y}
            r="2.6"
            style={{ animationDelay: `${(i * 0.37) % 2.2}s` }}
          />
        ))}

        {/* estrella */}
        <g className="xmas-tree-star">
          <circle cx="150" cy="38" r="30" fill="url(#xtStarGlow)" />
          <path d={starPath(150, 38, 20, 8.5)} fill="url(#xtGold)" stroke="#fff3b0" strokeWidth="1.2" />
        </g>

        {/* regalos alrededor */}
        {GIFTS.map((g, i) => <Gift key={`g${i}`} {...g} />)}
      </svg>

      {/* confeti y destellos por encima (HTML, posiciones en %) */}
      {CONFETTI.map((i) => (
        <span
          key={`c${i}`}
          className={`xmas-confetti k${i % 4}`}
          style={{
            left: `${6 + ((i * 37) % 88)}%`,
            animationDelay: `${(i * 0.9) % 7}s`,
            animationDuration: `${6 + (i % 4)}s`,
          }}
        />
      ))}
      {SPARKS.map(([l, t], i) => (
        <span
          key={`s${i}`}
          className="xmas-spark"
          style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${(i * 0.45) % 2.4}s` }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}
