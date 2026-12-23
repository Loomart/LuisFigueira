// Animales y monstruos: peluches de frente hechos con las mismas piezas. Origen: los pies (0,0). Alto ≈ 125.
import { Cheeks, Eyes, Hat, Mouth } from './face';
import { Person } from './people';

const shade = 'rgba(40,20,60,.13)';

/* color, vientre, oreja, hocico, cola */
const SPEC = {
  wolf: { c: '#7d8596', b: '#d5d9e2', ear: 'point', in: '#4f5668', muzzle: 'long', tail: 'bushy' },
  fox: { c: '#f07f2e', b: '#fff1df', ear: 'point', in: '#4a2a20', muzzle: 'long', tail: 'bushy' },
  dog: { c: '#c98f55', b: '#f6e2c4', ear: 'flop', in: '#8a5a30', muzzle: 'round', tail: 'thin' },
  cat: { c: '#f3a64b', b: '#fff0d8', ear: 'point', in: '#ffb9b9', muzzle: 'tiny', tail: 'thin', whiskers: true, stripes: '#d67f25' },
  bear: { c: '#a06a43', b: '#e3bd92', ear: 'round', in: '#d99f74', muzzle: 'round', tail: 'none' },
  pig: { c: '#ffb0bd', b: '#ffd3da', ear: 'fold', in: '#ff8ea1', muzzle: 'snout', tail: 'curl' },
  rabbit: { c: '#e9e3f2', b: '#ffffff', ear: 'long', in: '#ffb9cb', muzzle: 'tiny', tail: 'pom' },
  hare: { c: '#c7a27a', b: '#f7e8d2', ear: 'long', in: '#f1b8a5', muzzle: 'tiny', tail: 'pom' },
  mouse: { c: '#b7b9c9', b: '#eceef6', ear: 'big', in: '#ffbccb', muzzle: 'tiny', tail: 'thin', whiskers: true },
  lion: { c: '#f5bd4f', b: '#ffe7b3', ear: 'round', in: '#e59a3a', muzzle: 'round', tail: 'tuft', mane: '#c96a25' },
  goat: { c: '#fbf6ee', b: '#ffffff', ear: 'side', in: '#f3c3b6', muzzle: 'round', tail: 'none', horns: '#b9a68c' },
  sheep: { c: '#4d4660', b: '#fdfbf6', ear: 'side', in: '#7b7290', muzzle: 'none', tail: 'none', wool: '#fdfbf6', light: true },
  cow: { c: '#fdfaf6', b: '#ffe3da', ear: 'side', in: '#ffb9b0', muzzle: 'big', tail: 'tuft', horns: '#d9c39a', spots: '#4a4050' },
  donkey: { c: '#9b93a5', b: '#ddd8e4', ear: 'long', in: '#e9c0c6', muzzle: 'big', tail: 'tuft', fringe: '#574f63' },
  horse: { c: '#b9743f', b: '#e8c49b', ear: 'point', in: '#7d4622', muzzle: 'big', tail: 'tuft', fringe: '#6b3a1c' },
  hedgehog: { c: '#f0cfa4', b: '#fff0da', ear: 'round', in: '#d9a676', muzzle: 'tiny', tail: 'none', spikes: '#7a5842' },
  squirrel: { c: '#c8693a', b: '#ffe6cc', ear: 'point', in: '#8f4321', muzzle: 'tiny', tail: 'big' },
  frog: { c: '#63bf57', b: '#d9f2b8', ear: 'eyes', in: '#fff', muzzle: 'none', tail: 'none' },
  monster: { c: '#8d6be8', b: '#cdbcff', ear: 'horn', in: '#ffd45e', muzzle: 'none', tail: 'none', fuzz: true },
  beast: { c: '#7a4f38', b: '#c79a74', ear: 'horn', in: '#efe0c4', muzzle: 'round', tail: 'tuft', mane: '#573524' },
  elephant: { c: '#a3b3cc', b: '#d3deee', ear: 'huge', in: '#f3bccb', muzzle: 'trunk', tail: 'thin' },
  reindeer: { c: '#a9713f', b: '#f0d9b8', ear: 'side', in: '#e6b796', muzzle: 'round', tail: 'none', antlers: '#7a5230' },
  teddy: { c: '#d9a066', b: '#f7dcb4', ear: 'round', in: '#f3c08f', muzzle: 'round', tail: 'none', patch: true },
};
export const CRITTERS = Object.keys(SPEC);

const Ears = ({ type, c, i, k = 1 }) => {
  const pair = (el) => <g>{el}<g transform="scale(-1 1)">{el}</g></g>;
  const z = (x, y, el) => <g transform={`translate(${x} ${y}) scale(${k})`}>{el}</g>;
  switch (type) {
    case 'point': return pair(z(22, -112, <g><path d="M-15 6Q2 -34 12 -32Q20 -14 14 14z" fill={c} /><path d="M-5 2Q4 -21 9 -20Q13 -8 9 8z" fill={i} /></g>));
    case 'round': return pair(z(26, -117, <g><circle r="13" fill={c} /><circle r="7.5" fill={i} /></g>));
    case 'big': return pair(z(31, -117, <g><circle r="20" fill={c} /><circle r="13" fill={i} /></g>));
    case 'huge': return pair(z(46, -96, <g><ellipse rx="26" ry="30" fill={c} /><ellipse rx="17" ry="21" fill={i} /></g>));
    case 'long': return pair(z(15, -116, <g transform="rotate(10)"><ellipse cy="-24" rx="10" ry="32" fill={c} /><ellipse cy="-22" rx="5" ry="23" fill={i} /></g>));
    case 'side': return pair(z(36, -101, <g transform="rotate(18)"><ellipse cx="8" rx="16" ry="8" fill={c} /><ellipse cx="8" rx="9" ry="4" fill={i} /></g>));
    case 'flop': return pair(z(33, -108, <path d="M-10 -10Q8 -18 14 2Q18 30 6 36Q-8 34 -6 10z" fill={i} />));
    case 'fold': return pair(z(23, -114, <path d="M-14 6Q-6 -22 16 -20Q22 -4 8 8Q2 -6 -14 6z" fill={i} />));
    case 'horn': return pair(z(24, -114, <path d="M-10 8Q-2 -10 14 -26Q18 0 6 14z" fill={i} />));
    case 'eyes': return pair(<circle cx="17" cy="-117" r="14" fill={c} />);
    default: return null;
  }
};

const Tail = ({ type, c, b }) => {
  switch (type) {
    case 'bushy': return <g><path d="M18 -20Q62 -14 60 -62Q84 -22 50 -4Q32 4 18 -8z" fill={c} /><path d="M60 -62Q74 -38 62 -20Q54 -36 60 -62z" fill={b} /></g>;
    case 'big': return <path d="M16 -8Q74 4 66 -58Q60 -96 36 -86Q56 -66 40 -44Q30 -32 14 -28z" fill={c} />;
    case 'thin': return <path d="M20 -14Q58 -10 52 -44Q50 -58 60 -62" fill="none" stroke={c} strokeWidth="8" strokeLinecap="round" />;
    case 'tuft': return <g><path d="M20 -14Q54 -14 52 -44" fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" /><circle cx="52" cy="-50" r="9" fill="#6b4632" /></g>;
    case 'curl': return <path d="M24 -26q16 2 15 -9t-10 -5 6 11 18 -3" fill="none" stroke="#ff8ea1" strokeWidth="4.5" strokeLinecap="round" />;
    case 'pom': return <circle cx="30" cy="-20" r="11" fill="#fff" />;
    default: return null;
  }
};

const Muzzle = ({ type, b, mood, light }) => {
  const nose = light ? '#fff' : '#3b2a3d';
  switch (type) {
    case 'long': return <g><path d="M-22 -84Q0 -104 22 -84Q20 -62 0 -61Q-20 -62 -22 -84z" fill={b} /><ellipse cy="-83" rx="7" ry="5" fill={nose} /><Mouth mood={mood} y={-74} w={8} /></g>;
    case 'round': return <g><ellipse cy="-78" rx="17" ry="12" fill={b} /><ellipse cy="-84" rx="6" ry="4.2" fill={nose} /><Mouth mood={mood} y={-77} w={6} /></g>;
    case 'big': return <g><ellipse cy="-74" rx="24" ry="14" fill={b} /><ellipse cx="-8" cy="-78" rx="2.6" ry="3.4" fill={nose} /><ellipse cx="8" cy="-78" rx="2.6" ry="3.4" fill={nose} /><Mouth mood={mood} y={-71} w={8} /></g>;
    case 'snout': return <g><ellipse cy="-82" rx="13" ry="9.5" fill="#ff8ea1" /><ellipse cx="-4.5" cy="-82" rx="2.2" ry="3.4" fill="#b8465d" /><ellipse cx="4.5" cy="-82" rx="2.2" ry="3.4" fill="#b8465d" /><Mouth mood={mood} y={-69} w={6} /></g>;
    case 'trunk': return <g><path d="M-9 -88Q-9 -50 8 -40Q20 -36 22 -46Q10 -48 9 -88z" fill="#a3b3cc" stroke={shade} strokeWidth="2" /></g>;
    case 'none': return <Mouth mood={mood} y={-79} w={9} />;
    default: return <g><path d="M-4.5 -85h9l-4.5 5z" fill={light ? '#fff' : '#e8718a'} stroke="#e8718a" strokeWidth="2" strokeLinejoin="round" /><Mouth mood={mood} y={-77} w={5.5} /></g>;
  }
};

export const Critter = ({ k, mood = 'happy', wear, hat, hc, c: over, ears = 1, eyes = 1, headOnly, arms = 'down', boots, glasses }) => {
  const s = SPEC[k];
  const c = over || s.c;
  const up = arms === 'up';
  const frog = s.ear === 'eyes';
  const head = (
    <g>
      {s.mane && <g fill={s.mane}>{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={Math.cos(i * 0.5236) * 37} cy={-92 + Math.sin(i * 0.5236) * 34} r="14" />)}</g>}
      {s.spikes && <path d="M-44 -78L-50 -98L-38 -104L-40 -122L-24 -120L-18 -136L-4 -126L8 -138L18 -124L34 -128L34 -112L48 -108L42 -94L52 -82L40 -70H-40z" fill={s.spikes} />}
      {!s.spikes && <Ears type={s.ear} c={c} i={s.in} k={ears} />}
      <ellipse cy="-92" rx="37" ry="32" fill={c} />
      {s.spots && <path d="M8 -122Q34 -118 35 -92Q26 -82 14 -90Q4 -102 8 -122z" fill={s.spots} />}
      {s.stripes && <path d="M0 -124v13M-11 -122l3 10M11 -122l-3 10M-37 -92l10 2M37 -92l-10 2" stroke={s.stripes} strokeWidth="4" strokeLinecap="round" />}
      {s.horns && <g fill={s.horns}><path d="M10 -120q4 -18 18 -22q0 14 -8 26z" /><path d="M-10 -120q-4 -18 -18 -22q0 14 8 26z" /></g>}
      {s.antlers && <g fill="none" stroke={s.antlers} strokeWidth="6" strokeLinecap="round"><path d="M14 -120Q20 -142 36 -154M22 -140L16 -156M29 -148L44 -144M-14 -120Q-20 -142 -36 -154M-22 -140L-16 -156M-29 -148L-44 -144" /></g>}
      {s.wool && <g fill={s.wool}><circle cx="-18" cy="-119" r="13" /><circle cy="-126" r="15" /><circle cx="18" cy="-119" r="13" /></g>}
      {s.fringe && <path d="M-14 -126Q0 -136 14 -126L8 -106L0 -114L-8 -106z" fill={s.fringe} />}
      {s.fuzz && <path d="M-12 -122l4 -14 8 10 8 -10 4 14z" fill={c} />}
      {s.patch && <path d="M14 -112l14 4 -3 12 -13 -4z" fill="#e8718a" opacity=".6" />}
      {frog && <g fill="#fff"><circle cx="-17" cy="-118" r="9.5" /><circle cx="17" cy="-118" r="9.5" /></g>}
      <g>
        {s.light && <g fill="#fff"><circle cx="-13" cy="-94" r="8" /><circle cx="13" cy="-94" r="8" /></g>}
        <Eyes mood={mood} dx={frog ? 17 : 14} y={frog ? -118 : -95} r={4.8 * eyes} />
      </g>
      <Cheeks dx={25} y={-81} />
      <Muzzle type={s.muzzle} b={s.b} mood={mood} light={s.light} />
      {s.whiskers && <path d="M-22 -80l-20 -4M-22 -75l-20 4M22 -80l20 -4M22 -75l20 4" stroke="#6b6478" strokeWidth="1.5" strokeLinecap="round" />}
      {glasses && <g fill="rgba(255,255,255,.35)" stroke="#4a3d5c" strokeWidth="2.4"><circle cx="-14" cy="-95" r="10" /><circle cx="14" cy="-95" r="10" /><path d="M-4 -95h8" /></g>}
      {hat && <g transform="translate(0 -120)"><Hat hat={hat} color={hc} /></g>}
    </g>
  );
  if (headOnly) return head;
  const arm = (side) => (
    <g transform={`translate(${side * 25} -58) rotate(${side * (up ? -140 : -28)})`}>
      <ellipse cy="13" rx="8.5" ry="19" fill={wear && !s.wool ? wear : c} /><circle cy="29" r="8" fill={c} />
    </g>
  );
  return (
    <g>
      <Tail type={s.tail} c={c} b={s.b} />
      {s.spikes && <ellipse cy="-40" rx="42" ry="42" fill={s.spikes} />}
      <ellipse cx="-14" cy="-5" rx="14" ry="8.5" fill={boots || c} />
      <ellipse cx="14" cy="-5" rx="14" ry="8.5" fill={boots || c} />
      {boots && <g fill={boots}><rect x="-24" y="-28" width="19" height="25" rx="5" /><rect x="5" y="-28" width="19" height="25" rx="5" /></g>}
      <ellipse cy="-40" rx="31" ry="36" fill={c} />
      <ellipse cy="-36" rx="20" ry="26" fill={s.b} />
      {s.spots && <path d="M-30 -50q12 -10 18 4q-2 16 -17 14z" fill={s.spots} />}
      {s.wool && <g fill={s.wool}>{[[-22, -56], [0, -62], [22, -56], [-28, -38], [28, -38], [-20, -20], [20, -20], [0, -40], [0, -16]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="16" />)}</g>}
      {wear && !s.wool && <path d="M-27 -60Q0 -72 27 -60Q35 -36 30 -20Q0 -10 -30 -20Q-35 -36 -27 -60z" fill={wear} />}
      {wear && !s.wool && <g fill="#fff" opacity=".9"><circle cy="-46" r="2.6" /><circle cy="-34" r="2.6" /></g>}
      {arm(-1)}{arm(1)}
      {head}
    </g>
  );
};

/* ---------------------------------------------------------------- aves (de perfil, miran a la derecha) */
const BIRD = {
  duck: { c: '#ffd84d', w: '#f2bd2c', beak: '#ff9330', legs: 1 },
  duckling: { c: '#ffe680', w: '#f7cf4e', beak: '#ff9330', legs: 1 },
  ugly: { c: '#a9a3b0', w: '#8d8697', beak: '#5b5363', legs: 1 },
  swan: { c: '#ffffff', w: '#e8edf8', beak: '#ff8a3d', legs: 0, neck: 1 },
  hen: { c: '#fff6e8', w: '#f0d9b8', beak: '#ffab2e', legs: 1, comb: 1, tail: '#e8c79a' },
  rooster: { c: '#d9682f', w: '#a8431f', beak: '#ffc23d', legs: 1, comb: 1.5, tail: '#1f7a6d' },
  chick: { c: '#ffe25e', w: '#ffc93c', beak: '#ff8a2b', legs: 1 },
  crow: { c: '#3c3a55', w: '#27253c', beak: '#6a6780', legs: 1, tail: '#27253c' },
  stork: { c: '#ffffff', w: '#383650', beak: '#f2583e', legs: 2.6, neck: 1, long: 1 },
  bluebird: { c: '#5cb3f2', w: '#3b8bd1', beak: '#ffb52e', legs: 1, tail: '#3b8bd1' },
  redbird: { c: '#f2705c', w: '#cf4b41', beak: '#ffc23d', legs: 1, tail: '#cf4b41' },
  goose: { c: '#fbfbff', w: '#dfe4f0', beak: '#ff9330', legs: 1, neck: 0.7 },
  dove: { c: '#ffffff', w: '#dfe6f7', beak: '#ffab6e', legs: 1, tail: '#eef2fb' },
};
export const BIRDS = Object.keys(BIRD);

export const Bird = ({ k, mood = 'happy', hat, hc, fly, rider }) => {
  const s = BIRD[k];
  const leg = 14 * s.legs;
  const n = (s.neck || 0) * 34;
  const by = -leg - 24;
  const hx = 25 + (s.neck ? 6 : 0);
  const hy = by - 27 - n;
  return (
    <g>
      {rider && <g transform={`translate(-8 ${by - 8}) scale(.42)`}><Person k={rider} mood="joy" arms="up" /></g>}
      {s.legs > 0 && !fly && <path d={`M-6 ${-leg - 4}V-3h9M8 ${-leg - 4}V-3h9`} stroke={s.beak} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {s.tail && <path d={`M-26 ${by}q-30 -8 -34 -32q18 0 24 10q-2 -14 4 -20q16 14 20 34z`} fill={s.tail} />}
      {!s.tail && <path d={`M-24 ${by + 4}l-20 -18q18 -4 30 4z`} fill={s.c} />}
      <ellipse cy={by} rx="34" ry="25" fill={s.c} stroke={s.c === '#ffffff' ? '#d6ddec' : 'none'} strokeWidth="1.5" />
      {s.neck && <path d={`M20 ${by}Q36 ${by - 20} ${hx - 2} ${hy}`} stroke={s.c} strokeWidth="15" fill="none" strokeLinecap="round" />}
      {s.comb && <path d={`M${hx - 12} ${hy - 15}q-2 -${12 * s.comb} 7 -8q2 -${11 * s.comb} 8 0q8 -${6 * s.comb} 8 10z`} fill="#e63950" />}
      <circle cx={hx} cy={hy} r={s.neck ? 15 : 20} fill={s.c} stroke={s.c === '#ffffff' ? '#e3e8f4' : 'none'} strokeWidth="1.2" />
      {s.long
        ? <path d={`M${hx + 11} ${hy - 5}l48 9 -48 5z`} fill={s.beak} />
        : <path d={`M${hx + 13} ${hy - 6}q20 4 20 8q-10 7 -21 5z`} fill={s.beak} />}
      {s.comb && <ellipse cx={hx + 14} cy={hy + 14} rx="5" ry="8" fill="#e63950" />}
      <g transform={`translate(${hx + 5} ${hy - 4})`}>
        {mood === 'sleep'
          ? <path d="M-5 0q5 5 10 0" stroke="#2b2440" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          : <g><circle r="4.2" fill={k === 'crow' ? '#fff' : '#2b2440'} /><circle cx={k === 'crow' ? 1 : 1.3} cy={k === 'crow' ? 0 : -1.5} r={k === 'crow' ? 2.2 : 1.4} fill={k === 'crow' ? '#1a1830' : '#fff'} />{mood === 'sad' && <path d="M0 6q4 7 0 9q-4 -2 0 -9" fill="#6ec6ff" />}</g>}
      </g>
      <ellipse cx={hx - 2} cy={hy + 6} rx="4.5" ry="3" fill="#ff7f8a" opacity=".45" />
      {fly
        ? <path d={`M-16 ${by - 6}Q-22 ${by - 60} -52 ${by - 62}Q-8 ${by - 70} 16 ${by - 6}z`} fill={s.w} />
        : <path d={`M-22 ${by - 6}q18 -14 36 0q-4 20 -22 18q-14 -2 -14 -18z`} fill={s.w} />}
      {hat && <g transform={`translate(${hx} ${hy - 17}) scale(.62)`}><Hat hat={hat} color={hc} /></g>}
    </g>
  );
};

export const Owl = ({ mood = 'happy', hat, hc }) => (
  <g>
    <path d="M-10 -4v4M0 -4v4M10 -4v4" stroke="#ffab2e" strokeWidth="5" strokeLinecap="round" />
    <path d="M-36 -98L-26 -66H26L36 -98Q20 -92 0 -92T-36 -98z" fill="#8a5f41" />
    <ellipse cy="-46" rx="37" ry="44" fill="#8a5f41" />
    <ellipse cy="-32" rx="24" ry="28" fill="#f2d9b1" />
    <path d="M-12 -40l5 5 5 -5M2 -40l5 5 5 -5M-6 -28l5 5 5 -5M-16 -22l5 5 5 -5M8 -22l5 5 5 -5" stroke="#c49a66" strokeWidth="2.4" fill="none" />
    <path d="M-36 -52Q-52 -28 -30 -8Q-24 -30 -30 -56zM36 -52Q52 -28 30 -8Q24 -30 30 -56z" fill="#6d4830" />
    <circle cx="-15" cy="-66" r="16" fill="#fff" /><circle cx="15" cy="-66" r="16" fill="#fff" />
    <Eyes mood={mood} dx={15} y={-66} r={7} />
    <path d="M-6 -58h12l-6 10z" fill="#ffab2e" />
    {hat && <g transform="translate(0 -90)"><Hat hat={hat} color={hc} /></g>}
  </g>
);

export const Tortoise = ({ mood = 'happy', hat, hc, tuck }) => (
  <g>
    {!tuck && <g><path d="M-44 -14q-16 2 -20 8q10 4 22 2z" fill="#8fc46b" />
      <rect x="-32" y="-18" width="17" height="18" rx="7" fill="#7db55a" /><rect x="14" y="-18" width="17" height="18" rx="7" fill="#7db55a" />
      <path d="M34 -20Q50 -26 50 -48" stroke="#8fc46b" strokeWidth="18" strokeLinecap="round" fill="none" />
      <circle cx="54" cy="-60" r="21" fill="#8fc46b" />
      <g transform="translate(58 -62)"><Eyes mood={mood} dx={8} r={3.8} /><g transform="translate(1 7)"><Mouth mood={mood} w={6} /></g></g>
      {hat && <g transform="translate(54 -79) scale(.7)"><Hat hat={hat} color={hc} /></g>}</g>}
    <path d="M-48 -14Q-46 -72 -4 -72T42 -14Q0 -4 -48 -14z" fill="#b57a3c" />
    <path d="M-16 -62h24l10 20 -12 18h-22l-12 -18zM-28 -42l-18 2M18 -42l20 4M-16 -24l-4 13M6 -24l4 13" fill="#d39a55" stroke="#8a5826" strokeWidth="3" strokeLinejoin="round" />
  </g>
);

/* ---------------------------------------------------------------- bichos y mar */
export const Bug = ({ k, mood = 'happy', hat, hc }) => {
  if (k === 'butterfly') {
    return (
      <g transform="translate(0 -34)">
        <g className="st-flutter"><path d="M-4 0Q-40 -44 -46 -12Q-46 6 -6 6Q-42 10 -32 30Q-18 40 -3 10z" fill={hc || '#ff8ac2'} /><path d="M4 0Q40 -44 46 -12Q46 6 6 6Q42 10 32 30Q18 40 3 10z" fill={hc || '#ff8ac2'} /><g fill="#fff" opacity=".7"><circle cx="-30" cy="-14" r="6" /><circle cx="30" cy="-14" r="6" /><circle cx="-24" cy="22" r="4" /><circle cx="24" cy="22" r="4" /></g></g>
        <ellipse cy="6" rx="5.5" ry="22" fill="#57406e" /><circle cy="-18" r="10" fill="#57406e" /><g transform="translate(0 -18)"><circle cx="-4" r="3" fill="#fff" /><circle cx="4" r="3" fill="#fff" /><circle cx="-4" r="1.5" /><circle cx="4" r="1.5" /></g>
        <path d="M-4 -27q-6 -12 -12 -12M4 -27q6 -12 12 -12" stroke="#57406e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (k === 'bee') {
    return (
      <g transform="translate(0 -26)">
        <g className="st-flutter" fill="#d9f0ff" opacity=".9"><ellipse cx="-8" cy="-22" rx="11" ry="18" transform="rotate(-20 -8 -22)" /><ellipse cx="10" cy="-22" rx="11" ry="18" transform="rotate(20 10 -22)" /></g>
        <ellipse rx="28" ry="20" fill="#ffcf3d" /><path d="M-10 -19q-6 19 0 38M4 -20q-6 20 0 40" stroke="#4a3524" strokeWidth="8" fill="none" /><g transform="translate(17 -2)"><circle cx="-1" r="3" fill="#2b2440" /><circle cx="7" r="3" fill="#2b2440" /><path d="M-1 6q4 4 8 0" stroke="#2b2440" strokeWidth="2" fill="none" /></g><path d="M-28 0l-10 -3v6z" fill="#4a3524" />
      </g>
    );
  }
  if (k === 'ladybug') {
    return <g><ellipse cx="22" cy="-16" rx="13" ry="12" fill="#322b45" /><path d="M-32 -4q2 -36 32 -36q26 2 28 36z" fill="#ee3f46" /><path d="M0 -40v36" stroke="#322b45" strokeWidth="2.5" /><g fill="#322b45"><circle cx="-14" cy="-22" r="5" /><circle cx="12" cy="-24" r="5" /><circle cx="-8" cy="-10" r="4" /><circle cx="16" cy="-10" r="4" /></g><circle cx="28" cy="-18" r="3" fill="#fff" /><path d="M-18 -3v3M0 -3v3M16 -3v3" stroke="#322b45" strokeWidth="4" strokeLinecap="round" /></g>;
  }
  if (k === 'snail') {
    return <g><path d="M-40 -2q0 -12 16 -12h34q12 0 14 -24q12 -8 18 4q2 32 -22 32z" fill="#f2cf9a" /><circle cx="-8" cy="-32" r="26" fill="#d9718a" /><path d="M-8 -32m-14 0a14 14 0 1 1 14 14a9 9 0 1 1 6 -16" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" opacity=".75" /><path d="M28 -40l-3 -14M36 -39l5 -13" stroke="#f2cf9a" strokeWidth="4" strokeLinecap="round" /><circle cx="25" cy="-55" r="4" fill="#2b2440" /><circle cx="42" cy="-53" r="4" fill="#2b2440" /><path d="M28 -24q5 4 9 -1" stroke="#2b2440" strokeWidth="2" fill="none" /></g>;
  }
  // hormiga, cigarra, oruga: de pie y de frente
  const P = { ant: ['#8a4a34', '#6d3523'], cricket: ['#7cc04a', '#4f8f2c'], caterpillar: ['#a6d94f', '#6fae2f'] }[k];
  return (
    <g>
      <path d="M-12 -4l-8 4M12 -4l8 4M-18 -40l-18 8M18 -40l18 8M-18 -28l-16 10M18 -28l16 10" stroke={P[1]} strokeWidth="5" strokeLinecap="round" />
      <ellipse cy="-20" rx="20" ry="19" fill={P[0]} /><ellipse cy="-46" rx="15" ry="14" fill={P[0]} />
      {k === 'cricket' && <path d="M-14 -50Q-34 -16 -18 0Q-8 -20 -6 -46zM14 -50Q34 -16 18 0Q8 -20 6 -46z" fill={P[1]} />}
      <path d="M-9 -104q-6 -18 -18 -18M9 -104q6 -18 18 -18" stroke={P[1]} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <circle cy="-82" r="28" fill={P[0]} />
      <g fill="#fff"><circle cx="-11" cy="-85" r="9" /><circle cx="11" cy="-85" r="9" /></g>
      <Eyes mood={mood} dx={11} y={-85} r={4.6} /><Cheeks dx={19} y={-72} /><Mouth mood={mood} y={-71} w={7} />
      {hat && <g transform="translate(0 -107)"><Hat hat={hat} color={hc} /></g>}
    </g>
  );
};

export const Sea = ({ k, mood = 'happy', c, hat, hc }) => {
  switch (k) {
    case 'fish': return <g transform="translate(0 -28)"><path d="M-28 0l-26 -20q8 20 0 40z" fill={c || '#ff9a3d'} /><path d="M-6 -22q14 -18 24 -6l-6 10z" fill={c || '#ff9a3d'} /><ellipse rx="36" ry="24" fill={c || '#ff9a3d'} /><path d="M-6 -22q-10 22 0 44M10 -23q-10 23 0 46" stroke="#fff" strokeWidth="6" fill="none" opacity=".75" /><circle cx="22" cy="-5" r="7" fill="#fff" />{mood === 'sleep' ? <path d="M17 -5q5 4 10 0" stroke="#2b2440" strokeWidth="2.4" fill="none" /> : <circle cx="24" cy="-5" r="4" fill="#2b2440" />}<path d="M24 9q6 2 9 -3" stroke="#2b2440" strokeWidth="2.2" fill="none" strokeLinecap="round" /></g>;
    case 'whale': return <g><path d="M-78 -46Q-104 -52 -112 -84Q-90 -86 -84 -72Q-80 -90 -60 -88Q-60 -60 -70 -44z" fill="#4c86d9" /><path d="M-84 -48Q-60 -28 -40 -56Q0 -104 60 -84Q98 -68 92 -30Q84 0 20 0Q-60 2 -84 -48z" fill="#5b9bec" /><path d="M88 -22Q60 0 14 0Q-24 0 -46 -12Q30 -8 88 -22z" fill="#e9f3ff" /><g transform="translate(56 -44)"><Eyes mood={mood} dx={16} r={5} /><g transform="translate(0 12)"><Mouth mood={mood} w={10} /></g></g><path d="M10 -14q-6 18 -24 18q0 -14 8 -22z" fill="#4c86d9" /></g>;
    case 'octopus': return <g><path d="M-34 -48Q-46 -8 -62 -6M-18 -40Q-22 -4 -34 0M18 -40Q22 -4 34 0M34 -48Q46 -8 62 -6M0 -40V-2" stroke={c || '#c46bdc'} strokeWidth="15" strokeLinecap="round" fill="none" /><ellipse cy="-76" rx="42" ry="42" fill={c || '#c46bdc'} /><g transform="translate(0 -72)"><Eyes mood={mood} dx={15} r={6} /><Cheeks dx={26} y={12} /><g transform="translate(0 14)"><Mouth mood={mood} w={8} /></g></g>{hat && <g transform="translate(0 -114)"><Hat hat={hat} color={hc} /></g>}</g>;
    case 'crab': return <g><path d="M-34 -18l-20 14M-30 -12l-14 12M34 -18l20 14M30 -12l14 12M-36 -32q-22 -4 -22 -22M36 -32q22 -4 22 -22" stroke="#e24f3f" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M-58 -52q-16 -14 -2 -28l4 12 10 -8q8 18 -12 24zM58 -52q16 -14 2 -28l-4 12 -10 -8q-8 18 12 24z" fill="#ef6350" /><ellipse cy="-28" rx="40" ry="25" fill="#ef6350" /><path d="M-12 -50v-12M12 -50v-12" stroke="#ef6350" strokeWidth="6" /><circle cx="-12" cy="-66" r="8" fill="#fff" /><circle cx="12" cy="-66" r="8" fill="#fff" /><Eyes mood={mood} dx={12} y={-66} r={4} /><Mouth mood={mood} y={-26} w={10} /></g>;
    case 'seahorse': return <g><path d="M4 -96Q26 -84 18 -56Q10 -34 14 -20Q12 -2 -4 -6Q-12 -14 -2 -18" stroke={c || '#ffb13d'} strokeWidth="17" fill="none" strokeLinecap="round" /><circle cx="4" cy="-104" r="20" fill={c || '#ffb13d'} /><path d="M18 -106l24 4 0 9 -24 2z" fill={c || '#ffb13d'} /><path d="M-10 -120l4 -14 8 10 6 -12 6 14z" fill="#ff7a59" /><circle cx="10" cy="-108" r="4.5" fill="#2b2440" /><circle cx="11.4" cy="-109.6" r="1.5" fill="#fff" /></g>;
    default: return null;
  }
};
