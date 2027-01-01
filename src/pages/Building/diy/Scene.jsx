import { useMemo } from 'react';
import { sceneOf } from '../../../lib/building/diy/paint';

const pct = (v, from, size) => `${((v - from) / size) * 100}%`;

/** Dibujo de un proyecto en una fase del montaje. Las cotas van en HTML para que se lean igual en el móvil. */
const Scene = ({ model, stage, yaw, mark, dims, label, fmt }) => {
  const { shapes, lines, box } = useMemo(() => sceneOf(model, { stage, yaw, mark, dims }), [model, stage, yaw, mark, dims]);
  const [x, y, w, h] = box;
  return (
    <div className="dy-scene" style={{ aspectRatio: `${w} / ${h}`, maxWidth: `calc(var(--dy-h) * ${(w / h).toFixed(3)})` }}>
      <svg viewBox={box.map((v) => v.toFixed(1)).join(' ')} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        {shapes.map((s, i) => <path key={i} d={s.d} fill={s.fill} stroke={s.stroke} strokeWidth={s.w} opacity={s.o} />)}
        {lines.map((l) => <path key={l.id} className="dy-dim" d={`M${l.p.join(' ')}L${l.q.join(' ')}`} />)}
      </svg>
      {lines.map((l) => <span key={l.id} style={{ left: pct((l.p[0] + l.q[0]) / 2, x, w), top: pct((l.p[1] + l.q[1]) / 2, y, h) }}>{fmt(l.value)}</span>)}
    </div>
  );
};

export default Scene;
