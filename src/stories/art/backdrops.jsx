// Fondos de página (800×500). `bg` es «nombre» o «nombre momento» (day | dusk | night | snow).
import { Cork, Foil } from './belen';

const SKY = {
  day: ['#8fd6ff', '#e3f7ff'], dusk: ['#8f7fe0', '#ffc09a'], night: ['#1b2258', '#4a4f9c'], snow: ['#a9cdf0', '#eef6ff'], dawn: ['#ffd0a8', '#fff3d6'],
};
const GROUND = {
  day: ['#a8dd7c', '#86c95e', '#6bb54c'], dawn: ['#b9dd86', '#98cc68', '#7bb954'], dusk: ['#8aa870', '#6f945c', '#587f4c'], night: ['#3b5f6b', '#2f4f5e', '#264252'], snow: ['#ffffff', '#eaf4ff', '#d8e9fb'],
};
const STARS = [[60, 50], [140, 100], [230, 40], [310, 120], [400, 60], [500, 110], [590, 44], [680, 96], [750, 40], [180, 170], [540, 176], [720, 180], [40, 160], [360, 190], [450, 150]];

const Sky = ({ t }) => (
  <g>
    <defs><linearGradient id={`st-sky-${t}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={SKY[t][0]} /><stop offset="1" stopColor={SKY[t][1]} /></linearGradient></defs>
    <rect width="800" height="500" fill={`url(#st-sky-${t})`} />
    {t === 'night' && <g fill="#fff6cf">{STARS.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 2.4 : 3.6} className={i % 2 ? 'st-twinkle' : undefined} />)}</g>}
    {t !== 'night' && <g fill="#fff" opacity={t === 'dusk' ? 0.35 : 0.8} className="st-drift"><path d="M70 96q-4 -26 24 -28q12 -26 40 -14q28 -8 30 18q24 4 18 24z" /><path d="M560 70q-2 -20 18 -20q12 -20 34 -8q22 -4 24 14q18 2 14 14z" /></g>}
  </g>
);

const Hills = ({ t }) => {
  const g = GROUND[t];
  return (
    <g>
      <path d="M0 330Q130 250 290 318T600 300T800 322V500H0z" fill={g[0]} />
      <path d="M0 378Q200 326 420 372T800 356V500H0z" fill={g[1]} />
      <path d="M0 438Q240 404 480 434T800 424V500H0z" fill={g[2]} />
      {t !== 'snow' && <g fill="#fff" opacity={t === 'night' ? 0.25 : 0.75}>{[[60, 462], [190, 478], [330, 460], [520, 480], [640, 458], [750, 476]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="4" /><circle cx={x + 6} cy={y + 4} r="4" /><circle cx={x - 5} cy={y + 5} r="4" /></g>)}</g>}
    </g>
  );
};

const pine = (x, y, s, f) => <path key={`${x}${s}`} transform={`translate(${x} ${y}) scale(${s})`} d="M-50 0L-22 -50H-38L-14 -92H-26L0 -140L26 -92H14L38 -50H22L50 0z" fill={f} />;

const Forest = ({ t }) => {
  const f = { day: ['#7cc49a', '#4fa277'], dawn: ['#a7c98e', '#77ab77'], dusk: ['#7a86ad', '#5a6f8a'], night: ['#2f4a72', '#253c5f'], snow: ['#b6d3e6', '#8fb8d3'] }[t];
  return (
    <g>
      <Sky t={t} />
      {[20, 110, 200, 300, 390, 480, 580, 670, 770].map((x, i) => pine(x, 350, 1.25 + (i % 3) * 0.22, f[0]))}
      {[-10, 70, 730, 810].map((x, i) => pine(x, 400, 1.9 + (i % 2) * 0.3, f[1]))}
      <path d="M0 378Q200 336 420 366T800 356V500H0z" fill={GROUND[t][1]} />
      <path d="M0 440Q240 404 480 434T800 424V500H0z" fill={GROUND[t][2]} />
      <path d="M330 500Q380 430 372 366H424Q440 430 520 500z" fill={t === 'night' ? '#4c5575' : t === 'snow' ? '#fff' : '#ecd6a4'} opacity=".85" />
    </g>
  );
};

const Room = ({ wall = '#ffe9cf', stripe = '#ffdfba', floor = '#c98f5c', line = '#b27a49' }) => (
  <g>
    <rect width="800" height="370" fill={wall} />
    <g fill={stripe}>{Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 80 + 20} width="40" height="370" />)}</g>
    <rect y="354" width="800" height="16" fill="#fff" opacity=".75" />
    <rect y="370" width="800" height="130" fill={floor} />
    <path d="M0 402H800M0 444H800M120 370V402M360 370V402M620 370V402M240 402V444M500 402V444M740 402V444M90 444V500M400 444V500M650 444V500" stroke={line} strokeWidth="3" />
  </g>
);

const BACK = {
  meadow: ({ t }) => <g><Sky t={t} /><Hills t={t} /></g>,
  forest: Forest,
  farm: ({ t }) => <g><Sky t={t} /><Hills t={t} /><g transform="translate(0 0)" stroke="#d9b25c" strokeWidth="5" opacity=".7"><path d="M560 372l60 -34M600 380l60 -40M640 386l60 -44M690 388l50 -40" /></g></g>,
  desert: ({ t }) => {
    const g = { night: ['#5a5482', '#484270', '#38335c'], dusk: ['#d99a6c', '#c27f58', '#a86a4a'], dawn: ['#f5cf96', '#e8b878', '#d9a262'] }[t] || ['#f7dc9c', '#efc97c', '#e3b562'];
    return <g><Sky t={t} /><path d="M0 340Q160 250 340 330T800 300V500H0z" fill={g[0]} /><path d="M0 390Q260 310 480 384T800 350V500H0z" fill={g[1]} /><path d="M0 440Q220 396 460 436T800 418V500H0z" fill={g[2]} /></g>;
  },
  // Dentro del belén de casa: montañas de corcho, tierra y un río de papel de plata.
  belen: ({ t }) => {
    const night = t === 'night';
    return (
      <g>
        <Sky t={t} />
        <Cork d="M0 300L40 190L120 226L190 130L262 214L330 168L420 236L500 150L590 222L660 120L744 210L800 170V400H0z" night={night} />
        <path d="M0 330Q200 290 420 322T800 306V500H0z" fill={night ? '#8c7a86' : '#d2b184'} />
        <path d="M0 410Q240 376 480 404T800 390V500H0z" fill={night ? '#7a6876' : '#c39f70'} />
        <g fill={night ? '#5f7a68' : '#7fa05a'}><ellipse cx="90" cy="352" rx="70" ry="12" /><ellipse cx="640" cy="342" rx="86" ry="12" /><ellipse cx="400" cy="482" rx="90" ry="12" /></g>
      </g>
    );
  },
  // Lo mismo con el río cruzando la página.
  belenriver: ({ t }) => (
    <g>
      {BACK.belen({ t })}
      <Foil d="M430 322Q420 370 380 410T300 500H540Q520 450 540 410T500 322z" night={t === 'night'} />
    </g>
  ),
  room: ({ t }) => (t === 'night' ? <Room wall="#4b4f8f" stripe="#535899" floor="#5f4a6b" line="#514060" /> : <Room />),
  pinkroom: ({ t }) => (t === 'night' ? <Room wall="#5b4a8a" stripe="#645394" floor="#5f4a6b" line="#514060" /> : <Room wall="#ffdfe9" stripe="#ffd2e0" floor="#d7a98a" line="#c08f70" />),
  kitchen: () => <Room wall="#dff3ea" stripe="#cfeadd" floor="#d9b48a" line="#c0986c" />,
  hall: ({ t }) => (
    <g>
      <Room wall={t === 'night' ? '#57498f' : '#efe2ff'} stripe={t === 'night' ? '#62549b' : '#e5d4fb'} floor="#cdbfe6" line="#b7a6d8" />
      <g>{[90, 400, 710].map((x) => <path key={x} d={`M${x - 44} 300V130q0 -56 44 -56t44 56V300z`} fill={t === 'night' ? '#252b63' : '#a9deff'} stroke="#ffd45e" strokeWidth="8" />)}</g>
      <path d="M0 0H800V34Q750 74 700 34Q650 74 600 34Q550 74 500 34Q450 74 400 34Q350 74 300 34Q250 74 200 34Q150 74 100 34Q50 74 0 34z" fill="#c8426b" />
      <path d="M280 500L340 370H460L520 500z" fill="#d9507a" /><path d="M296 500L350 370M504 500L450 370" stroke="#ffd45e" strokeWidth="5" />
    </g>
  ),
  sea: ({ t }) => {
    const c = { day: ['#4db4ee', '#2f93d6'], dawn: ['#6fb8d9', '#4a94c4'], dusk: ['#6a78c9', '#4f5cad'], night: ['#26408a', '#1c3070'], snow: ['#7fb6dd', '#5f9acb'] }[t];
    return <g><Sky t={t} /><rect y="320" width="800" height="180" fill={c[0]} /><path d="M0 330q25 -16 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V500H0z" fill={c[0]} /><path d="M0 410q25 -16 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V500H0z" fill={c[1]} /></g>;
  },
  beach: ({ t }) => <g><Sky t={t} /><rect y="280" width="800" height="120" fill={t === 'night' ? '#26408a' : '#4db4ee'} /><path d="M0 384Q200 344 420 378T800 366V500H0z" fill={t === 'night' ? '#8a7fa0' : '#ffe2a6'} /><path d="M0 384Q200 344 420 378T800 366" stroke="#fff" strokeWidth="9" fill="none" opacity=".8" /></g>,
  under: () => (
    <g>
      <defs><linearGradient id="st-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fd0f0" /><stop offset="1" stopColor="#1f6fb8" /></linearGradient></defs>
      <rect width="800" height="500" fill="url(#st-under)" />
      <path d="M100 0L40 420H170L190 0zM420 0L380 420H520L500 0zM690 0L700 420H800V0z" fill="#fff" opacity=".1" />
      <path d="M0 430Q160 390 340 424T800 412V500H0z" fill="#f2d79a" />
    </g>
  ),
  space: () => <g><rect width="800" height="500" fill="#1a1845" /><circle cx="140" cy="380" r="240" fill="#3a2a78" opacity=".45" /><circle cx="680" cy="90" r="200" fill="#234a8a" opacity=".4" /><g fill="#fff6cf">{[...STARS, ...STARS.map(([x, y]) => [800 - x, y + 230])].map(([x, y], i) => <circle key={`${x}${y}`} cx={x} cy={y} r={i % 3 ? 2 : 3.4} className={i % 2 ? 'st-twinkle' : undefined} />)}</g></g>,
  moonland: () => <g><BackSpace /><path d="M0 390Q200 330 420 378T800 356V500H0z" fill="#d9d6e8" /><g fill="#bdb8d3"><ellipse cx="140" cy="430" rx="54" ry="14" /><ellipse cx="420" cy="460" rx="70" ry="16" /><ellipse cx="680" cy="420" rx="48" ry="12" /></g></g>,
  city: ({ t }) => <g><Sky t={t} />{[[0, 150, '#a7b3e6'], [90, 210, '#c6a7e0'], [190, 170, '#8fc4dd'], [290, 240, '#e6b3c4'], [400, 180, '#a7b3e6'], [500, 230, '#f0c79a'], [610, 160, '#9fd0b8'], [710, 215, '#c6a7e0']].map(([x, h, c]) => <g key={x}><rect x={x} y={390 - h} width="92" height={h} fill={c} opacity={t === 'night' ? 0.55 : 1} />{Array.from({ length: Math.floor(h / 50) }, (_, i) => <g key={i} fill={t === 'night' ? '#ffe58a' : '#fff'} opacity=".85"><rect x={x + 16} y={406 - h + i * 46} width="20" height="24" rx="3" /><rect x={x + 54} y={406 - h + i * 46} width="20" height="24" rx="3" /></g>)}</g>)}<rect y="390" width="800" height="110" fill="#b9b4c9" /><path d="M0 446H800" stroke="#fff" strokeWidth="7" strokeDasharray="44 34" /></g>,
  clouds: ({ t }) => <g><Sky t={t} /><g fill="#fff" opacity={t === 'night' ? 0.75 : 1}>{[[40, 440, 90], [160, 460, 100], [300, 446, 96], [440, 466, 108], [580, 446, 98], [710, 456, 104], [800, 446, 80]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}<rect y="440" width="800" height="60" /></g></g>,
  soil: ({ t }) => <g><Sky t={t} /><path d="M0 236Q200 214 420 232T800 226V500H0z" fill="#8a5f41" /><path d="M0 236Q200 214 420 232T800 226V256Q600 262 420 258T0 262z" fill="#7cc05a" /><g fill="#6d4830"><circle cx="90" cy="340" r="13" /><circle cx="230" cy="440" r="17" /><circle cx="660" cy="330" r="15" /><circle cx="730" cy="450" r="12" /><circle cx="540" cy="460" r="10" /></g></g>,
};
const BackSpace = BACK.space;

export const BACKDROPS = Object.keys(BACK);
export const Backdrop = ({ bg }) => {
  const [name, t = 'day'] = bg.split(' ');
  const C = BACK[name] || BACK.meadow;
  return <C t={t} />;
};
