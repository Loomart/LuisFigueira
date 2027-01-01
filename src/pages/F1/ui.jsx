import { useState } from 'react';
import { useF1 } from '../../lib/f1/data';
import { colorOf, flagOf } from '../../lib/f1/model';
import { usePage } from './context';

/** Cargando, error con «Reintentar» o el contenido. `files` son resultados de useF1. */
export const Ready = ({ files, children }) => {
  const { a } = usePage();
  const failed = files.filter((f) => f.error);
  if (failed.length) {
    return <div className="f1-note is-box" role="alert">{a('error')} <button type="button" className="f1-btn" onClick={() => failed.forEach((f) => f.retry())}>{a('retry')}</button></div>;
  }
  return files.every((f) => f.data) ? children() : <p className="f1-note" role="status">{a('loading')}</p>;
};

/** Enlace interno a otra vista de la página. */
export const Go = ({ to, children, className = 'f1-link', ...rest }) => {
  const { nav } = usePage();
  return <a href={nav.href(to)} className={className} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); nav.go(to); }} {...rest}>{children}</a>;
};
export const Out = ({ href, children, className = 'f1-link' }) => {
  const { a } = usePage();
  return <a href={href} className={className} target="_blank" rel="noopener noreferrer">{children}<span className="f1-sr"> {a('newTab')}</span></a>;
};

export const Flag = ({ cc }) => <span className="f1-flag" aria-hidden="true">{flagOf(cc)}</span>;
export const Driver = ({ id, people }) => <Go to={{ s: 'drivers', id }}><Flag cc={people?.[id]?.c} /> {people?.[id]?.n || id}</Go>;
export const Team = ({ id, squads }) => <Go to={{ s: 'teams', id }} className="f1-link f1-team"><i style={{ background: colorOf(id) }} aria-hidden="true" />{squads?.[id] || id}</Go>;

export const Choice = ({ label, options, value, onChange }) => (
  <div className="f1-choice" role="group" aria-label={label}>
    {options.map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}
  </div>
);
export const Select = ({ label, options, value, onChange }) => (
  <label className="f1-field"><span>{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>
  </label>
);
export const Search = ({ value, onChange, label }) => (
  <label className="f1-field"><span>{label}</span><input type="search" value={value} onChange={(e) => onChange(e.target.value)} /></label>
);
/** Temporada, con botones para la anterior y la siguiente. */
export const Year = ({ years, value, onChange }) => {
  const { a } = usePage();
  const i = years.indexOf(value);
  return (
    <div className="f1-year">
      <button type="button" className="f1-btn" disabled={i <= 0} onClick={() => onChange(years[i - 1])} aria-label={a('prevSeason')}>‹</button>
      <Select label={a('season')} value={String(value)} options={[...years].reverse().map((y) => [String(y), String(y)])} onChange={(y) => onChange(Number(y))} />
      <button type="button" className="f1-btn" disabled={i >= years.length - 1} onClick={() => onChange(years[i + 1])} aria-label={a('nextSeason')}>›</button>
    </div>
  );
};

export const Stat = ({ label, value }) => <div><dt>{label}</dt><dd>{value}</dd></div>;

/** Foto de Commons, o las iniciales sobre el color del equipo si no hay. `credit` muestra autor y licencia. */
export const Photo = ({ item, name, team, credit = false, optional = false }) => {
  const { a } = usePage();
  const images = useF1('wiki-images').data?.items;
  const [broken, setBroken] = useState(null);
  const img = images?.[item]?.src === broken ? undefined : images?.[item]; // si no carga, las iniciales
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('');
  if (optional && !img) return null;
  return (
    <figure className="f1-photo" style={{ '--team': colorOf(team) }}>
      {img ? <img src={img.src} onError={() => setBroken(img.src)} width={img.w} height={img.h} alt={credit ? name : ''} loading="lazy" decoding="async" className={item.startsWith('driver:') ? 'is-face' : ''} />
        : <span className="f1-initials" aria-hidden="true">{initials}</span>}
      {img && credit && <figcaption>{a('photo')}: <Out href={img.page}>{img.by}</Out>, {img.licUrl ? <Out href={img.licUrl}>{img.lic}</Out> : img.lic}</figcaption>}
    </figure>
  );
};

/** Presentación tomada de Wikipedia en el idioma de la página (o en inglés si no la hay). */
export const About = ({ item }) => {
  const { a, lang } = usePage();
  const mine = useF1(`wiki-${lang}`); const english = useF1(lang === 'en' ? null : 'wiki-en');
  const own = mine.data?.items[item]; const text = own || ((mine.data || mine.error) && english.data?.items[item]);
  if (!text) return null;
  return <p className="f1-about" lang={own ? undefined : 'en'}>{text.t} <Out href={text.url}>{a('readWiki')}</Out> <small>(CC BY-SA 4.0)</small></p>;
};

/** El trazado del circuito. */
export const Track = ({ path, label }) => (path ? <svg className="f1-track" viewBox="0 0 500 500" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}><path d={path} /></svg> : null);
