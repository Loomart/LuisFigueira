import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchParcel, parseParcel } from '../../lib/agriculture/sigpac';
import { searchPlaces } from '../../lib/agriculture/weather';

const VIEWER = 'https://sigpac.mapa.es/feg/visor/';

/** «Tu sitio»: el pueblo (clima, previsión y avisos) y, si se quiere, la parcela del SIGPAC. */
const Place = ({ site, onPlace, onArea, f }) => {
  const { t, i18n } = useTranslation();
  const a = (key, o) => t(`agriculture.place.${key}`, o);
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState(null);
  const [status, setStatus] = useState('idle');
  const [ref, setRef] = useState('');
  const [parcel, setParcel] = useState(null);
  const [parcelStatus, setParcelStatus] = useState('idle');

  const pick = (p) => { setPlaces(null); onPlace(p); };
  const search = async (e) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setStatus('loading'); setPlaces(null);
    try {
      const list = await searchPlaces(query, i18n.language.slice(0, 2));
      if (list.length === 1) pick(list[0]); else setPlaces(list);
      setStatus('idle');
    } catch { setStatus('error'); }
  };

  const look = async (q) => {
    if (!q) { setParcelStatus('format'); return; }
    setParcelStatus('loading'); setParcel(null);
    try {
      const found = await fetchParcel(q);
      setParcel(found); setParcelStatus(found ? 'idle' : 'none');
    } catch { setParcelStatus('error'); }
  };
  const locate = () => {
    setParcelStatus('loading');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setRef(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`); look({ lat: coords.latitude, lon: coords.longitude }); },
      () => setParcelStatus('denied'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  const takeParcel = () => {
    onArea(Math.round(parcel.area));
    onPlace({ id: parcel.ref, name: a('parcelName'), region: parcel.ref, lat: parcel.lat, lon: parcel.lon, spain: true });
  };
  const pad = parcel ? Math.max(parcel.width, parcel.height) * 0.04 : 0;

  return (
    <div className="ag-place">
      <form onSubmit={search}>
        <label htmlFor="ag-place">{a('town')}</label>
        <div>
          <input id="ag-place" type="search" value={query} maxLength={80} onChange={(e) => setQuery(e.target.value)} placeholder={a('placeholder')} />
          <button type="submit" disabled={status === 'loading'}>{a(status === 'loading' ? 'searching' : 'search')}</button>
        </div>
      </form>
      {status === 'error' && <p className="ag-alert ag-alert-warn" role="alert">{a('error')}</p>}
      {places && places.length === 0 && <p role="status">{a('none')}</p>}
      {places && places.length > 0 && (
        <ul className="ag-places">
          {places.map((p) => <li key={p.id}><button type="button" onClick={() => pick(p)}>{p.name}<small>{p.region}</small></button></li>)}
        </ul>
      )}
      <div aria-live="polite">
        {site.loading && <p>{a('loading', { place: site.place.name })}</p>}
        {site.place && !site.loading && (
          <p className={`ag-alert ${site.failed.includes('zone') ? 'ag-alert-warn' : 'ag-alert-ok'}`}>
            {site.failed.includes('zone') ? a('climateFailed') : site.zone
              ? a('climateReady', { place: site.place.name, min: f.temp(Math.min(...site.zone.Tm)), max: f.temp(Math.max(...site.zone.TM)), rain: f.int(site.zone.R.reduce((x, y) => x + y, 0)), frost: f.int(site.zone.DH.reduce((x, y) => x + y, 0)) })
              : a('climateOff', { place: site.place.name })}
            {site.zone?.far && ` ${a('far')}`}
          </p>
        )}
      </div>

      <details className="ag-more">
        <summary>{a('parcel')}</summary>
        <p>{a('parcelText')}</p>
        <form onSubmit={(e) => { e.preventDefault(); look(parseParcel(ref)); }}>
          <label htmlFor="ag-parcel">{a('parcelField')}</label>
          <div>
            <input id="ag-parcel" type="text" value={ref} maxLength={60} onChange={(e) => setRef(e.target.value)} placeholder="12:34:0:0:5:67:1" />
            <button type="submit" disabled={parcelStatus === 'loading'}>{a(parcelStatus === 'loading' ? 'searching' : 'search')}</button>
          </div>
        </form>
        {'geolocation' in navigator && <button type="button" className="ag-link" onClick={locate}>📍 {a('locate')}</button>}
        <div aria-live="polite">
          {['format', 'none', 'denied'].includes(parcelStatus) && <p className="ag-alert ag-alert-warn">{a(`parcel_${parcelStatus}`)}</p>}
          {parcelStatus === 'error' && <p className="ag-alert ag-alert-warn">{a('parcel_error')} <a href={VIEWER} target="_blank" rel="noopener noreferrer">{a('viewer')}</a></p>}
          {parcel && (
            <div className="ag-parcel">
              <svg viewBox={`${-pad} ${-pad} ${parcel.width + 2 * pad} ${parcel.height + 2 * pad}`} role="img" aria-label={a('outline')}>
                <path d={parcel.path} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
              </svg>
              <div>
                <h4>{a('parcelFound', { ref: parcel.ref })}</h4>
                <p>{a('parcelArea', { m2: f.int(parcel.area), ha: f.num(parcel.area / 10000) })}{parcel.altitude !== null && ` ${a('parcelAltitude', { m: f.int(parcel.altitude) })}`}</p>
                <button type="button" onClick={takeParcel}>{a('useParcel')}</button>
              </div>
            </div>
          )}
        </div>
      </details>
      <p className="ag-note">{a('privacy')}</p>
    </div>
  );
};

export default Place;
