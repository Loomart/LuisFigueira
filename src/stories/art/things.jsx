// Cosas y decorados sueltos. Origen: el centro de la base (0,0), salvo los del cielo (su centro).
import { Critter, CRITTERS } from './critters';
import { Eyes, Mouth, Cheeks } from './face';
import { Person, PEOPLE } from './people';

const W = '#fffdf7';
const star = (r = 20) => Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const q = i % 2 ? r * 0.5 : r;
  return `${(Math.cos(a) * q).toFixed(1)},${(Math.sin(a) * q).toFixed(1)}`;
}).join(' ');

const Win = ({ x, y, w = 30, h = 34, on }) => (
  <g><rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="5" fill={on ? '#ffe58a' : '#bfe6ff'} stroke={W} strokeWidth="4" /><path d={`M${x} ${y - h / 2}v${h}M${x - w / 2} ${y}h${w}`} stroke={W} strokeWidth="3" /></g>
);

const House = ({ v = 'cottage', c, on }) => {
  const P = {
    cottage: [c || '#ffe3bd', '#d9604c', '#8a4f34'],
    straw: ['#f3cf6b', '#dba93c', '#a3702a'],
    stick: ['#c08a55', '#8f5f36', '#5d3b20'],
    brick: ['#d9694f', '#7b4a5c', '#5a3140'],
    candy: ['#ffd9e6', '#8a5136', '#e2607e'],
    snow: ['#dff1ff', '#b4dcf8', '#7fb3dd'],
    city: [c || '#cfd6f2', '#5c6796', '#46507a'],
  }[v];
  return (
    <g>
      <rect x="-70" y="-100" width="140" height="100" rx="4" fill={P[0]} />
      {v === 'straw' && <path d="M-60 -92v88M-44 -96v92M-28 -92v88M28 -96v92M44 -92v88M60 -96v92" stroke="#dba93c" strokeWidth="4" />}
      {v === 'stick' && <path d="M-70 -82h140M-70 -62h140M-70 -42h140M-70 -22h140" stroke="#8f5f36" strokeWidth="5" />}
      {v === 'brick' && <path d="M-70 -80h140M-70 -60h140M-70 -40h140M-70 -20h140M-45 -100v20M-5 -100v20M35 -100v20M-60 -80v20M50 -80v20M-45 -60v20M35 -60v20M-60 -40v20M50 -40v20M-45 -20v20M45 -20v20" stroke="#f3b9a2" strokeWidth="3" />}
      {v === 'brick' && <g><rect x="28" y="-168" width="26" height="50" fill="#b9523c" /><rect x="24" y="-174" width="34" height="10" rx="3" fill="#7b4a5c" /></g>}
      {v === 'cottage' && <rect x="28" y="-160" width="20" height="40" fill="#b98a72" />}
      <path d="M-88 -94L0 -166L88 -94Q0 -84 -88 -94z" fill={P[1]} strokeLinejoin="round" />
      {v === 'candy' && <g><path d="M-88 -94q11 16 22 0q11 16 22 0q11 16 22 0q11 16 22 0q11 16 22 0q11 16 22 0q11 16 22 0q11 16 22 0" fill="#fff" />{[[-30, -118, '#ff6f91'], [0, -140, '#ffd23f'], [30, -118, '#6fd3c0'], [0, -112, '#a679e0'], [-54, -103, '#6fc3ff'], [54, -103, '#ff9f43']].map(([x, y, f]) => <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill={f} />)}<g strokeWidth="10" strokeLinecap="round"><path d="M-64 -4v-80M64 -4v-80" stroke="#fff" /><path d="M-64 -4v-80M64 -4v-80" stroke="#ef5675" strokeDasharray="8 12" strokeLinecap="butt" /></g></g>}
      {v === 'straw' && <path d="M-60 -106l8 -12M-34 -110l8 -26M-6 -112l4 -40M22 -112l-6 -28M50 -106l-10 -16" stroke="#f6dc8d" strokeWidth="4" strokeLinecap="round" />}
      <path d="M-19 0v-44q0 -19 19 -19t19 19V0z" fill={P[2]} /><circle cx="11" cy="-27" r="3.2" fill="#ffd84d" />
      <Win x={-45} y={-56} w={28} h={30} on={on} /><Win x={45} y={-56} w={28} h={30} on={on} />
    </g>
  );
};

const Castle = ({ c = '#d7cdf2', r = '#8a63c9', on }) => (
  <g>
    <rect x="-80" y="-120" width="160" height="120" fill={c} />
    <path d="M-80 -120v-14h20v14h20v-14h20v14h40v-14h20v14h20v-14h20v14z" fill={c} />
    {[[-96, 170], [62, 170]].map(([x, h]) => <g key={x}><rect x={x} y={-h} width="34" height={h} fill={c} stroke="rgba(60,40,90,.12)" strokeWidth="2" /><path d={`M${x - 8} ${-h}L${x + 17} ${-h - 58}L${x + 42} ${-h}z`} fill={r} /><path d={`M${x + 17} ${-h - 58}v-16l16 6 -16 6`} fill="#ff6f91" stroke="#6b4b8a" strokeWidth="2" /></g>)}
    <rect x="-24" y="-190" width="48" height="80" fill={c} stroke="rgba(60,40,90,.12)" strokeWidth="2" /><path d="M-32 -190L0 -262L32 -190z" fill={r} />
    <path d="M-22 0v-46q0 -24 22 -24t22 24V0z" fill="#7a5236" /><path d="M0 -70V0M-22 -34h44" stroke="#5b3b26" strokeWidth="2.5" />
    {[[0, -152], [-79, -128], [79, -128], [-50, -80], [50, -80]].map(([x, y]) => <path key={x} d={`M${x - 8} ${y + 14}v-16q0 -9 8 -9t8 9v16z`} fill={on ? '#ffe58a' : '#6f7bb8'} />)}
  </g>
);

const Tree = ({ v = 'round', c, fruit }) => {
  if (v === 'pine') return <g><rect x="-9" y="-34" width="18" height="34" rx="4" fill="#8a5c3a" /><path d="M-56 -26L0 -104L56 -26q-56 14 -112 0z" fill={c || '#2f8a5c'} /><path d="M-45 -74L0 -144L45 -74q-45 12 -90 0z" fill={c || '#389b69'} /><path d="M-32 -118L0 -178L32 -118q-32 9 -64 0z" fill={c || '#44ab77'} /></g>;
  if (v === 'bare') return <g stroke="#7a5a48" strokeLinecap="round" fill="none"><path d="M0 0V-96" strokeWidth="18" /><path d="M0 -70L-44 -122M0 -84L42 -136M-24 -99L-26 -138M22 -112L20 -156M0 -96V-150" strokeWidth="9" /></g>;
  return (
    <g>
      <path d="M-13 0Q-6 -40 -11 -80H11Q6 -40 14 0z" fill="#96643e" /><path d="M0 -62L24 -90" stroke="#96643e" strokeWidth="8" />
      <g fill={c || '#5cb85a'}><circle cx="-38" cy="-104" r="33" /><circle cx="38" cy="-106" r="33" /><circle cx="0" cy="-138" r="42" /><circle cy="-100" r="36" /></g>
      <g fill="#fff" opacity=".16"><circle cx="-16" cy="-152" r="17" /><circle cx="-46" cy="-114" r="11" /></g>
      {fruit && [[-42, -96], [-8, -108], [30, -92], [8, -148], [46, -118], [-26, -138]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill={fruit} />)}
    </g>
  );
};

// `who`: quien está acostado (cabeza), como ['wolf', { mood: 'sleep' }]
const Bed = ({ c = '#7fa8ec', who, w = 200, wood = '#a86e44' }) => {
  const [k, p] = who || [];
  const Head = k && (CRITTERS.includes(k) ? Critter : PEOPLE.includes(k) ? Person : null);
  return (
    <g>
      <rect x={-w / 2 - 8} y="-112" width="16" height="112" rx="7" fill={wood} /><rect x={w / 2 - 8} y="-74" width="16" height="74" rx="7" fill={wood} />
      <rect x={-w / 2} y="-52" width={w} height="34" fill={wood} />
      <rect x={-w / 2 + 6} y="-72" width={w - 12} height="28" rx="10" fill="#fff" />
      <ellipse cx={-w / 2 + 46} cy="-76" rx="38" ry="18" fill="#fff" stroke="#dcd8ec" strokeWidth="2" />
      {Head && <g transform={`translate(${-w / 2 + 50} 22)`}><Head k={k} headOnly {...p} /></g>}
      <path d={`M${-w / 2 + 20} -52Q${-w / 2 + 40} -66 0 -72T${w / 2 - 6} -66V-26H${-w / 2 + 12}z`} fill={c} />
      <path d={`M${-w / 2 + 20} -52Q${-w / 2 + 40} -66 0 -72T${w / 2 - 6} -66v12Q30 -62 0 -58T${-w / 2 + 17} -40z`} fill="#fff" opacity=".6" />
      <g fill="#fff" opacity=".4"><circle cx="-10" cy="-40" r="5" /><circle cx="24" cy="-46" r="5" /><circle cx="58" cy="-38" r="5" /></g>
    </g>
  );
};

const Boat = ({ c = '#d9604c', sail = '#fff', who }) => {
  const list = who || [];
  return (
    <g>
      {sail && <g><path d="M0 -36V-160" stroke="#8a5c3a" strokeWidth="7" /><path d="M6 -154Q66 -110 62 -48H6z" fill={sail} /><path d="M-6 -140Q-46 -100 -46 -52H-6z" fill={sail} opacity=".85" /></g>}
      {list.map(([k, p], i) => { const C = CRITTERS.includes(k) ? Critter : Person; return <g key={k + i} transform={`translate(${(i - (list.length - 1) / 2) * 56} -8) scale(.62)`}><C k={k} {...p} /></g>; })}
      <path d="M-88 -38H88Q76 0 48 0H-48Q-76 0 -88 -38z" fill={c} /><path d="M-86 -30H86" stroke="#fff" strokeWidth="6" opacity=".7" />
    </g>
  );
};

const Wagon = ({ c = '#4f8fe8', engine, who }) => (
  <g>
    {who && <g transform="translate(0 -30) scale(.6)">{CRITTERS.includes(who) ? <Critter k={who} mood="joy" /> : <Person k={who} mood="joy" />}</g>}
    {engine
      ? <g><rect x="-52" y="-92" width="46" height="74" rx="6" fill={c} /><rect x="-58" y="-100" width="58" height="12" rx="5" fill="#ffd23f" /><rect x="-43" y="-82" width="28" height="26" rx="5" fill="#cdeeff" /><rect x="-14" y="-58" width="66" height="40" rx="12" fill={c} /><path d="M22 -58l-4 -30h24l-4 30z" fill="#4a4460" /><circle cx="50" cy="-40" r="7" fill="#ffe58a" /></g>
      : <g><rect x="-52" y="-54" width="104" height="38" rx="8" fill={c} /><path d="M-44 -36h88" stroke="#fff" strokeWidth="6" opacity=".6" /></g>}
    <rect x="-56" y="-20" width="112" height="7" rx="3" fill="#4a4460" />
    {[-32, 32].map((x) => <g key={x} transform={`translate(${x} -11)`}><circle r="12" fill="#4a4460" /><circle r="5" fill="#ffd23f" /></g>)}
  </g>
);

const Balloon = ({ c = '#ff6f91' }) => <g><path d="M0 -40q-8 20 0 40" stroke="#8d86a5" strokeWidth="2" fill="none" /><ellipse cy="-74" rx="27" ry="33" fill={c} /><path d="M-6 -40h12l-6 -7z" fill={c} /><ellipse cx="-9" cy="-86" rx="6" ry="10" fill="#fff" opacity=".5" /></g>;

/* Cada cosa recibe las opciones del elemento de la escena. */
const T = {
  sun: ({ mood = 'happy', face = 1 }) => <g><g className="st-rays" stroke="#ffc12e" strokeWidth="8" strokeLinecap="round">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 -58v-16" transform={`rotate(${i * 30})`} />)}</g><circle r="46" fill="#ffd23f" />{face && <g><Eyes mood={mood} dx={15} y={-6} r={5} /><Cheeks dx={27} y={8} /><g transform="translate(0 8)"><Mouth mood={mood} w={9} /></g></g>}</g>,
  moon: ({ mood = 'happy', full, hat }) => (full
    ? <g><circle r="50" fill="#fff0b8" /><g fill="#f0d98a" opacity=".7"><circle cx="-26" cy="-22" r="8" /><circle cx="30" cy="-24" r="6" /><circle cx="28" cy="26" r="9" /></g><Eyes mood={mood} dx={15} y={-4} r={5} /><Cheeks dx={28} y={9} /><g transform="translate(0 10)"><Mouth mood={mood} w={8} /></g>{hat && <path d="M-46 -22Q-30 -76 24 -66Q66 -58 74 -20Q50 -44 36 -34L44 -22Q0 -44 -46 -22z" fill="#7a8cf0" />}{hat && <circle cx="74" cy="-16" r="9" fill="#fff" />}</g>
    : <g><path d="M14 -52A52 52 0 1 0 40 32A42 42 0 1 1 14 -52z" fill="#fff0b8" /><path d="M-26 -4q5 5 10 0M-22 14q6 6 12 0" stroke="#7a6320" strokeWidth="3" fill="none" strokeLinecap="round" /></g>),
  star: ({ mood, c = '#ffd84d' }) => <g><polygon points={star(30)} fill={c} stroke={c} strokeWidth="9" strokeLinejoin="round" />{mood && <g><Eyes mood={mood} dx={8} y={-2} r={3.4} /><g transform="translate(0 7)"><Mouth mood={mood} w={5} /></g><Cheeks dx={15} y={5} /></g>}</g>,
  cloud: ({ mood, c = '#fff' }) => <g><g fill={c}><circle cx="-42" cy="4" r="26" /><circle cx="-14" cy="-14" r="34" /><circle cx="24" cy="-8" r="31" /><circle cx="50" cy="8" r="22" /><rect x="-60" y="4" width="126" height="26" rx="13" /></g>{mood && <g><Eyes mood={mood} dx={15} y={-2} r={4.8} /><Cheeks dx={27} y={10} /><g transform="translate(0 11)"><Mouth mood={mood} w={8} /></g></g>}</g>,
  rainbow: () => <g fill="none" strokeWidth="17">{['#ff5e6c', '#ff9f43', '#ffd93d', '#5ecb72', '#4aa8ff', '#9a6bf0'].map((c, i) => <path key={c} d={`M${-230 + i * 17} 0A${230 - i * 17} ${230 - i * 17} 0 0 1 ${230 - i * 17} 0`} stroke={c} />)}</g>,
  band: ({ rad = 200, c = '#ff5e6c' }) => <path d={`M${-rad} 0A${rad} ${rad} 0 0 1 ${rad} 0`} stroke={c} strokeWidth="27" fill="none" />,
  rain: () => <g fill="#5fb8ff">{[[-30, 0], [0, 14], [30, 2], [-14, 34], [16, 40]].map(([x, y]) => <path key={x} d={`M${x} ${y - 12}q9 13 0 18q-9 -5 0 -18z`} />)}</g>,
  wind: () => <g stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none"><path d="M-70 -20H30q22 0 20 -20t-22 -10M-90 4H56M-60 28H24q22 0 20 18t-20 10" /></g>,
  house: House,
  castle: Castle,
  tower: ({ hair }) => <g><path d="M-42 0L-34 -260H34L42 0z" fill="#cbbfe6" /><path d="M-38 -60h30M8 -96h28M-34 -150h24M4 -190h30M-10 -28h26" stroke="#a99bd0" strokeWidth="4" strokeLinecap="round" /><rect x="-46" y="-286" width="92" height="30" rx="6" fill="#b9abdc" /><path d="M-54 -284L0 -372L54 -284z" fill="#e0607e" /><path d="M-20 -196v-32q0 -20 20 -20t20 20v32z" fill="#4a3d6b" />{hair && <g><g transform="translate(0 -142) scale(.62)"><Person k="rapunzel" headOnly /></g><path d="M18 -200Q34 -170 28 -100T30 0" stroke="#ffc83d" strokeWidth="13" fill="none" strokeLinecap="round" /><path d="M18 -200Q34 -170 28 -100T30 0" stroke="#e39a12" strokeWidth="13" fill="none" strokeDasharray="3 13" /></g>}</g>,
  tree: Tree,
  bush: ({ c = '#4fae5c', berries }) => <g><g fill={c}><circle cx="-34" cy="-24" r="27" /><circle cx="34" cy="-24" r="27" /><circle cy="-38" r="35" /><rect x="-60" y="-26" width="120" height="27" rx="13" /></g><g fill="#fff" opacity=".15"><circle cx="-14" cy="-52" r="13" /><circle cx="-42" cy="-32" r="8" /></g>{berries && [[-30, -30], [-6, -48], [22, -32], [40, -18], [4, -18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill={berries} />)}</g>,
  thorns: () => <g fill="none" stroke="#4f7a4a" strokeWidth="9" strokeLinecap="round"><path d="M-70 0Q-50 -90 0 -60T70 -120M-60 -110Q-20 -40 30 -80T60 0M-30 0Q0 -50 -40 -90" />{[[-48, -52], [0, -60], [44, -92], [-24, -72], [30, -80], [54, -34]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill="#ff6f91" stroke="none" />)}</g>,
  rock: ({ c = '#a7a3b8' }) => <g><path d="M-52 0Q-56 -34 -26 -46Q8 -62 36 -40Q58 -26 52 0z" fill={c} /><path d="M-28 -34q16 -14 34 -10" stroke="#fff" strokeWidth="5" opacity=".4" fill="none" strokeLinecap="round" /></g>,
  cave: () => <g><path d="M-116 0Q-120 -96 -56 -126Q0 -154 62 -120Q122 -86 114 0z" fill="#9088a3" /><path d="M-66 0Q-70 -84 0 -88T66 0z" fill="#352c4a" /></g>,
  log: () => <g><rect x="-62" y="-36" width="124" height="36" rx="16" fill="#9a6a45" /><ellipse cx="58" cy="-18" rx="13" ry="18" fill="#e0b98a" /><ellipse cx="58" cy="-18" rx="6" ry="9" fill="none" stroke="#b98a5a" strokeWidth="2.5" /></g>,
  hole: () => <g><circle cy="-34" r="36" fill="#7a5236" /><circle cy="-34" r="27" fill="#3b2a3d" /></g>,
  mushroom: ({ c = '#ef4f55' }) => <g><path d="M-12 0Q-8 -26 -12 -36H12Q8 -26 12 0z" fill="#fff4e2" /><path d="M-38 -32Q-36 -70 0 -70T38 -32Q0 -22 -38 -32z" fill={c} /><g fill="#fff"><circle cx="-16" cy="-48" r="6" /><circle cx="6" cy="-58" r="5" /><circle cx="20" cy="-42" r="5" /></g></g>,
  flower: ({ c = '#ff8ac2', mood, bud }) => <g><path d="M0 0Q4 -28 0 -58" stroke="#4d9b4c" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M1 -22q20 -20 28 -4q-14 14 -28 4zM0 -14q-20 -16 -27 0q13 12 27 0z" fill="#5cb85a" />{bud ? <path d="M-11 -56Q-14 -78 0 -88Q14 -78 11 -56Q0 -48 -11 -56z" fill={c} /> : <g transform="translate(0 -70)">{Array.from({ length: 7 }, (_, i) => <ellipse key={i} cy="-20" rx="11" ry="16" fill={c} transform={`rotate(${i * 51.4})`} />)}<circle r="16" fill="#ffd23f" />{mood && <g transform="scale(.7)"><Eyes mood={mood} dx={8} y={-2} r={4} /><g transform="translate(0 7)"><Mouth mood={mood} w={6} /></g></g>}</g>}</g>,
  sprout: () => <g><path d="M0 0V-26" stroke="#4d9b4c" strokeWidth="6" strokeLinecap="round" /><path d="M0 -24q4 -26 30 -24q-4 24 -30 24zM0 -20q-4 -22 -26 -20q4 20 26 20z" fill="#7ccf5c" /></g>,
  seed: ({ mood }) => <g><path d="M-16 -8Q-16 -38 0 -44Q16 -38 16 -8Q0 6 -16 -8z" fill="#a8703f" />{mood && <g transform="translate(0 -18) scale(.6)"><Eyes mood={mood} dx={10} r={4.4} /><g transform="translate(0 9)"><Mouth mood={mood} w={6} /></g></g>}</g>,
  beanstalk: () => <g><path d="M0 0C-40 -60 40 -110 0 -170S-34 -270 6 -330S0 -430 0 -470" stroke="#4d9b4c" strokeWidth="19" fill="none" strokeLinecap="round" />{[[-20, -60, -1], [22, -110, 1], [-12, -200, -1], [6, -260, 1], [-4, -320, -1], [12, -380, 1]].map(([x, y, d]) => <path key={y} d={`M${x} ${y}q${d * 34} -34 ${d * 58} -8q${-d * 28} 26 ${-d * 58} 8z`} fill="#6cc65a" />)}</g>,
  grass: () => <path d="M-18 0q2 -16 -6 -22q12 4 14 14q0 -18 6 -26q6 10 4 26q6 -12 16 -14q-8 8 -6 22z" fill="#4fae5c" />,
  bed: Bed,
  crib: ({ k = 'thumb' }) => <g><path d="M-52 -30Q0 -46 52 -30Q46 0 0 0T-52 -30z" fill="#b57a3c" />{k && <g transform="translate(-20 6) scale(.42)"><Person k={k} headOnly mood="sleep" /></g>}<path d="M-14 -34Q30 -50 50 -30Q40 -12 0 -14z" fill="#ff8ac2" /></g>,
  mattress: ({ c = '#ff9ab5' }) => <g><rect x="-100" y="-22" width="200" height="22" rx="10" fill={c} /><path d="M-80 -20v18M-40 -20v18M0 -20v18M40 -20v18M80 -20v18" stroke="#fff" strokeWidth="5" opacity=".6" /></g>,
  pea: () => <g><circle cy="-13" r="13" fill="#7ac943" /><circle cx="-4" cy="-17" r="4" fill="#fff" opacity=".6" /></g>,
  table: ({ c = '#b57a48', w = 170 }) => <g><path d={`M${-w / 2 + 16} -56V0M${w / 2 - 16} -56V0`} stroke="#8a5a34" strokeWidth="13" strokeLinecap="round" /><rect x={-w / 2} y="-70" width={w} height="16" rx="7" fill={c} /></g>,
  chair: ({ c = '#e0914f' }) => <g><rect x="-26" y="-96" width="52" height="60" rx="11" fill={c} /><rect x="-14" y="-84" width="28" height="32" rx="7" fill="#fff" opacity=".3" /><rect x="-32" y="-44" width="64" height="13" rx="6" fill={c} /><path d="M-25 -32V-2M25 -32V-2" stroke={c} strokeWidth="9" strokeLinecap="round" /></g>,
  brokenchair: ({ c = '#6fb7e8' }) => <g fill={c}><rect x="-44" y="-16" width="56" height="13" rx="6" transform="rotate(12 -44 -16)" /><rect x="8" y="-62" width="42" height="50" rx="9" transform="rotate(24 30 -30)" /><path d="M-40 -2l-16 -18M-10 -4l14 -4" stroke={c} strokeWidth="9" strokeLinecap="round" /></g>,
  bowl: ({ c = '#6fb7e8', steam = 1, empty }) => <g>{steam && <path d="M-11 -44q-7 -10 0 -18t0 -16M11 -44q-7 -10 0 -18t0 -16" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".85" className="st-steam" />}{!empty && <ellipse cy="-31" rx="33" ry="10" fill="#f7e3b8" />}<path d="M-36 -32Q0 -22 36 -32Q32 0 0 0T-36 -32z" fill={c} /><path d="M-30 -18q30 10 60 0" stroke="#fff" strokeWidth="4" fill="none" opacity=".6" /></g>,
  plate: () => <g><ellipse cy="-6" rx="46" ry="11" fill="#fff" stroke="#d5d2e4" strokeWidth="2.5" /><ellipse cy="-7" rx="30" ry="6" fill="#eceaf6" /></g>,
  vase: ({ c = '#6f9fe0' }) => <g><path d="M-15 -100h30l-4 28Q34 -46 26 -10Q22 0 0 0T-26 -10Q-34 -46 -11 -72z" fill={c} /><rect x="-19" y="-107" width="38" height="11" rx="5" fill={c} /><path d="M-24 -34q24 12 48 0" stroke="#fff" strokeWidth="5" fill="none" opacity=".7" /></g>,
  jug: ({ level = 0 }) => <g><clipPath id="st-jug"><path d="M-26 -120h52l-6 30Q46 -70 40 -14Q38 0 0 0T-40 -14Q-46 -70 -20 -90z" /></clipPath><path d="M-26 -120h52l-6 30Q46 -70 40 -14Q38 0 0 0T-40 -14Q-46 -70 -20 -90z" fill="#d9f1ff" opacity=".65" /><rect x="-50" y={-level * 1.12} width="100" height={level * 1.12} fill="#4aa8ff" opacity=".85" clipPath="url(#st-jug)" /><path d="M-26 -120h52l-6 30Q46 -70 40 -14Q38 0 0 0T-40 -14Q-46 -70 -20 -90z" fill="none" stroke="#8fbbe0" strokeWidth="4" /></g>,
  pot: ({ fire = 1 }) => <g>{fire && <path className="st-steam" d="M-34 0q-8 -22 8 -32q0 12 10 14q0 -20 16 -32q2 22 14 24q4 -6 4 -14q18 16 14 40z" fill="#ff9a2e" />}<path d="M-54 -78H54Q58 -20 0 -18T-54 -78z" fill="#4b475e" /><ellipse cy="-78" rx="57" ry="13" fill="#6a657f" /><ellipse cy="-78" rx="45" ry="8" fill="#8ed06a" /></g>,
  oven: ({ open }) => <g><rect x="-64" y="-136" width="128" height="136" rx="16" fill="#b9523c" /><path d="M-64 -104h128M-64 -70h22M42 -70h22M-64 -36h22M42 -36h22" stroke="#e79a80" strokeWidth="3" /><path d="M-40 -14v-44q0 -38 40 -38t40 38v44z" fill={open ? '#ffb02e' : '#3d3448'} />{!open && <circle cx="26" cy="-52" r="5" fill="#ffd23f" />}<rect x="-20" y="-166" width="40" height="34" fill="#9b4331" /></g>,
  fireplace: () => <g><rect x="-86" y="-140" width="172" height="140" rx="6" fill="#b9694f" /><rect x="-98" y="-152" width="196" height="18" rx="6" fill="#8a5a3c" /><path d="M-54 0v-60q0 -44 54 -44t54 44V0z" fill="#33283f" /><path className="st-steam" d="M-32 -4q-10 -30 10 -46q0 16 12 18q-2 -28 14 -44q4 30 18 34q4 -8 4 -16q16 22 8 54z" fill="#ff9a2e" /><path d="M-14 -4q-4 -16 8 -26q8 10 14 12q8 6 4 14z" fill="#ffe14d" /></g>,
  wardrobe: ({ c = '#b07a4c' }) => <g><rect x="-66" y="-184" width="132" height="184" rx="9" fill="#7d5230" /><rect x="-56" y="-172" width="112" height="162" fill="#4b3226" /><path d="M-74 -184H74l-8 -16H-66z" fill={c} /></g>,
  mirror: ({ c = '#ffc93c', who }) => <g><ellipse cy="-94" rx="62" ry="86" fill={c} /><ellipse cy="-94" rx="50" ry="73" fill="#cfeaff" />{who && <g transform="translate(0 0) scale(.95)"><Person k={who} headOnly /></g>}<path d="M-30 -130q8 -20 26 -26M-32 -112l4 -8" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" /><path d="M-30 -4h60l-12 -14h-36z" fill={c} /></g>,
  chest: ({ open }) => <g><rect x="-50" y="-48" width="100" height="48" rx="6" fill="#a8683a" />{open ? <g><path d="M-54 -48Q-50 -96 0 -96T54 -48z" fill="#8a5230" transform="translate(0 -22)" /><path d="M-46 -48q12 -22 26 -8q10 -20 24 -2q14 -18 40 10z" fill="#ffd23f" /></g> : <path d="M-54 -46Q-50 -84 0 -84T54 -46z" fill="#8a5230" />}<rect x="-8" y="-54" width="16" height="20" rx="4" fill="#ffd23f" /><path d="M-34 -48V0M34 -48V0" stroke="#ffd23f" strokeWidth="6" /></g>,
  lamp: ({ on = 1 }) => <g>{on && <circle cy="-104" r="74" fill="#ffe58a" opacity=".32" />}<rect x="-4" y="-84" width="8" height="80" fill="#8a6a8f" /><ellipse cy="-4" rx="26" ry="7" fill="#8a6a8f" /><path d="M-22 -128h44l14 46h-72z" fill={on ? '#ffd84d' : '#a79cc0'} /></g>,
  genielamp: () => <g><path d="M-44 -30Q-70 -44 -64 -60Q-50 -58 -36 -44H34Q60 -52 56 -30Q50 -22 40 -24Q26 -4 0 -4T-44 -30z" fill="#ffc93c" /><path d="M-20 0h40l-8 -8h-24zM-14 -46q14 -16 28 0z" fill="#e39a12" /></g>,
  window: ({ night, c = '#fff' }) => <g><rect x="-64" y="-140" width="128" height="140" rx="10" fill={night ? '#2c3570' : '#a9deff'} stroke={c} strokeWidth="10" />{night ? <g fill="#ffe58a"><circle cx="-30" cy="-108" r="3" /><circle cx="26" cy="-116" r="3.5" /><circle cx="40" cy="-50" r="3" /><circle cx="-24" cy="-40" r="2.5" /></g> : <g fill="#fff"><circle cx="-24" cy="-100" r="13" /><circle cx="-8" cy="-104" r="16" /><rect x="-38" y="-102" width="46" height="14" rx="7" /></g>}<path d="M0 -136V-4M-60 -70H60" stroke={c} strokeWidth="7" /></g>,
  rug: ({ c = '#ff9ab5' }) => <g><ellipse cy="-10" rx="130" ry="22" fill={c} /><ellipse cy="-10" rx="98" ry="14" fill="#fff" opacity=".35" /></g>,
  shoe: ({ glass, c = '#a8683a' }) => <g><path d="M-36 -40Q-28 -46 -20 -38Q-2 -10 30 -16Q44 -14 42 0H-10L-26 -14V0H-36z" fill={glass ? '#bfe9ff' : c} stroke={glass ? '#6fbdf0' : 'none'} strokeWidth="3" />{glass ? <path d="M6 -14l3 -6 3 6 6 3 -6 3 -3 6 -3 -6 -6 -3z" fill="#fff" /> : <path d="M-6 -22l12 6M0 -28l10 8" stroke="#fff" strokeWidth="3" />}</g>,
  carriage: () => <g><path d="M-70 -46Q-70 -128 0 -128T70 -46Q60 -20 0 -20T-70 -46z" fill="#ffb648" /><path d="M-36 -34Q-44 -120 0 -126Q44 -120 36 -34" stroke="#e5862a" strokeWidth="5" fill="none" /><rect x="-20" y="-98" width="40" height="42" rx="12" fill="#cdeeff" stroke="#fff" strokeWidth="4" /><path d="M-6 -128q0 -22 18 -26q0 18 -8 26z" fill="#5cb85a" />{[-42, 42].map((x) => <g key={x} transform={`translate(${x} -22)`} stroke="#c9689a" strokeWidth="5" fill="none"><circle r="20" /><path d="M-20 0h40M0 -20v40" strokeWidth="3" /></g>)}</g>,
  pumpkin: ({ mood }) => <g><g fill="#ff9a2e"><ellipse cx="-24" cy="-32" rx="24" ry="31" /><ellipse cx="24" cy="-32" rx="24" ry="31" /></g><ellipse cy="-33" rx="24" ry="33" fill="#ffb04d" /><path d="M-4 -64q0 -16 12 -20l4 6q-7 4 -6 14z" fill="#5a9b48" />{mood && <g transform="translate(0 -32)"><Eyes mood={mood} /><g transform="translate(0 12)"><Mouth mood={mood} /></g></g>}</g>,
  wheel: () => <g><path d="M-44 0L-18 -70M52 0L18 -70M-60 -4h120" stroke="#8a5a34" strokeWidth="9" strokeLinecap="round" /><g transform="translate(0 -74)" className="st-spin" stroke="#b57a48" fill="none"><circle r="46" strokeWidth="9" /><path d="M0 -44V44M-44 0H44M-31 -31L31 31M-31 31L31 -31" strokeWidth="5" /></g><path d="M64 -6V-112" stroke="#d8d3e2" strokeWidth="5" strokeLinecap="round" /><path d="M64 -30Q46 -56 64 -84Q82 -56 64 -30z" fill="#ff8fb6" /></g>,
  well: () => <g><path d="M-44 -50V-124M44 -50V-124" stroke="#8a5a34" strokeWidth="9" /><path d="M-66 -116L0 -160L66 -116z" fill="#d9604c" /><path d="M-54 -54H54L48 0H-48z" fill="#a7a3b8" /><path d="M-52 -34h104M-50 -16h100M-20 -54v20M20 -54v20M-34 -34v18M0 -34v18M34 -34v18" stroke="#8a86a0" strokeWidth="3" /><ellipse cy="-54" rx="55" ry="11" fill="#5a9fd6" /></g>,
  pond: ({ w = 170 }) => <g><ellipse rx={w} ry="34" fill="#63b9ee" /><ellipse rx={w * 0.8} ry="22" fill="#8dd2f7" opacity=".7" /><path d={`M${-w * 0.4} -6h40M${w * 0.1} 8h50`} stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" /></g>,
  lily: () => <g><ellipse cy="-5" rx="50" ry="14" fill="#54b06a" /><path d="M0 -5l50 -7v10z" fill="#63b9ee" /><g transform="translate(-14 -14)" fill="#ffb3d1"><ellipse cx="-10" rx="7" ry="12" transform="rotate(-40)" /><ellipse cx="10" rx="7" ry="12" transform="rotate(40)" /><ellipse cy="-6" rx="7" ry="13" /></g></g>,
  egg: ({ gold, c, crack }) => <g><path d="M-24 -24Q-24 -66 0 -66T24 -24Q20 0 0 0T-24 -24z" fill={gold ? '#ffcb2e' : c || '#fff7e8'} stroke={gold ? '#e39a12' : '#e6d8c0'} strokeWidth="2.5" />{gold && <path d="M-12 -40q3 -14 10 -16" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />}{crack && <path d="M-23 -30l9 -8 9 9 8 -10 9 9 11 -8" stroke="#8a7a66" strokeWidth="3" fill="none" />}</g>,
  nest: () => <g><path d="M-62 -26Q0 -8 62 -26Q54 0 0 0T-62 -26z" fill="#b98a4e" /><path d="M-56 -22l26 12M-30 -20l30 14M0 -18l28 8M26 -20l24 -2M-44 -8l22 2M20 -4l24 -8" stroke="#8a5f2c" strokeWidth="4" strokeLinecap="round" /></g>,
  net: () => <g stroke="#a8814f" strokeWidth="5" fill="none"><path d="M-80 0Q-84 -150 0 -156T80 0" /><path d="M-60 0V-116M-30 0V-146M0 0V-156M30 0V-146M60 0V-116M-80 -26H80M-82 -60H82M-74 -94H74M-52 -126H52" strokeWidth="4" /></g>,
  grapes: () => <g><path d="M0 -86v-22M0 -96q22 -20 34 -4q-14 16 -34 4z" stroke="#7a5a34" strokeWidth="5" fill="#5cb85a" />{[[-20, -74], [0, -76], [20, -74], [-12, -56], [10, -56], [-2, -38], [-22, -58], [20, -58], [-1, -20]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="12" fill="#8a4fc4" stroke="#6b36a3" strokeWidth="2" />)}</g>,
  vine: () => <g><path d="M-160 0Q-80 -30 0 -4T170 -10" stroke="#7a5a34" strokeWidth="9" fill="none" strokeLinecap="round" />{[-130, -80, -20, 50, 110].map((x, i) => <path key={x} d={`M${x} -10q-24 -30 0 -40q26 12 0 40z`} fill={i % 2 ? '#5cb85a' : '#7ccf5c'} />)}</g>,
  sack: ({ c = '#d9b27a' }) => <g><path d="M-34 0Q-48 -44 -16 -66H16Q48 -44 34 0z" fill={c} /><path d="M-18 -66q18 -20 36 0l-4 10h-28z" fill="#b98d52" /><path d="M-18 -58h36" stroke="#a02f3c" strokeWidth="5" strokeLinecap="round" /></g>,
  basket: () => <g><path d="M-36 -40Q-36 -96 0 -96T36 -40" stroke="#a8713c" strokeWidth="8" fill="none" /><path d="M-48 -44H48L38 0H-38z" fill="#d39a55" /><path d="M-44 -30h88M-42 -15h84M-22 -44l4 44M22 -44l-4 44M0 -44V0" stroke="#a8713c" strokeWidth="3.5" /><path d="M-50 -46h100l-8 14 -14 -8 -14 10 -14 -10 -14 10 -14 -10 -14 8z" fill="#ff7f8a" /></g>,
  barn: () => <g><rect x="-100" y="-120" width="200" height="120" fill="#d9503f" /><path d="M-116 -116L-70 -186H70L116 -116z" fill="#8a3a34" /><rect x="-50" y="-88" width="100" height="88" fill="#4b2a2a" /><circle cy="-140" r="18" fill="#fff" /><circle cy="-140" r="12" fill="#4b2a2a" /><path d="M-100 -120V0M100 -120V0M-100 -118H100" stroke="#fff" strokeWidth="6" /></g>,
  fence: ({ n = 5 }) => <g fill="#fff" stroke="#d9d3ea" strokeWidth="2"><rect x={-n * 20} y="-44" width={n * 40} height="9" rx="4" /><rect x={-n * 20} y="-22" width={n * 40} height="9" rx="4" />{Array.from({ length: n }, (_, i) => <path key={i} d={`M${-n * 20 + 10 + i * 40} 0v-56l10 -11 10 11V0z`} />)}</g>,
  hay: () => <g><rect x="-52" y="-54" width="104" height="54" rx="11" fill="#f0c652" /><path d="M-40 -44l20 6M-10 -46l24 4M20 -40l22 -4M-44 -20l26 -4M-6 -14l24 -5M22 -22l22 6" stroke="#c99a2a" strokeWidth="4" strokeLinecap="round" /><path d="M-20 -54V0M20 -54V0" stroke="#d9604c" strokeWidth="4" /></g>,
  brick: () => <g><rect x="-32" y="-30" width="64" height="30" rx="4" fill="#d9694f" /><rect x="-26" y="-25" width="26" height="7" rx="3" fill="#fff" opacity=".3" /></g>,
  wood: () => <g>{[[-22, -10], [4, -10], [28, -10], [-9, -29], [16, -29]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="12" fill="#a8713c" /><circle cx={x} cy={y} r="7" fill="#e0b98a" /></g>)}</g>,
  boat: Boat,
  bucket: ({ c = '#6f9fe0' }) => <g><path d="M-26 -44Q0 -84 26 -44" stroke="#7d7892" strokeWidth="4" fill="none" /><path d="M-30 -44H30L22 0H-22z" fill={c} /><ellipse cy="-44" rx="30" ry="7" fill="#fff" opacity=".6" /></g>,
  can: ({ c = '#5cb0a0' }) => <g><path d="M28 -16L60 -56M54 -62l14 12" stroke={c} strokeWidth="9" strokeLinecap="round" /><rect x="-32" y="-50" width="62" height="50" rx="9" fill={c} /><path d="M-32 -40q-26 0 -22 20t22 12" stroke={c} strokeWidth="8" fill="none" /></g>,
  wagon: Wagon,
  rocket: ({ c = '#ff5e6c', fire, who }) => <g>{fire && <path className="st-steam" d="M-20 -22Q-14 40 0 56Q14 40 20 -22z" fill="#ffb02e" />}<path d="M-34 -56L-64 -14L-32 -24zM34 -56L64 -14L32 -24z" fill={c} /><path d="M-38 -20Q-46 -130 0 -190Q46 -130 38 -20z" fill="#f4f3fb" /><path d="M-26 -138Q-16 -170 0 -190Q16 -170 26 -138Q0 -128 -26 -138z" fill={c} /><circle cy="-94" r="25" fill="#5a7fd6" /><circle cy="-94" r="18" fill="#bfe4ff" />{who && <g transform="translate(0 -57) scale(.37)">{CRITTERS.includes(who) ? <Critter k={who} headOnly /> : <Person k={who} headOnly />}</g>}<rect x="-30" y="-26" width="60" height="12" rx="5" fill="#7d7892" /></g>,
  planet: ({ c = '#ffb36b', ring }) => <g><circle r="36" fill={c} /><circle cx="-12" cy="-10" r="8" fill="#fff" opacity=".3" /><circle cx="14" cy="12" r="6" fill="#fff" opacity=".25" />{ring && <ellipse rx="62" ry="15" fill="none" stroke="#ffe58a" strokeWidth="7" transform="rotate(-16)" />}</g>,
  snowball: () => <g><circle cy="-40" r="40" fill="#fff" stroke="#cfe2f5" strokeWidth="2.5" /></g>,
  snowman: ({ mood, nose = 1, buttons = 1, hat = 1, scarf = 1, arms = 1 }) => <g>{arms && <path d="M-44 -72l-38 -26M-70 -90l-4 -14M44 -72l38 -26M70 -90l4 -14" stroke="#8a5c3a" strokeWidth="6" strokeLinecap="round" />}<g fill="#fff" stroke="#cfe2f5" strokeWidth="2.5"><circle cy="-46" r="50" /><circle cy="-120" r="36" /></g>{buttons && <g fill="#3b3650"><circle cy="-70" r="4.5" /><circle cy="-52" r="4.5" /><circle cy="-34" r="4.500" /></g>}{mood && <g transform="translate(0 -124)"><Eyes mood={mood} dx={13} r={4.4} /><Cheeks dx={23} y={10} /><g transform="translate(0 14)"><Mouth mood={mood} w={8} /></g></g>}{nose && <path d="M-4 -120l32 5 -31 6z" fill="#ff8a2b" />}{scarf && <path d="M-30 -98Q0 -80 30 -98L32 -86Q18 -78 14 -78L18 -46H4L2 -76Q-20 -76 -32 -86z" fill="#e23b4e" />}{hat && <g transform="translate(0 -152)"><rect x="-22" y="-36" width="44" height="38" rx="4" fill="#3b3650" /><ellipse cy="3" rx="35" ry="7" fill="#3b3650" /><rect x="-22" y="-10" width="44" height="7" fill="#e23b4e" /></g>}</g>,
  carrot: () => <g><path d="M-26 -14l52 6 -50 10z" fill="#ff8a2b" transform="translate(0 -6)" /></g>,
  tophat: () => <g><rect x="-22" y="-42" width="44" height="38" rx="4" fill="#3b3650" /><ellipse cy="-4" rx="35" ry="7" fill="#3b3650" /><rect x="-22" y="-17" width="44" height="7" fill="#e23b4e" /></g>,
  scarf: () => <path d="M-30 -36Q0 -18 30 -36L32 -24Q18 -16 14 -16L18 12H4L2 -14Q-20 -14 -32 -24z" fill="#e23b4e" />,
  cake: ({ candles = 0, lit = 1 }) => <g><rect x="-70" y="-46" width="140" height="46" rx="9" fill="#f7b7cb" /><rect x="-52" y="-84" width="104" height="42" rx="9" fill="#ffe0a8" /><path d="M-70 -40q9 18 18 0q9 18 18 0q9 18 18 0q9 18 17 0q9 18 18 0q9 18 18 0q9 18 17 0q9 18 16 0v-8H-70zM-52 -78q8 15 15 0q8 15 15 0q8 15 15 0q8 15 15 0q8 15 15 0q8 15 15 0q7 15 14 0v-8H-52z" fill="#fff" />{Array.from({ length: candles }, (_, i) => { const x = (i - (candles - 1) / 2) * 22; return <g key={i}><rect x={x - 3} y="-108" width="6" height="26" fill="#6fc3ff" />{lit && <path d={`M${x} -128q9 13 0 19q-9 -6 0 -19z`} fill="#ffb02e" />}</g>; })}</g>,
  candle: ({ c = '#6fc3ff' }) => <g><rect x="-5" y="-40" width="10" height="40" rx="3" fill={c} /><path className="st-steam" d="M0 -70q15 20 0 29q-15 -9 0 -29z" fill="#ffb02e" /></g>,
  candleoff: ({ c = '#6fc3ff' }) => <g><rect x="-5" y="-40" width="10" height="40" rx="3" fill={c} /><path d="M0 -42v-6" stroke="#4a4460" strokeWidth="2.5" /><path d="M0 -52q-8 -8 0 -16t0 -16" stroke="#c9c5d8" strokeWidth="4" fill="none" strokeLinecap="round" /></g>,
  xmastree: ({ lit = 1, star: top = 1 }) => <g><rect x="-11" y="-24" width="22" height="24" fill="#8a5a3c" /><path d="M-74 -20L-34 -76H-56L-22 -124H-40L0 -184L40 -124H22L56 -76H34L74 -20z" fill="#2f9a5c" /><path d="M0 -184L40 -124H22L56 -76H34L74 -20H20z" fill="#000" opacity=".08" />{lit ? <g><path d="M-30 -112Q0 -94 32 -116M-44 -66Q0 -42 46 -70M-60 -32Q0 -12 60 -34" stroke="#ffe58a" strokeWidth="4" fill="none" />{[[-20, -104, '#ff5e6c'], [16, -106, '#4aa8ff'], [-30, -58, '#ffd93d'], [4, -52, '#ff5e6c'], [34, -62, '#c9a6f5'], [-46, -26, '#4aa8ff'], [-10, -20, '#ffd93d'], [30, -22, '#ff5e6c']].map(([x, y, f]) => <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill={f} />)}</g> : null}{top ? <polygon points={star(17)} transform="translate(0 -188)" fill="#ffd84d" stroke="#ffd84d" strokeWidth="4" strokeLinejoin="round" /> : null}</g>,
  bauble: ({ c = '#ff5e6c' }) => <g><circle cy="-22" r="22" fill={c} /><rect x="-6" y="-50" width="12" height="9" rx="2" fill="#ffd45e" /><path d="M-20 -26q20 9 40 0v8q-20 9 -40 0z" fill="#fff" opacity=".6" /><circle cx="-8" cy="-32" r="5" fill="#fff" opacity=".6" /></g>,
  roscon: ({ cut }) => <g><ellipse cy="-14" rx="108" ry="15" fill="#e8edf8" /><ellipse cy="-36" rx="92" ry="30" fill="#d9903f" /><ellipse cy="-42" rx="92" ry="28" fill="#e9aa58" /><ellipse cy="-42" rx="34" ry="9" fill="#e8edf8" /><path d="M-90 -34Q0 6 90 -34" stroke="#fff6e4" strokeWidth="9" fill="none" />{[[-66, -48, '#e2503f'], [-36, -60, '#5cb85a'], [4, -64, '#e2503f'], [42, -58, '#ff9f43'], [70, -44, '#5cb85a'], [-48, -28, '#ff9f43'], [0, -22, '#5cb85a'], [48, -28, '#e2503f']].map(([x, y, f]) => <ellipse key={x} cx={x} cy={y} rx="10" ry="6" fill={f} />)}{cut ? <path d="M20 -34L58 -4H16z" fill="#e8edf8" /> : null}</g>,
  stable: () => <g><rect x="-150" y="-150" width="300" height="150" fill="#6b4630" /><path d="M-134 0V-140H134V0z" fill="#3b2a35" /><path d="M-134 -100H134M-134 -50H134" stroke="#4b3642" strokeWidth="4" /><path d="M-186 -140L0 -232L186 -140L172 -124L0 -208L-172 -124z" fill="#e0b64f" /><path d="M-172 -124L0 -208L172 -124z" fill="#8a5a3c" /><rect x="-150" y="-134" width="16" height="134" fill="#a5714a" /><rect x="134" y="-134" width="16" height="134" fill="#a5714a" /></g>,
  camel: ({ mood = 'happy' }) => <g>
    <path d="M-66 -62Q-84 -52 -78 -30" stroke="#b98544" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="-78" cy="-26" r="6" fill="#8a5a2c" />
    <path d="M-38 -44V-6M30 -44V-6" stroke="#b98544" strokeWidth="13" strokeLinecap="round" />
    <path d="M36 -52Q66 -50 62 -112" stroke="#d9a860" strokeWidth="24" fill="none" strokeLinecap="round" />
    <path d="M-68 -52Q-66 -80 -44 -82Q-34 -122 -16 -122Q2 -122 10 -84Q48 -84 50 -56Q48 -30 -8 -30Q-66 -30 -68 -52z" fill="#d9a860" />
    <path d="M-54 -46V-6M46 -46V-6" stroke="#d9a860" strokeWidth="14" strokeLinecap="round" /><path d="M-61 -2H-45M39 -2H55M-45 -2H-31M23 -2H37" stroke="#8a5a2c" strokeWidth="7" strokeLinecap="round" />
    <path d="M-40 -96Q-16 -84 6 -96L16 -48Q-14 -38 -46 -48z" fill="#d9343f" /><path d="M-44 -60Q-14 -50 14 -60" stroke="#ffd45e" strokeWidth="5" fill="none" />
    <circle cx="42" cy="-146" r="8" fill="#b98544" /><circle cx="70" cy="-148" r="8" fill="#b98544" />
    <ellipse cx="58" cy="-128" rx="25" ry="21" fill="#d9a860" /><ellipse cx="66" cy="-113" rx="25" ry="15" fill="#f3dcae" />
    <path d="M44 -146q12 -14 24 0q-12 5 -24 0z" fill="#a87436" /><circle cx="60" cy="-120" r="2" fill="#6b4630" /><circle cx="74" cy="-120" r="2" fill="#6b4630" />
    <g transform="translate(60 -132)"><Eyes mood={mood} dx={10} y={0} r={4} /></g><g transform="translate(67 -111)"><Mouth mood={mood} w={8} /></g>
  </g>,
  manger: ({ baby }) => <g><path d="M-40 0L30 -34M40 0L-30 -34" stroke="#8a5a3c" strokeWidth="9" strokeLinecap="round" />{baby && <g transform="translate(-26 -52)"><circle r="17" fill="#d9a075" /><path d="M-16 -5Q-10 -20 4 -17Q14 -15 16 -5Q0 -12 -16 -5z" fill="#5a3a28" /><Eyes mood="sleep" dx={6} y={1} r={3} /><g transform="translate(0 7)"><Mouth mood="happy" w={4} /></g></g>}<path d="M-54 -46H54L40 -18H-40z" fill="#a5714a" /><path d="M-56 -44q8 -12 16 -4q10 -10 20 0M56 -44q-8 -10 -16 -4q-8 -8 -16 0" stroke="#f0cf62" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M-14 -48Q26 -64 46 -46L38 -30Q12 -28 -14 -34z" fill="#fff" /></g>,
  comet: ({ mood }) => <g><path d="M-8 -14L-150 -84L-22 14z" fill="#ffe58a" opacity=".6" /><path d="M-10 -4L-118 -34L-16 18z" fill="#fff" opacity=".55" /><polygon points={star(36)} fill="#ffd84d" stroke="#ffd84d" strokeWidth="9" strokeLinejoin="round" />{mood && <g><Eyes mood={mood} dx={9} y={-2} r={4} /><g transform="translate(0 8)"><Mouth mood={mood} w={6} /></g></g>}</g>,
  sleigh: ({ who }) => <g>{who && <g transform="translate(-6 -18) scale(.8)"><Person k={who} mood="joy" /></g>}<path d="M-74 -78Q-92 -76 -84 -92Q-66 -100 -60 -70Q-20 -42 34 -48Q66 -52 76 -76Q90 -40 62 -20H-52Q-74 -40 -74 -78z" fill="#d9343f" /><path d="M-66 -62Q-20 -34 36 -40Q62 -42 76 -62" stroke="#ffd45e" strokeWidth="6" fill="none" /><path d="M-70 -4H70Q92 -6 90 -26M-44 -20V-4M44 -20V-4" stroke="#8a5a3c" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
  letter: ({ c = '#fff' }) => <g><rect x="-36" y="-52" width="72" height="50" rx="5" fill={c} stroke="#cfc8e0" strokeWidth="3" /><path d="M-34 -50L0 -22L34 -50" stroke="#cfc8e0" strokeWidth="3" fill="none" /><path d="M0 -16q-13 -9 -6 -16q5 -2 6 4q1 -6 6 -4q7 7 -6 16z" fill="#e2503f" /></g>,
  match: ({ on = 1 }) => <g><path d="M0 0V-46" stroke="#d9b07a" strokeWidth="6" strokeLinecap="round" /><circle cy="-48" r="5" fill="#a83232" />{on ? <g><circle cy="-62" r="40" fill="#ffe58a" opacity=".3" /><path className="st-steam" d="M0 -90q20 26 0 40q-20 -14 0 -40z" fill="#ffb02e" /></g> : null}</g>,
  gift: ({ c = '#7a8cf0', rib = '#ffd23f' }) => <g><rect x="-36" y="-52" width="72" height="52" rx="5" fill={c} /><rect x="-41" y="-62" width="82" height="17" rx="5" fill={c} stroke="rgba(0,0,0,.12)" strokeWidth="2" /><rect x="-7" y="-62" width="14" height="62" fill={rib} /><path d="M0 -62q-30 -4 -24 -20q14 -6 24 20q30 -4 24 -20q-14 -6 -24 20z" fill={rib} /></g>,
  balloon: Balloon,
  drum: () => <g><rect x="-38" y="-52" width="76" height="52" rx="7" fill="#e2503f" /><path d="M-36 -48l18 44 18 -44 18 44 18 -44" stroke="#ffd23f" strokeWidth="4" fill="none" /><ellipse cy="-52" rx="39" ry="11" fill="#fff6e4" stroke="#ffd23f" strokeWidth="4" /></g>,
  xylo: ({ c = '#ff5e6c', h = 90 }) => <g><rect x="-19" y={-h} width="38" height={h} rx="9" fill={c} /><circle cy={-h + 12} r="4" fill="#fff" /><circle cy="-12" r="4" fill="#fff" /></g>,
  lighthouse: ({ on = 1 }) => <g>{on && <path className="st-steam" d="M0 -206L-260 -260V-140zM0 -206L260 -260V-140z" fill="#ffe58a" opacity=".45" />}<path d="M-34 0L-22 -176H22L34 0z" fill="#fff" /><path d="M-32 -30L-29 -66H29L32 -30zM-27 -102L-24 -140H24L27 -102z" fill="#e2503f" /><rect x="-30" y="-186" width="60" height="12" rx="5" fill="#4b475e" /><rect x="-17" y="-222" width="34" height="36" fill={on ? '#ffe14d' : '#8d86a5'} /><path d="M-25 -220L0 -250L25 -220z" fill="#e2503f" /><path d="M-10 0v-22q0 -10 10 -10t10 10V0z" fill="#7a5236" /></g>,
  wave: () => <path d={`M-480 0${'q20 -26 40 0'.repeat(24)}V34H-480z`} fill="#4aa3e0" opacity=".85" />,
  shell: ({ c = '#ffb3c7', open, pearl }) => <g>{open && <path d="M-40 -28Q-34 -84 0 -84T40 -28Q0 -40 -40 -28z" fill={c} opacity=".75" />}{pearl && <circle cy="-32" r="14" fill="#fff" stroke="#e3dcf2" strokeWidth="2" />}<path d="M-40 -24Q0 -40 40 -24Q34 2 0 2T-40 -24z" fill={c} />{!open && <path d="M-40 -24Q-30 -66 0 -66T40 -24Q0 -14 -40 -24z" fill={c} />}<path d="M0 0V-26M-14 -1l-8 -24M14 -1l8 -24" stroke="#fff" strokeWidth="3" opacity=".7" /></g>,
  seaweed: ({ c = '#3aa67a' }) => <g fill="none" stroke={c} strokeWidth="12" strokeLinecap="round"><path className="st-sway" d="M-18 0q-18 -34 0 -62t-2 -56M10 0q20 -30 4 -60t10 -72" /></g>,
  coral: ({ c = '#ff7f8a' }) => <path d="M0 0V-40M0 -20L-26 -48V-72M0 -28L26 -56V-84M-26 -52l-16 -12M26 -60l18 -14M0 -40V-88" stroke={c} strokeWidth="12" strokeLinecap="round" fill="none" />,
  bubble: () => <g><circle r="17" fill="#fff" opacity=".28" stroke="#fff" strokeWidth="3" /><path d="M-8 -6q3 -6 8 -6" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /></g>,
  cape: ({ c = '#c4632f' }) => <path d="M-16 -70Q0 -80 16 -70Q34 -30 36 0Q0 10 -36 0Q-34 -30 -16 -70z" fill={c} />,
  blanket: ({ c = '#8fb4ff', w = 120 }) => <g><path d={`M${-w / 2} -44Q0 -62 ${w / 2} -44L${w / 2 + 6} 0H${-w / 2 - 6}z`} fill={c} /><path d={`M${-w / 2} -44Q0 -62 ${w / 2} -44v12Q0 -50 ${-w / 2} -32z`} fill="#fff" opacity=".6" /><g fill="#fff" opacity=".45"><circle cx="-24" cy="-22" r="5" /><circle cx="4" cy="-26" r="5" /><circle cx="30" cy="-18" r="5" /></g></g>,
  glassbed: ({ who = 'snowwhite' }) => <g><rect x="-96" y="-34" width="192" height="34" rx="8" fill="#ffd45e" /><g transform="translate(-52 62)"><Person k={who} headOnly mood="sleep" /></g><path d="M-30 -36Q30 -66 84 -36z" fill="#3d6fc9" /><path d="M-96 -34Q-92 -112 0 -112T96 -34z" fill="#cdefff" opacity=".42" stroke="#fff" strokeWidth="4" /></g>,
  poster: ({ c = '#ff9ab5' }) => <g><rect x="-30" y="-40" width="60" height="44" rx="4" fill="#fff" stroke="#b98a5a" strokeWidth="5" /><path d="M-24 0l16 -20 12 10 10 -14 12 24z" fill={c} /></g>,
  shelf: () => <g><rect x="-66" y="-8" width="132" height="10" rx="4" fill="#a8713c" /><rect x="-56" y="-46" width="14" height="38" fill="#e2503f" /><rect x="-40" y="-40" width="12" height="32" fill="#4f8fe8" /><rect x="-26" y="-50" width="15" height="42" fill="#5cb85a" /><rect x="-8" y="-38" width="12" height="30" fill="#ffd23f" /><circle cx="34" cy="-24" r="16" fill="#a679e0" /></g>,
  bridge: () => <g><path d="M-150 0Q0 -90 150 0V22Q0 -58 -150 22z" fill="#a8713c" /><path d="M-130 -6v-34M-70 -30v-34M0 -42v-34M70 -30v-34M130 -6v-34M-134 -36Q0 -118 134 -36" stroke="#8a5a34" strokeWidth="7" fill="none" /></g>,
  sign: () => <g><path d="M0 0V-60" stroke="#8a5a34" strokeWidth="9" /><path d="M-44 -92H34l20 17 -20 17H-44z" fill="#d39a55" /><path d="M-28 -75h46" stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" /></g>,
  flag: ({ c = '#e2503f' }) => <g><path d="M0 0V-130" stroke="#8a5a34" strokeWidth="7" strokeLinecap="round" /><path className="st-sway" d="M4 -128h74l-16 22 16 22H4z" fill={c} /></g>,
  finish: () => <g><path d="M-70 0V-150M70 0V-150" stroke="#8a5a34" strokeWidth="9" /><rect x="-74" y="-156" width="148" height="34" fill="#fff" stroke="#4a4460" strokeWidth="3" />{Array.from({ length: 16 }, (_, i) => <rect key={i} x={-72 + (i % 8) * 18 + (i > 7 ? 9 : 0)} y={i > 7 ? -139 : -154} width="9" height="15" fill="#4a4460" />)}</g>,
  spoon: () => <path d="M0 0V-54" stroke="#b9b4cc" strokeWidth="7" strokeLinecap="round" />,
  z: () => <g fill="#fff" stroke="#7a8cf0" strokeWidth="1" fontWeight="800" fontFamily="system-ui, sans-serif" className="st-steam"><text fontSize="22">z</text><text x="16" y="-18" fontSize="30">z</text><text x="38" y="-42" fontSize="38">Z</text></g>,
  dark: () => <rect x="-400" y="-250" width="800" height="500" fill="#141a44" opacity=".62" />,
  // Tapas que se abren (ver `hide` en Scene.jsx)
  door: ({ c = '#a86e44' }) => <g><path d="M-34 0V-84q0 -26 34 -26t34 26V0z" fill={c} /><path d="M-20 -14h40v-28h-40zM-20 -54h40v-24h-40z" fill="none" stroke="#fff" strokeWidth="3" opacity=".45" /><circle cx="24" cy="-48" r="5" fill="#ffd23f" /></g>,
  doors: ({ c = '#b07a4c' }) => <g><rect x="-57" y="-173" width="56" height="164" rx="4" fill={c} /><rect x="1" y="-173" width="56" height="164" rx="4" fill={c} /><path d="M-47 -160h36v62h-36zM-47 -84h36v62h-36zM11 -160h36v62h-36zM11 -84h36v62h-36z" fill="none" stroke="#fff" strokeWidth="3" opacity=".4" /><circle cx="-8" cy="-90" r="4.5" fill="#ffd23f" /><circle cx="8" cy="-90" r="4.5" fill="#ffd23f" /></g>,
  barndoor: () => <g><rect x="-50" y="-88" width="100" height="88" fill="#c2402f" /><path d="M-46 -84H46V-4H-46zM-46 -84L46 -4M46 -84L-46 -4" stroke="#fff" strokeWidth="6" fill="none" /></g>,
  curtain: ({ c = '#c8426b' }) => <g><path d="M-76 -170H76V0Q58 -14 38 0Q19 -14 0 0Q-19 -14 -38 0Q-58 -14 -76 0z" fill={c} /><path d="M-38 -166V-6M0 -166V-6M38 -166V-6" stroke="#fff" strokeWidth="4" opacity=".25" /><rect x="-84" y="-178" width="168" height="11" rx="5" fill="#ffd45e" /></g>,
  leaf: ({ c = '#6cc65a' }) => <g><path d="M-56 -10Q-40 -78 56 -74Q44 6 -56 -10z" fill={c} /><path d="M-52 -12Q0 -26 44 -66" stroke="#fff" strokeWidth="4" fill="none" opacity=".5" /></g>,
  label: ({ text, c = '#4a3f6b', size = 40 }) => <text textAnchor="middle" fontSize={size} fontWeight="900" fill={c} fontFamily="ui-rounded, system-ui, sans-serif">{text}</text>,
};

export const THINGS = Object.keys(T);
export const Thing = ({ k, ...props }) => { const C = T[k]; return <C {...props} />; };
