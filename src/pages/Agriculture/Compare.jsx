import { useDeferredValue, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CROPS, withType } from '../../lib/agriculture/crops';
import { buildPlan, canRainfed } from '../../lib/agriculture/model';

const ORDER = { good: 0, fair: 1, poor: 2 };

/** Los veinte cultivos en la misma parcela, con el mejor tipo de planta de cada uno. */
const Compare = ({ input, extra, onPick, f }) => {
  const { t } = useTranslation();
  const a = (key) => t(`agriculture.compare.${key}`);
  const base = useDeferredValue(input);
  const opts = useDeferredValue(extra);
  const rows = useMemo(() => CROPS.map((c) => {
    const water = base.water === 'rainfed' && canRainfed(c, base.zone) ? 'rainfed' : 'irrigated';
    const options = c.types.map((type) => {
      const r = buildPlan({ ...base, crop: c.id, type: type.id, water, price: null, yield: null, channel: withType(c, type.id).direct ? base.channel : 'wholesale' }, 250, opts);
      // En leñosos, media por año de toda la vida de la plantación, con la inversión descontada.
      return { r, yearly: r.orchard ? r.orchard.total[1] / r.orchard.life : r.margin.p50, risk: r.orchard ? 1 - r.orchard.recovered : r.margin.lossProb };
    });
    return { crop: c, ...options.reduce((best, o) => (o.yearly > best.yearly ? o : best)) };
  }).sort((x, y) => ORDER[x.r.fit.level] - ORDER[y.r.fit.level] || y.yearly - x.yearly), [base, opts]);

  return (
    <div className="ag-scroll" tabIndex={0} role="region" aria-label={a('title')}>
      <table className="ag-table ag-compare">
        <thead><tr><th>{a('crop')}</th><th>{a('fit')}</th><th>{a('margin')}</th><th>{a('risk')}</th><th>{a('hours')}</th><th>{a('water')}</th><th>{a('first')}</th></tr></thead>
        <tbody>
          {rows.map(({ crop, r, yearly, risk }) => (
            <tr key={crop.id} className={crop.id === input.crop ? 'is-on' : ''}>
              <th scope="row">
                <button type="button" onClick={() => onPick({ crop: crop.id, type: r.input.type, water: r.input.water, price: null, yield: null })}>
                  <span aria-hidden="true">{crop.icon}</span> {t(`agriculture.crops.${crop.id}.name`)}
                </button>
                <small>{t(`agriculture.crops.${crop.id}.types.${r.input.type}`)}</small>
              </th>
              <td><span className={`ag-fit ag-fit-${r.fit.level}`}>{t(`agriculture.fit.${r.fit.level}`)}</span></td>
              <td>{f.money(yearly)}</td>
              <td>{f.pct(risk)}</td>
              <td>{f.int(r.hours.total)} h</td>
              <td>{f.int(r.water.m3)} m³</td>
              <td>{r.orchard ? t('agriculture.years', { count: r.orchard.firstHarvest }) : t('agriculture.days', { count: r.days.first })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Compare;
