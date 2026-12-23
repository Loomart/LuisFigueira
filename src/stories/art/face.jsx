// Cara común de todos los personajes: ojos, mofletes y boca según el ánimo.
const INK = '#2b2440';

export const Eyes = ({ mood = 'happy', dx = 13, y = 0, r = 4.6 }) => {
  if (mood === 'sleep') {
    return (
      <g fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round">
        <path d={`M${-dx - 6} ${y}q6 6 12 0M${dx - 6} ${y}q6 6 12 0`} />
      </g>
    );
  }
  if (mood === 'joy') {
    return (
      <g fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round">
        <path d={`M${-dx - 6} ${y + 3}q6 -9 12 0M${dx - 6} ${y + 3}q6 -9 12 0`} />
      </g>
    );
  }
  const R = mood === 'wow' ? r * 1.35 : r;
  return (
    <g>
      {[-dx, dx].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={R} ry={R * 1.15} fill={INK} />
          <circle cx={x + R * 0.35} cy={y - R * 0.45} r={R * 0.36} fill="#fff" />
        </g>
      ))}
      {mood === 'angry' && <path d={`M${-dx - 7} ${y - 11}l12 5M${dx + 7} ${y - 11}l-12 5`} stroke={INK} strokeWidth="3" strokeLinecap="round" />}
      {mood === 'sad' && <path d={`M${-dx - 6} ${y - 8}l10 -4M${dx + 6} ${y - 8}l-10 -4`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />}
      {mood === 'sad' && <path d={`M${dx + 4} ${y + 6}q4 7 0 9q-4 -2 0 -9`} fill="#6ec6ff" />}
    </g>
  );
};

export const Mouth = ({ mood = 'happy', y = 0, w = 7 }) => {
  if (mood === 'wow') return <ellipse cx="0" cy={y + 3} rx="4.5" ry="5.5" fill="#8c2f45" />;
  if (mood === 'joy') return <path d={`M${-w} ${y}h${2 * w}q0 ${w * 1.3} ${-w} ${w * 1.3}t${-w} ${-w * 1.3}z`} fill="#8c2f45" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />;
  const curve = mood === 'sad' || mood === 'angry' ? -5 : mood === 'sleep' ? 2.5 : 6;
  return <path d={`M${-w} ${y + (curve < 0 ? 5 : 0)}q${w} ${curve} ${2 * w} 0`} fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />;
};

export const Cheeks = ({ dx = 20, y = 9, fill = '#ff7f8a', o = 0.42 }) => (
  <g fill={fill} opacity={o}><ellipse cx={-dx} cy={y} rx="6" ry="4" /><ellipse cx={dx} cy={y} rx="6" ry="4" /></g>
);

/** Gorros y coronas. El origen es la coronilla. */
export const Hat = ({ hat, color = '#e23b4e' }) => {
  switch (hat) {
    case 'crown': return <g><path d="M-19 2l-4 -24 12 11 11 -17 11 17 12 -11 -4 24z" fill="#ffc93c" stroke="#e39a12" strokeWidth="2" strokeLinejoin="round" /><circle cx="0" cy="-5" r="3" fill="#e23b6d" /><circle cx="-11" cy="-4" r="2.2" fill="#3aa0ff" /><circle cx="11" cy="-4" r="2.2" fill="#3aa0ff" /></g>;
    case 'tiara': return <g><path d="M-18 2q18 -12 36 0l-3 -8 -8 3 -7 -12 -7 12 -8 -3z" fill="#ffd45e" stroke="#e39a12" strokeWidth="1.4" /><circle cx="0" cy="-5" r="2.6" fill="#ff6fae" /></g>;
    case 'cone': return <g><path d="M-20 4L2 -46L22 4z" fill={color} /><circle cx="2" cy="-46" r="5" fill="#fff" /><path d="M-20 4q21 9 42 0" stroke="#fff" strokeWidth="4" fill="none" opacity=".7" /></g>;
    case 'witch': return <g><path d="M-18 2L6 -50L20 2z" fill={color} /><ellipse cx="0" cy="3" rx="37" ry="7" fill={color} /><path d="M-17 -2q17 7 36 0l-2 -7q-16 6 -31 0z" fill="#ffb02e" /></g>;
    case 'straw': return <g><ellipse cx="0" cy="3" rx="38" ry="8" fill="#eec15d" /><path d="M-20 2q0 -23 20 -23t20 23z" fill="#f7d27a" /><path d="M-20 1q20 7 40 0v-6q-20 7 -40 0z" fill={color} /></g>;
    case 'beanie': return <g><path d="M-29 8q0 -31 29 -31t29 31z" fill={color} /><rect x="-31" y="3" width="62" height="10" rx="5" fill="#fff" opacity=".85" /><circle cx="0" cy="-25" r="7" fill="#fff" /></g>;
    case 'night': return <g><path d="M-28 8q2 -30 30 -29q26 -2 40 26q-14 -9 -20 -2l6 5z" fill={color} /><circle cx="43" cy="6" r="6" fill="#fff" /><rect x="-30" y="3" width="58" height="9" rx="4.5" fill="#fff" /></g>;
    case 'bonnet': return <g><path d="M-37 20q-6 -44 37 -44t37 44q-12 -20 -37 -20t-37 20z" fill="#fff" stroke="#d9d3ea" strokeWidth="2" /><path d="M-9 -20l9 6 9 -6 0 12 -9 -6 -9 6z" fill={color} /></g>;
    case 'feather': return <g><ellipse cx="0" cy="3" rx="37" ry="8" fill={color} /><path d="M-20 2q-2 -24 20 -22t21 22z" fill={color} /><path d="M14 -4q12 -34 34 -30q-6 20 -34 30" fill="#fff" /><path d="M-20 1q20 7 41 0v-5q-20 6 -41 0z" fill="#ffd45e" /></g>;
    case 'top': return <g><rect x="-17" y="-32" width="34" height="34" rx="3" fill={color} /><ellipse cx="0" cy="3" rx="28" ry="6" fill={color} /><rect x="-17" y="-8" width="34" height="6" fill="#ffd45e" /></g>;
    case 'party': return <g><path d="M-14 4L0 -34L14 4z" fill={color} /><path d="M-9 -9l16 -5M-12 0l22 -6" stroke="#fff" strokeWidth="3" /><circle cx="0" cy="-35" r="5" fill="#ffd45e" /></g>;
    case 'bow': return <g fill={color}><path d="M0 0l-17 -10v19zM0 0l17 -10v19z" /><circle r="5" /></g>;
    default: return null;
  }
};
