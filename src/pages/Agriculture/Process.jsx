import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PHASES, PROCESS, buildProcess, finalProduct, isNow, monthRuns, seedNeeds } from '../../lib/agriculture/process';
import { todayOfYear } from '../../lib/agriculture/weather';

const TEXTS = import.meta.glob('../../lib/agriculture/process/*.json');
const fileOf = (lang) => TEXTS[`../../lib/agriculture/process/${lang}.json`] || TEXTS['../../lib/agriculture/process/en.json'];
const REGISTER = 'https://www.mapa.gob.es/es/agricultura/temas/sanidad-vegetal/productos-fitosanitarios/registro-productos';

const fill = (text, vars) => text.replace(/{{(\w+)}}/g, (_, k) => vars?.[k] ?? '');

/** De la semilla al producto final: todos los pasos del cultivo elegido, en orden y con sus fechas. */
const Process = ({ result, f }) => {
  const { t, i18n } = useTranslation();
  const a = (key, o) => t(`agriculture.process.${key}`, o);
  const lang = i18n.language.slice(0, 2);
  const [texts, setTexts] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fileOf(lang)().then((m) => { if (alive) { setTexts(m.default); setFailed(false); } }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [lang]);

  const { crop } = result;
  const steps = useMemo(() => buildProcess(result), [result]);
  const need = useMemo(() => seedNeeds(result), [result]);
  const made = useMemo(() => finalProduct(result), [result]);
  const { sow } = PROCESS[crop.id];
  const today = todayOfYear();
  const weight = (kg) => (kg < 1 ? `${f.num(kg * 1000)} g` : f.kg(kg / 1000));
  const range = (from, to) => `${f.day(from)} – ${f.day(to)}`;

  if (failed) return <p role="alert">{a('error')}</p>;
  if (!texts) return <p role="status">{a('loading')}</p>;

  const read = (key) => (key.startsWith('crop.') ? texts.crops[crop.id][key.slice(5)] : texts.shared[key]);
  const varsOf = (s) => {
    if (s.months) return { months: monthRuns(s.months).map(([x, y]) => (x === y ? f.monthLong(x) : `${f.monthLong(x)} – ${f.monthLong(y)}`)).join(', '), m3: f.int(result.water.m3) };
    if (s.pruning) return { list: s.pruning.map((p) => `${t(`agriculture.crops.${crop.id}.pruning.${p.id}.title`)} (${range(p.from, p.to)})`).join('. ') };
    return s.vars;
  };
  const whenOf = (s) => {
    if (s.when) return a(`when.${s.when}`, { n: s.years });
    return s.from === undefined ? null : range(s.from, s.to);
  };

  const tiles = need.trees
    ? [['trees', f.int(need.trees), a(need.how === 'runner' ? 'runnersNote' : 'treesNote')]]
    : [
      [need.how === 'tuber' || need.how === 'clove' ? need.how : 'seed', weight(need.kg), need.seeds ? a('seeds', { n: f.int(need.seeds) }) : a('seedNote')],
      need.trays && ['trays', f.int(need.trays), a('traysNote')],
      ['depth', `${f.num(sow.depth)} cm`, a(need.how === 'tray' ? 'depthTray' : 'depthField')],
      ['soil', `${f.num(sow.soil[1])}–${f.temp(sow.soil[2])}`, a('soilNote', { min: f.temp(sow.soil[0]) })],
    ].filter(Boolean);
  if (made) tiles.push([`made.${made.id}`, made.unit === 'L' ? `${f.num(made.amount)} L` : f.kg(made.amount / 1000), a('madeNote')]);

  return (
    <>
      <div className="ag-tiles">
        {tiles.map(([id, value, note]) => <div key={id} className="ag-tile"><span>{a(id.startsWith('made.') ? id : `tiles.${id}`)}</span><strong>{value}</strong><small>{note}</small></div>)}
      </div>
      {PHASES.map((phase) => (
        <div key={phase} className="ag-phase">
          <h3>{texts.phases[phase]}</h3>
          <ol>
            {steps.map((s, i) => s.phase === phase && (
              <li key={s.id}>
                <span className="ag-step-n">{i + 1}</span>
                <div>
                  <h4>{texts.titles[s.title]}{isNow(s, today) && <span className="ag-now">{a('now')}</span>}</h4>
                  {whenOf(s) && <p className="ag-when">{whenOf(s)}</p>}
                  {s.text.map((key) => <p key={key}>{fill(read(key), varsOf(s))}</p>)}
                  {s.id === 'pests' && <p className="ag-note">{a('pestsNote')} <a href={REGISTER} target="_blank" rel="noopener noreferrer">{a('register')}</a></p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p className="ag-note">{a('note')}</p>
    </>
  );
};

export default Process;
