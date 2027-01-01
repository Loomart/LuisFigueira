import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PLUGS, nearbyChargers } from '../../lib/fuel/chargers';
import { routesTo } from '../../lib/fuel/geo';
import { median, nearbyStations } from '../../lib/fuel/stations';
import { FUELS } from '../../lib/fuel/vehicles';
import { RADII } from './usePrefs';

const PAGE = 15;
const POWERS = [0, 11, 50, 150];
const GEOPORTAL = 'https://geoportalgasolineras.es/';
const DGEG = 'https://precoscombustiveis.dgeg.gov.pt/';
const REVE = 'https://www.mapareve.es/';

const Routes = ({ at, name }) => {
  const { t } = useTranslation();
  const links = routesTo(at);
  return (
    <div className="fu-routes" role="group" aria-label={t('fuel.route.label', { name })}>
      <span aria-hidden="true">{t('fuel.route.go')}</span>
      {[['google', 'Google Maps'], ['apple', 'Apple Maps'], ['waze', 'Waze']].map(([id, label]) => (
        <a key={id} href={links[id]} target="_blank" rel="noopener noreferrer" aria-label={t('fuel.route.with', { name, app: label })}>{label}</a>
      ))}
    </div>
  );
};

const Select = ({ label, value, onChange, children }) => (
  <label className="fu-field"><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select></label>
);

/** Filtros y lista de gasolineras (`kind` fuel) o de puntos de recarga (electric). */
const Results = ({ kind, near, place, prefs, onChange, fuels, f, onUsePower }) => {
  const { t } = useTranslation();
  const a = (key, o) => t(`fuel.${key}`, o);
  const ev = kind === 'electric';
  const [sort, setSort] = useState('best');
  const { fuel, radius, plug, minKw } = prefs;
  const list = useMemo(() => {
    if (!place) return [];
    return ev
      ? nearbyChargers(near.rows, place, { radius, plug, minKw, sort: sort === 'best' ? 'near' : 'power' })
      : nearbyStations(near.rows, place, { radius, fuel, sort: sort === 'best' ? 'price' : 'near' });
  }, [ev, near.rows, place, radius, plug, minKw, fuel, sort]);
  // Al cambiar de búsqueda se vuelve a la primera página.
  const key = [kind, fuel, radius, plug, minKw, sort, place?.lat, place?.lon].join();
  const [more, setMore] = useState({ key: '', n: PAGE });
  const shown = more.key === key ? more.n : PAGE;

  const unit = FUELS[fuel]?.unit || 'L';
  const prices = list.map((s) => s.price);
  const low = ev || !prices.length ? null : Math.min(...prices);
  const mid = ev ? null : median(prices);

  return (
    <>
      <div className="fu-fields">
        {!ev && <Select label={a('filters.fuel')} value={fuel} onChange={(v) => onChange({ fuel: v })}>{fuels.map((id) => <option key={id} value={id}>{a(`fuels.${id}`)}</option>)}</Select>}
        {ev && (
          <>
            <Select label={a('filters.plug')} value={plug} onChange={(v) => onChange({ plug: v })}>{['all', ...PLUGS].map((id) => <option key={id} value={id}>{a(`plugs.${id}`)}</option>)}</Select>
            <Select label={a('filters.power')} value={minKw} onChange={(v) => onChange({ minKw: Number(v) })}>{POWERS.map((kw) => <option key={kw} value={kw}>{kw ? a('filters.from', { kw }) : a('filters.any')}</option>)}</Select>
          </>
        )}
        <Select label={a('filters.radius')} value={radius} onChange={(v) => onChange({ radius: Number(v) })}>{RADII.map((km) => <option key={km} value={km}>{km} km</option>)}</Select>
        <Select label={a('filters.sort')} value={sort} onChange={setSort}>
          <option value="best">{a(ev ? 'filters.near' : 'filters.cheap')}</option>
          <option value="other">{a(ev ? 'filters.fast' : 'filters.near')}</option>
        </Select>
      </div>

      <div aria-live="polite">
        {!place && <p className="fu-alert">{a('results.start')}</p>}
        {near.outside && <p className="fu-alert">{a('results.outside')}</p>}
        {near.loading && <p className="fu-alert">{a(ev ? 'results.loadingEv' : 'results.loading')}</p>}
        {near.error && (
          <p className="fu-alert is-bad">
            {a(ev ? 'results.errorEv' : 'results.error')}{' '}
            <a href={ev ? REVE : GEOPORTAL} target="_blank" rel="noopener noreferrer">{a(ev ? 'results.reve' : 'results.geoportal')}</a>{' '}
            {!ev && <><a href={DGEG} target="_blank" rel="noopener noreferrer">{a('results.dgeg')}</a>{' '}</>}
            <button type="button" onClick={near.retry}>{a('results.retry')}</button>
          </p>
        )}
        {near.noPortugal && <p className="fu-alert">{a('results.noPortugal', { fuel: a(`fuels.${fuel}`) })}</p>}
        {near.partial && <p className="fu-alert is-bad">{a(ev ? 'results.partialEv' : 'results.partial')} <button type="button" onClick={near.retry}>{a('results.retry')}</button></p>}
        {place && !near.loading && !near.error && !near.outside && !near.noPortugal && list.length === 0 && <p className="fu-alert">{a('results.none', { km: radius })}</p>}
        {list.length > 0 && (
          <p className="fu-summary">
            {a(ev ? 'results.countEv' : 'results.count', { count: list.length })}
            {!ev && list.length > 1 && <> {a('results.range', { low: f.price(low), mid: f.price(mid), unit })}</>}
          </p>
        )}
      </div>

      <ol className="fu-list">
        {list.slice(0, shown).map((s) => {
          const name = s.name || s.operator || a('results.noName');
          return (
            <li key={s.id} className={!ev && s.price === low ? 'is-best' : ''}>
              <div className="fu-what">
                <h3>{name}</h3>
                <p>{[s.address, s.town].filter(Boolean).join(', ')}</p>
                <p className="fu-meta">
                  {a('results.away', { km: f.km(s.km) })}{s.hours && ` · ${s.hours}`}{s.date && ` · ${a('results.priced', { date: f.day(s.date) })}`}{ev && s.operator && !name.startsWith(s.operator) && ` · ${s.operator}`}
                </p>
              </div>
              {ev ? (
                <ul className="fu-plugs">
                  {s.fit.map((p) => (
                    <li key={`${p.type}${p.kw}`}>
                      <strong>{p.kw ? `${f.num(p.kw)} kW` : a('results.noPower')}</strong> {a(`plugs.${p.type}`)} × {p.count}
                      {p.kw > 0 && <button type="button" onClick={() => onUsePower(p)}>{a('results.howLong')}</button>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="fu-price">
                  <strong>{f.price(s.price)}</strong><span>€/{unit}</span>
                  {s.price === low && list.length > 1 && <em>{a('results.best')}</em>}
                </p>
              )}
              <Routes at={s} name={name} />
            </li>
          );
        })}
      </ol>
      {list.length > shown && <button type="button" className="fu-more" onClick={() => setMore({ key, n: shown + PAGE })}>{a('results.more')}</button>}
      {near.updated && <p className="fu-note">{a(ev ? 'results.updatedEv' : 'results.updated', { date: ev ? f.date(near.updated) : near.updated })}</p>}
    </>
  );
};

export default Results;
