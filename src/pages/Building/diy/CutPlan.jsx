import { SHEET } from '../../../lib/building/diy/projects';

/** Barras y tableros con los cortes marcados; los que se cortan igual se dibujan una vez. */
const CutPlan = ({ plan, rows, d, f }) => {
  const letter = (key) => rows.find((r) => r.key === key)?.letter;
  return (
    <div className="dy-cuts">
      {plan.timber.map((t) => {
        const bars = [];
        t.bars.forEach((b) => {
          const cuts = b.pieces.map((p) => ({ letter: letter(`${t.mat}|${p.name}|${p.len}`), len: p.len }));
          const key = cuts.map((c) => c.letter).join('');
          const same = bars.find((x) => x.key === key);
          if (same) same.n += 1; else bars.push({ key, cuts, n: 1 });
        });
        return (
          <div key={t.mat} className="dy-stock">
            <p>{d('barTitle', { name: d(`mats.${t.mat}`), len: f.num(t.bar / 100) })}</p>
            {bars.map((b) => (
              <div key={b.key} className="dy-bar-row">
                <div className="dy-bar">{b.cuts.map((c, i) => <span key={i} style={{ width: `${(c.len / t.bar) * 100}%` }}>{c.letter}</span>)}</div>
                <b>{b.n > 1 && `× ${b.n}`}</b>
              </div>
            ))}
          </div>
        );
      })}
      {plan.sheets.length > 0 && (
        <div className="dy-stock">
          <p>{d('mats.sheet')}</p>
          <div className="dy-sheets">
            {plan.sheets.map((s, i) => (
              <div key={i} className="dy-sheet" style={{ aspectRatio: `${SHEET.w} / ${SHEET.h}` }}>
                {s.pieces.map((p, k) => (
                  <span key={k} style={{ left: `${(p.x / SHEET.w) * 100}%`, top: `${(p.y / SHEET.h) * 100}%`, width: `${(p.w / SHEET.w) * 100}%`, height: `${(p.h / SHEET.h) * 100}%` }}>{letter(`sheet|${p.name}|${p.w}|${p.h}`)}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CutPlan;
