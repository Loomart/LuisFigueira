import { useState } from 'react';
import { ROLES } from '../../../games/wolfVillage/roles';
import { alive, canVote, isWolf, secretOf } from '../../../games/wolfVillage/engine';
import { useWv } from './hooks';

// Piezas compartidas de «La aldea de los lobos»: el paisaje, el corro de vecinos y las cartas.

const TREES = [6, 13, 19, 79, 86, 94];
const HOUSES = [[27, 9, 7], [37, 8, 9], [47, 11, 12], [59, 8, 8], [68, 9, 7]];
export const Scene = ({ day }) => (
  <svg className={`wv-scene${day ? ' is-day' : ''}`} viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle className="wv-orb" cx="80" cy="13" r="6.5" />
    {!day && <><circle className="wv-crater" cx="78" cy="11.5" r="1.2" /><circle className="wv-crater" cx="82" cy="15" r="1.7" /></>}
    <path className="wv-hill-far" d="M0 42 Q14 30 30 38 T62 35 T100 39 V60 H0Z" />
    {TREES.map((x) => <path key={x} className="wv-tree" d={`M${x} 34 l3.4 7 h-2 l3 6 h-8.8 l3-6 h-2Z`} />)}
    <path className="wv-hill" d="M0 50 Q25 43 50 47 T100 48 V60 H0Z" />
    {HOUSES.map(([x, w, h]) => (
      <g key={x}>
        <path className="wv-house" d={`M${x} 50 v${-h} l${w / 2} ${-w * 0.55} l${w / 2} ${w * 0.55} v${h}Z`} />
        <rect className="wv-window" x={x + w * 0.22} y={50 - h * 0.72} width="1.5" height="1.9" />
        <rect className="wv-window" x={x + w * 0.6} y={50 - h * 0.72} width="1.5" height="1.9" />
      </g>
    ))}
  </svg>
);

// Asientos repartidos por igual a lo largo de un cuadrado de esquinas muy redondas (en % del corro).
const seatSpots = (n) => {
  const at = (a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const r = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25;
    return [50 + 41 * r * c, 50 + 41 * r * s];
  };
  const steps = 720;
  const pts = Array.from({ length: steps + 1 }, (_, i) => at(-Math.PI / 2 + (i / steps) * Math.PI * 2));
  const len = [0];
  for (let i = 1; i <= steps; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  let k = 0;
  return Array.from({ length: n }, (_, i) => {
    while (len[k] < (len[steps] * i) / n) k++;
    return pts[k];
  });
};

/** Lo que el jugador en solitario sabe de cada vecino (manada, amor, cartas vistas). */
const hintFor = (s, me, i) => {
  const p = s.players[i];
  if (me < 0 || i === me || !p.alive) return null;
  const mine = s.players[me];
  if (!mine.alive) return ROLES[p.role].emoji;
  if (s.notes?.[i]) return ROLES[s.notes[i]].emoji;
  if (isWolf(mine) && isWolf(p)) return '🐺';
  if (p.role === 'trustedVillager') return ROLES.trustedVillager.emoji;
  if (['sisters', 'brothers'].includes(mine.role) && p.role === mine.role) return ROLES[p.role].emoji;
  return null;
};

/**
 * El corro de vecinos. Con `onPick`, los asientos de `can` se pueden tocar.
 * `counts`: votos en contra por asiento. `marks`: asientos resaltados (elegidos).
 */
export const Ring = ({ s, me = -1, can = [], marks = [], counts, onPick, children, secret = false }) => {
  const { t } = useWv();
  const spots = seatSpots(s.players.length);
  const day = s.step.id !== 'deal' && !secret;
  const voters = day && s.voters ? canVote(s) : null;
  return (
    <div className={`wv-ring${s.players.length > 12 ? ' is-crowded' : ''}`} role="group" aria-label={t('circle')}>
      {s.players.map((p, i) => {
        const [x, y] = spots[i];
        const pickable = !!onPick && can.includes(i);
        const dead = !p.alive;
        const shown = dead ? s.log.find((d) => d.seat === i)?.role : null;
        const noVote = p.alive && (p.revealed || (voters && !voters.includes(i)));
        const hint = hintFor(s, me, i);
        const loved = me >= 0 && s.players[me].lover === i;
        const badges = [
          s.sheriff === i && ['⭐', t('badge.sheriff')],
          s.ravenOn === i && p.alive && !secret && ['📜', t('badge.raven')],
          noVote && ['🚫', t('badge.noVote')],
          p.group === 1 && ['☀️', t('badge.sun')],
          p.group === 2 && ['🌙', t('badge.moon')],
          loved && ['❤️', ''],
        ].filter(Boolean);
        const label = [p.name, dead && t('badge.dead'), shown && t(`roles.${shown}.name`), ...badges.map((b) => b[1])].filter(Boolean).join(', ');
        return (
          <button
            key={i} type="button" style={{ left: `${x}%`, top: `${y}%` }} disabled={!pickable} aria-pressed={pickable ? marks.includes(i) : undefined}
            className={`wv-seat${dead ? ' is-dead' : ''}${pickable ? ' can-pick' : ''}${marks.includes(i) ? ' is-on' : ''}${i === me ? ' is-me' : ''}`}
            aria-label={label} onClick={() => onPick?.(i)}
          >
            <span className="wv-face" aria-hidden="true">{dead ? (shown ? ROLES[shown].emoji : '🪦') : p.face}</span>
            {hint && <span className="wv-hint" aria-hidden="true">{hint}</span>}
            {badges.length > 0 && <span className="wv-badges" aria-hidden="true">{badges.map((b) => b[0]).join('')}</span>}
            {counts?.[i] > 0 && <span className="wv-count" aria-hidden="true">{counts[i]}</span>}
            <span className="wv-name">{p.name}</span>
          </button>
        );
      })}
      <div className="wv-center">{children}</div>
    </div>
  );
};

export const RoleCard = ({ role, onClick, on, small }) => {
  const { t } = useWv();
  const Tag = onClick ? 'button' : 'div';
  const { emoji, side } = ROLES[role];
  return (
    <Tag type={onClick ? 'button' : undefined} className={`wv-card wv-${side}${small ? ' is-small' : ''}${on ? ' is-on' : ''}`} onClick={onClick}>
      <span className="wv-card-pic" aria-hidden="true">{emoji}</span>
      <span className="wv-card-body">
        <strong>{t(`roles.${role}.name`)}</strong>
        <small className="wv-card-side">{t(`sides.${side}.name`)}</small>
        {!small && <span className="wv-card-text">{t(`roles.${role}.text`)}</span>}
      </span>
    </Tag>
  );
};

/** La carta de un jugador y lo que ha cambiado en secreto. */
export const SecretCard = ({ s, seat }) => {
  const { t, list } = useWv();
  const x = secretOf(s, seat);
  const name = (i) => s.players[i].name;
  const pack = s.mode === 'solo' && isWolf(s.players[seat]) ? alive(s).filter((i) => i !== seat && isWolf(s.players[i])) : [];
  const lines = [
    x.infected && ['🦠', t('secret.infected')],
    x.turned && ['🐺', t('secret.turned')],
    x.lover !== null && ['❤️', t('secret.lover', { name: name(x.lover) })],
    x.model !== null && !x.turned && ['🌿', t('secret.model', { name: name(x.model) })],
    x.charmed && ['🪈', x.charmed.length ? t('secret.charmed', { names: list(x.charmed.map(name)) }) : t('secret.charmedAlone')],
    pack.length > 0 && ['🐺', t('secret.pack', { names: list(pack.map(name)) })],
  ].filter(Boolean);
  return (
    <div className="wv-secret">
      <RoleCard role={x.role} />
      {lines.map(([e, text]) => <p key={text} className="wv-note"><span aria-hidden="true">{e}</span> {text}</p>)}
    </div>
  );
};

/** Tapa que solo deja ver lo de dentro mientras se mantiene pulsada. */
export const HoldToSee = ({ children, onSeen }) => {
  const { t } = useWv();
  const [open, setOpen] = useState(false);
  const show = () => { setOpen(true); onSeen?.(); };
  const hide = () => setOpen(false);
  return (
    <div className="wv-hold">
      {open ? children : <div className="wv-card-back" aria-hidden="true">🌕</div>}
      <button
        type="button" className="wv-go" onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); show(); }} onPointerUp={hide} onPointerCancel={hide}
        onLostPointerCapture={hide} onContextMenu={(e) => e.preventDefault()} onBlur={hide}
        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(); } }} onKeyUp={hide}
      >
        👁️ {t('deal.hold')}
      </button>
    </div>
  );
};

/** Pasa el aparato: cada persona mira su carta. */
export const PassAround = ({ s, title, onDone }) => {
  const { t } = useWv();
  const [open, setOpen] = useState(null);
  const [seen, setSeen] = useState([]);
  const all = alive(s);
  const see = (i) => setSeen((l) => (l.includes(i) ? l : [...l, i]));
  const name = open === null ? '' : s.players[open].name;
  const trusted = s.players.filter((p) => p.role === 'trustedVillager').map((p) => p.name);
  const deal = s.step.id === 'deal';
  return (
    <>
      <Ring s={s} can={open === null ? all : []} marks={seen} onPick={setOpen} secret>
        <span className="wv-center-pic" aria-hidden="true">🤫</span>
        <span>{seen.length}/{all.length}</span>
      </Ring>
      <div className="wv-panel">
        {open === null ? (
          <>
            <p className="wv-ask">{title}</p>
            {deal && trusted.map((n) => <p key={n} className="wv-note">🕊️ {t('deal.trusted', { name: n })}</p>)}
            {deal && s.players[0].group > 0 && <p className="wv-note">👁️ {t('deal.groups')}</p>}
            {deal && s.stage.length > 0 && <p className="wv-note">🎬 {t('deal.stage')} {s.stage.map((r) => `${ROLES[r].emoji} ${t(`roles.${r}.name`)}`).join(' · ')}</p>}
            <button type="button" className="wv-go" disabled={seen.length < all.length} onClick={onDone}>{t('deal.all')}</button>
          </>
        ) : (
          <>
            <p className="wv-ask">{t('deal.pass', { name })}</p>
            <HoldToSee key={open} onSeen={() => see(open)}><SecretCard s={s} seat={open} /></HoldToSee>
            <button type="button" className="wv-ghost" onClick={() => setOpen(null)}>{t('deal.done')}</button>
          </>
        )}
      </div>
    </>
  );
};
