import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchAncestors, GenealogyError, searchPeople } from '../../lib/genealogy/api';
import { ancestorsByGeneration, formatDate, fullName } from './tree';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import './Genealogy.css';

const PAGE_SIZE = 20;
const GENERATIONS = 4;
const SLOW_AFTER_MS = 4000;

const errorCode = (err) => (err instanceof GenealogyError ? err.code : 'server');

/** One line of a person card: "Born: 30 November 1835 · Florida, Missouri". */
function Fact({ label, date, place, locale, unknown }) {
  const text = [formatDate(date, locale), place].filter(Boolean).join(' · ');
  return (
    <p className="gn-fact">
      <span className="gn-fact-label">{label}</span> {text || <span className="gn-muted">{unknown}</span>}
    </p>
  );
}

function PersonCard({ person, locale, onAncestors, compact = false }) {
  const { t } = useTranslation();
  return (
    <li className="gn-person">
      <h3>{fullName(person) || t('genealogy.person.noName')}</h3>
      <Fact label={t('genealogy.person.born')} date={person.fechaNacimiento} place={person.lugarNacimiento} locale={locale} unknown={t('genealogy.person.unknown')} />
      <Fact label={t('genealogy.person.died')} date={person.fechaDefuncion} place={person.lugarDefuncion} locale={locale} unknown={t('genealogy.person.unknown')} />
      <div className="gn-person-actions">
        {!compact && person.clave && (
          <button type="button" className="gn-btn gn-btn-ghost" onClick={() => onAncestors(person)}>
            🌳 {t('genealogy.person.ancestors')}
          </button>
        )}
        {person.url && (
          <a className="gn-link" href={person.url} target="_blank" rel="noopener noreferrer">
            {t('genealogy.person.profile')} ↗
          </a>
        )}
      </div>
    </li>
  );
}

/**
 * Genealogy: search people on WikiTree through the genealogia-api service and
 * show a person's ancestors by generation. Nothing is stored.
 */
export default function Genealogy() {
  const { t, i18n } = useTranslation();
  useDocumentTitle(t('genealogy.title'));
  const locale = i18n.resolvedLanguage || i18n.language || 'en';

  const [form, setForm] = useState({ firstName: '', lastName: '', place: '' });
  const [query, setQuery] = useState(null);
  const [search, setSearch] = useState({ status: 'idle', people: [], total: 0, error: null });
  const [ancestors, setAncestors] = useState({ status: 'idle', person: null, generations: [], error: null });
  const [slow, setSlow] = useState(false);
  const [formError, setFormError] = useState(false);
  const ancestorsRef = useRef(null);
  const requestRef = useRef(0);

  const busy = search.status === 'loading' || ancestors.status === 'loading';

  // The free host sleeps when idle: after a few seconds, say why it is taking long.
  useEffect(() => {
    if (!busy) return undefined;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  const runSearch = async (criteria, start) => {
    const request = ++requestRef.current;
    setSearch((s) => ({ ...s, status: 'loading', error: null, people: start ? s.people : [] }));
    try {
      const data = await searchPeople({ ...criteria, limit: PAGE_SIZE, start });
      if (request !== requestRef.current) return;
      const found = Array.isArray(data?.personas) ? data.personas : [];
      setSearch((s) => ({
        status: 'ok',
        people: start ? [...s.people, ...found] : found,
        total: Number(data?.total) || found.length,
        error: null,
      }));
    } catch (err) {
      if (request !== requestRef.current) return;
      setSearch((s) => ({ ...s, status: 'error', error: errorCode(err) }));
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const criteria = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      place: form.place.trim(),
    };
    if (!criteria.firstName && !criteria.lastName) {
      setFormError(true);
      return;
    }
    setFormError(false);
    setQuery(criteria);
    setAncestors({ status: 'idle', person: null, generations: [], error: null });
    runSearch(criteria, 0);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (formError) setFormError(false);
  };

  const showAncestors = async (person) => {
    setAncestors({ status: 'loading', person, generations: [], error: null });
    requestAnimationFrame(() => ancestorsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    try {
      const people = await fetchAncestors(person.clave, GENERATIONS);
      const generations = ancestorsByGeneration(Array.isArray(people) ? people : [], person.clave);
      setAncestors({ status: 'ok', person, generations, error: null });
    } catch (err) {
      setAncestors({ status: 'error', person, generations: [], error: errorCode(err) });
    }
  };

  const closeAncestors = () => setAncestors({ status: 'idle', person: null, generations: [], error: null });

  const hasMore = search.status === 'ok' && search.people.length < search.total;

  return (
    <section className="page gn-page">
      <header className="gn-hero">
        <h1>{t('genealogy.title')}</h1>
        <p className="gn-muted">{t('genealogy.subtitle')}</p>
      </header>

      <form className="gn-card gn-form" onSubmit={handleSubmit} noValidate>
        <label>
          <span>{t('genealogy.form.firstName')}</span>
          <input name="firstName" value={form.firstName} onChange={handleChange} autoComplete="off" maxLength={80} />
        </label>
        <label>
          <span>{t('genealogy.form.lastName')}</span>
          <input name="lastName" value={form.lastName} onChange={handleChange} autoComplete="off" maxLength={80} />
        </label>
        <label>
          <span>{t('genealogy.form.place')}</span>
          <input name="place" value={form.place} onChange={handleChange} autoComplete="off" maxLength={120} />
        </label>
        <button type="submit" className="gn-btn" disabled={search.status === 'loading'}>
          {t('genealogy.form.search')}
        </button>
        {formError && <p className="gn-error gn-form-error" role="alert">{t('genealogy.form.needName')}</p>}
      </form>

      <div aria-live="polite">
        {busy && slow && <p className="gn-muted gn-status">{t('genealogy.slow')}</p>}
        {search.status === 'loading' && !search.people.length && <p className="gn-muted gn-status">{t('genealogy.loading')}</p>}
        {search.status === 'error' && <p className="gn-error gn-status" role="alert">{t(`genealogy.errors.${search.error}`)}</p>}
        {search.status === 'ok' && !search.people.length && <p className="gn-muted gn-status">{t('genealogy.results.none')}</p>}
      </div>

      {ancestors.person && (
        <div className="gn-card gn-ancestors" ref={ancestorsRef}>
          <div className="gn-ancestors-head">
            <h2>{t('genealogy.ancestors.title', { name: fullName(ancestors.person) || t('genealogy.person.noName') })}</h2>
            <button type="button" className="gn-btn gn-btn-ghost" onClick={closeAncestors}>{t('genealogy.ancestors.close')}</button>
          </div>
          {ancestors.status === 'loading' && <p className="gn-muted">{t('genealogy.ancestors.loading')}</p>}
          {ancestors.status === 'error' && <p className="gn-error" role="alert">{t(`genealogy.errors.${ancestors.error}`)}</p>}
          {ancestors.status === 'ok' && !ancestors.generations.length && <p className="gn-muted">{t('genealogy.ancestors.none')}</p>}
          {ancestors.generations.map((people, index) => (
            <div className="gn-generation" key={index}>
              <h3 className="gn-generation-title">{t(`genealogy.ancestors.generation.${index + 1}`)}</h3>
              <ul className="gn-people">
                {people.map((person) => <PersonCard key={person.id} person={person} locale={locale} compact />)}
              </ul>
            </div>
          ))}
        </div>
      )}

      {search.people.length > 0 && (
        <div className="gn-results">
          <h2>
            {t('genealogy.results.count', { count: search.total })}
            {search.people.length < search.total && (
              <span className="gn-muted gn-small"> {t('genealogy.results.showing', { shown: search.people.length, total: search.total })}</span>
            )}
          </h2>
          <ul className="gn-people">
            {search.people.map((person) => (
              <PersonCard key={person.id} person={person} locale={locale} onAncestors={showAncestors} />
            ))}
          </ul>
          {hasMore && (
            <button type="button" className="gn-btn gn-btn-ghost gn-more" onClick={() => runSearch(query, search.people.length)}>
              {t('genealogy.results.more')}
            </button>
          )}
          {search.status === 'loading' && <p className="gn-muted gn-status">{t('genealogy.loading')}</p>}
        </div>
      )}

      <p className="gn-muted gn-small gn-note">{t('genealogy.note')}</p>
    </section>
  );
}
