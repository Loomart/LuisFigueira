import { useEffect, useMemo, useRef, useState } from 'react';
import { copyText } from '../../../lib/copyText';
import { MIX, mixItems, mixLitres } from '../../../lib/building/diy/mix';
import { defaults, letterPieces, plan as planOf } from '../../../lib/building/diy/projects';
import Buckets from './Buckets';
import CutPlan from './CutPlan';
import Scene from './Scene';

const TEXTS = import.meta.glob('../../../data/building/diy/*.json');
const SOURCES = {
  ispm: ['https://mapa.gob.es/images/fr/ispm_15_mof2018_publicada2019_tcm36-469597.pdf', ['palletTable']],
  nest: ['https://www.consumer.es/?p=77599', ['birdHouse']],
  nestPlace: ['https://diario.madrid.es/huertosescolares/2021/03/15/como-favorecer-la-presencia-de-aves-en-el-huerto-escolar-cajas-nido-y-otras-actuaciones/', ['birdHouse']],
  slab: ['https://www.heidelbergmaterials.co.uk/en/ready-mixed-concrete/technical-information/how-to-lay-a-shed-base', ['brickHouse', 'barbecue']],
  bbq: ['https://www.homebuilding.co.uk/advice/how-to-build-a-brick-bbq', ['barbecue']],
};

/** Lo que se lee en cada opción: los números sueltos (filas, losas, ladrillos) se traducen a centímetros. */
const optionLabel = (param, v, d, f) => {
  if (['glass', 'hole', 'dog'].includes(param.id)) return d(`options.${param.id}.${v}`);
  const cm = { rows: v * 14, columns: v * 41 + 9, bricks: v * 25 - 1, slats: v * 17 - 2, pallets: v * 120, courses: v * 8 + 9, bays: v * 180 + 9 }[param.id];
  if (cm) return d(`options.${param.id}`, { cm, n: v });
  return param.unit ? `${f.num(v)} ${param.unit}` : f.num(v);
};

const FITS = ['litres', 'stere', 'seats', 'shade'];

const Project = ({ project, lang, d, f, guides, onGuide, onBack }) => {
  const [values, setValues] = useState(() => defaults(project));
  const [yaw, setYaw] = useState(35);
  const [texts, setTexts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState('');
  const title = useRef(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); title.current?.scrollIntoView({ block: 'start' }); }, []);
  useEffect(() => {
    let alive = true;
    TEXTS[`../../../data/building/diy/${project.id}.json`]().then((m) => { if (alive) setTexts(m.default); }, () => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [project.id]);

  const plan = useMemo(() => planOf(project, values), [project, values]);
  const rows = useMemo(() => letterPieces(plan), [plan]);
  const { model } = plan;
  const name = d(`items.${project.id}.title`);
  const text = texts && (texts[lang] || texts.en);
  const sources = Object.entries(SOURCES).filter(([, [, ids]]) => ids.includes(project.id));
  const cm = (v) => `${f.num(v)} cm`;

  const buy = [
    ...plan.timber.map((t) => [d('barTitle', { name: d(`mats.${t.mat}`), len: f.num(t.bar / 100) }), f.int(t.bars.length)]),
    ...(plan.sheets.length ? [[d('mats.sheet'), f.int(plan.sheets.length)]] : []),
    ...mixItems(plan.mix).map(([id, n, unit]) => [d(`materials.${id}`), d(`units.${unit}`, { n: f.num(n) })]),
    ...plan.extras.map(([id, n, unit]) => [d(`materials.${id}`), d(`units.${unit}`, { n: f.num(n) })]),
  ];
  const copy = async () => {
    const ok = await copyText([name, ...buy.map(([what, n]) => `- ${what}: ${n}`)].join('\n'));
    setCopied(d(ok ? 'copied' : 'copyError'));
  };
  const turn = (by) => setYaw((y) => y + by);

  const picture = (kind, i, heading) => {
    if (kind === 'cuts') return <CutPlan plan={plan} rows={rows} d={d} f={f} />;
    if (MIX[kind]) return <><Buckets parts={MIX[kind]} d={d} /><p className="dy-note dy-total">{d('mixTotal', { n: f.int(Math.ceil(mixLitres(plan.mix, kind) / 5) * 5) })}</p></>;
    return <Scene model={model} stage={kind} mark label={d('stepDrawing', { n: i + 1, title: heading })} />;
  };

  return (
    <article className="dy-project">
      <button type="button" className="dy-back" onClick={onBack}>← {d('back')}</button>
      <h3 ref={title} tabIndex={-1}>{name}</h3>
      <p className="dy-lead">{d(`items.${project.id}.summary`)}</p>

      <div className="dy-top">
        <div className="dy-main">
          <Scene model={model} yaw={yaw} dims label={d('drawing', { name })} fmt={(v) => (project.id === 'path' && v >= 200 ? `${f.num(v / 100)} m` : cm(v))} />
          <div className="dy-turn">
            <button type="button" onClick={() => turn(-45)} aria-label={d('rotateLeft')}>↺</button>
            <button type="button" onClick={() => turn(45)} aria-label={d('rotateRight')}>↻</button>
          </div>
        </div>
        <div>
          <h4>{d('size')}</h4>
          <div className="dy-fields">
            {project.params.map((p) => (
              <label key={p.id}>
                <span>{d(`params.${p.id}`)}</span>
                <select value={String(values[p.id])} onChange={(e) => { setCopied(''); setValues((v) => ({ ...v, [p.id]: p.options.find((o) => String(o) === e.target.value) })); }}>
                  {p.options.map((o) => <option key={o} value={String(o)}>{optionLabel(p, o, d, f)}</option>)}
                </select>
              </label>
            ))}
          </div>
          <dl className="dy-facts">
            <div><dt>{d('facts.level')}</dt><dd>{d(`levels.${project.level}`)}</dd></div>
            <div><dt>{d('facts.hours')}</dt><dd>{d('hours', { a: project.hours[0], b: project.hours[1] })}</dd></div>
            <div><dt>{d('facts.people')}</dt><dd>{project.people}</dd></div>
          </dl>
          {model.inside && <p className="dy-note">{d('inside', { a: f.num(model.inside[0]), b: f.num(model.inside[1]), c: model.door[0], d: model.door[1] })}</p>}
          {model.inner && <p className="dy-note">{d('grillSize', { a: f.num(model.inner[0]), b: f.num(model.inner[1]) })}</p>}
          {FITS.filter((k) => model[k]).map((k) => <p key={k} className="dy-note">{d(`fits.${k}`, { n: f.num(model[k]) })}</p>)}
          {model.shown > 0 && <p className="dy-note">{d('shownPart', { m: f.num(model.shown / 100) })}</p>}
        </div>
      </div>

      {failed && <p role="alert">{d('error')}</p>}
      {!failed && !text && <p role="status">{d('loading')}</p>}
      {text && (
        <>
          <div className="dy-safety">
            <h4>{d('safety')}</h4>
            <ul>{text.safety.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>

          <div className="dy-two">
            <div>
              <h4>{d('shopping')}</h4>
              <table className="dy-table">
                <thead><tr><th scope="col">{d('material')}</th><th scope="col">{d('amount')}</th></tr></thead>
                <tbody>{buy.map(([what, n]) => <tr key={what}><td>{what}</td><td>{n}</td></tr>)}</tbody>
              </table>
              <p className="dy-note">{d('shoppingNote')}</p>
              <p className="dy-copy"><button type="button" onClick={copy}>{d('copy')}</button> <span role="status">{copied}</span></p>
            </div>
            <div>
              <h4>{d('tools')}</h4>
              <ul className="dy-list">{text.tools.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>

          {rows.length > 0 && (
            <>
              <h4>{d('cuts')}</h4>
              <p>{d('cutsText')}</p>
              <div className="dy-two">
                <table className="dy-table">
                  <thead><tr><th scope="col">{d('piece')}</th><th scope="col">{d('measure')}</th><th scope="col">{d('count')}</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td><b className="dy-letter">{r.letter}</b> {d(`pieces.${r.name}`)}</td>
                        <td>{r.len ? cm(r.len) : `${f.num(r.w)} × ${f.num(r.h)} cm`}</td>
                        <td>{r.n}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!project.steps.includes('cuts') && <CutPlan plan={plan} rows={rows} d={d} f={f} />}
              </div>
            </>
          )}

          <h4>{d('steps')}</h4>
          <p>{d('newParts')}{model.parts.some((p) => p.mat === 'brick') && ` ${d('newBricks')}`}</p>
          <ol className="dy-steps">
            {text.steps.map((s, i) => (
              <li key={s.title}>
                <div className="dy-pic">{picture(project.steps[i], i, s.title)}</div>
                <div>
                  <h5><span>{i + 1}.</span> {s.title}</h5>
                  <p>{s.text}</p>
                  {s.tip && <p className="dy-tip"><strong>{d('tip')}:</strong> {s.tip}</p>}
                </div>
              </li>
            ))}
          </ol>

          {guides.length > 0 && (
            <>
              <h4>{d('related')}</h4>
              <ul className="dy-related">{guides.map(([id, name]) => <li key={id}><button type="button" onClick={() => onGuide(id)}>{name} →</button></li>)}</ul>
            </>
          )}

          {sources.length > 0 && (
            <>
              <h4>{d('sources')}</h4>
              <ul className="dy-list">{sources.map(([id, [url]]) => <li key={id}><a href={url} target="_blank" rel="noopener noreferrer">{d(`source.${id}`)}</a></li>)}</ul>
            </>
          )}
          <p className="dy-note">{d('sourcesText')}</p>
        </>
      )}
    </article>
  );
};

export default Project;
