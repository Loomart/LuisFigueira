// Personas y seres de cuento, todos con las mismas piezas. Origen: los pies (0,0). Alto ≈ 130.
import { Cheeks, Eyes, Hat, Mouth } from './face';

/* sk piel · h pelo · hs peinado · c ropa · d falda · x extra */
const SPEC = {
  redhood: { sk: '#ffd9bd', h: '#7a4a2b', hs: 'bangs', c: '#e23b4e', d: 1, hood: '#e23b4e', apron: 1 },
  mum: { sk: '#f3c49b', h: '#8a4f2a', hs: 'bun', c: '#3aa6a0', d: 1, apron: 1 },
  granny: { sk: '#fbd5bb', h: '#e8e6f0', hs: 'bun', c: '#8f6fc4', d: 1, glasses: 1, shawl: '#f4a7c0' },
  dad: { sk: '#e9b58c', h: '#4a3226', hs: 'short', c: '#4d7fc9', p: '#5b4a42', beard: '#4a3226' },
  woodcutter: { sk: '#e9b58c', h: '#a24a22', hs: 'short', c: '#d9473d', p: '#4b5a78', beard: '#a24a22', hat: 'beanie', hc: '#3f7a4d' },
  goldilocks: { sk: '#ffdfc6', h: '#ffcb45', hs: 'curls', c: '#5aa9ef', d: 1, bow: '#ff6f91' },
  jack: { sk: '#f6cda6', h: '#c4692d', hs: 'short', c: '#58a44d', p: '#7b5a3a', hat: 'feather', hc: '#8a5a2c' },
  giant: { sk: '#eab38a', h: '#6b3b20', hs: 'wild', c: '#8a5fb5', p: '#51463f', beard: '#6b3b20' },
  hansel: { sk: '#ffdcc0', h: '#e0a63c', hs: 'short', c: '#4f9b6a', p: '#8a5f3e' },
  gretel: { sk: '#ffdcc0', h: '#e0a63c', hs: 'braids', c: '#d9536f', d: 1, apron: 1 },
  witch: { sk: '#c9dba0', h: '#7a6f8c', hs: 'long', c: '#51407a', d: 1, hat: 'witch', hc: '#3d2f61' },
  rose: { sk: '#ffdfca', h: '#f3bd4e', hs: 'long', c: '#ff8fb6', d: 1, hat: 'tiara' },
  prince: { sk: '#f0c096', h: '#5a3622', hs: 'short', c: '#3f74d1', p: '#f3f0ff', cape: '#d23c57', hat: 'crown' },
  king: { sk: '#f3c49b', h: '#d8d3e2', hs: 'short', c: '#b8324e', p: '#5a3b70', beard: '#e9e5f2', cape: '#7a3fae', hat: 'crown' },
  queen: { sk: '#c98a5e', h: '#33222c', hs: 'bun', c: '#7a3fae', d: 1, hat: 'crown' },
  badqueen: { sk: '#f4dcd2', h: '#241c2e', hs: 'bun', c: '#5b2a6e', d: 1, hat: 'crown', cape: '#2f1b3f' },
  fairy: { sk: '#fbd3b2', h: '#ff9ccf', hs: 'bun', c: '#8fd3ff', d: 1, wings: '#e6f7ff', wand: 1 },
  fairy2: { sk: '#b87b52', h: '#3f2a38', hs: 'curls', c: '#8ee0b0', d: 1, wings: '#eafff3', wand: 1 },
  darkfairy: { sk: '#d9cdee', h: '#2a2140', hs: 'long', c: '#3c2d66', d: 1, wings: '#8d78c9', wand: 1 },
  cinder: { sk: '#ffdcc2', h: '#d9953d', hs: 'bun', c: '#a59a8c', d: 1, apron: 1 },
  cinderball: { sk: '#ffdcc2', h: '#d9953d', hs: 'bun', c: '#7cc6ff', d: 1, hat: 'tiara', sparkle: 1 },
  sister: { sk: '#f9d0b6', h: '#a1442f', hs: 'curls', c: '#8fbf3f', d: 1, bow: '#ff9f43' },
  sister2: { sk: '#f9d0b6', h: '#42303f', hs: 'braids', c: '#e07ab8', d: 1, bow: '#ffd23f' },
  snowwhite: { sk: '#fff0e8', h: '#2a2233', hs: 'bob', c: '#f6c945', top: '#3d6fc9', d: 1, bow: '#e23b4e' },
  dwarf: { sk: '#f3c09a', h: '#eee9f5', hs: 'short', c: '#4f9b6a', p: '#6b4a34', beard: '#f3eff9', hat: 'cone', hc: '#e2583e', tiny: 1 },
  elf: { sk: '#ffe0c2', h: '#e2a13a', hs: 'short', c: '#63b04c', p: '#8a5a34', hat: 'cone', hc: '#d23c57', ears: 1, tiny: 1 },
  rapunzel: { sk: '#ffdfc4', h: '#ffc83d', hs: 'long', c: '#a679e0', d: 1, bow: '#ff8fb6' },
  princess: { sk: '#8f5b3c', h: '#2b1c22', hs: 'curls', c: '#ffb13d', d: 1, hat: 'tiara' },
  princess2: { sk: '#f8d3b4', h: '#b5532c', hs: 'long', c: '#6fc7b9', d: 1, hat: 'tiara' },
  thumb: { sk: '#ffdcc2', h: '#8a4f2a', hs: 'bob', c: '#ff8ac2', d: 1, bow: '#ffe14d', petals: 1 },
  flowerprince: { sk: '#ffdcc2', h: '#f0c04c', hs: 'short', c: '#ffe08a', p: '#8fcf6a', wings: '#f2fbff', hat: 'crown' },
  mermaid: { sk: '#f7cba6', h: '#e8503a', hs: 'long', c: '#8f6fe0', tail: '#39b8a4', bow: '#ffd23f' },
  beauty: { sk: '#f0c39c', h: '#6b3f26', hs: 'long', c: '#ffc940', d: 1, bow: '#4d7fc9' },
  shoemaker: { sk: '#eebc94', h: '#b9b4c4', hs: 'short', c: '#6b8fb8', p: '#5b4a42', glasses: 1, apron: 1, beard: '#c9c4d4' },
  pedro: { sk: '#f2c398', h: '#4a2f20', hs: 'short', c: '#e09a3a', p: '#5f7f4a', hat: 'straw', hc: '#3f7a4d' },
  farmer: { sk: '#c68a5c', h: '#2f2420', hs: 'short', c: '#d9574a', p: '#3f64a8', hat: 'straw', hc: '#d9574a' },
  farmwoman: { sk: '#c68a5c', h: '#2f2420', hs: 'bun', c: '#e0a040', d: 1, apron: 1 },
  traveller: { sk: '#e2ab80', h: '#4a3226', hs: 'short', c: '#c4632f', p: '#51463f' },
  girl: { sk: '#a86f48', h: '#2c1d22', hs: 'curls', c: '#ffcf3d', p: '#5a7fd6', bow: '#ff6f91' },
  boy: { sk: '#ffd9bd', h: '#7a4a2b', hs: 'short', c: '#4fb3a5', p: '#5a6fc4' },
  pyjama: { sk: '#ffd9bd', h: '#5b3522', hs: 'bangs', c: '#8fb4ff', p: '#8fb4ff', dots: 1 },
  pyjama2: { sk: '#8f5b3c', h: '#2b1c22', hs: 'curls', c: '#ffa6c1', p: '#ffa6c1', dots: 1 },
  astronaut: { sk: '#f2c398', h: '#7a4a2b', hs: 'short', c: '#eef1fa', p: '#eef1fa', helmet: 1 },
  captain: { sk: '#e9b58c', h: '#e8e6f0', hs: 'short', c: '#33507f', p: '#33507f', beard: '#f3f1f8', hat: 'beanie', hc: '#d9473d' },
  melchior: { sk: '#f6cfae', h: '#f1eef8', hs: 'long', c: '#b8324e', d: 1, beard: '#f6f3fb', cape: '#7a1f3a', hat: 'crown' },
  gaspar: { sk: '#eebc94', h: '#a5552b', hs: 'long', c: '#2f8f6b', d: 1, beard: '#a5552b', cape: '#1f5f4a', hat: 'crown' },
  balthazar: { sk: '#6f4530', h: '#1f1719', hs: 'short', c: '#5b54c4', d: 1, beard: '#1f1719', cape: '#e0a52e', hat: 'turban', hc: '#e8892f' },
  santa: { sk: '#fbd0b2', h: '#f6f3fb', hs: 'short', c: '#d9343f', p: '#d9343f', beard: '#ffffff', hat: 'santa', hc: '#d9343f', belt: 1 },
  mary: { sk: '#c98a5e', h: '#3f2a20', hs: 'short', c: '#f3ecff', d: 1, hat: 'veil', hc: '#5a8fd9' },
  joseph: { sk: '#c08258', h: '#3f2a20', hs: 'short', c: '#8a6a45', d: 1, beard: '#3f2a20', hat: 'veil', hc: '#c9a46a' },
  angel: { sk: '#fbd9bd', h: '#e8b34a', hs: 'curls', c: '#ffffff', d: 1, wings: '#fff6d8', hat: 'halo' },
  shepherd: { sk: '#e2ab80', h: '#4a3226', hs: 'short', c: '#7f9a5a', p: '#6b4a34', shawl: '#f1e4c8', hat: 'straw', hc: '#8a4b2c' },
  washer: { sk: '#eebc94', h: '#6b3b20', hs: 'bun', c: '#5fa8d9', d: 1, apron: 1, hat: 'scarf', hc: '#f08fa8' },
  fisher: { sk: '#c68a5c', h: '#3f2a20', hs: 'short', c: '#e0a040', p: '#4b6a8a', beard: '#3f2a20', hat: 'beanie', hc: '#c4503f' },
  baker: { sk: '#f3c49b', h: '#8a4f2a', hs: 'short', c: '#f7f1e6', p: '#7b6a5a', apron: 1, hat: 'chef' },
  chestnutter: { sk: '#c98a5e', h: '#5a4a4a', hs: 'bun', c: '#a2553a', d: 1, shawl: '#6f7f4a', hat: 'scarf', hc: '#d9823a' },
  potter: { sk: '#8f5b3c', h: '#2b1c22', hs: 'curls', c: '#5f8f8a', d: 1, apron: 1 },
  roman: { sk: '#eebc94', h: '#4a2f20', hs: 'short', c: '#b23a3a', p: '#b23a3a', cape: '#8a1f2f', hat: 'roman', armor: 1 },
  miller: { sk: '#fbd5bb', h: '#e8e6f0', hs: 'short', c: '#d9d2c4', p: '#8a6a4a', beard: '#f3f1f8', hat: 'straw', hc: '#5a8fd9' },
  page: { sk: '#a86f48', h: '#2c1d22', hs: 'short', c: '#e2783a', p: '#5b54c4', hat: 'turban', hc: '#39a88f' },
  nutcracker: { sk: '#ffd9bd', h: '#f1eef8', hs: 'short', c: '#d9343f', p: '#f3f0ff', beard: '#f6f3fb', hat: 'soldier', hc: '#27336b', belt: 1 },
  clara: { sk: '#ffe0c8', h: '#a8622f', hs: 'long', c: '#8fc3f2', d: 1, bow: '#ff6f91' },
  scrooge: { sk: '#f3d5c0', h: '#cfcad9', hs: 'short', c: '#4b4660', p: '#38344a', glasses: 1, hat: 'top', hc: '#2f2b3f' },
  spirit: { sk: '#eef6ff', h: '#d6e8ff', hs: 'long', c: '#cfe6ff', d: 1, hat: 'halo' },
  matchgirl: { sk: '#ffdcc2', h: '#d9953d', hs: 'braids', c: '#8a7a9c', d: 1, shawl: '#c9667a' },
  ginger: { sk: '#c8803f', h: '#c8803f', hs: 'none', c: '#c8803f', p: '#c8803f', icing: 1 },
};
export const PEOPLE = Object.keys(SPEC);

const HairBack = ({ hs, h }) => {
  switch (hs) {
    case 'long': return <path d="M-32 -106Q-36 -140 0 -140T32 -106Q40 -66 34 -44Q18 -38 0 -40Q-18 -38 -34 -44Q-40 -66 -32 -106z" fill={h} />;
    case 'bob': return <path d="M-35 -76Q-40 -140 0 -140T35 -76Q20 -70 0 -72T-35 -76z" fill={h} />;
    case 'curls': return <g fill={h}>{[[-27, -120], [-34, -102], [-32, -84], [-24, -70], [27, -120], [34, -102], [32, -84], [24, -70], [-12, -134], [12, -134]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="13" />)}</g>;
    case 'braids': return <g fill={h}><circle cx="0" cy="-107" r="33" />{[-1, 1].map((s) => <g key={s}><circle cx={s * 33} cy="-84" r="8.5" /><circle cx={s * 35} cy="-71" r="8" /><circle cx={s * 35} cy="-59" r="7" /><circle cx={s * 35} cy="-51" r="4" fill="#ff6f91" /></g>)}</g>;
    case 'bun': return <g fill={h}><circle cx="0" cy="-141" r="13" /><circle cx="0" cy="-107" r="33" /></g>;
    case 'wild': return <path d="M-34 -84L-46 -96L-36 -106L-44 -122L-28 -124L-26 -142L-8 -134L4 -146L14 -133L30 -138L30 -122L44 -116L36 -104L46 -92L34 -84z" fill={h} />;
    case 'none': return null;
    default: return <circle cx="0" cy="-108" r="32" fill={h} />;
  }
};

const HairFront = ({ hs, h }) => {
  if (hs === 'none') return null;
  if (hs === 'short' || hs === 'wild') return <path d="M-31 -100Q-32 -134 0 -134T31 -100Q24 -114 12 -117Q4 -110 -10 -117Q-24 -114 -31 -100z" fill={h} />;
  if (hs === 'bangs' || hs === 'bob') return <path d="M-31 -96Q-34 -134 0 -134T31 -96Q28 -110 18 -112Q0 -108 -18 -112Q-28 -110 -31 -96z" fill={h} />;
  return <path d="M-31 -96Q-34 -134 0 -134T31 -96Q28 -116 2 -122Q-26 -116 -31 -96z" fill={h} />;
};

export const Person = ({ k, mood = 'happy', c: over, hat, hc, arms = 'down', headOnly, nohat, hs }) => {
  const s = hs ? { ...SPEC[k], hs } : SPEC[k];
  const c = over || s.c;
  const hatOn = nohat ? null : hat || s.hat;
  const head = (
    <g>
      {s.hood && <path d="M-41 -66Q-52 -148 0 -148T41 -66Q20 -54 0 -56T-41 -66z" fill={s.hood} />}
      <HairBack hs={s.hs} h={s.h} />
      {s.ears && <path d="M-28 -104l-20 -10 12 22zM28 -104l20 -10 -12 22z" fill={s.sk} />}
      <ellipse cy="-100" rx="30" ry="29" fill={s.sk} />
      <HairFront hs={s.hs} h={s.h} />
      {s.hood && <path d="M-41 -66Q-52 -148 0 -148T41 -66Q34 -74 33 -96Q30 -134 0 -134T-33 -96Q-34 -74 -41 -66z" fill={s.hood} />}
      <Eyes mood={mood} dx={11} y={-98} r={4.2} />
      <Cheeks dx={18} y={-88} />
      {s.beard && <path d="M-29 -94Q-30 -60 0 -56T29 -94Q22 -84 10 -87Q0 -92 -10 -87Q-22 -84 -29 -94z" fill={s.beard} />}
      <Mouth mood={mood} y={s.beard ? -81 : -85} w={6} />
      {k === 'witch' && <path d="M-3 -94q8 6 3 9q-5 0 -5 -3z" fill="#aac07f" />}
      {s.glasses && <g fill="rgba(255,255,255,.3)" stroke="#5a4a6b" strokeWidth="2"><circle cx="-11" cy="-98" r="8.5" /><circle cx="11" cy="-98" r="8.5" /><path d="M-2.5 -98h5" /></g>}
      {s.icing && <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><path d="M-22 -118q5 -6 10 0t11 0 11 0 11 0" /></g>}
      {s.bow && !hatOn && <g transform="translate(17 -128) rotate(22) scale(.8)"><Hat hat="bow" color={s.bow} /></g>}
      {hatOn && <g transform="translate(0 -125)"><Hat hat={hatOn} color={hc || s.hc} /></g>}
      {s.helmet && <circle cy="-102" r="44" fill="#bfe4ff" fillOpacity=".35" stroke="#fff" strokeWidth="6" />}
    </g>
  );
  if (headOnly) return head;
  const up = arms === 'up';
  const arm = (side) => (
    <g transform={`translate(${side * 18} -64) rotate(${side * (up ? -145 : -30)})`}>
      <rect x="-7" y="-4" width="14" height="30" rx="7" fill={s.top || c} /><circle cy="29" r="7" fill={s.sk} />
      {s.wand && side === 1 && <g transform="translate(0 30) rotate(-60)"><path d="M0 0v28" stroke="#c98f3a" strokeWidth="3.6" strokeLinecap="round" /><path d="M0 24l4 8 9 1 -6.500 6 2 9 -8.500 -4 -8.500 4 2 -9 -6.500 -6 9 -1z" fill="#ffd84d" /></g>}
    </g>
  );
  return (
    <g transform={s.tiny ? 'scale(.78)' : undefined}>
      {s.wings && <g className="st-flutter" fill={s.wings} stroke="#fff" strokeWidth="2" opacity=".9"><path d="M-6 -62Q-62 -112 -66 -66Q-62 -40 -8 -52Q-48 -30 -36 -14Q-16 -12 -4 -46z" /><path d="M6 -62Q62 -112 66 -66Q62 -40 8 -52Q48 -30 36 -14Q16 -12 4 -46z" /></g>}
      {s.cape && <path d="M-22 -72Q-44 -30 -40 -6H40Q44 -30 22 -72z" fill={s.cape} />}
      {s.tail ? (
        <g><path d="M-20 -46Q-26 -10 6 -4Q26 0 34 -14Q48 -28 56 -18Q54 0 40 4Q46 16 34 22Q24 12 14 8Q-30 6 -26 -46z" fill={s.tail} /><path d="M-24 -46Q0 -36 24 -46L20 -72H-20z" fill={s.tail} /><path d="M-20 -72H20L17 -56Q0 -50 -17 -56z" fill={c} /></g>
      ) : (
        <g>
          {s.d ? <path d="M-13 -16v14M13 -16v14" stroke={s.sk} strokeWidth="9" /> : <path d="M-10 -32v26M10 -32v26" stroke={s.p || c} strokeWidth="15" />}
          <path d="M-20 -1q0 -8 10 -8h6v8zM20 -1q0 -8 -10 -8h-6v8z" fill={s.icing ? s.sk : '#4a3440'} />
          {s.d
            ? <path d="M-17 -72Q0 -78 17 -72Q22 -40 38 -14Q0 -4 -38 -14Q-22 -40 -17 -72z" fill={c} />
            : <path d="M-19 -70Q0 -78 19 -70Q25 -46 21 -26Q0 -20 -21 -26Q-25 -46 -19 -70z" fill={c} />}
          {s.top && <path d="M-17 -72Q0 -78 17 -72L19 -48Q0 -42 -19 -48z" fill={s.top} />}
          {s.petals && <path d="M-36 -14q8 14 14 1q7 13 15 1q7 13 15 0q8 12 14 -1q9 11 14 -2" fill={c} />}
          {s.sparkle && <g fill="#fff"><circle cx="-14" cy="-28" r="2.4" /><circle cx="10" cy="-22" r="2.4" /><circle cx="0" cy="-42" r="2.4" /><circle cx="20" cy="-34" r="2" /></g>}
          {s.apron && <path d="M-12 -52H12L18 -18Q0 -12 -18 -18z" fill="#fff" opacity=".92" />}
          {s.armor && <g><path d="M-19 -70Q0 -78 19 -70L20 -44Q0 -36 -20 -44z" fill="#c9cede" /><path d="M-19 -58Q0 -50 19 -58M0 -72V-41" stroke="#98a0b8" strokeWidth="2.5" fill="none" /></g>}
          {s.shawl && <path d="M-24 -68Q0 -78 24 -68L6 -42L0 -50L-6 -42z" fill={s.shawl} />}
          {s.dots && <g fill="#fff"><circle cx="-10" cy="-58" r="3" /><circle cx="9" cy="-50" r="3" /><circle cx="-5" cy="-38" r="3" /><circle cx="12" cy="-34" r="3" /></g>}
          {s.belt && <g><path d="M-22 -40Q0 -34 22 -40v8Q0 -26 -22 -32z" fill="#33283f" /><rect x="-6" y="-41" width="12" height="11" rx="2" fill="#ffd45e" /></g>}
          {s.icing && <g fill="#fff"><circle cy="-60" r="3.6" /><circle cy="-47" r="3.6" /><path d="M-22 -30q5 5 10 0t11 0 11 0 11 0" stroke="#fff" strokeWidth="3" fill="none" /></g>}
          {s.helmet && <g><rect x="-11" y="-60" width="22" height="16" rx="3" fill="#5a7fd6" /><circle cx="-4" cy="-52" r="2.6" fill="#ff6f61" /><circle cx="4" cy="-52" r="2.6" fill="#ffd84d" /></g>}
        </g>
      )}
      {arm(-1)}{arm(1)}
      {head}
    </g>
  );
};
