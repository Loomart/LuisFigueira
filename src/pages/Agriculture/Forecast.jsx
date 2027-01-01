import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchForecast, readForecast, searchPlaces } from '../../lib/agriculture/weather';

/** Previsión real de un lugar, leída para el cultivo elegido: avisos de helada, ola de calor y riego. */
const Forecast = ({ result, f }) => {
  const { t, i18n } = useTranslation();
  const a = (key, o) => t(`agriculture.forecast.${key}`, o);
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState(null);
  const [place, setPlace] = useState(null);
  const [days, setDays] = useState(null);
  const [status, setStatus] = useState('idle');

  const run = async (job) => {
    setStatus('loading');
    try { await job(); setStatus('idle'); } catch { setStatus('error'); }
  };
  const open = async (p) => {
    const list = await fetchForecast(p);
    setDays(list); setPlace(p); setPlaces(null);
  };
  const search = (e) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    run(async () => {
      setPlaces(null);
      const list = await searchPlaces(query, i18n.language.slice(0, 2));
      if (list.length === 1) await open(list[0]); else setPlaces(list);
    });
  };

  const read = useMemo(() => (days ? readForecast(result, days) : null), [days, result]);

  return (
    <div className="ag-forecast">
      <h3>{a('title')}</h3>
      <p>{a('text')}</p>
      <form onSubmit={search}>
        <label htmlFor="ag-place">{a('place')}</label>
        <div>
          <input id="ag-place" type="search" value={query} maxLength={80} onChange={(e) => setQuery(e.target.value)} placeholder={a('placeholder')} />
          <button type="submit" disabled={status === 'loading'}>{status === 'loading' ? a('loading') : a('search')}</button>
        </div>
      </form>
      {status === 'error' && <p className="ag-alert ag-alert-warn" role="alert">{a('error')}</p>}
      {places && places.length === 0 && <p role="status">{a('none')}</p>}
      {places && places.length > 0 && (
        <ul className="ag-places">
          {places.map((p) => <li key={p.id}><button type="button" onClick={() => run(() => open(p))}>{p.name}<small>{p.region}</small></button></li>)}
        </ul>
      )}
      {read && (
        <div aria-live="polite">
          <h4>{place.name}<small>{place.region}</small></h4>
          <ul className="ag-alerts">
            {read.frostHigh.length > 0 && <li className="ag-alert ag-alert-bad">❄️ {a('frostHigh', { date: f.date(read.frostHigh[0].date), temp: f.temp(Math.min(...read.frostHigh.map((r) => r.min))), limit: f.temp(read.frostHigh[0].limit) })}</li>}
            {read.frostHigh.length === 0 && read.frostWatch.length > 0 && <li className="ag-alert ag-alert-warn">🌡️ {a('frostWatch', { date: f.date(read.frostWatch[0].date), temp: f.temp(read.frostWatch[0].min), limit: f.temp(read.frostWatch[0].limit) })}</li>}
            {read.wave && <li className="ag-alert ag-alert-bad">☀️ {a('wave', { from: f.date(read.wave.from), to: f.date(read.wave.to), days: read.wave.days, limit: f.temp(result.plan.heat.t) })}</li>}
            {!read.wave && read.hotDays > 0 && <li className="ag-alert ag-alert-warn">☀️ {a('hot', { count: read.hotDays, limit: f.temp(result.plan.heat.t) })}</li>}
            {!read.frostHigh.length && !read.frostWatch.length && !read.hotDays && <li className="ag-alert ag-alert-ok">✓ {a(read.growing ? 'calm' : 'resting')}</li>}
            {read.ground && <li className={`ag-alert ${read.ground.ready ? 'ag-alert-ok' : 'ag-alert-warn'}`}>🌱 {a(read.ground.ready ? 'groundReady' : 'groundCold', { temp: f.temp(read.ground.temp), limit: f.temp(read.ground.limit) })}</li>}
            {read.growing && result.input.water === 'irrigated' && <li className="ag-alert">💧 {a(read.week.mm < 1 ? 'noWater' : 'water', { m3: f.num(read.week.m3), mm: f.num(read.week.mm), rain: f.num(read.week.rain) })}</li>}
          </ul>
          <div className="ag-scroll" tabIndex={0} role="region" aria-label={a('title')}>
            <table className="ag-table">
              <thead><tr><th>{a('day')}</th><th>{a('min')}</th><th>{a('max')}</th><th>{a('rain')}</th><th>{a('warning')}</th></tr></thead>
              <tbody>
                {read.rows.map((r) => (
                  <tr key={r.date}>
                    <th scope="row">{f.date(r.date)}</th>
                    <td>{f.temp(r.min)}</td>
                    <td>{f.temp(r.max)}</td>
                    <td>{f.num(r.rain)} mm</td>
                    <td>{[r.frost && `❄️ ${a(r.frost === 'high' ? 'tagFrost' : 'tagWatch')}`, r.heat && `☀️ ${a('tagHeat')}`].filter(Boolean).join(' · ') || '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="ag-note">{a('credit')} <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> (CC BY 4.0). {a('privacy')}</p>
    </div>
  );
};

export default Forecast;
