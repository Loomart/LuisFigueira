import { useCallback, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { GROUPS, GUIDES } from '../../data/building/guides';
import { MIXES } from '../../lib/building/mixes';
import DiyProjects from './diy';
import Guide from './Guide';
import MixCalc from './MixCalc';
import { ConcreteCalc, RenderCalc, StairsCalc, TilesCalc, WallCalc, WeldCalc } from './WorkCalcs';
import Drawing from './art';
import { Choice } from './fields';
import { makeFormat } from './format';
import './Building.css';

const CALCS = [
  ['mix', '🪣', MixCalc], ['wall', '🧱', WallCalc], ['concrete', '🏗️', ConcreteCalc],
  ['render', '🖌️', RenderCalc], ['tiles', '🔲', TilesCalc], ['stairs', '🪜', StairsCalc], ['weld', '⚡', WeldCalc],
];
/** Cada calculadora empieza con un ejemplo, para ver el resultado antes de escribir nada. */
const START = {
  mix: { mode: 'have', mix: 'm4', sand: 'dry', have: { sand: { amount: 3, unit: 'kg' } }, litres: 100, litresUnit: 'l' },
  wall: { length: 4, height: 1, openings: null, brick: 'perforated', l: 24, h: 11.5, t: 11.5, joint: 10, waste: 5, mix: 'm6' },
  concrete: { shape: 'slab', length: 4, width: 3, depth: 10, count: 6, diameter: 30, base: 15, mix: 'c3' },
  render: { area: 12, thick: 15, mix: 'lime' },
  tiles: { area: 10, a: 30, b: 30, thick: 9, joint: 3, pattern: 'straight' },
  stairs: { rise: 54, run: null },
  weld: { process: 'stick', metal: 'steel', joint: 'fillet', thick: 3, length: 50 },
};
const SOURCES = [
  ['fl90', 'https://w3.ual.es/Depar/proyectosingenieria/descargas/Normas_Edificacion/NBE-FL-90.pdf'],
  ['utn', 'https://www.frro.utn.edu.ar/repositorio/catedras/civil/1_anio/civil1/files/IC%20I-Morteros%20y%20hormigones.pdf'],
  ['ietcc', 'https://www.ietcc.csic.es/wp-content/uploads/2020/06/c3_puesta-obra-peque%C3%B1o-formato.pdf'],
  ['sua', 'https://normatia.com/es/normativa/cte-db-sua/2022/seccion-sua-1-seguridad-frente-al-riesgo-de-caidas'],
  ['glue', 'https://www.holcim.es/sites/spain/files/documents/tector_cola_plus.pdf'],
  ['trowel', 'https://esp.sika.com/dam/dms/es01/9/Adhesivo%20cer%C3%A1mico.pdf'],
  ['render', 'https://www.es.weber/files/es/2026-01/weberev_HIDRO.pdf'],
  ['dry', 'https://www.holcim.es/sites/spain/files/2023-06/tectorr-hormigon-seco-h25.pdf'],
  ['safety', 'https://www.ibermutua.es/form/cemento'],
  ['rod', 'https://ch-delivery.lincolnelectric.com/api/public/content/0a466bf3e2b44d0395103d46fd69a940'],
  ['inox', 'https://ch-delivery.lincolnelectric.com/api/public/content/eb3cb1951709437a905cceec93ddcb29'],
  ['mag', 'https://www.millerwelds.com/resources/article-library/mig-welding-setting-the-correct-parameters'],
  ['cast', 'https://inspenet.com/articulos/guia-como-soldar-hierro-fundido/'],
  ['arc', 'https://www.insst.es/documentacion/colecciones-tecnicas/ntp-notas-tecnicas-de-prevencion/14-serie-ntp-numeros-471-a-505-ano-1999/ntp-494-soldadura-electrica-al-arco-normas-de-seguridad'],
  ['fire', 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.252'],
  ['grinder', 'https://www.insst.es/documentacion/colecciones-tecnicas/ntp-notas-tecnicas-de-prevencion/8-serie-ntp-numeros-261-a-295-ano-1992/ntp-281-amoladoras-angulares'],
  ['post', 'https://www.quikrete.com/athome/SettingPostsInstructions.asp'],
];

/** Índice de la página: ancla y texto de cada sección. */
const TOC = [['bd-calc', 'calcs.title'], ['bd-mixes', 'recipes.title'], ['bd-metals', 'metals.title'], ['bd-guides', 'guidesTitle'], ['bd-diy', 'diy.title'], ['bd-safety', 'safety.title']];

const METAL_TABLE = ['mild', 'rebar', 'galvanized', 'stainless', 'cast', 'aluminium'];

/** Construcción civil (/construccion): calculadoras de mezclas, obra y soldadura, y tutoriales con dibujos. */
const Building = () => {
  const { t, i18n } = useTranslation();
  const b = useCallback((key, o) => t(`building.${key}`, o), [t]);
  useDocumentTitle(b('title'));
  const f = useMemo(() => makeFormat(i18n.language), [i18n.language]);
  const [params, setParams] = useSearchParams();
  const [values, setValues] = useState(START);
  const calcs = useRef(null);
  const guides = useRef(null);

  const calc = CALCS.find(([id]) => id === params.get('calc')) || CALCS[0];
  const [calcId, , Calc] = calc;
  const guide = GUIDES.find((g) => g.id === params.get('guia'));
  const go = (key, value, replace) => setParams((prev) => { const p = new URLSearchParams(prev); if (value) p.set(key, value); else p.delete(key); return p; }, { replace, preventScrollReset: true });
  const openCalc = (id) => { go('calc', id, true); calcs.current?.scrollIntoView({ block: 'start' }); };
  const set = (patch) => setValues((prev) => ({ ...prev, [calcId]: { ...prev[calcId], ...patch } }));
  const tryMix = (id) => { setValues((prev) => ({ ...prev, mix: { ...prev.mix, mix: id } })); openCalc('mix'); };
  const safety = b('safety.items', { returnObjects: true });

  return (
    <div className="bd-page">
      <header className="bd-hero">
        <h1>{b('title')}</h1>
        <p>{b('intro')}</p>
        <nav className="bd-toc" aria-label={b('toc')}>
          {TOC.map(([id, key]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.closest('section')?.scrollIntoView({ block: 'start' }); }}>{b(key)}</a>)}
        </nav>
      </header>

      <section aria-labelledby="bd-calc" ref={calcs}>
        <h2 id="bd-calc">{b('calcs.title')}</h2>
        <p>{b('calcs.text')}</p>
        <Choice label={b('calcs.title')} value={calcId} options={CALCS.map(([id, icon]) => [id, b(`calcs.${id}`), icon])} onChange={(id) => go('calc', id, true)} />
        <div className="bd-panel"><Calc key={calcId} v={values[calcId]} set={set} f={f} /></div>
      </section>

      <section aria-labelledby="bd-mixes">
        <h2 id="bd-mixes">{b('recipes.title')}</h2>
        <p>{b('recipes.text')}</p>
        {['mortar', 'concrete'].map((kind) => (
          <div key={kind}>
            <h3>{b(`recipes.${kind}`)}</h3>
            <ul className="bd-recipes">
              {MIXES.filter((m) => m.kind === kind).map((m) => (
                <li key={m.id}>
                  <h4>{b(`mixes.${m.id}.name`)}</h4>
                  <div className="bd-bar" aria-hidden="true">{Object.entries(m.parts).map(([id, n]) => <i key={id} className={`bd-dot-${id}`} style={{ flexGrow: n }} />)}</div>
                  <p className="bd-parts">{Object.entries(m.parts).map(([id, n]) => `${f.num(n)} ${b(`materials.${id}`).toLowerCase()}`).join(' + ')}</p>
                  <p>{b(`mixes.${m.id}.use`)}{m.strength ? ` ${b('recipes.strength', { n: m.strength })}` : ''}</p>
                  <button type="button" className="bd-link" onClick={() => tryMix(m.id)}>{b('recipes.try')}</button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section aria-labelledby="bd-metals">
        <h2 id="bd-metals">{b('metals.title')}</h2>
        <p>{b('metals.text')}</p>
        <div className="bd-scroll" tabIndex={0} role="region" aria-label={b('metals.title')}>
          <table className="bd-table bd-metals">
            <thead><tr><th>{b('metals.metal')}</th><th>{b('metals.clue')}</th><th>{b('metals.how')}</th></tr></thead>
            <tbody>{METAL_TABLE.map((id) => <tr key={id}><th scope="row">{b(`metals.${id}.name`)}</th><td>{b(`metals.${id}.clue`)}</td><td>{b(`metals.${id}.how`)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="bd-guides" ref={guides}>
        <h2 id="bd-guides">{b('guidesTitle')}</h2>
        {guide ? <Guide key={guide.id} guide={guide} f={f} onCalc={openCalc} onBack={() => { go('guia', null); guides.current?.scrollIntoView({ block: 'start' }); }} /> : (
          <>
            <p>{b('guidesText')}</p>
            {GROUPS.map((group) => (
              <div key={group}>
                <h3>{b(`groups.${group}`)}</h3>
                <ul className="bd-cards">
                  {GUIDES.filter((g) => g.group === group).map((g) => (
                    <li key={g.id}>
                      <button type="button" onClick={() => go('guia', g.id)}>
                        <Drawing id={g.cover} />
                        <strong>{b(`guides.${g.id}.title`)}</strong>
                        <span>{b(`guides.${g.id}.summary`)}</span>
                        <small>{b(`guide.levels.${g.level}`)} · {b('guide.steps', { count: g.steps.length })}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}
      </section>

      <section aria-labelledby="bd-diy">
        <h2 id="bd-diy">{b('diy.title')}</h2>
        <DiyProjects />
      </section>

      <section aria-labelledby="bd-safety">
        <h2 id="bd-safety">{b('safety.title')}</h2>
        <dl className="bd-safety">
          {Array.isArray(safety) && safety.map((x) => <div key={x.title}><dt>{x.title}</dt><dd>{x.text}</dd></div>)}
        </dl>
      </section>

      <section aria-labelledby="bd-sources">
        <h2 id="bd-sources">{b('sources.title')}</h2>
        <p>{b('sources.text')}</p>
        <ul className="bd-sources">{SOURCES.map(([id, url]) => <li key={id}><a href={url} target="_blank" rel="noopener noreferrer">{b(`sources.${id}`)}</a></li>)}</ul>
      </section>
    </div>
  );
};

export default Building;
