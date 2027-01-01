import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BAG_KG, BUCKET_L } from '../../lib/building/mixes';

const parse = (s) => Number(String(s).trim().replace(',', '.'));

/** Número editable (coma o punto). Vacío o sin sentido = null, y la cuenta espera. */
export const Num = ({ label, unit, value, onChange, hint, children }) => {
  const id = useId();
  const [text, setText] = useState(value ?? '');
  return (
    <div className="bd-field">
      <label htmlFor={id}>{label}</label>
      <span className="bd-unit">
        <input
          id={id} type="text" inputMode="decimal" autoComplete="off" value={text}
          onChange={(e) => {
            setText(e.target.value);
            const n = parse(e.target.value);
            onChange(e.target.value.trim() && Number.isFinite(n) && n >= 0 ? n : null);
          }}
        />
        {unit && <i>{unit}</i>}{children}
      </span>
      {hint && <small>{hint}</small>}
    </div>
  );
};

export const Pick = ({ label, value, options, onChange, hint }) => (
  <label className="bd-field">
    <span>{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select>
    {hint && <small>{hint}</small>}
  </label>
);

/** Botones de elegir uno. `options`: [id, texto, icono]. */
export const Choice = ({ label, value, options, onChange }) => (
  <div className="bd-choice" role="group" aria-label={label}>
    {options.map(([id, text, icon]) => (
      <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>{icon && <span aria-hidden="true">{icon}</span>}{text}</button>
    ))}
  </div>
);

export const Tiles = ({ items }) => (
  <div className="bd-tiles">
    {items.filter(Boolean).map(([label, value, note]) => <div key={label} className="bd-tile"><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>)}
  </div>
);

/** Lo que lleva una masa: kilos, cubos y, en el cemento, sacos. */
export const Batch = ({ batch, f, left = {}, missing = [] }) => {
  const { t } = useTranslation();
  const b = (key, o) => t(`building.${key}`, o);
  return (
    <div className="bd-scroll" tabIndex={0} role="region" aria-label={b('batch.title')}>
      <table className="bd-table">
        <thead><tr><th>{b('batch.material')}</th><th>{b('batch.weight')}</th><th>{b('batch.buckets', { n: BUCKET_L })}</th><th>{b('batch.note')}</th></tr></thead>
        <tbody>
          {Object.entries(batch.materials).map(([id, m]) => (
            <tr key={id} className={missing.includes(id) ? 'is-need' : ''}>
              <th scope="row"><i className={`bd-dot bd-dot-${id}`} aria-hidden="true" />{b(`materials.${id}`)}</th>
              <td>{f.kg(m.kg)}</td>
              <td>{f.small(m.litres / BUCKET_L)}</td>
              <td>{left[id] !== undefined
                ? (left[id] > 0.01 ? b('batch.left', { kg: f.kg(left[id]) }) : b('batch.exact'))
                : m.kg >= 5 && (id === 'cement' || id === 'lime') ? b('batch.bags', { count: Math.ceil(m.kg / BAG_KG - 1e-9), n: BAG_KG })
                  : m.litres >= 200 ? `${f.num(m.litres / 1000)} m³` : ''}</td>
            </tr>
          ))}
          <tr>
            <th scope="row"><i className="bd-dot bd-dot-water" aria-hidden="true" />{b('materials.water')}</th>
            <td>{f.litres(batch.waterMin)} – {f.litres(batch.waterMax)}</td><td>{f.small(batch.water / BUCKET_L)}</td><td>{b('batch.water')}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};
