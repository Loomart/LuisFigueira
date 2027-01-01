/* Dibujos de los tutoriales añadidos después: poste, rejuntado, tacos, bloques, amoladora y marco soldado. */
import { C } from './colors';
import { Arrow, Box, Bricks, Brush, Bucket, Clock, Dim, Drops, Level, Line, Mark, Pebbles, Scene, Stake, Tag, Trowel } from './kit';

const GRASS = '#8fb169'; const STEEL = '#8796a5'; const STEEL_DARK = '#6b7a89'; const OLD = '#6f6a60';
const range = (n) => Array.from({ length: n }, (_, i) => i);

/** Corte del terreno con un hoyo de 64 px de ancho; dentro, grava, poste y hormigón según el paso. */
const Hole = ({ gravel, post, fill = 0, dome, children }) => (
  <Scene ground={74} floor={C.soil}>
    <Box x={0} y={68} w={128} h={7} fill={GRASS} /><Box x={192} y={68} w={128} h={7} fill={GRASS} />
    <Box x={128} y={68} w={64} h={96} fill={C.sky} />
    {gravel && <><Box x={128} y={150} w={64} h={14} fill="#c9c6bf" /><Pebbles x={128} y={150} w={64} h={14} /></>}
    {fill > 0 && <><Box x={128} y={150 - fill} w={64} h={fill} fill={C.wet} /><Pebbles x={130} y={152 - fill} w={60} h={fill - 4} /></>}
    {dome && <path d="M128 74Q160 60 192 74Z" fill={C.wet} />}
    {post && <Box x={150} y={4} w={20} h={146} fill={C.wood} stroke={C.woodDark} />}
    {children}
  </Scene>
);
const Props = () => <><Line d="M150 44L92 70M170 44L228 70" color={C.woodDark} w={5} /><Stake x={90} y={74} h={12} /><Stake x={230} y={74} h={12} /></>;
const Wall = ({ mortar = OLD, children, sky }) => <Scene ground={162} sky={sky}><Bricks x={20} y={162} cols={6} rows={7} w={42} h={17} j={5} mortar={mortar} />{children}</Scene>;
const Chisel = ({ x, y, rot = 0 }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><path d="M0 0L6 -8H52V8H6Z" fill={C.steel} /><rect x="52" y="-11" width="10" height="22" rx="3" fill={C.ink} /></g>;
const Mallet = ({ x, y, rot = 0 }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x="-14" y="-12" width="28" height="24" rx="3" fill={C.ink} /><rect x="-3.5" y="12" width="7" height="44" rx="3" fill={C.wood} /></g>;
/** Pared cortada a la izquierda del dibujo, con un agujero a la altura `y`. */
const Section = ({ depth = 70, children, fill = C.brick }) => (
  <Scene ground={180} sky={C.wall}>
    <Box x={0} y={0} w={120} h={180} fill={fill} /><Box x={120} y={0} w={8} h={180} fill="#ddd6c8" />
    {[36, 72, 108, 144].map((y) => <Line key={y} d={`M0 ${y}H120`} color={C.cement} w={3} />)}
    {depth > 0 && <Box x={128 - depth} y={82} w={depth} h={16} fill={C.wall} />}
    {children}
  </Scene>
);
const Drill = ({ x, y, bit = 70 }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-bit} y="-3" width={bit} height="6" fill={C.steel} /><rect x="0" y="-9" width="18" height="18" rx="3" fill={C.ink} />
    <rect x="18" y="-17" width="72" height="34" rx="8" fill={C.green} /><path d="M58 17L50 62H76L80 17Z" fill={C.green} /><rect x="46" y="60" width="36" height="14" rx="3" fill={C.ink} />
  </g>
);
const Plug = ({ x, y, w = 56, open }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={open ? `M0 -7L${-w} -11V11L0 7Z` : `M0 -7H${-w}V7H0Z`} fill="#9aa3ad" /><Line d={`M${-w + 6} 0H-8`} color={C.white} w={2} />
    {range(4).map((i) => <Line key={i} d={`M${-12 - i * 11} -7v14`} color="#7a838d" w={1.5} />)}
  </g>
);
const Screw = ({ x, y, len = 70 }) => <g transform={`translate(${x} ${y})`}><rect x={-len} y="-2.5" width={len} height="5" fill={C.ink} /><rect x="0" y="-8" width="6" height="16" rx="2" fill={C.ink} /></g>;
/** Bloques de hormigón en alzado, a matajunta; `steps` quita medio bloque por hilada (esquina en escalera). */
const Blocks = ({ x, y, cols, rows, w = 56, h = 27, j = 3, steps = 0 }) => {
  const total = cols * (w + j) - j;
  return range(rows).flatMap((r) => {
    const top = y - (r + 1) * (h + j) + j; const end = total - r * steps * (w + j);
    const cuts = r % 2 ? [0, ...range(cols).map((i) => w / 2 + j / 2 + i * (w + j))] : range(cols).map((i) => i * (w + j));
    return cuts.map((c, i) => {
      const next = Math.min(i + 1 < cuts.length ? cuts[i + 1] - j : end, end);
      return next - c > 4 && <rect key={`${r}-${i}`} x={x + c} y={top} width={next - c} height={h} fill={C.block} stroke="#8b9198" />;
    });
  });
};
const Base = () => <><Box x={10} y={150} w={300} h={30} fill={C.cement} /><Pebbles x={10} y={156} w={300} h={22} /></>;
const Shop = ({ children }) => <Scene ground={150} sky="#dfe5ea" floor="#9aa0a6">{children}</Scene>;
const Bench = () => <><Box x={30} y={134} w={260} h={10} fill={C.film} /><Box x={46} y={144} w={9} h={36} fill={C.film} /><Box x={265} y={144} w={9} h={36} fill={C.film} /></>;
/** Amoladora vista de lado, con el disco de frente: el centro del disco queda en (x, y). */
const Grinder = ({ x, y, rot = 0, r = 27, disc = '#3d444d' }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <circle r={r} fill={disc} /><circle r={r - 5} fill="none" stroke="#6b7480" strokeWidth="1.5" /><circle r="5" fill={C.steel} />
    <path d={`M${-r - 3} -4A${r + 3} ${r + 3} 0 0 1 ${r + 3} -4`} fill="none" stroke={C.ink} strokeWidth="6" />
    <rect x="-13" y="-46" width="26" height="36" rx="5" fill={C.ink} /><rect x="6" y="-50" width="96" height="24" rx="10" fill={C.blue} /><rect x="-40" y="-44" width="30" height="10" rx="5" fill={C.ink} />
  </g>
);
const Sparks = ({ x, y, dir = -1 }) => <g stroke={C.yellow} strokeWidth="2.5" strokeLinecap="round">{[[18, 6], [30, 16], [24, 28], [40, 8], [44, 24], [34, 38]].map(([a, b], i) => <path key={i} d={`M${x + dir * a} ${y + b}l${dir * 9} 5`} />)}</g>;
/** Marco visto desde arriba, con los cuatro ingletes. */
const Frame = ({ x = 70, y = 26, w = 180, h = 122, t = 16, children }) => (
  <>
    <path d={`M${x} ${y}h${w}v${h}h${-w}ZM${x + t} ${y + t}v${h - 2 * t}h${w - 2 * t}v${-(h - 2 * t)}Z`} fill={STEEL} fillRule="evenodd" stroke={STEEL_DARK} strokeWidth="1.5" />
    <Line d={`M${x} ${y}l${t} ${t}M${x + w} ${y}l${-t} ${t}M${x} ${y + h}l${t} ${-t}M${x + w} ${y + h}l${-t} ${-t}`} color={C.ink} w={1.5} />
    {children}
  </>
);
const CORNERS = [[78, 34], [242, 140], [242, 34], [78, 140]];
const Top = ({ children }) => <Scene ground={0} floor="#c9ced2">{children}</Scene>;

/** Un dibujo por paso; la clave es la que usa src/data/building/guides.js. */
const SCENES = {
  // Poner un poste en hormigón
  postMark: () => <Scene ground={96} floor={GRASS}><Line d="M30 84H290" /><Stake x={30} y={96} /><Stake x={290} y={96} />{[70, 160, 250].map((x) => <path key={x} d={`M${x - 9} 124l18 18m0 -18l-18 18`} stroke={C.white} strokeWidth="4" strokeLinecap="round" />)}<Dim x1={70} y1={158} x2={160} y2={158} label="1,5-2 m" dy={12} /></Scene>,
  postDig: () => <Hole><Dim x1={128} y1={50} x2={192} y2={50} label="3 ×" dx={-62} /><Dim x1={214} y1={74} x2={214} y2={164} label="60 cm" dx={36} /><path d="M150 4h20v60h-20z" fill="none" stroke={C.woodDark} strokeWidth="2" strokeDasharray="5 4" /></Hole>,
  postGravel: () => <Hole gravel><Box x={140} y={138} w={40} h={11} fill={C.steel} /><Line d="M160 138V30M146 30H174" color={C.ink} w={5} /><Arrow d="M204 96V132" head="M196 122l8 10l8 -10" /><Dim x1={110} y1={150} x2={110} y2={164} label="10 cm" dx={-34} /></Hole>,
  postPlumb: () => <Hole gravel post><Props /><Level x={176} y={8} w={58} rot={90} /><Mark x={268} y={36} /></Hole>,
  postPour: () => <Hole gravel post fill={50}><Props /><g transform="rotate(-58 250 40)"><Bucket x={250} y={56} fill={C.wet} /></g><path d="M226 44Q200 56 186 96" fill="none" stroke={C.wet} strokeWidth="8" strokeLinecap="round" /><Line d="M136 20L140 112" color={C.ink} w={4} /></Hole>,
  postCure: () => <Hole gravel post fill={76} dome><Props /><Clock x={262} y={34} label="48 h" /><Arrow d="M124 56Q112 58 104 66" head="M114 67l-10 -1l2 -10" /><Arrow d="M196 56Q208 58 216 66" head="M206 67l10 -1l-2 -10" /></Hole>,

  // Rejuntar un muro de ladrillo
  pointRake: () => <Wall><Box x={20} y={97} w={170} h={5} fill={C.ink} /><Chisel x={190} y={99} rot={0} /><Mallet x={278} y={86} rot={70} /><Dim x1={60} y1={30} x2={80} y2={30} label="2 cm" dy={-14} /></Wall>,
  pointClean: () => <Wall><Box x={20} y={97} w={278} h={5} fill={C.ink} /><Box x={20} y={75} w={278} h={5} fill={C.ink} /><Brush x={210} y={70} rot={74} /><Drops x={60} y={42} n={7} gap={14} /></Wall>,
  pointFill: () => <Wall><Box x={20} y={97} w={120} h={5} fill={C.lime} /><Box x={140} y={97} w={158} h={5} fill={C.ink} /><Box x={150} y={112} w={90} h={7} fill={C.wood} /><path d="M160 112Q194 92 230 112Z" fill={C.lime} /><Trowel x={190} y={96} rot={8} load={C.lime} /><Arrow d="M180 70V90" head="M173 82l7 8l7 -8" /><Box x={85.5} y={79} w={5} h={17} fill={C.lime} /><Tag x={88} y={64} label="1" /><Tag x={60} y={116} label="2" /></Wall>,
  pointTool: () => <Wall mortar={C.lime}><Line d="M120 99H214" color={C.steel} w={6} /><Box x={214} y={93} w={44} h={12} r={6} fill={C.wood} /><Arrow d="M204 72H124" head="M134 64l-10 8l10 8" /><Clock x={276} y={38} /></Wall>,
  pointCure: () => <Wall mortar={C.lime}><path d="M160 24H306V166H160Z" fill={C.water} fillOpacity=".4" stroke={C.blue} strokeWidth="2" /><Drops x={36} y={52} n={8} gap={14} /><Drops x={42} y={100} n={7} gap={14} /><Tag x={232} y={96} label="3 × 24 h" /></Wall>,

  // Tacos y anclajes
  anchorWall: () => <Scene ground={180} sky={C.wall}><Box x={18} y={34} w={80} h={104} fill={C.brick} /><Box x={120} y={34} w={80} h={104} fill={C.brick} />{range(6).map((i) => <Box key={i} x={130 + (i % 2) * 34} y={44 + Math.floor(i / 2) * 32} w={26} h={22} fill={C.wall} />)}<Box x={222} y={34} w={14} h={104} fill={C.lime} stroke={C.cement} /><Box x={236} y={34} w={50} h={104} fill="none" stroke={C.cement} strokeDasharray="5 4" /><Box x={286} y={34} w={14} h={104} fill={C.brick} /><Tag x={58} y={158} label="1" /><Tag x={160} y={158} label="2" /><Tag x={252} y={158} label="3" /></Scene>,
  anchorDetect: () => <Scene ground={180} sky={C.wall}><Box x={60} y={0} w={40} h={180} fill={C.red} fillOpacity={0.22} /><Box x={0} y={112} w={320} h={36} fill={C.red} fillOpacity={0.22} /><Box x={66} y={44} w={28} h={28} r={4} fill={C.white} stroke={C.ink} /><Box x={66} y={116} w={28} h={28} r={4} fill={C.white} stroke={C.ink} /><circle cx="75" cy="130" r="2.5" fill={C.ink} /><circle cx="85" cy="130" r="2.5" fill={C.ink} /><Box x={196} y={40} w={44} h={62} r={8} fill={C.yellow} /><Box x={204} y={48} w={28} h={18} r={3} fill={C.ink} /><Mark x={278} y={60} /><Mark x={30} y={30} ok={false} /></Scene>,
  anchorDrill: () => <Section depth={58}><Drill x={128} y={90} bit={56} /><Box x={150} y={80} w={5} h={20} fill={C.red} /><Dim x1={70} y1={56} x2={128} y2={56} label="+ 1 cm" dy={-15} /></Section>,
  anchorClean: () => <Section depth={58}><ellipse cx="236" cy="90" rx="30" ry="20" fill={C.blue} /><path d="M206 90H140" stroke={C.ink} strokeWidth="5" />{[[150, 66], [168, 58], [160, 118], [182, 124], [196, 56]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill={C.cement} />)}<Arrow d="M132 76Q150 62 170 70" head="M160 62l10 8l-11 6" /></Section>,
  anchorPlug: () => <Section depth={58}><Plug x={128} y={90} /><Mallet x={168} y={90} rot={90} /><Arrow d="M250 60H200" head="M210 52l-10 8l10 8" /><Mark x={274} y={130} /></Section>,
  anchorScrew: () => <Section depth={58}><Plug x={128} y={90} open /><Box x={128} y={58} w={9} h={64} fill={C.steel} /><Box x={128} y={58} w={120} h={9} fill={C.steel} /><Screw x={137} y={90} len={62} /><Box x={132} y={44} w={150} h={12} fill={C.wood} /><Tag x={226} y={96} label="6 → 4-5 mm" /></Section>,

  // Murete de bloques
  blockDry: () => <Scene ground={180}><Base /><Blocks x={24} y={150} cols={4} rows={1} w={62} h={30} j={8} /><Dim x1={24} y1={104} x2={86} y2={104} label="40 cm" dy={-15} /><Dim x1={300} y1={120} x2={300} y2={150} label="20" dx={-22} /><Dim x1={86} y1={164} x2={94} y2={164} label="1 cm" dx={30} /></Scene>,
  blockBed: () => <Top><Box x={40} y={40} w={200} h={100} fill={C.block} stroke="#8b9198" /><Box x={60} y={62} w={70} h={56} r={6} fill="#c9ced2" /><Box x={150} y={62} w={70} h={56} r={6} fill="#c9ced2" /><Box x={40} y={40} w={200} h={14} fill={C.wet} /><Box x={40} y={126} w={200} h={14} fill={C.wet} /><Trowel x={296} y={90} rot={-6} load={C.wet} /><Mark x={278} y={36} /></Top>,
  blockStagger: () => <Scene ground={180}><Base /><Blocks x={40} y={150} cols={4} rows={3} /><Line d="M129 64V150" color={C.red} w={2} dash="5 4" /><Tag x={129} y={48} label="½" /><Arrow d="M190 40H250" head="M240 32l10 8l-10 8" /></Scene>,
  blockLine: () => <Scene ground={180}><Base /><Blocks x={14} y={150} cols={2} rows={3} steps={0.5} /><g transform="translate(320 0) scale(-1 1)"><Blocks x={14} y={150} cols={2} rows={3} steps={0.5} /></g><Line d="M72 60H248" /><circle cx="72" cy="60" r="3.5" fill={C.red} /><circle cx="248" cy="60" r="3.5" fill={C.red} /><Level x={118} y={132} w={84} /></Scene>,
  blockFill: () => <Scene ground={180}><Base /><Blocks x={40} y={150} cols={4} rows={3} /><Box x={48} y={60} w={18} h={90} fill={C.wet} /><Line d="M57 40V172" color={C.brickDark} w={4} /><Box x={256} y={60} w={18} h={90} fill={C.wet} /><Line d="M265 40V172" color={C.brickDark} w={4} /><g transform="rotate(-60 118 34)"><Bucket x={118} y={50} fill={C.wet} /></g><path d="M96 38Q76 40 62 58" fill="none" stroke={C.wet} strokeWidth="7" strokeLinecap="round" /></Scene>,
  blockCap: () => <Scene ground={180}><Base /><Blocks x={70} y={150} cols={3} rows={3} /><path d="M58 50L160 40L262 50V60H58Z" fill={C.cement} stroke="#6c757f" /><Drops x={40} y={66} n={1} /><Drops x={274} y={66} n={1} /><Drops x={110} y={14} n={6} gap={18} /><Dim x1={58} y1={76} x2={70} y2={76} label="3 cm" dx={-32} /></Scene>,

  // Amoladora
  grindGear: () => <Shop><path d="M34 60Q34 34 70 34Q106 34 106 60V84Q70 96 34 84Z" fill={C.water} fillOpacity=".6" stroke={C.ink} strokeWidth="3" /><Box x={30} y={28} w={80} h={10} r={5} fill={C.ink} /><path d="M140 70Q140 30 176 30Q212 30 212 70" fill="none" stroke={C.ink} strokeWidth="6" /><Box x={130} y={62} w={20} h={38} r={8} fill={C.red} /><Box x={202} y={62} w={20} h={38} r={8} fill={C.red} /><g transform="translate(268 66)"><path d="M-15 30V-4L-22 -14Q-22 -24 -13 -18L-8 -10V-34Q-4 -40 0 -34Q5 -41 9 -33Q16 -36 17 -26V30Z" fill={C.wood} /><rect x="-18" y="26" width="38" height="22" rx="3" fill={C.woodDark} /></g><Mark x={70} y={126} /><Mark x={176} y={126} /><Mark x={268} y={132} /></Shop>,
  grindDisc: () => <Scene ground={180} sky="#dfe5ea"><circle cx="62" cy="70" r="38" fill="#3d444d" /><circle cx="62" cy="70" r="8" fill={C.steel} /><Box x={58} y={122} w={8} h={3} fill="#3d444d" /><Tag x={62} y={146} label="1 mm" /><circle cx="160" cy="70" r="38" fill="#5a4a3e" /><circle cx="160" cy="70" r="8" fill={C.steel} /><Box x={136} y={118} w={48} h={9} r={2} fill="#5a4a3e" /><Tag x={160} y={146} label="6 mm" /><circle cx="258" cy="70" r="38" fill="#b9a68b" />{range(16).map((i) => <Line key={i} d={`M258 70L${258 + 38 * Math.cos(i * 0.3927)} ${70 + 38 * Math.sin(i * 0.3927)}`} color="#8c7a5e" w={1.5} />)}<circle cx="258" cy="70" r="10" fill={C.steel} /><Tag x={258} y={146} label="40-80" /></Scene>,
  grindClamp: () => <Shop><Bench /><Box x={60} y={122} w={236} h={12} fill={STEEL} /><Box x={112} y={96} w={12} h={48} fill={C.ink} /><Box x={100} y={92} w={36} h={8} fill={C.ink} /><Box x={190} y={96} w={12} h={48} fill={C.ink} /><Box x={178} y={92} w={36} h={8} fill={C.ink} /><Line d="M250 104V150" color={C.red} w={3} dash="6 4" /><Mark x={250} y={82} /><Arrow d="M276 140V168" head="M268 158l8 10l8 -10" /></Shop>,
  grindCut: () => <Shop><Bench /><Box x={40} y={122} w={250} h={12} fill={STEEL} /><Box x={206} y={112} w={5} h={22} fill="#dfe5ea" /><Grinder x={208} y={98} rot={-6} /><Sparks x={200} y={118} /><Arrow d="M150 60H110" head="M120 52l-10 8l10 8" /></Shop>,
  grindAngle: () => <Shop><Bench /><Box x={40} y={118} w={240} h={16} fill={STEEL} />{range(7).map((i) => <ellipse key={i} cx={70 + i * 13} cy="118" rx="9" ry="6" fill="#c3ccd4" stroke={STEEL_DARK} />)}<g transform="translate(176 108) rotate(-22)"><rect x="-32" y="-3" width="64" height="7" rx="3" fill="#5a4a3e" /><rect x="-12" y="-24" width="24" height="21" rx="4" fill={C.ink} /><rect x="6" y="-30" width="92" height="22" rx="10" fill={C.blue} /></g><Tag x={256} y={52} label="15-30°" /><Arrow d="M150 92H110" head="M120 84l-10 8l10 8" /></Shop>,
  grindStop: () => <Shop><Bench /><g transform="translate(130 116) rotate(180)"><rect x="-32" y="-3" width="64" height="7" rx="3" fill="#3d444d" /><rect x="-12" y="4" width="24" height="14" rx="4" fill={C.ink} /></g><Box x={96} y={120} w={108} h={14} r={7} fill={C.blue} /><path d="M204 127Q240 127 244 100" fill="none" stroke={C.ink} strokeWidth="4" /><Box x={236} y={82} w={16} h={18} r={3} fill={C.ink} /><Line d="M240 82V72M248 82V72" color={C.steel} w={3} /><Clock x={70} y={54} /><Mark x={276} y={52} /></Shop>,

  // Marco soldado a escuadra
  frameCut: () => <Shop><Bench /><path d="M40 112H150L128 134H40Z" fill={STEEL} stroke={STEEL_DARK} /><path d="M280 112H170L192 134H280Z" fill={STEEL_DARK} stroke={STEEL_DARK} /><Tag x={160} y={90} label="45°" /><Line d="M150 112L128 134" color={C.red} w={2.5} /><g transform="rotate(-18 214 70)"><Box x={170} y={64} w={70} h={9} fill={C.steel} /><Box x={240} y={60} w={34} h={17} r={6} fill={C.wood} /></g></Shop>,
  frameSquare: () => <Top><Frame>{[[86, 42, 0], [234, 42, 90], [234, 132, 180], [86, 132, 270]].map(([x, y, r]) => <path key={r} transform={`translate(${x} ${y}) rotate(${r})`} d="M0 0H30L0 30Z" fill={C.red} />)}</Frame><Mark x={160} y={87} /></Top>,
  frameDiagonals: () => <Top><Frame /><Line d="M70 26L250 148M250 26L70 148" color={C.blue} w={2.5} dash="8 5" /><Tag x={112} y={62} label="=" /><Tag x={208} y={62} label="=" /></Top>,
  frameTack: () => <Top><Frame />{CORNERS.map(([x, y], i) => <g key={x + y}><circle cx={x} cy={y} r="7" fill={C.yellow} stroke={C.ink} /><Tag x={x + (x < 160 ? -34 : 34)} y={y} label={String(i + 1)} /></g>)}</Top>,
  frameOrder: () => <Top><Frame />{CORNERS.map(([x, y], i) => <g key={x + y}><Line d={`M${x - 8} ${y - 8 * (x < 160 === y < 90 ? 1 : -1)}L${x + 8} ${y + 8 * (x < 160 === y < 90 ? 1 : -1)}`} color="#c3ccd4" w={7} /><Tag x={x + (x < 160 ? -34 : 34)} y={y} label={String(i + 1)} /></g>)}<Arrow d="M104 52L216 122" head="M203 122l13 0l-5 -12" /><Clock x={160} y={87} /></Top>,
  frameFinish: () => <Shop><Bench /><Box x={40} y={112} w={240} h={22} fill={STEEL} /><Box x={40} y={112} w={110} h={22} fill={C.brickDark} /><Grinder x={222} y={92} rot={-4} r={22} disc="#b9a68b" /><Brush x={96} y={104} rot={0} /><Mark x={40} y={52} /></Shop>,
};

/** Dibujo de uno de estos pasos; si la clave no es de aquí, pinta `fallback`. */
const MoreDrawing = ({ id, fallback = null }) => { const S = SCENES[id]; return S ? <S /> : fallback; };
export default MoreDrawing;
