import { useState } from 'react';
import { SOLO_NAME, MAX_PLAYERS, MAX_SOLO, MIN_PLAYERS, PRESET_IDS, ROLES, ROLE_IDS, SIDES, deckOf, deckProblem } from '../../../games/wolfVillage/roles';
import { useWv } from './hooks';
import { RoleCard, Scene } from './parts';

const Stepper = ({ value, min, max, onChange, label }) => {
  const { t } = useWv();
  return (
    <span className="wv-stepper" role="group" aria-label={label}>
      <button type="button" disabled={value <= min} onClick={() => onChange(-1)} aria-label={`${label}: ${t('fewer')}`}>−</button>
      <output>{value}</output>
      <button type="button" disabled={value >= max} onClick={() => onChange(1)} aria-label={`${label}: ${t('more')}`}>+</button>
    </span>
  );
};

export const Cards = ({ onBack }) => {
  const { t } = useWv();
  return (
    <div className="wv-menu">
      <button type="button" className="wv-ghost" onClick={onBack}>← {t('back')}</button>
      {SIDES.map((side) => (
        <div key={side} className="wv-block">
          <h3>{t(`sides.${side}.name`)} <small>{t(`sides.${side}.goal`)}</small></h3>
          <div className="wv-cards">{ROLE_IDS.filter((r) => ROLES[r].side === side).map((r) => <RoleCard key={r} role={r} />)}</div>
        </div>
      ))}
    </div>
  );
};

const Setup = ({ setup, setSetup, onStart }) => {
  const { t } = useWv();
  const [cards, setCards] = useState(false);
  const { mode, deck, custom, names } = setup;
  const n = setup.count[mode];
  const set = (x) => setSetup({ ...setup, ...x });
  const list = deckOf(setup);
  const problem = deckProblem(list, n);
  const counts = ROLE_IDS.filter((r) => list.includes(r)).map((r) => [r, list.filter((x) => x === r).length]);
  if (cards) return <Cards onBack={() => setCards(false)} />;
  return (
    <div className="wv-menu">
      <div className="wv-hero"><Scene /><p>{t('intro')}</p></div>

      <div className="wv-options">
        {['solo', 'group'].map((m) => (
          <button key={m} type="button" className={`wv-option${mode === m ? ' is-on' : ''}`} aria-pressed={mode === m} onClick={() => set({ mode: m })}>
            <span className="wv-option-pic" aria-hidden="true">{m === 'solo' ? '🧑' : '👥'}</span>
            <strong>{t(`${m}.name`)}</strong><small>{t(`${m}.text`)}</small>
          </button>
        ))}
      </div>

      <div className="wv-block wv-row">
        <h3>{t('players')}</h3>
        <Stepper value={n} min={MIN_PLAYERS} max={mode === 'solo' ? MAX_SOLO : MAX_PLAYERS} label={t('players')}
          onChange={(d) => set({ count: { ...setup.count, [mode]: n + d } })} />
      </div>

      {mode === 'solo' ? (
        <label className="wv-block wv-row">
          <span>{t('soloName')}</span>
          <input type="text" className="wv-solo-name" maxLength={14} autoComplete="off" value={setup.soloName || ''} placeholder={SOLO_NAME} onChange={(e) => set({ soloName: e.target.value })} />
        </label>
      ) : (
        <details className="wv-block">
          <summary>{t('names')}</summary>
          <div className="wv-names">
            {Array.from({ length: n }, (_, i) => (
              <input key={i} type="text" maxLength={14} autoComplete="off" value={names[i] || ''} placeholder={t('player', { n: i + 1 })} aria-label={t('player', { n: i + 1 })}
                onChange={(e) => { const next = [...names]; next[i] = e.target.value; set({ names: Array.from(next, (x) => x || '') }); }} />
            ))}
          </div>
        </details>
      )}

      <div className="wv-block">
        <h3>{t('deckTitle')}</h3>
        <div className="wv-options is-decks">
          {[...PRESET_IDS, 'custom'].map((id) => (
            <button key={id} type="button" className={`wv-option${deck === id ? ' is-on' : ''}`} aria-pressed={deck === id}
              onClick={() => set({ deck: id, ...(id === 'custom' && !Object.keys(custom).length ? { custom: Object.fromEntries(counts.filter(([r]) => r !== 'villager')) } : {}) })}>
              <strong>{t(`decks.${id}.name`)}</strong><small>{t(`decks.${id}.text`)}</small>
            </button>
          ))}
        </div>

        {deck === 'custom' ? SIDES.map((side) => (
          <div key={side} className="wv-custom">
            <h4>{t(`sides.${side}.name`)}</h4>
            {ROLE_IDS.filter((r) => ROLES[r].side === side && r !== 'villager').map((r) => {
              const step = ROLES[r].copies || 1;
              return (
                <div key={r} className="wv-custom-row">
                  <span title={t(`roles.${r}.text`)}><span aria-hidden="true">{ROLES[r].emoji}</span> {t(`roles.${r}.name`)}</span>
                  <Stepper value={custom[r] || 0} min={0} max={ROLES[r].copies || ROLES[r].max || 1} label={t(`roles.${r}.name`)}
                    onChange={(d) => set({ custom: { ...custom, [r]: (custom[r] || 0) + d * step } })} />
                </div>
              );
            })}
          </div>
        )) : null}

        <ul className="wv-deck">
          {counts.map(([r, k]) => <li key={r} className={`wv-${ROLES[r].side}`}><span aria-hidden="true">{ROLES[r].emoji}</span> {t(`roles.${r}.name`)}{k > 1 ? ` ×${k}` : ''}</li>)}
        </ul>
        <p className={problem ? 'wv-problem' : 'wv-dim'} role="status">{t('count', { have: list.length, need: n })}{problem ? `. ${t(`problem.${problem}`)}` : ''}</p>
        {list.includes('gambler') && <p className="wv-dim">{t('gamblerNote')}</p>}
      </div>

      <div className="wv-actions">
        <button type="button" className="wv-ghost" onClick={() => setCards(true)}>🃏 {t('cards')}</button>
        <button type="button" className="wv-go" disabled={!!problem} onClick={onStart}>🌕 {t('start')}</button>
      </div>
    </div>
  );
};

export default Setup;
