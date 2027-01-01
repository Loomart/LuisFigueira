import { useTranslation } from 'react-i18next';
import { HOME_KW, PUBLIC_KW, chargePlan } from '../../lib/fuel/charging';
import { readNumber } from '../../lib/fuel/stations';

const Num = ({ id, label, unit, hint, value, onChange }) => (
  <div className="fu-field">
    <label htmlFor={`fu-${id}`}>{label}</label>
    <span className="fu-unit">
      <input id={`fu-${id}`} type="text" inputMode="decimal" maxLength={7} value={value} onChange={(e) => onChange({ [id]: e.target.value })} aria-describedby={hint ? `fu-${id}-hint` : undefined} />
      <i>{unit}</i>
    </span>
    {hint && <small id={`fu-${id}-hint`}>{hint}</small>}
  </div>
);

/** Calculadora: cuánto tarda en cargar la batería con la potencia de un cargador. */
const Charging = ({ car, dc, onChange, f }) => {
  const { t } = useTranslation();
  const a = (key, o) => t(`fuel.charging.${key}`, o);
  const v = Object.fromEntries(Object.entries(car).map(([k, s]) => [k, readNumber(s)]));
  const plan = chargePlan({ ...v, dc });
  // Al cambiar la potencia a mano ya no se sabe el conector.
  const change = (patch) => onChange('kw' in patch ? { dc: undefined, ...patch } : patch);
  const set = (id) => ({ id, value: car[id].replace('.', f.point), onChange: change });
  const ready = plan?.hours ? new Date(Date.now() + plan.hours * 36e5) : null;

  return (
    <div className="fu-charging">
      <div className="fu-kw" role="group" aria-label={a('charger')}>
        {[...HOME_KW, ...PUBLIC_KW].map((kw) => (
          <button key={kw} type="button" aria-pressed={v.kw === kw} className={v.kw === kw ? 'is-on' : ''} onClick={() => change({ kw: String(kw) })}>
            <strong>{f.num(kw)} kW</strong><small>{a(`presets.${String(kw).replace('.', '_')}`)}</small>
          </button>
        ))}
      </div>
      <div className="fu-fields">
        <Num {...set('kw')} label={a('kw')} unit="kW" hint={a('kwHint')} />
        <Num {...set('battery')} label={a('battery')} unit="kWh" hint={a('batteryHint')} />
        <Num {...set('from')} label={a('from')} unit="%" />
        <Num {...set('to')} label={a('to')} unit="%" />
      </div>
      <details className="fu-details">
        <summary>{a('more')}</summary>
        <div className="fu-fields">
          <Num {...set('carAc')} label={a('carAc')} unit="kW" hint={a('carAcHint')} />
          <Num {...set('carDc')} label={a('carDc')} unit="kW" hint={a('carDcHint')} />
          <Num {...set('price')} label={a('price')} unit="€/kWh" hint={a('priceHint')} />
          <Num {...set('use')} label={a('use')} unit="kWh/100 km" />
        </div>
      </details>

      <div className="fu-answer" aria-live="polite">
        {!plan && <p>{a('missing')}</p>}
        {plan?.noDc && <p>{a('noDc')}</p>}
        {plan?.hours > 0 && (
          <>
            <p className="fu-time"><strong>{f.hours(plan.hours)}</strong> {a('result', { from: f.num(v.from), to: f.num(v.to) })}</p>
            <p>{a('ready', { time: f.moment(ready) })}</p>
            <dl>
              <div><dt>{a('grid')}</dt><dd>{f.num(plan.grid)} kWh</dd></div>
              {plan.cost !== null && <div><dt>{a('cost')}</dt><dd>{f.money(plan.cost)}</dd></div>}
              {plan.km !== null && <div><dt>{a('range')}</dt><dd>{f.int(plan.km)} km</dd></div>}
            </dl>
            {plan.carLimits && <p className="fu-note">{a(plan.dc ? 'limitDc' : 'limitAc', { kw: f.num(plan.power) })}</p>}
          </>
        )}
      </div>
      <p className="fu-note">{a('note')}</p>
    </div>
  );
};

export default Charging;
