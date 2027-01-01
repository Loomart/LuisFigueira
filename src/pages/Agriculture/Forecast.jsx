import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { readForecast } from '../../lib/agriculture/weather';

const ICONS = { AT: '☀️', BT: '❄️', NE: '🌨️', VI: '💨', TO: '⛈️', PR: '🌧️' };

/** Avisos oficiales de AEMET y previsión del lugar elegido, leída para el cultivo: helada, ola de calor y riego. */
const Forecast = ({ result, site, f }) => {
  const { t } = useTranslation();
  const a = (key, o) => t(`agriculture.forecast.${key}`, o);
  const { place, days, warnings, failed, loading } = site;
  const read = useMemo(() => (days ? readForecast(result, days) : null), [days, result]);

  return (
    <div className="ag-forecast">
      <h3>{a('title')}</h3>
      {!place && <p>{a('text')} <a href="#ag-site">{a('choose')}</a></p>}
      {loading && <p role="status">{a('loading')}</p>}
      {!loading && place?.spain && (
        <div className="ag-official">
          <h4>{a('official', { place: place.name })}</h4>
          {(!warnings || warnings.old) && <p>{a('officialFailed')}</p>}
          {warnings && !warnings.old && warnings.list.length === 0 && <p>{a('officialNone')}</p>}
          {warnings?.list.length > 0 && (
            <ul className="ag-alerts">
              {warnings.list.map((w) => (
                <li key={`${w.code}${w.level}${w.from}${w.zone}`} className={`ag-alert ${w.rank > 1 ? 'ag-alert-bad' : 'ag-alert-warn'}`}>
                  {ICONS[w.code] || '⚠️'} <strong>{a(`level.${w.rank}`)}</strong> <span lang="es">{w.name}{w.value && ` (${w.value})`}</span>. {a('officialWhen', { from: f.moment(w.from), to: f.moment(w.to), area: w.area })}
                </li>
              ))}
            </ul>
          )}
          {warnings && !warnings.old && <p className="ag-note">{a(warnings.stale ? 'officialStale' : 'officialAt', { date: f.moment(warnings.updated) })}</p>}
          <p className="ag-note"><a href="https://www.aemet.es/es/eltiempo/prediccion/avisos" target="_blank" rel="noopener noreferrer">{a('officialLink')}</a> © AEMET</p>
        </div>
      )}
      {failed.includes('days') && <p className="ag-alert ag-alert-warn" role="alert">{a('error')}</p>}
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
      <p className="ag-note">{a('credit')} <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> (CC BY 4.0).</p>
    </div>
  );
};

export default Forecast;
