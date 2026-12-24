import { memo } from 'react';
import { Art } from '../../stories/art';
import { Belen, Cork, Foil } from '../../stories/art/belen';
import { BOXES } from './boxes';

// El tablero: tierra, montañas de corcho con espumillón, río de papel de plata, corral, estanque y el tejado nevado
// del portal. Todo lo que no se mueve. Las figuras van encima (Figure).

const SPECKS = Array.from({ length: 170 }, (_, i) => [(i * 397) % 1600, 350 + ((i * 263) % 640), 1.6 + (i % 3)]);
const PEBBLES = [[600, 800, 20], [560, 880, 26], [860, 706, 20], [1080, 590, 17], [640, 960, 22], [820, 860, 18], [1010, 560, 15], [430, 905, 20], [1130, 860, 18], [560, 700, 17]];
const STARS = Array.from({ length: 26 }, (_, i) => [(i * 211 + 40) % 1600, 16 + ((i * 67) % 150), 2 + (i % 3)]);
const RIVER = 'M1080 392Q1064 480 1010 560T880 690T730 800T590 900T440 1000H640Q650 960 740 890T900 780T1040 650T1140 520T1190 392z';
const TINSEL = `M0 290${'q50 40 100 0t100 0'.repeat(8)}`;

export const Ground = memo(({ night }) => (
  <g aria-hidden="true">
    <defs><linearGradient id={`nv-sky-${night ? 1 : 0}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={night ? '#161c4e' : '#9fdcff'} /><stop offset="1" stopColor={night ? '#4a4f9c' : '#eaf8ff'} /></linearGradient></defs>
    <rect width="1600" height="420" fill={`url(#nv-sky-${night ? 1 : 0})`} />
    {night && <g fill="#fff6cf">{STARS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g>}
    <Cork id="nv-cork" night={night} d="M-10 330L40 250L110 272L190 190L280 246L370 214L450 268L540 170L620 244L700 206L790 262L880 160L960 236L1050 196L1140 250L1230 150L1330 214L1430 130L1520 206L1610 160V460H-10z" />
    <path d={TINSEL} stroke={night ? '#2f8f9c' : '#3fb0b8'} strokeWidth="20" strokeLinecap="round" fill="none" />
    <path d={TINSEL} stroke="#e4f7fa" strokeWidth="20" strokeDasharray="3 9" fill="none" opacity=".8" />
    {night && Array.from({ length: 20 }, (_, i) => <circle key={i} className={i % 2 ? 'nv-blink' : 'nv-blink is-late'} cx={i * 84 + 10} cy={284 + (i % 2 ? 20 : -6)} r="8" fill={['#ff5e6c', '#ffd84d', '#5ecb72', '#4aa8ff'][i % 4]} />)}
    <path d="M-10 372Q200 336 470 364T960 356T1300 346T1610 366V1010H-10z" fill={night ? '#94816f' : '#d9bb8c'} />
    <path d="M-10 640Q400 590 800 640T1610 620V1010H-10z" fill={night ? '#857361' : '#cfae7d'} />
    <g fill={night ? '#6b5c4f' : '#b3905f'}>{SPECKS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>
    <g fill={night ? '#5c7556' : '#8fae63'}>
      <ellipse cx="250" cy="872" rx="236" ry="104" /><ellipse cx="1290" cy="452" rx="150" ry="30" /><ellipse cx="950" cy="536" rx="66" ry="15" />
      <ellipse cx="600" cy="420" rx="60" ry="14" /><ellipse cx="1540" cy="930" rx="80" ry="24" />
    </g>
    <path d="M1610 850Q1400 800 1240 776T1040 700M900 676Q760 650 560 640T300 650" stroke={night ? '#6a5546' : '#a37b50'} strokeWidth="46" strokeLinecap="round" fill="none" opacity=".75" />
    <Foil id="nv-foil" night={night} d={RIVER} />
    <g transform="translate(750 464)"><Belen k="corral" /></g>
    <g transform="translate(1250 916)"><Belen k="duckpond" w={112} /></g>
    {PEBBLES.map(([x, y, r], i) => <g key={x + y}><ellipse cx={x} cy={y} rx={r} ry={r * 0.66} fill={['#d8ccb4', '#b8ab98', '#c7b791'][i % 3]} stroke="#8d8070" strokeWidth="2" /><ellipse cx={x - r * 0.3} cy={y - r * 0.22} rx={r * 0.34} ry={r * 0.16} fill="#fff" opacity=".5" /></g>)}
    <g transform="translate(302 584) scale(1.36)">
      <Art k="stable" />
      <path d="M-186 -140L0 -232L186 -140L178 -130Q160 -140 148 -128Q132 -146 112 -148Q96 -140 86 -160Q62 -160 52 -178Q26 -178 0 -206Q-26 -178 -52 -178Q-62 -160 -86 -160Q-96 -140 -112 -148Q-132 -146 -148 -128Q-160 -140 -178 -130z" fill="#fff" opacity=".93" />
      {night && <ellipse cy="-60" rx="120" ry="62" fill="#ffe58a" opacity=".22" />}
    </g>
  </g>
));
Ground.displayName = 'Ground';

/** Filtro de la sombra: la silueta de la figura con un borde claro (se ve también dentro del portal). */
export const ShadowFilter = () => (
  <filter id="nv-shadow" colorInterpolationFilters="sRGB" x="-10%" y="-10%" width="120%" height="120%">
    <feMorphology in="SourceAlpha" operator="dilate" radius="2.5" result="fat" />
    <feFlood floodColor="#fff" floodOpacity="0.9" result="white" />
    <feComposite in="white" in2="fat" operator="in" result="edge" />
    <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.52  0 0 0 1 0" result="dark" />
    <feMerge result="both"><feMergeNode in="edge" /><feMergeNode in="dark" /></feMerge>
    <feComponentTransfer in="both"><feFuncA type="linear" slope="0.75" /></feComponentTransfer>
  </filter>
);

/** Una figura con los pies en (x, y). `bump` cambia en cada toque y repite el salto. */
export const Figure = ({ piece, x = piece.x, y = piece.y, s = piece.s, mood, bump = 0, shadow, className = '', children, ...events }) => {
  const [bx, by, bw, bh] = BOXES[piece.k];
  // Zona que se toca: el dibujo, y nunca menos de 64 unidades del tablero.
  const w = Math.max(bw, 64 / s);
  const h = Math.max(bh, 64 / s);
  return (
    <g className={`nv-fig ${className}`} transform={`translate(${x} ${y})`} {...events}>
      <g transform={`scale(${piece.flip ? -s : s} ${s})`} filter={shadow ? 'url(#nv-shadow)' : undefined}>
        <g key={bump} className={bump ? 'nv-jump' : undefined}>
          <Art k={piece.k} {...piece.props} {...(mood ? { mood } : null)} />
        </g>
        <rect x={bx - (w - bw) / 2} y={by - (h - bh) / 2} width={w} height={h} fill="transparent" />
      </g>
      {children}
    </g>
  );
};
