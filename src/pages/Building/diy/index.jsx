import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PROJECTS, defaults, plan, projectOf } from '../../../lib/building/diy/projects';
import Project from './Project';
import Scene from './Scene';
import './Diy.css';

const Card = ({ project, d, onOpen }) => {
  const model = useMemo(() => plan(project, defaults(project)).model, [project]);
  return (
    <li>
      <button type="button" onClick={onOpen}>
        <Scene model={model} />
        <strong>{d(`items.${project.id}.title`)}</strong>
        <span>{d(`items.${project.id}.summary`)}</span>
        <small>{d(`levels.${project.level}`)} · {d('hours', { a: project.hours[0], b: project.hours[1] })}</small>
      </button>
    </li>
  );
};

/** Los 10 proyectos de la sección de construcción. El abierto va en la dirección: ?diy=<id>. */
const DiyProjects = () => {
  const { t, i18n } = useTranslation();
  const d = useCallback((key, o) => t(`building.diy.${key}`, o), [t]);
  const lang = i18n.language.slice(0, 2);
  const f = useMemo(() => {
    const int = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 }); const num = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 });
    return { int: (v) => int.format(v), num: (v) => num.format(v) };
  }, [i18n.language]);
  const [params, setParams] = useSearchParams();
  const open = projectOf(params.get('diy'));
  const go = (id) => setParams((prev) => { const next = new URLSearchParams(prev); if (id) next.set('diy', id); else next.delete('diy'); return next; }, { preventScrollReset: true });

  return (
    <div className="dy">
      {open ? <Project key={open.id} project={open} lang={lang} d={d} f={f} onBack={() => go(null)} /> : (
        <>
          <p className="dy-lead">{d('intro')}</p>
          <ul className="dy-grid">{PROJECTS.map((p) => <Card key={p.id} project={p} d={d} onOpen={() => go(p.id)} />)}</ul>
        </>
      )}
    </div>
  );
};

export default DiyProjects;
