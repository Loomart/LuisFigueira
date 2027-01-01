import { C } from './colors';
import { Arrow, Box, Clock, Dim, Line, Mark, Scene, Tag } from './kit';

const STEEL = '#8796a5'; const STEEL_DARK = '#6b7a89'; const RUST = '#a65a33';
const Shop = ({ children, sky = '#dfe5ea' }) => <Scene ground={150} sky={sky} floor="#9aa0a6">{children}</Scene>;
const Table = () => <><Box x={30} y={134} w={260} h={10} fill={C.film} /><Box x={46} y={144} w={9} h={36} fill={C.film} /><Box x={265} y={144} w={9} h={36} fill={C.film} /></>;
const Plates = ({ x = 60, y = 114, w = 200, h = 20, gap = 4, fill = STEEL, fill2 = STEEL_DARK }) => <><Box x={x} y={y} w={w / 2 - gap / 2} h={h} fill={fill} /><Box x={x + w / 2 + gap / 2} y={y} w={w / 2 - gap / 2} h={h} fill={fill2} /></>;
const Spark = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r="17" fill={C.yellow} fillOpacity=".35" /><circle r="8" fill="#fff6cf" />
    <path d="M0 -12V-24M9 -9L18 -18M12 0H25M-9 -9L-18 -18M-12 0H-25" stroke={C.yellow} strokeWidth="3" strokeLinecap="round" />
  </g>
);
/** Pinza con su electrodo: la punta queda en (x, y). */
const Rod = ({ x, y, rot = 20, len = 74 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x="-1.5" y={-len} width="3" height={len} fill={C.steel} /><rect x="-3.5" y={-len + 12} width="7" height={len - 14} fill="#b9a68b" />
    <rect x="-8" y={-len - 10} width="16" height="18" rx="3" fill={C.ink} /><rect x="-7" y={-len - 48} width="14" height="40" rx="6" fill={C.red} />
  </g>
);
/** Antorcha de hilo: la punta del hilo queda en (x, y). */
const Torch = ({ x, y, rot = 15 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d="M0 0V-14" stroke={C.brick} strokeWidth="2.5" /><rect x="-8" y="-38" width="16" height="25" rx="2" fill="#c98b55" />
    <path d="M0 -38Q0 -62 26 -70" fill="none" stroke={C.steel} strokeWidth="9" /><path d="M24 -70L76 -84" stroke={C.ink} strokeWidth="14" strokeLinecap="round" />
  </g>
);
const Bead = ({ x, y, w, n = 9, color = '#c3ccd4' }) => Array.from({ length: n }, (_, i) => <ellipse key={i} cx={x + (i + 0.5) * (w / n)} cy={y} rx={w / n * 0.75} ry="6.5" fill={color} stroke={STEEL_DARK} strokeWidth="1.3" />);
const Machine = ({ x, y = 150, dial = '90 A' }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-26 -66Q0 -82 26 -66" fill="none" stroke={C.ink} strokeWidth="5" /><rect x="-38" y="-66" width="76" height="62" rx="6" fill={C.red} /><rect x="-30" y="-58" width="60" height="22" rx="3" fill={C.white} />
    <text y="-42" textAnchor="middle" fontSize="14" fontWeight="700" fill={C.ink}>{dial}</text><circle cx="0" cy="-22" r="9" fill={C.ink} /><path d="M0 -22L5 -28" stroke={C.white} strokeWidth="2.5" />
    <circle cx="-24" cy="-16" r="4.5" fill={C.ink} /><circle cx="24" cy="-16" r="4.5" fill={C.ink} />
  </g>
);
const Helmet = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-28 -18Q-26 -48 0 -48Q26 -48 28 -18L22 22Q0 42 -22 22Z" fill={C.ink} /><rect x="-19" y="-22" width="38" height="20" rx="3" fill={C.green} /></g>
);
const Glove = ({ x, y }) => <g transform={`translate(${x} ${y})`}><path d="M-15 30V-4L-22 -14Q-22 -24 -13 -18L-8 -10V-34Q-4 -40 0 -34Q5 -41 9 -33Q16 -36 17 -26V30Z" fill={C.wood} /><rect x="-18" y="26" width="38" height="22" rx="3" fill={C.woodDark} /></g>;
const Clamp = ({ x, y }) => <g transform={`translate(${x} ${y})`}><path d="M-9 -38L-5 2M9 -38L5 2" stroke="#c98b55" strokeWidth="7" strokeLinecap="round" /><circle cy="-20" r="5" fill={C.ink} /><path d="M-9 -38Q-30 -62 -60 -40" fill="none" stroke={C.ink} strokeWidth="4" /></g>;
const Extinguisher = ({ x, y = 150 }) => <g transform={`translate(${x} ${y})`}><rect x="-13" y="-56" width="26" height="56" rx="8" fill={C.red} /><path d="M-4 -56V-66H14M-4 -64Q-24 -60 -20 -34" fill="none" stroke={C.ink} strokeWidth="4.5" /><rect x="-9" y="-40" width="18" height="18" fill={C.white} /></g>;
const Grinder = ({ x, y, rot = 0 }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x="6" y="-12" width="78" height="22" rx="9" fill={C.blue} /><rect x="-10" y="-9" width="22" height="18" rx="4" fill={C.ink} /><ellipse cx="-2" cy="13" rx="27" ry="5" fill={C.steel} /></g>;
const Hammer = ({ x, y, rot = 0 }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><path d="M-30 4L-4 -7H16V7H-4Z" fill={C.steel} /><rect x="2" y="7" width="7" height="58" rx="3" fill={C.wood} /></g>;
const Seam = ({ children, fill, fill2, beads = true, w = 120 }) => <Shop><Table /><Plates fill={fill} fill2={fill2} x={40} w={240} y={104} h={30} gap={0} />{beads && <Bead x={100} y={104} w={w} />}{children}</Shop>;

const SCENES = {
  // Antes de soldar
  prepGear: () => <Shop><Helmet x={74} y={78} s={1.25} /><Glove x={160} y={84} /><path d="M224 40h48l10 84h-68Z" fill={C.wood} /><path d="M232 40Q248 14 264 40" fill="none" stroke={C.woodDark} strokeWidth="5" /><Tag x={74} y={136} label="10-12" /></Shop>,
  prepArea: () => <Shop><Table /><Plates /><Extinguisher x={27} /><Dim x1={200} y1={44} x2={300} y2={44} label="10 m" dy={-17} /><Box x={268} y={82} w={34} h={34} fill={C.wood} /><path d="M268 82l34 34m0 -34l-34 34" stroke={C.woodDark} strokeWidth="3" /><Mark x={302} y={80} ok={false} /><path d="M70 90q14 -14 0 -28t4 -26" fill="none" stroke={C.cement} strokeWidth="6" strokeLinecap="round" /><Arrow d="M96 46H140" head="M130 38l10 8l-10 8" /></Shop>,
  prepMagnet: () => <Shop><Table /><Plates gap={30} fill2="#d3dbe1" /><g transform="translate(108 86)"><path d="M-20 26V-4A20 20 0 0 1 20 -4V26H8V-4A8 8 0 0 0 -8 -4V26Z" fill={C.red} /><path d="M-20 16h12v10h-12zM8 16h12v10h-12z" fill={C.white} /></g><g transform="translate(212 52) rotate(24)"><path d="M-20 26V-4A20 20 0 0 1 20 -4V26H8V-4A8 8 0 0 0 -8 -4V26Z" fill={C.red} /><path d="M-20 16h12v10h-12zM8 16h12v10h-12z" fill={C.white} /></g><Mark x={52} y={70} /><Mark x={272} y={70} ok={false} /></Shop>,
  prepClean: () => <Shop><Table /><Box x={60} y={110} w={200} h={24} fill={STEEL} /><Box x={60} y={110} w={84} h={7} fill={RUST} /><Grinder x={170} y={94} rot={-8} /><Line d="M146 106L116 84M142 102L108 98M148 102L128 72" color={C.yellow} w={2.5} /></Shop>,
  prepBevel: () => <Shop><Table /><path d="M50 94H142L158 126V134H50Z" fill={STEEL} /><path d="M270 94H178L162 126V134H270Z" fill={STEEL_DARK} /><Tag x={160} y={74} label="60°" /><Dim x1={34} y1={94} x2={34} y2={134} label="> 4 mm" dx={6} dy={-34} /><Dim x1={157} y1={150} x2={163} y2={150} label="2 mm" dy={16} /></Shop>,

  // Electrodo revestido
  stickSet: () => <Shop><Machine x={96} dial="75 A" /><Box x={196} y={60} w={5} h={82} fill="#b9a68b" /><Box x={197} y={46} w={3} h={16} fill={C.steel} /><Tag x={238} y={66} label="2,5 mm" /><Tag x={238} y={94} label="60-90 A" /><Box x={210} y={122} w={80} h={9} fill={STEEL} /><Tag x={250} y={142} label="3 mm" /></Shop>,
  stickEarth: () => <Shop><Table /><Plates /><Clamp x={88} y={112} /><Rod x={222} y={104} rot={28} /><Mark x={40} y={46} /></Shop>,
  stickTack: () => <Seam beads={false}>{[70, 160, 250].map((x) => <ellipse key={x} cx={x} cy="104" rx="10" ry="6" fill="#c3ccd4" stroke={STEEL_DARK} />)}<Tag x={70} y={80} label="1" /><Tag x={160} y={80} label="3" /><Tag x={250} y={80} label="2" /></Seam>,
  stickStrike: () => <Shop><Table /><Box x={40} y={110} w={240} h={24} fill={STEEL} /><Rod x={170} y={98} rot={22} /><Spark x={168} y={104} s={0.9} /><Arrow d="M88 92Q116 112 144 98" head="M133 94l11 4l-5 11" /></Shop>,
  stickTravel: () => <Seam w={90}><Rod x={196} y={92} rot={20} /><Spark x={194} y={99} s={0.9} /><Dim x1={222} y1={92} x2={222} y2={104} label="2-3 mm" dx={38} /><Arrow d="M110 72H160" head="M150 64l10 8l-10 8" /><Tag x={256} y={44} label="70-80°" /></Seam>,
  stickSlag: () => <Shop><Table /><Box x={40} y={104} w={240} h={30} fill={STEEL} /><Bead x={160} y={104} w={100} /><path d="M66 104Q70 92 90 95H150Q162 96 164 104Z" fill={C.ink} /><Hammer x={160} y={72} rot={-28} /><path d="M132 84l-8 -10M120 88l-12 -6" stroke={C.ink} strokeWidth="3.5" strokeLinecap="round" /></Shop>,
  stickCheck: () => <Shop><Box x={16} y={56} w={88} h={70} fill={STEEL} /><Box x={116} y={56} w={88} h={70} fill={STEEL} /><Box x={216} y={56} w={88} h={70} fill={STEEL} /><Bead x={24} y={91} w={72} n={8} /><path d="M124 91q6 -14 14 -4t12 -6t12 8t12 -8t12 6t10 2q-6 12 -14 4t-14 6t-14 -6t-12 6t-18 -8Z" fill="#c3ccd4" stroke={STEEL_DARK} /><Bead x={224} y={91} w={72} n={8} />{[238, 256, 272, 286].map((x, i) => <circle key={x} cx={x} cy={88 + (i % 2) * 6} r="3.4" fill={C.ink} />)}<Mark x={60} y={144} /><Mark x={160} y={144} ok={false} /><Mark x={260} y={144} ok={false} /></Shop>,
  stickPaint: () => <Shop><Table /><Box x={40} y={104} w={240} h={30} fill={STEEL} /><Bead x={60} y={104} w={200} n={18} /><Box x={40} y={96} w={124} h={38} fill={C.brickDark} /><g transform="translate(186 96) rotate(38)"><Box x={-12} y={-20} w={24} h={12} fill={C.woodDark} /><Box x={-11} y={-9} w={22} h={18} fill={C.brickDark} /><Box x={-4} y={-58} w={8} h={40} r={3} fill={C.wood} /></g></Shop>,

  // Hilo continuo
  magSetup: () => <Shop><Machine x={120} dial="0,8 mm" /><rect x="212" y="44" width="38" height="106" rx="14" fill={C.green} /><rect x="224" y="32" width="14" height="14" fill={C.steel} /><Line d="M212 92H250" color={C.ink} w={3} /><path d="M231 36Q190 20 158 100" fill="none" stroke={C.ink} strokeWidth="4" /><Tag x={231} y={112} label="Ar+CO₂" /><circle cx="44" cy="120" r="26" fill={C.ink} /><circle cx="44" cy="120" r="19" fill="#c98b55" /><circle cx="44" cy="120" r="7" fill={C.white} /></Shop>,
  magSettings: () => <Shop><Machine x={84} dial="115 A" /><Box x={156} y={110} w={130} h={14} fill={STEEL} /><Dim x1={298} y1={110} x2={298} y2={124} label="3 mm" dy={-26} dx={-8} /><Tag x={220} y={50} label="1 mm = 40 A" /></Shop>,
  magStickout: () => <Seam beads={false}><Torch x={150} y={104} rot={0} /><Dim x1={122} y1={90} x2={122} y2={104} label="10 mm" dx={-40} /><Mark x={52} y={44} /></Seam>,
  magTravel: () => <Seam w={80}><Torch x={186} y={102} rot={12} /><Spark x={185} y={99} s={0.9} /><Arrow d="M110 66H156" head="M146 58l10 8l-10 8" /><Tag x={120} y={42} label="10-15°" /></Seam>,
  magPatches: () => <Seam beads={false}>{[[50, 1], [170, 2], [110, 3], [230, 4]].map(([x, n]) => <g key={n}><Bead x={x} y={104} w={42} n={4} /><Tag x={x + 21} y={80} label={`${n}`} /></g>)}</Seam>,
  magCheck: () => <Shop><Box x={30} y={56} w={116} h={70} fill={STEEL} /><Box x={174} y={56} w={116} h={70} fill={STEEL} /><Bead x={42} y={91} w={92} n={11} /><Bead x={186} y={91} w={92} n={11} />{[200, 216, 234, 250, 264].map((x, i) => <circle key={x} cx={x} cy={88 + (i % 2) * 6} r="3.6" fill={C.ink} />)}<Mark x={88} y={146} /><Mark x={232} y={146} ok={false} /><path d="M196 44q12 -10 24 0t24 0t24 0" fill="none" stroke={C.water} strokeWidth="4" strokeLinecap="round" /></Shop>,

  // Inoxidable
  inoxRod: () => <Shop><Table /><Plates fill="#d3dbe1" fill2="#d3dbe1" x={40} w={110} /><Plates fill="#d3dbe1" fill2={STEEL_DARK} x={174} w={110} /><Tag x={95} y={84} label="308L" /><Tag x={229} y={84} label="309L" /></Shop>,
  inoxTools: () => <Shop><g transform="translate(92 92)"><Box x={-40} y={-10} w={80} h={12} fill={C.blue} /><path d="M-36 2V20M-28 2V20M-20 2V20M-12 2V20M-4 2V20M4 2V20M12 2V20M20 2V20M28 2V20M36 2V20" stroke="#7d8d9a" strokeWidth="3" /></g><Mark x={92} y={54} /><g transform="translate(228 92)"><Box x={-40} y={-10} w={80} h={12} fill={C.wood} /><path d="M-36 2V20M-28 2V20M-20 2V20M-12 2V20M-4 2V20M4 2V20M12 2V20M20 2V20M28 2V20M36 2V20" stroke={RUST} strokeWidth="3" /></g><Mark x={228} y={54} ok={false} /></Shop>,
  inoxShort: () => <Seam fill="#d3dbe1" fill2="#d3dbe1" beads={false}>{[[50, 1], [170, 2], [110, 3], [230, 4]].map(([x, n]) => <g key={n}><Bead x={x} y={104} w={42} n={4} color="#eef2f5" /><Tag x={x + 21} y={80} label={`${n}`} /></g>)}<Tag x={160} y={38} label="50-75 A" /></Seam>,
  inoxCool: () => <Seam fill="#d3dbe1" fill2="#d3dbe1"><Clock x={60} y={52} /><g transform="translate(160 62)"><Box x={-30} y={-24} w={60} h={40} r={5} fill={C.yellow} /><Tag x={0} y={-4} label="< 150°" /></g><path d="M220 78q8 -12 0 -24M240 78q8 -12 0 -24" fill="none" stroke={C.red} strokeWidth="3.5" strokeLinecap="round" /></Seam>,
  inoxFinish: () => <Shop><Table /><Box x={40} y={104} w={240} h={30} fill="#d3dbe1" /><Box x={160} y={97} w={100} h={14} fill="#b58a4a" fillOpacity={0.55} /><Bead x={60} y={104} w={200} n={18} color="#f2f5f7" /><g transform="translate(150 78) rotate(18)"><Box x={-26} y={-8} w={52} h={10} fill={C.blue} /><path d="M-22 2V16M-12 2V16M-2 2V16M8 2V16M18 2V16" stroke="#7d8d9a" strokeWidth="3" /></g><Arrow d="M190 60H236" head="M226 52l10 8l-10 8" /><Mark x={60} y={60} /></Shop>,

  // Fundición
  castFind: () => <Shop><Box x={60} y={50} w={200} h={84} r={6} fill="#4f5860" /><path d="M110 62L126 78L118 92L140 108L134 124" fill="none" stroke={C.white} strokeWidth="2.5" /><circle cx="107" cy="58" r="6" fill={C.white} stroke={C.red} strokeWidth="3" /><circle cx="136" cy="128" r="6" fill={C.white} stroke={C.red} strokeWidth="3" /><Tag x={200} y={70} label="Ø 3-5 mm" /></Shop>,
  castGroove: () => <Shop><path d="M50 84H136Q140 122 160 122Q180 122 184 84H270V144H50Z" fill="#4f5860" /><Grinder x={166} y={62} rot={-50} /><Mark x={60} y={52} /></Shop>,
  castWarm: () => <Shop><Box x={60} y={60} w={200} h={58} r={6} fill="#4f5860" />{[90, 130, 170, 210].map((x) => <path key={x} d={`M${x} 150q-14 -14 0 -30q14 16 0 30`} fill={C.yellow} stroke={C.red} strokeWidth="2" />)}<Tag x={160} y={88} label="ENi-CI" /></Shop>,
  castBeads: () => <Shop><Box x={40} y={74} w={240} h={66} r={6} fill="#4f5860" /><Bead x={70} y={106} w={36} n={4} /><Bead x={190} y={106} w={36} n={4} /><Dim x1={70} y1={90} x2={106} y2={90} label="2,5 cm" dy={-18} /><g transform="translate(208 62)"><circle cx="0" cy="22" r="8" fill={C.steel} /><Box x={-8} y={-6} w={16} h={24} fill={C.steel} /><Box x={8} y={0} w={54} h={8} r={3} fill={C.wood} /></g></Shop>,
  castCool: () => <Shop><Box x={70} y={70} w={180} h={72} r={6} fill="#4f5860" /><path d="M54 144Q50 56 90 58Q160 44 230 58Q270 56 266 144Z" fill="#d9cdb8" fillOpacity=".92" stroke={C.wood} strokeWidth="2.5" /><Clock x={160} y={96} label="24 h" /></Shop>,
};

/** Dibujo de un paso de soldadura. */
const WeldingDrawing = ({ id }) => { const S = SCENES[id]; return S ? <S /> : null; };
export default WeldingDrawing;
