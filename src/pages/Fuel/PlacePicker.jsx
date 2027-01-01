import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { searchPlaces } from '../../lib/places';

/** Dónde buscar: la ubicación del aparato (no se envía a nadie) o un pueblo o ciudad de España o Portugal. */
const PlacePicker = ({ place, onPlace }) => {
  const { t, i18n } = useTranslation();
  const a = (key, o) => t(`fuel.place.${key}`, o);
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState(null);
  const [status, setStatus] = useState('idle');

  const pick = (p) => { setPlaces(null); setStatus('idle'); onPlace(p); };
  const locate = () => {
    setStatus('locating'); setPlaces(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => pick({ mine: true, lat: coords.latitude, lon: coords.longitude }),
      () => setStatus('denied'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  const search = async (e) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setStatus('searching'); setPlaces(null);
    try {
      const list = (await searchPlaces(query, i18n.language.slice(0, 2))).filter((p) => p.country === 'ES' || p.country === 'PT');
      if (list.length === 1) pick(list[0]); else { setPlaces(list); setStatus('idle'); }
    } catch { setStatus('error'); }
  };

  return (
    <div className="fu-place">
      {'geolocation' in navigator && (
        <button type="button" className="fu-main" onClick={locate} disabled={status === 'locating'}>
          <span aria-hidden="true">📍</span> {a(status === 'locating' ? 'locating' : 'locate')}
        </button>
      )}
      <form onSubmit={search}>
        <label htmlFor="fu-town">{a('town')}</label>
        <div>
          <input id="fu-town" type="search" value={query} maxLength={80} onChange={(e) => setQuery(e.target.value)} placeholder={a('placeholder')} />
          <button type="submit" disabled={status === 'searching'}>{a(status === 'searching' ? 'searching' : 'search')}</button>
        </div>
      </form>
      <div aria-live="polite">
        {(status === 'denied' || status === 'error') && <p className="fu-alert">{a(status)}</p>}
        {places?.length === 0 && <p className="fu-alert">{a('none')}</p>}
        {places?.length > 0 && (
          <ul className="fu-places">
            {places.map((p) => <li key={p.id}><button type="button" onClick={() => pick(p)}>{p.name}<small>{p.region}</small></button></li>)}
          </ul>
        )}
        {place && !places && <p className="fu-here">{place.mine ? a('mine') : a('around', { place: place.name })}</p>}
      </div>
    </div>
  );
};

export default PlacePicker;
