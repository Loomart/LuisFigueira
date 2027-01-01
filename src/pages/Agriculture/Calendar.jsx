import { useTranslation } from 'react-i18next';
import { MONTH_DAYS } from '../../lib/agriculture/climate';
import { dayOfYear } from '../../lib/agriculture/weather';

/** Trozos (en % del año) de un periodo que puede cruzar el fin de año. */
const pieces = (from, to) => {
  const a = Math.round(from); const b = Math.max(Math.round(to), a + 3);
  if (b - a >= 364) return [[0, 100]];
  const start = ((((a - 1) % 365) + 365) % 365); const end = start + (b - a);
  const pc = (d) => (d / 365) * 100;
  return end <= 365 ? [[pc(start), pc(end - start)]] : [[pc(start), pc(365 - start)], [0, pc(end - 365)]];
};
const monthPieces = (flags) => {
  const out = [];
  let start = 0;
  flags.forEach((on, m) => {
    const w = (MONTH_DAYS[m] / 365) * 100;
    if (on && m > 0 && flags[m - 1]) out[out.length - 1][1] += w; // meses seguidos, una sola barra
    else if (on) out.push([start, w]);
    start += w;
  });
  return out;
};

/** Calendario del año: siembra, floración, riego, podas, cosecha y meses de riesgo. */
const Calendar = ({ result, f }) => {
  const { t } = useTranslation();
  const { crop, plan, months, climate } = result;
  const k = `agriculture.crops.${crop.id}`;
  const range = (a, b) => `${f.day(a)} – ${f.day(b)}`;
  const rows = [];
  if (crop.group === 'tree') {
    rows.push({ id: 'planting', cls: 'plant', label: t('agriculture.calendar.planting'), parts: pieces(crop.evergreen ? 75 : 330, crop.evergreen ? 130 : 425), text: crop.evergreen ? range(75, 130) : range(330, 425) });
    rows.push({ id: 'bloom', cls: 'bloom', label: t('agriculture.calendar.bloom'), parts: pieces(plan.bloom - 8, plan.bloom + 12), text: range(plan.bloom - 8, plan.bloom + 12) });
  } else {
    rows.push({ id: 'soil', cls: 'soil', label: t('agriculture.calendar.soil'), parts: pieces(plan.plant - 30, plan.plant - 8), text: range(plan.plant - 30, plan.plant - 8) });
    rows.push({ id: 'planting', cls: 'plant', label: t(crop.seed || crop.group === 'field' ? 'agriculture.calendar.sowing' : 'agriculture.calendar.planting'), parts: pieces(plan.plant - 7, plan.plant + 10), text: range(plan.plant - 7, plan.plant + 10) });
  }
  const watered = months.filter((m) => m.mm > 2);
  if (watered.length) rows.push({ id: 'water', cls: 'water', label: t('agriculture.calendar.water'), parts: monthPieces(months.map((m) => m.mm > 2)), text: watered.map((m) => f.month(m.month)).join(', ') });
  plan.pruning.forEach((p) => rows.push({ id: p.id, cls: 'prune', label: t(`${k}.pruning.${p.id}.title`), parts: pieces(p.from, p.to), text: range(p.from, p.to) }));
  rows.push({ id: 'harvest', cls: 'harvest', label: t('agriculture.calendar.harvest'), parts: pieces(...plan.harvest), text: range(...plan.harvest) });
  [['frost', climate.frostMonths], ['heat', climate.heatMonths]].forEach(([id, list]) => {
    const risky = list.map((v) => v >= 0.1);
    if (risky.some(Boolean)) rows.push({ id, cls: id, label: t(`agriculture.calendar.${id}`), parts: monthPieces(risky), text: risky.flatMap((on, m) => (on ? [f.month(m)] : [])).join(', ') });
  });
  const now = new Date();
  const today = ((dayOfYear(`${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`) - 0.5) / 365) * 100;

  return (
    <div className="ag-cal">
      <div className="ag-cal-row ag-cal-head" aria-hidden="true">
        <span />
        <div className="ag-cal-track">
          {MONTH_DAYS.map((d, m) => <span key={m} style={{ width: `${(d / 365) * 100}%` }}><b>{f.month(m)}</b><i>{f.month(m).slice(0, 1)}</i></span>)}
        </div>
      </div>
      <ul>
        {rows.map((r) => (
          <li key={r.id} className="ag-cal-row">
            <span className="ag-cal-label">{r.label}<small>{r.text}</small></span>
            <div className="ag-cal-track" aria-hidden="true">
              {r.parts.map(([l, w]) => <i key={l} className={`ag-bar ag-bar-${r.cls}`} style={{ left: `${l}%`, width: `${w}%` }} />)}
              <em style={{ left: `${today}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="ag-note">{t('agriculture.calendar.note')}</p>
    </div>
  );
};

export default Calendar;
