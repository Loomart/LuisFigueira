import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { trackDetail } from '../../lib/activity';
import { useF1 } from '../../lib/f1/data';
import { F1Context } from './context';
import { makeFormat } from './format';
import { Go, Ready } from './ui';
import Calendar from './Calendar';
import Circuits from './Circuits';
import Drivers from './Drivers';
import Guide from './Guide';
import Home from './Home';
import News from './News';
import Records from './Records';
import Results from './Results';
import Standings from './Standings';
import Teams from './Teams';
import Videos from './Videos';
import './F1.css';

const TABS = [['home', '🏠', Home], ['calendar', '📅', Calendar], ['results', '🏁', Results], ['standings', '🏆', Standings], ['drivers', '👤', Drivers], ['teams', '🏎️', Teams], ['circuits', '🛣️', Circuits], ['records', '📊', Records], ['news', '📰', News], ['videos', '🎬', Videos], ['guide', '📘', Guide]];

/** Fórmula 1 (/formula1). La vista y los filtros van en la dirección, para poder compartirlos y volver atrás. */
const F1 = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || 'en';
  const [params, setParams] = useSearchParams();
  const index = useF1('index');
  const top = useRef(null);
  const a = useCallback((key, o) => t(`f1.${key}`, o), [t]);
  const f = useMemo(() => makeFormat(lang, a), [lang, a]);
  const nav = useMemo(() => {
    const filled = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ''));
    const q = Object.fromEntries(params);
    return {
      q,
      href: (to) => `?${new URLSearchParams(filled(to))}`,
      go: (to) => { setParams(filled(to)); top.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); },
      set: (patch) => setParams(filled({ ...q, ...patch }), { replace: true }),
    };
  }, [params, setParams]);
  const [id, , View] = TABS.find(([tab]) => tab === params.get('s')) || TABS[0];
  useDocumentTitle(id === 'home' ? a('title') : `${a(`tabs.${id}`)} · ${a('title')}`);
  useEffect(() => { trackDetail(id); return () => trackDetail(''); }, [id]);
  const page = useMemo(() => ({ t, a, f, lang, nav }), [t, a, f, lang, nav]);

  return (
    <F1Context.Provider value={page}>
      <div className="f1-page" ref={top}>
        <header><h1>{a('title')}</h1><p>{a('intro')}</p></header>
        <nav className="f1-tabs" aria-label={a('menu')}>
          {TABS.map(([tab, icon]) => <Go key={tab} to={tab === 'home' ? {} : { s: tab }} className={tab === id ? 'is-on' : ''} aria-current={tab === id ? 'page' : undefined}><span aria-hidden="true">{icon}</span>{a(`tabs.${tab}`)}</Go>)}
        </nav>
        <div className="f1-view"><Ready files={[index]}>{() => <View index={index.data} />}</Ready></div>
        <footer className="f1-note">{a('disclaimer')}</footer>
      </div>
    </F1Context.Provider>
  );
};
export default F1;
