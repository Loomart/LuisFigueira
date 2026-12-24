// Figuras y decorado del belén de casa (corcho, papel de plata, barro). Las usan el cuento «La ovejita del
// belén» y el juego «Monta el belén» (src/games/nativity). Origen: el centro de la base (0,0).
import { Person } from './people';

/** Montañas de corcho: silueta con vetas oscuras y nieve de espray. `d` es el contorno. */
export const Cork = ({ d, night, id = 'st-cork' }) => (
  <g>
    <defs>
      <pattern id={id} width="74" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
        <rect width="74" height="46" fill={night ? '#8d7560' : '#d8b878'} />
        <path d="M4 8h20M34 5h28M14 18h30M54 20h16M2 29h24M36 31h22M10 40h16M40 42h28" stroke={night ? '#5b4a4a' : '#8a6238'} strokeWidth="4" strokeLinecap="round" />
        <path d="M28 11h10M48 25h9M6 35h9" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity={night ? 0.35 : 0.75} />
      </pattern>
    </defs>
    <path d={d} fill={`url(#${id})`} stroke={night ? '#4d3e42' : '#8a6238'} strokeWidth="5" strokeLinejoin="round" />
  </g>
);

/** Río de papel de plata: brillo arrugado. */
export const Foil = ({ d, night, id = 'st-foil' }) => (
  <g>
    <defs>
      <pattern id={id} width="90" height="70" patternUnits="userSpaceOnUse">
        <rect width="90" height="70" fill={night ? '#8d9cc4' : '#cfdbe8'} />
        <path d="M0 0L40 12L18 40zM52 0L90 20L60 34zM40 44L78 50L50 70z" fill="#fff" opacity=".75" />
        <path d="M40 12L52 0L60 34L40 44zM0 48L18 40L30 70H0zM90 20V52L78 50z" fill={night ? '#6b7bb0' : '#9fb6cd'} opacity=".8" />
      </pattern>
    </defs>
    <path d={d} fill={`url(#${id})`} stroke="#eef5fb" strokeWidth="4" strokeLinejoin="round" />
  </g>
);

const flame = <g className="st-steam"><path d="M-20 -8q-8 -22 6 -34q2 12 10 14q-2 -20 12 -32q2 18 12 26q8 10 -2 26z" fill="#ff8a2b" /><path d="M-8 -8q-4 -12 6 -20q4 8 9 11q4 5 0 9z" fill="#ffe14d" /></g>;
const tub = (
  <g><path d="M-34 -30H34L26 0H-26z" fill="#a8713c" /><path d="M-31 -18H31" stroke="#7d5230" strokeWidth="4" /><ellipse cy="-30" rx="34" ry="8" fill="#8fd0f2" /><g fill="#fff"><circle cx="-14" cy="-34" r="7" /><circle cx="-2" cy="-38" r="8" /><circle cx="12" cy="-33" r="6" /></g></g>
);
const chestnuts = [[-15, -46], [-2, -48], [12, -46], [-9, -53], [5, -54]].map(([x, y]) => <path key={x} d={`M${x - 7} ${y}q0 -9 7 -11q7 2 7 11q-7 5 -14 0z`} fill="#7a3f1f" />);

/** Rey en su camello. */
const Rider = ({ who, mood, gift }) => (
  <g>
    <g transform="translate(-14 -62) scale(.8)"><Person k={who} mood={mood} /></g>
    <Camel mood={mood} />
    <g transform="translate(8 -86)">{gift}</g>
  </g>
);
// El camello tapa las piernas del rey: es el mismo dibujo que en los cuentos, con la manta por delante.
const Camel = ({ mood = 'happy' }) => (
  <g>
    <path d="M-66 -62Q-84 -52 -78 -30" stroke="#b98544" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="-78" cy="-26" r="6" fill="#8a5a2c" />
    <path d="M-38 -44V-6M30 -44V-6" stroke="#b98544" strokeWidth="13" strokeLinecap="round" />
    <path d="M40 -52Q72 -50 72 -104" stroke="#d9a860" strokeWidth="22" fill="none" strokeLinecap="round" />
    <path d="M-68 -52Q-68 -84 -44 -84H12Q50 -84 50 -56Q48 -30 -8 -30Q-66 -30 -68 -52z" fill="#d9a860" />
    <path d="M-54 -46V-6M46 -46V-6" stroke="#d9a860" strokeWidth="14" strokeLinecap="round" /><path d="M-61 -2H-45M39 -2H55M-45 -2H-31M23 -2H37" stroke="#8a5a2c" strokeWidth="7" strokeLinecap="round" />
    <path d="M-44 -88Q-16 -78 14 -88L22 -46Q-14 -36 -52 -46z" fill="#d9343f" /><path d="M-50 -56Q-14 -46 20 -56" stroke="#ffd45e" strokeWidth="5" fill="none" />
    <circle cx="62" cy="-136" r="7" fill="#b98544" /><circle cx="88" cy="-136" r="7" fill="#b98544" />
    <ellipse cx="76" cy="-118" rx="22" ry="19" fill="#d9a860" /><ellipse cx="83" cy="-105" rx="22" ry="13" fill="#f3dcae" />
    <g fill="#2b2440"><circle cx="69" cy="-121" r="3.6" /><circle cx="88" cy="-121" r="3.6" /></g>
    <path d={mood === 'joy' ? 'M75 -104h16q0 9 -8 9t-8 -9z' : 'M75 -103q8 6 16 0'} fill={mood === 'joy' ? '#8c2f45' : 'none'} stroke="#2b2440" strokeWidth="2.2" strokeLinecap="round" />
  </g>
);

const stones = (n, rx, ry, cy) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return <ellipse key={i} cx={(Math.cos(a) * rx).toFixed(1)} cy={(cy + Math.sin(a) * ry).toFixed(1)} rx={13 + (i % 3) * 3} ry={9 + (i % 2) * 3} fill={['#b9a48a', '#9c8f80', '#cdbda2'][i % 3]} stroke="#7d7064" strokeWidth="1.5" />;
});

const FOLK = {
  shepherdcrook: ({ mood }) => <g><path d="M34 0V-112q0 -20 15 -20t13 17" stroke="#8a5a34" strokeWidth="6" fill="none" strokeLinecap="round" /><Person k="shepherd" mood={mood} /></g>,
  washtub: ({ mood }) => <g><Person k="washer" mood={mood} /><g transform="translate(4 4)">{tub}</g><path d="M22 -30q16 -18 34 -8q-4 20 -12 32q-12 -6 -22 -24z" fill="#ff9ab5" /></g>,
  fisherman: ({ mood }) => <g><Person k="fisher" mood={mood} /><path d="M26 -34L92 -104" stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" /><path d="M92 -104V-26" stroke="#eef5fb" strokeWidth="2" /><g transform="translate(92 -16)"><ellipse rx="8" ry="13" fill="#5fb8e8" /><path d="M0 10l-8 11h16z" fill="#3f93c8" /><circle cx="2" cy="-5" r="2" fill="#2b2440" /></g></g>,
  bakerpeel: ({ mood }) => <g><Person k="baker" mood={mood} /><path d="M-60 -28L34 -48" stroke="#a8713c" strokeWidth="6" strokeLinecap="round" /><ellipse cx="54" cy="-54" rx="26" ry="9" fill="#c98f55" transform="rotate(-10 54 -54)" /><path d="M36 -58q4 -18 20 -18t18 13q-18 10 -38 5z" fill="#e8a94e" /><path d="M46 -70l5 7M57 -73l4 8" stroke="#fff3d6" strokeWidth="3" /></g>,
  chestnutpan: ({ mood }) => <g><Person k="chestnutter" mood={mood} /><g transform="translate(46 0)">{flame}<path d="M-26 -40H26L20 -30H-20z" fill="#4b475e" /><path d="M-18 -30L-24 0M18 -30L24 0" stroke="#4b475e" strokeWidth="5" strokeLinecap="round" />{chestnuts}</g></g>,
  potterwheel: ({ mood }) => <g><Person k="potter" mood={mood} /><g transform="translate(2 2)"><path d="M-10 -26h20v26h-20z" fill="#8a5a34" /><ellipse cy="-28" rx="30" ry="7" fill="#a8713c" /><path d="M-11 -58h22l-4 9q18 10 4 22h-22q-14 -12 4 -22z" fill="#d9774a" /><path d="M-14 -41q14 6 28 0" stroke="#fff" strokeWidth="3" fill="none" opacity=".7" /></g></g>,
  millersack: ({ mood }) => <g><Person k="miller" mood={mood} /><g transform="translate(36 0) scale(.72)"><path d="M-34 0Q-48 -44 -16 -66H16Q48 -44 34 0z" fill="#f1e6cf" /><path d="M-18 -66q18 -20 36 0l-4 10h-28z" fill="#d9c9a4" /><path d="M0 -44V-14M-10 -36l10 8 10 -8M-10 -24l10 8 10 -8" stroke="#c99a3a" strokeWidth="4" fill="none" strokeLinecap="round" /></g></g>,
  soldier: ({ mood }) => <g><path d="M35 2V-128" stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" /><path d="M27 -126L35 -150L43 -126z" fill="#c9cede" /><Person k="roman" mood={mood} /><g transform="translate(-30 -36)"><ellipse rx="17" ry="23" fill="#b23a3a" stroke="#ffd45e" strokeWidth="4" /><circle r="5" fill="#ffd45e" /></g></g>,
  henwoman: ({ mood }) => <g><Person k="farmwoman" mood={mood} /><g transform="translate(30 -20)"><path d="M-20 -14H20L14 8H-14z" fill="#d39a55" /><path d="M-20 -14q20 -16 40 0z" fill="#ffd84d" /></g><g fill="#ffd84d" stroke="#d9a52e"><circle cx="54" cy="-3" r="3.5" /><circle cx="64" cy="-9" r="3.5" /><circle cx="68" cy="0" r="3.5" /></g></g>,
  pagelamp: ({ mood }) => <g><Person k="page" mood={mood} /><path d="M32 -36L46 -92" stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" /><circle cx="48" cy="-78" r="26" fill="#ffe58a" opacity=".35" /><rect x="38" y="-92" width="20" height="28" rx="5" fill="#ffd84d" stroke="#8a5a34" strokeWidth="4" /></g>,
  melchiorcamel: ({ mood }) => <Rider who="melchior" mood={mood} gift={<g><rect x="-15" y="-15" width="30" height="20" rx="3" fill="#ffc93c" stroke="#d98f12" strokeWidth="2.5" /><circle cy="-6" r="3.5" fill="#d9343f" /></g>} />,
  gasparcamel: ({ mood }) => <Rider who="gaspar" mood={mood} gift={<g><path d="M-13 -14h26l-4 18h-18z" fill="#b8763a" /><path className="st-steam" d="M-4 -18q-6 -8 0 -14M5 -18q-6 -8 0 -14" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" /></g>} />,
  balthazarcamel: ({ mood }) => <Rider who="balthazar" mood={mood} gift={<g><path d="M-7 -22h14v8q10 6 6 18h-26q-4 -12 6 -18z" fill="#7fd0c4" stroke="#3f9a8c" strokeWidth="2.5" /><rect x="-8" y="-28" width="16" height="7" rx="3" fill="#ffc93c" /></g>} />,
};

const SETS = {
  fort: ({ on }) => {
    const wall = '#b98a63';
    const line = '#7d5638';
    return (
      <g stroke={line} strokeWidth="3" strokeLinejoin="round">
        <path d="M-74 0V-110h16v14h16v-14h16v14h16v-14h16v14h16v-14h16v14h16v-14h16V0z" fill={wall} />
        {[-108, 48].map((x) => <path key={x} d={`M${x} 0V-160h15v15h15v-15h15v15h15v-15V0z`} fill="#c99a72" />)}
        <path d="M-26 0v-46q0 -26 26 -26t26 26V0z" fill="#5b3b26" /><path d="M-9 -70V0M9 -70V0M-26 -30h52" strokeWidth="2.5" />
        <g fill={on ? '#ffe58a' : '#4a3a44'}>{[[-78, -112], [78, -112], [-78, -62], [78, -62]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 8} ${y + 14}v-16q0 -9 8 -9t8 9v16z`} />)}</g>
        <path d="M-96 -20h14M-70 -34h12M60 -26h16M84 -40h10M-50 -84h16M30 -60h18" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  },
  mill: () => (
    <g>
      <path d="M-46 0L-32 -112H32L46 0z" fill="#f4ead8" stroke="#c9b48c" strokeWidth="3" /><path d="M-42 -108L0 -154L42 -108z" fill="#a24a32" />
      <path d="M-14 0v-26q0 -14 14 -14t14 14V0z" fill="#7a5236" /><rect x="-9" y="-84" width="18" height="20" rx="4" fill="#6f7bb8" />
      <g transform="translate(0 -108)"><g className="st-spin nv-sails">{[0, 90, 180, 270].map((r) => <g key={r} transform={`rotate(${r + 20})`}><path d="M0 0V-76" stroke="#7a5236" strokeWidth="5" /><path d="M3 -72H24V-20H3z" fill="#fff" stroke="#b9a98a" strokeWidth="2.5" /><path d="M3 -56h21M3 -38h21M13 -72v52" stroke="#b9a98a" strokeWidth="2" /></g>)}<circle r="8" fill="#7a5236" /></g></g>
    </g>
  ),
  palm: () => <g><path d="M-10 0Q-2 -60 8 -122" stroke="#a8713c" strokeWidth="15" fill="none" strokeLinecap="round" /><path d="M-14 -18l18 -6M-10 -42l18 -5M-6 -66l17 -4M-2 -90l16 -4" stroke="#7d5230" strokeWidth="3.5" /><g fill="#4fa85a">{[-150, -105, -60, -15, 25].map((r) => <path key={r} transform={`translate(8 -124) rotate(${r})`} d="M0 0Q34 -34 78 -4Q40 -8 0 8z" />)}</g><g fill="#a8562a"><circle cx="2" cy="-116" r="7" /><circle cx="15" cy="-114" r="7" /></g></g>,
  stonebridge: () => <g><path d="M-120 0Q-112 -56 0 -62T120 0H78Q66 -34 0 -36T-78 0z" fill="#e4dcc6" stroke="#a99c80" strokeWidth="3" /><path d="M-114 -14Q-100 -70 0 -76T114 -14" stroke="#cfc4a6" strokeWidth="12" fill="none" strokeLinecap="round" /><path d="M-84 -38l-14 24M-44 -52l-6 20M0 -57v20M44 -52l6 20M84 -38l14 24" stroke="#a99c80" strokeWidth="3" /></g>,
  stoneoven: ({ open = 1 }) => <g><path d="M-60 0V-34Q-60 -96 0 -96T60 -34V0z" fill="#e9e2d6" stroke="#b3a893" strokeWidth="3" /><path d="M-44 -66l14 8M-14 -92l4 14M26 -88l-6 14M50 -56l-14 6M-58 -30h16M42 -28h17" stroke="#b3a893" strokeWidth="3" strokeLinecap="round" /><path d="M-28 -8v-20q0 -28 28 -28t28 28v20z" fill="#3d3038" />{open && <g transform="translate(0 -4) scale(.8)">{flame}</g>}<rect x="-68" y="-10" width="136" height="12" rx="5" fill="#a99c8a" /><path d="M16 -92h20v-24h-20z" fill="#c9bda8" /></g>,
  campfire: () => <g><g transform="scale(1.25)">{flame}</g><path d="M-34 -2L30 -14M34 -2L-30 -14" stroke="#7d5230" strokeWidth="11" strokeLinecap="round" /></g>,
  corral: () => <g><path d="M-116 -84H116L104 -104H-104z" fill="#a24a32" /><rect x="-110" y="-84" width="220" height="60" fill="#8a5f3e" /><path d="M-110 -26H110L128 26H-128z" fill="#e0c088" /></g>,
  duckpond: ({ w = 130 }) => <g><ellipse rx={w} ry={w * 0.42} fill="#58b6c9" /><ellipse cx="-14" cy="-6" rx={w * 0.7} ry={w * 0.24} fill="#8fdbe2" opacity=".7" />{stones(22, w, w * 0.42, 0)}</g>,
  // El belén entero, pequeño, encima de su mesa (cuento)
  belentable: ({ night }) => (
    <g>
      <path d="M-150 -50V0M150 -50V0" stroke="#7d5230" strokeWidth="18" strokeLinecap="round" />
      <Cork id="st-cork-mini" night={night} d="M-250 -96L-236 -150L-180 -132L-130 -196L-70 -146L-10 -172L60 -140L130 -206L190 -150L250 -168V-96z" />
      <path d="M-262 -104H262L276 -60H-276z" fill={night ? '#8c7a86' : '#cfae80'} /><path d="M-276 -62H276V-42H-276z" fill="#3f8f8a" />
      <Foil id="st-foil-mini" night={night} d="M60 -104H104L70 -60H8z" />
      <g transform="translate(-150 -84) scale(.42)"><path d="M-134 0V-140H134V0z" fill="#3b2a35" /><path d="M-186 -140L0 -232L186 -140L172 -124H-172z" fill="#e0b64f" /><path d="M-150 -134h16V0h-16zM134 -134h16V0h-16z" fill="#a5714a" /></g>
      <g transform="translate(196 -88) scale(.5)"><SetFort /></g>
    </g>
  ),
};
const SetFort = () => SETS.fort({});

const T = { ...FOLK, ...SETS };
export const BELEN = Object.keys(T);
export const BELENFOLK = Object.keys(FOLK);
export const Belen = ({ k, ...props }) => { const C = T[k]; return <C {...props} />; };
