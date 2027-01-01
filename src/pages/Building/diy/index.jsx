import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { KINDS, PROJECTS, defaults, plan, projectOf } from '../../../lib/building/diy/projects';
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

/** Los proyectos de la sección de construcción, con filtro por tipo. El abierto va en la dirección: ?diy=<id>. */
const DiyProjects = () => {
  const { t, i18n } = useTranslation();
  const d = useCallback((key, o) => t(`building.diy.${key}`, o), [t]);
  const lang = i18n.language.slice(0, 2);
  const f = useMemo(() => {
    const int = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 }); const num = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 });
    return { int: (v) => int.format(v), num: (v) => num.format(v) };
  }, [i18n.language]);
  const [params, setParams] = useSearchParams();
  const [kind, setKind] = useState('all');
  const open = projectOf(params.get('diy'));
  const go = (id) => setParams((prev) => { const next = new URLSearchParams(prev); if (id) next.set('diy', id); else next.delete('diy'); return next; }, { preventScrollReset: true });

  // Un tutorial de la página: se abre en su sección, más arriba, y el proyecto sigue abierto al volver.
  const openGuide = (id) => setParams((prev) => { const next = new URLSearchParams(prev); next.set('guia', id); return next; }, { preventScrollReset: true });
  const guides = (open?.guides || []).map((id) => [id, t(`building.guides.${id}.title`)]);
  const list = PROJECTS.filter((p) => kind === 'all' || p.kind === kind);

  return (
    <div className="dy">
      {open ? <Project key={open.id} project={open} lang={lang} d={d} f={f} guides={guides} onGuide={openGuide} onBack={() => go(null)} /> : (
        <>
          <p className="dy-lead">{d('intro')}</p>
          <div className="dy-kinds" role="group" aria-label={d('filter')}>
            {['all', ...KINDS].map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {d(`kinds.${k}`)} <small>{k === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.kind === k).length}</small>
              </button>
            ))}
          </div>
          <ul className="dy-grid">{list.map((p) => <Card key={p.id} project={p} d={d} onOpen={() => go(p.id)} />)}</ul>
        </>
      )}
    </div>
  );
};

export default DiyProjects;
