import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ZONES } from '../../lib/agriculture/climate';
import { CROPS, GROUPS, cropById, shelfOf, withType } from '../../lib/agriculture/crops';
import { canRainfed } from '../../lib/agriculture/model';
import { AREA } from './params';

const Choice = ({ label, value, options, onChange, help }) => (
  <label className="ag-field">
    <span>{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o.id} value={o.id} disabled={o.disabled}>{o.label}</option>)}
    </select>
    {help && <small>{help}</small>}
  </label>
);

/** Número editable que solo avisa con valores válidos; vacío = usar la estimación. */
const NumberField = ({ label, value, placeholder, unit, onChange, help }) => {
  const [text, setText] = useState(value ?? '');
  const [seen, setSeen] = useState(value);
  if (value !== seen) { // cambió desde fuera (otro cultivo, enlace)
    setSeen(value);
    if (Number(String(text).replace(',', '.')) !== value) setText(value ?? '');
  }
  return (
    <label className="ag-field">
      <span>{label}</span>
      <span className="ag-unit">
        <input
          type="text" inputMode="decimal" value={text} placeholder={placeholder}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value.replace(',', '.'));
            if (e.target.value.trim() === '') onChange(null);
            else if (Number.isFinite(n) && n >= 0) onChange(n);
          }}
        />
        <i>{unit}</i>
      </span>
      {help && <small>{help}</small>}
    </label>
  );
};

const PlotForm = ({ input, result, areaKey, onChange, f }) => {
  const { t } = useTranslation();
  const a = (key, o) => t(`agriculture.form.${key}`, o);
  const crop = cropById(input.crop);
  const [unit, setUnit] = useState(input.area >= 10000 ? 'ha' : 'm2');
  const k = unit === 'ha' ? 10000 : 1;
  const opts = (group, ids) => ids.map((id) => ({ id, label: a(`${group}.${id}`) }));
  const rain = canRainfed(crop, input.zone);

  const pickCrop = (id) => onChange({ crop: id, type: cropById(id).types[0].id, price: null, yield: null });

  return (
    <div className="ag-form">
      <div className="ag-crops" role="radiogroup" aria-label={a('crop')}>
        {GROUPS.map((g) => (
          <div key={g} className="ag-crop-group">
            <h3>{t(`agriculture.groups.${g}`)}</h3>
            <div>
              {CROPS.filter((c) => shelfOf(c) === g).map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={c.id === crop.id} className={c.id === crop.id ? 'is-on' : ''} onClick={() => pickCrop(c.id)}>
                  <span aria-hidden="true">{c.icon}</span>{t(`agriculture.crops.${c.id}.name`)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="ag-fields">
        <Choice label={a('type')} value={input.type} options={crop.types.map((x) => ({ id: x.id, label: t(`agriculture.crops.${crop.id}.types.${x.id}`) }))} onChange={(type) => onChange({ type, price: null, yield: null })} />
        <div className="ag-field">
          <label htmlFor="ag-area">{a('area')}</label>
          <span className="ag-unit">
            <AreaInput key={`${unit}-${areaKey}`} id="ag-area" value={input.area / k} onChange={(v) => onChange({ area: Math.min(AREA.max, Math.max(AREA.min, v * k)) })} />
            <select aria-label={a('areaUnit')} value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="m2">m²</option>
              <option value="ha">ha</option>
            </select>
          </span>
          <small>{a('areaHelp')}</small>
        </div>
        <Choice label={a('zone')} value={result.zone.local ? 'local' : input.zone} options={[...(result.zone.local ? [{ id: 'local', label: result.zone.station }] : []), ...ZONES.map((z) => ({ id: z.id, label: t(`agriculture.zones.${z.id}`) }))]} onChange={(zone) => zone !== 'local' && onChange({ zone })} help={result.zone.local ? a('zoneLocal', { zone: t(`agriculture.zones.${result.zone.id}`) }) : a('zoneHelp', { place: result.zone.station })} />
        <Choice
          label={a('water')} value={input.water}
          options={[{ id: 'irrigated', label: a('waters.irrigated') }, { id: 'rainfed', label: a('waters.rainfed'), disabled: !rain }]}
          onChange={(water) => onChange({ water, yield: null })} help={rain ? null : a('noRainfed')}
        />
        {input.water === 'irrigated' && <Choice label={a('system')} value={input.system} options={opts('systems', ['drip', 'sprinkler', 'furrow'])} onChange={(system) => onChange({ system })} />}
        <Choice label={a('soil')} value={input.soil} options={opts('soils', ['sandy', 'loam', 'clay'])} onChange={(soil) => onChange({ soil })} />
        {withType(crop, input.type).direct && <Choice label={a('channel')} value={input.channel} options={opts('channels', ['wholesale', 'direct'])} onChange={(channel) => onChange({ channel, price: null })} />}
      </div>

      <div className="ag-checks">
        {crop.group !== 'field' && ['frostGuard', 'heatGuard'].map((id) => (
          <label key={id}><input type="checkbox" checked={input[id]} onChange={(e) => onChange({ [id]: e.target.checked })} /><span>{a(id)}<small>{a(`${id}Help`)}</small></span></label>
        ))}
        <label><input type="checkbox" checked={input.ownLabour} onChange={(e) => onChange({ ownLabour: e.target.checked })} /><span>{a('ownLabour')}<small>{a('ownLabourHelp')}</small></span></label>
      </div>

      <details className="ag-more">
        <summary>{a('adjust')}</summary>
        <p className="ag-note">{a('adjustHelp')}</p>
        <div className="ag-fields">
          <NumberField label={a('price')} unit="€/kg" value={input.price} placeholder={f.num(result.price)} onChange={(price) => onChange({ price })} help={result.quote?.usable && !input.price ? a('priceMarket') : null} />
          <NumberField label={a('yield')} unit="kg/ha" value={input.yield} placeholder={f.int(result.yieldHa)} onChange={(v) => onChange({ yield: v })} />
          <NumberField label={a('wage')} unit="€/h" value={input.wage} placeholder="12" onChange={(v) => onChange({ wage: v ?? 12 })} />
          <NumberField label={a('waterPrice')} unit="€/m³" value={input.waterPrice} placeholder={f.num(result.zone.waterPrice)} onChange={(v) => onChange({ waterPrice: v })} />
          <NumberField label={a('rent')} unit="€/ha" value={input.rent} placeholder="0" onChange={(v) => onChange({ rent: v ?? 0 })} />
        </div>
      </details>
    </div>
  );
};

const AreaInput = ({ id, value, onChange }) => {
  const show = (v) => String(Math.round(v * 10000) / 10000);
  const [text, setText] = useState(show(value));
  const parse = (s) => Number(s.replace(',', '.'));
  return (
    <input
      id={id} type="text" inputMode="decimal" value={text}
      onChange={(e) => {
        setText(e.target.value);
        const n = parse(e.target.value);
        if (n > 0 && Number.isFinite(n)) onChange(n);
      }}
      onBlur={() => setText(show(value))}
    />
  );
};

export default PlotForm;
