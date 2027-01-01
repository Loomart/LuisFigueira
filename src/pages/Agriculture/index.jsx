import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { guardOf } from '../../lib/agriculture/crops';
import { buildPlan, histogram, normalize } from '../../lib/agriculture/model';
import Calendar from './Calendar';
import Compare from './Compare';
import Forecast from './Forecast';
import Place from './Place';
import PlotForm from './PlotForm';
import Process from './Process';
import { Histogram, MonthBars, PathChart } from './Charts';
import { makeFormat } from './format';
import { readParams, writeParams } from './params';
import { usePlace } from './usePlace';
import { fetchMarket } from '../../lib/agriculture/market';
import './Agriculture.css';

const SOURCES = [
  ['fao56', 'https://www.fao.org/4/X0490e/x0490e0b.htm'],
  ['faoFrost', 'https://www.fao.org/4/y7223e/y7223e00.htm'],
  ['aemet', 'https://www.aemet.es/es/serviciosclimaticos/datosclimatologicos/valoresclimatologicos'],
  ['openMeteo', 'https://open-meteo.com/en/docs/historical-weather-api'],
  ['euPrices', 'https://agridata.ec.europa.eu/'],
  ['aemetWarnings', 'https://www.aemet.es/es/eltiempo/prediccion/avisos'],
  ['sigpac', 'https://sigpac.mapa.es/feg/visor/'],
  ['germination', 'https://ucanr.edu/program/uc-master-gardener-program/seed-germination-temperature-and-timing'],
  ['oilYield', 'https://cdn.juntadeandalucia.es/sites/default/files/inline-files/2025/10/Estimacion_ACEITE_MESA_2025_26.pdf'],
  ['esyrce', 'https://www.mapa.gob.es/va/estadistica/temas/estadisticas-agrarias/agricultura/esyrce/informes-sectoriales'],
  ['imida', 'https://mapa.gob.es/en/alimentacion/temas/observatorio-cadena/estructuradecostesdelasorientacionesproductivasagricolasdelaregiondemurciafrutalesdehuesoycitricos_tcm38-690249.pdf'],
  ['aemo', 'https://www.aemo.es/slides/slide/estudio-aemo-2026-294/download'],
];
const COSTS = ['labour', 'inputs', 'machine', 'water', 'protection', 'rent', 'overhead'];

const Tile = ({ label, value, note, tone }) => (
  <div className={`ag-tile ${tone ? `is-${tone}` : ''}`}><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>
);
const Steps = ({ items }) => <ul className="ag-steps">{Array.isArray(items) && items.map((x) => <li key={x}>{x}</li>)}</ul>;

/** Agricultura (/agricultura): planificador de cultivos con calendario, riego, podas, cosecha y clima. */
const Agriculture = () => {
  const { t, i18n } = useTranslation();
  const a = useCallback((key, o) => t(`agriculture.${key}`, o), [t]);
  useDocumentTitle(a('title'));
  // La parcela vive en el estado y se copia en la dirección: el router aplica sus cambios más tarde.
  const [params, setParams] = useSearchParams();
  const [input, setInput] = useState(() => readParams(params));
  useEffect(() => { setParams(writeParams(input), { replace: true, preventScrollReset: true }); }, [input]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = useCallback((patch) => setInput((prev) => normalize({ ...prev, ...patch })), []);
  const site = usePlace();
  const [areaKey, setAreaKey] = useState(0); // cambia al usar una parcela, para refrescar el campo del tamaño
  const [market, setMarket] = useState(null);
  useEffect(() => {
    let alive = true;
    fetchMarket().then((data) => { if (alive) setMarket(data); }, () => { /* sin precios de la UE: se usan las estimaciones */ });
    return () => { alive = false; };
  }, []);
  const extra = useMemo(() => ({ local: site.zone, market }), [site.zone, market]);
  const choosePlace = async (place) => {
    const zone = await site.choose(place);
    if (zone) change({ zone: zone.id }); // la zona tipo más parecida, para el enlace de la página
  };
  const changeForm = (patch) => { if (patch.zone) site.dropZone(); change(patch); };
  const result = useMemo(() => buildPlan(input, 2000, extra), [input, extra]);
  const bins = useMemo(() => histogram(result.margin.sorted), [result]);
  const harvestBins = useMemo(() => histogram(result.tonnes.sorted), [result]);
  const f = useMemo(() => makeFormat(i18n.language, (n) => a('points', { n })), [i18n.language, a]);

  const { crop, plan, orchard, margin, tonnes, hours, water, climate, fit, months } = result;
  const weeks = (plan.harvest[1] - plan.harvest[0]) / 7;
  const name = a(`crops.${crop.id}.name`);
  const monthNames = months.map((m) => f.month(m.month));
  const guardGroup = guardOf(crop);
  const risk = (list) => list.map((v, m) => ({ v, m })).filter((x) => x.v >= 0.01);

  return (
    <div className="ag-page">
      <header className="ag-hero">
        <h1>{a('title')}</h1>
        <p>{a('intro')}</p>
      </header>

      <section aria-labelledby="ag-plot">
        <h2 id="ag-plot">{a('plotTitle')}</h2>
        <div id="ag-site"><Place site={site} onPlace={choosePlace} onArea={(area) => { change({ area }); setAreaKey((n) => n + 1); }} f={f} /></div>
        <PlotForm input={input} result={result} areaKey={areaKey} onChange={changeForm} f={f} />
      </section>

      <section aria-labelledby="ag-summary">
        <h2 id="ag-summary"><span aria-hidden="true">{crop.icon}</span> {name}: {a(`crops.${crop.id}.types.${crop.typeId}`)}</h2>
        <p className={`ag-verdict ag-verdict-${fit.level}`}>
          <strong>{a(`fit.${fit.level}`)}</strong> {a(`fitText.${fit.level}`, { zone: result.zone.local ? result.zone.station : a(`zones.${result.zone.id}`) })} {fit.reasons.map((r) => a(`reasons.${r}`)).join(' ')}
        </p>
        <div className="ag-tiles ag-tiles-3">
          <Tile label={a('tiles.plants')} value={result.plants ? f.int(result.plants) : `${f.num(result.seedKg)} kg`} note={crop.spacing ? a('tiles.spacing', { row: f.num(crop.spacing[0]), plant: f.num(crop.spacing[1]) }) : a('tiles.seed')} />
          <Tile label={a('tiles.harvest')} value={f.kg(result.tonnes.p50)} note={a('tiles.between', { a: f.kg(result.tonnes.p10), b: f.kg(result.tonnes.p90) })} />
          <Tile label={a('tiles.margin')} value={f.points(margin.p50)} note={a('tiles.lossProb', { p: f.pct(margin.lossProb) })} tone={margin.p50 < 0 ? 'bad' : 'good'} />
          <Tile label={a('tiles.hours')} value={`${f.int(hours.total)} h`} note={a('tiles.workdays', { count: Math.max(1, Math.round(hours.total / 8)) })} />
          <Tile label={a('tiles.water')} value={`${f.int(water.m3)} m³`} note={input.water === 'rainfed' ? a('tiles.rainfed') : `${f.int(water.m3ha)} m³/ha`} />
          {orchard
            ? <Tile label={a('tiles.first')} value={a('years', { count: orchard.firstHarvest })} note={a('tiles.full', { n: orchard.fullHarvest })} />
            : <Tile label={a('tiles.first')} value={a('days', { count: result.days.first })} note={a('tiles.last', { n: result.days.last })} />}
        </div>
      </section>

      <section aria-labelledby="ag-harvest">
        <h2 id="ag-harvest">{a('harvest.title')}</h2>
        <p>{a(orchard ? 'harvest.textTree' : 'harvest.text', { name: name.toLowerCase() })}</p>
        <Histogram
          bins={harvestBins} fmt={f.kg} label={a('harvest.title')}
          marks={[{ v: tonnes.p50, label: a('money.median') }]}
          describe={(b) => <>{f.kg(Math.max(0, b.from))} – {f.kg(b.to)}: <strong>{f.pct(b.share)}</strong></>}
        />
        <div className="ag-tiles">
          <Tile label={a('money.bad')} value={f.kg(tonnes.p10)} note={a('money.badNote')} />
          <Tile label={a('money.normal')} value={f.kg(tonnes.p50)} note={a('money.normalNote')} />
          <Tile label={a('money.great')} value={f.kg(tonnes.p90)} note={a('money.greatNote')} />
          {weeks >= 2 && <Tile label={a('harvest.week')} value={f.kg(tonnes.p50 / weeks)} note={a('harvest.weekNote', { a: f.day(plan.harvest[0]), b: f.day(plan.harvest[1]) })} />}
          {result.plants && <Tile label={a('harvest.plant')} value={f.kg(tonnes.p50 / result.plants)} note={a('harvest.plantNote')} />}
        </div>
        <p className="ag-note">{a('harvest.tip')}</p>
      </section>

      <section aria-labelledby="ag-process">
        <h2 id="ag-process">{a('process.title')}</h2>
        <p>{a('process.text')}</p>
        <Process result={result} f={f} />
      </section>

      <section aria-labelledby="ag-cal">
        <h2 id="ag-cal">{a('calendar.title')}</h2>
        <Calendar result={result} f={f} />
      </section>

      <section aria-labelledby="ag-water">
        <h2 id="ag-water">{a('water.title')}</h2>
        {input.water === 'rainfed' ? <p>{a('water.rainfed')}</p> : (
          <>
            <p>{a('water.text', { rain: result.zone.station })}</p>
            <h3>{a('water.chart')}</h3>
            <MonthBars values={months.map((m) => m.m3)} months={monthNames} fmt={(v) => f.num(v)} label={a('water.chart')} />
            <div className="ag-scroll" tabIndex={0} role="region" aria-label={a('water.title')}>
              <table className="ag-table">
                <thead><tr><th>{a('water.month')}</th><th>{a('water.every')}</th><th>{a(crop.spacing && crop.group !== 'field' ? 'water.dosePlant' : 'water.dose')}</th><th>{a('water.plot')}</th><th>{a('water.rain')}</th></tr></thead>
                <tbody>
                  {months.filter((m) => m.active > 0).map((m) => (
                    <tr key={m.month}>
                      <th scope="row">{f.monthLong(m.month)}</th>
                      <td>{m.mm > 2 && m.every ? a('days', { count: m.every }) : a('water.none')}</td>
                      <td>{m.mm > 2 && m.every ? (crop.group !== 'field' && m.litresPlant ? `${f.num(m.litresPlant)} L` : `${f.num(m.doseMm)} L/m²`) : '–'}</td>
                      <td>{f.num(m.m3)} m³</td>
                      <td>{f.int(m.rain)} mm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {input.water === 'irrigated' && <p className="ag-note">{a(`crops.${crop.id}.water`)}</p>}
      </section>

      <section aria-labelledby="ag-prune">
        <h2 id="ag-prune">{a('pruning.title')}</h2>
        {plan.pruning.length === 0 ? <p>{a('pruning.none')}</p> : (
          <ul className="ag-prune">
            {plan.pruning.map((p) => (
              <li key={p.id}>
                <h3>{a(`crops.${crop.id}.pruning.${p.id}.title`)}</h3>
                <p className="ag-when">{f.day(p.from)} – {f.day(p.to)}</p>
                <p>{a(`crops.${crop.id}.pruning.${p.id}.text`)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ag-money">
        <h2 id="ag-money">{a('money.title')}</h2>
        <p>{a(orchard ? 'money.textTree' : 'money.text', { p: f.pct(1 - margin.lossProb) })}</p>
        <Histogram
          bins={bins} fmt={f.points} label={a('money.chart')}
          marks={[{ v: margin.p50, label: a('money.median') }]}
          describe={(b) => <>{f.points(b.from)} – {f.points(b.to)}: <strong>{f.pct(b.share)}</strong></>}
        />
        <p className="ag-legend"><span><i className="ag-neg" />{a('money.loss')}</span><span><i className="ag-pos" />{a('money.gain')}</span></p>
        <div className="ag-tiles">
          <Tile label={a('money.bad')} value={f.points(margin.p10)} note={a('money.badNote')} tone={margin.p10 < 0 ? 'bad' : 'good'} />
          <Tile label={a('money.normal')} value={f.points(margin.p50)} note={a('money.normalNote')} tone={margin.p50 < 0 ? 'bad' : 'good'} />
          <Tile label={a('money.great')} value={f.points(margin.p90)} note={a('money.greatNote')} tone={margin.p90 < 0 ? 'bad' : 'good'} />
        </div>

        <h3>{a('money.costs')}</h3>
        <ul className="ag-costs">
          {COSTS.filter((c) => result.costs[c] > 0).map((c) => (
            <li key={c}>
              <span>{a(`money.cost.${c}`)}</span>
              <i aria-hidden="true"><b style={{ width: `${(result.costs[c] / result.costTotal) * 100}%` }} /></i>
              <strong>{f.points(result.costs[c])}</strong>
            </li>
          ))}
          <li className="ag-total"><span>{a('money.total')}</span><i aria-hidden="true" /><strong>{f.points(result.costTotal)}</strong></li>
        </ul>

        {orchard && (
          <>
            <h3>{a('money.orchard')}</h3>
            <p>{a('money.orchardText', { invest: f.points(orchard.invest), life: orchard.life, p: f.pct(orchard.recovered) })} {orchard.payback ? a('money.payback', { count: orchard.payback }) : a('money.noPayback', { life: orchard.life })}</p>
            <PathChart
              path={orchard.path} invest={orchard.invest} fmt={f.points} label={a('money.orchard')} yearLabel={a('money.year')}
              describe={(r) => <>{a('money.year')} {r.year}: <strong>{f.points(r.p50)}</strong> ({f.points(r.p10)} – {f.points(r.p90)})</>}
            />
            <p className="ag-legend"><span><i className="ag-key-line" />{a('money.medianLine')}</span><span><i className="ag-key-band" />{a('money.band')}</span></p>
          </>
        )}
        <p className="ag-note">{a('money.note')}</p>
      </section>

      <section aria-labelledby="ag-time">
        <h2 id="ag-time">{a('time.title')}</h2>
        <p>{a('time.text', { total: f.int(hours.total), care: f.int(hours.care), harvest: f.int(hours.harvest) })}</p>
        <h3>{a('time.chart')}</h3>
        <MonthBars values={hours.months} months={monthNames} fmt={(v) => f.num(v)} label={a('time.chart')} className="ag-orange" />
      </section>

      <section aria-labelledby="ag-climate">
        <h2 id="ag-climate">{a('climate.title')}</h2>
        <p>{a('climate.text')}</p>
        <Forecast result={result} site={site} f={f} />
        <div className="ag-two">
          {[['frost', climate.frostMonths, climate.frostLoss], ['heat', climate.heatMonths, climate.heatLoss]].map(([id, list, loss]) => (
            <article key={id} className={`ag-hazard ag-hazard-${id}`}>
              <h3>{id === 'frost' ? '❄️' : '☀️'} {a(`climate.${id}.title`)}</h3>
              <p>{id === 'frost'
                ? a('climate.frost.limit', { temp: f.temp(Math.max(...plan.frost.map((w) => w.t10))) })
                : a('climate.heat.limit', { temp: f.temp(plan.heat.t) })}</p>
              {risk(list).length === 0 ? <p>{a(`climate.${id}.none`)}</p> : (
                <>
                  <h4>{a(`climate.${id}.months`)}</h4>
                  <ul className="ag-risk">
                    {risk(list).map(({ m, v }) => (
                      <li key={m}><span>{f.monthLong(m)}</span><i aria-hidden="true"><b style={{ width: `${v * 100}%` }} /></i><strong>{f.pct(v)}</strong></li>
                    ))}
                  </ul>
                  <p>{a('climate.loss', { p: loss < 0.01 ? `< ${f.pct(0.01)}` : f.pct(loss) })}</p>
                </>
              )}
              <h4>{a('climate.before')}</h4>
              <Steps items={a(`climate.${id}.before.${guardGroup}`, { returnObjects: true })} />
              <h4>{a('climate.during')}</h4>
              <Steps items={a(`climate.${id}.during.${guardGroup}`, { returnObjects: true })} />
              <h4>{a('climate.after')}</h4>
              <Steps items={a(`climate.${id}.after.${guardGroup}`, { returnObjects: true })} />
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="ag-compare">
        <h2 id="ag-compare">{a('compare.title')}</h2>
        <p>{a('compare.text')}</p>
        <Compare input={input} extra={extra} onPick={change} f={f} />
      </section>

      <section aria-labelledby="ag-sources">
        <h2 id="ag-sources">{a('sources.title')}</h2>
        <p>{a('sources.text')}</p>
        <ul className="ag-steps">
          {SOURCES.map(([id, url]) => <li key={id}><a href={url} target="_blank" rel="noopener noreferrer">{a(`sources.${id}`)}</a></li>)}
        </ul>
        <p className="ag-note">{a('sources.estimates')}</p>
      </section>
    </div>
  );
};

export default Agriculture;
