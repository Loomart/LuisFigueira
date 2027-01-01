import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { isDc } from '../../lib/fuel/chargers';
import { VEHICLES, vehicleOf } from '../../lib/fuel/vehicles';
import Charging from './Charging';
import PlacePicker from './PlacePicker';
import Results from './Results';
import { makeFormat } from './format';
import { useNearby } from './useNearby';
import { carOf, usePrefs } from './usePrefs';
import './Fuel.css';

const SOURCES = [
  ['ministry', 'https://geoportalgasolineras.es/'],
  ['dgeg', 'https://precoscombustiveis.dgeg.gov.pt/'],
  ['dgt', 'https://nap.dgt.es/en/dataset/puntos-de-recarga-electrica-para-vehiculos'],
  ['mobie', 'https://nap-portugal.imt-ip.pt/'],
];

/** Gasolineras (/gasolineras): dónde repostar o cargar según el vehículo, con precios oficiales y la ruta. */
const Fuel = () => {
  const { t, i18n } = useTranslation();
  const a = (key, o) => t(`fuel.${key}`, o);
  useDocumentTitle(a('title'));
  const [prefs, change] = usePrefs();
  const [place, setPlace] = useState(null);
  const [view, setView] = useState('fuel'); // solo cuenta en los híbridos enchufables
  const calc = useRef(null);
  const f = useMemo(() => makeFormat(i18n.language), [i18n.language]);

  const vehicle = vehicleOf(prefs.vehicle);
  const both = vehicle.electric && vehicle.fuels.length > 0;
  const kind = both ? view : vehicle.electric ? 'electric' : 'fuel';
  const near = useNearby(kind, place, prefs.radius, prefs.fuel);
  const changeCar = (patch) => change({ cars: { ...prefs.cars, [vehicle.id]: { ...prefs.cars[vehicle.id], ...patch } } });
  const pickPower = ({ kw, type }) => { changeCar({ kw: String(kw), dc: isDc(type) }); calc.current?.scrollIntoView({ block: 'start' }); calc.current?.focus({ preventScroll: true }); };

  return (
    <div className="fu-page">
      <header>
        <h1>{a('title')}</h1>
        <p>{a('intro')}</p>
      </header>

      <section aria-labelledby="fu-vehicle">
        <h2 id="fu-vehicle">{a('vehicle')}</h2>
        <div className="fu-vehicles" role="group" aria-labelledby="fu-vehicle">
          {VEHICLES.map((v) => (
            <button key={v.id} type="button" aria-pressed={v.id === vehicle.id} className={v.id === vehicle.id ? 'is-on' : ''} onClick={() => change({ vehicle: v.id })}>
              <span aria-hidden="true">{v.icon}</span>{a(`vehicles.${v.id}`)}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="fu-where">
        <h2 id="fu-where">{a('place.title')}</h2>
        <PlacePicker place={place} onPlace={setPlace} />
      </section>

      <section aria-labelledby="fu-results">
        <h2 id="fu-results">{a(kind === 'electric' ? 'results.titleEv' : 'results.title')}</h2>
        {both && (
          <div className="fu-tabs" role="group" aria-label={a('results.view')}>
            {['fuel', 'electric'].map((id) => <button key={id} type="button" aria-pressed={kind === id} className={kind === id ? 'is-on' : ''} onClick={() => setView(id)}>{a(`results.${id}`)}</button>)}
          </div>
        )}
        <Results kind={kind} near={near} place={place} prefs={prefs} onChange={change} fuels={vehicle.fuels} f={f} onUsePower={pickPower} />
      </section>

      {vehicle.electric && (
        <section aria-labelledby="fu-calc">
          <h2 id="fu-calc" ref={calc} tabIndex={-1}>{a('charging.title')}</h2>
          <p>{a('charging.text')}</p>
          <Charging car={carOf(prefs)} dc={prefs.cars[vehicle.id]?.dc} onChange={changeCar} f={f} />
        </section>
      )}

      <section aria-labelledby="fu-sources">
        <h2 id="fu-sources">{a('sources.title')}</h2>
        <ul className="fu-sources">
          {SOURCES.map(([id, url]) => <li key={id}><a href={url} target="_blank" rel="noopener noreferrer">{a(`sources.${id}`)}</a>. {a(`sources.${id}Text`)}</li>)}
        </ul>
      </section>
    </div>
  );
};

export default Fuel;
