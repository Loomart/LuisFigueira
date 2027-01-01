import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Drawing from './art';

const FILES = import.meta.glob('../../data/building/guides/*.json');
const List = ({ title, items }) => <div><h4>{title}</h4><ul>{items.map((x) => <li key={x}>{x}</li>)}</ul></div>;

/** Un tutorial abierto: herramientas, materiales, pasos con su dibujo y fallos típicos. */
const Guide = ({ guide, onBack, onCalc, f }) => {
  const { t, i18n } = useTranslation();
  const b = (key, o) => t(`building.${key}`, o);
  const [file, setFile] = useState(null);
  const [failed, setFailed] = useState(false);
  const top = useRef(null);
  useEffect(() => {
    let alive = true;
    FILES[`../../data/building/guides/${guide.id}.json`]().then((m) => { if (alive) setFile(m.default); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [guide.id]);
  useEffect(() => { top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'start' }); }, [guide.id]);

  const g = file && (file[i18n.language.slice(0, 2)] || file.en);
  return (
    <article className="bd-guide">
      <button type="button" className="bd-link" onClick={onBack}>← {b('guide.back')}</button>
      <h3 ref={top} tabIndex={-1}>{b(`guides.${guide.id}.title`)}</h3>
      <p className="bd-meta">{b(`guide.levels.${guide.level}`)} · {b('guide.hours', { n: f.num(guide.hours) })}</p>
      <p className="bd-lead">{b(`guides.${guide.id}.summary`)}</p>
      {failed && <p role="alert">{b('guide.error')}</p>}
      {!g && !failed && <p role="status">{b('guide.loading')}</p>}
      {g && (
        <>
          <div className="bd-lists">
            <List title={b('guide.tools')} items={g.tools} />
            <List title={b('guide.materials')} items={g.materials} />
            <List title={b('guide.safety')} items={g.safety} />
          </div>
          {guide.calc && <button type="button" className="bd-button" onClick={() => onCalc(guide.calc)}>{b('guide.calc')}</button>}
          <ol className="bd-steps">
            {g.steps.map((s, i) => (
              <li key={guide.steps[i]}>
                <div className="bd-pic"><Drawing id={guide.steps[i]} /></div>
                <div><h4>{i + 1}. {s.title}</h4><p>{s.text}</p>{s.tip && <p className="bd-tip"><strong>{b('guide.tip')}</strong> {s.tip}</p>}</div>
              </li>
            ))}
          </ol>
          <div className="bd-lists"><List title={b('guide.mistakes')} items={g.mistakes} /></div>
        </>
      )}
    </article>
  );
};

export default Guide;
