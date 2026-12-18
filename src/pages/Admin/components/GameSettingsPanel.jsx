import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GAME_SETTINGS } from '../../../data/gameSettings';
import { games } from '../../../data/games';

// Solo los juegos que tienen parámetros, en el orden del listado público.
const CONFIGURABLE = games.filter((g) => GAME_SETTINGS[g.id]);

// Formulario de un juego, generado a partir del registro GAME_SETTINGS.
const GameForm = ({ gameId, values, disabled, onSave }) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(() => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v)])));
  const [saving, setSaving] = useState(false);

  // Sincroniza cuando llegan (o se guardan) los valores del servidor.
  useEffect(() => {
    setDraft(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v)])));
  }, [values]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(gameId, draft);
    setSaving(false);
  };

  return (
    <form onSubmit={submit} className="game-settings-card" aria-labelledby={`gs-${gameId}`}>
      <h3 id={`gs-${gameId}`}>{t(`games.items.${gameId}.title`)}</h3>
      <p className="admin-muted">{t(`games.items.${gameId}.description`)}</p>
      {Object.entries(GAME_SETTINGS[gameId]).map(([key, spec]) =>
        spec.toggle ? (
          // Sí/no (0 o 1): casilla en vez de número.
          <label key={key} className="game-settings-toggle">
            <span>
              <input
                type="checkbox"
                checked={Number(draft[key]) > 0}
                onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.checked ? '1' : '0' }))}
              />{' '}
              {t(`admin.gameSettings.params.${gameId}.${key}`)}
            </span>
            <small className="admin-muted">
              {t(spec.default > 0 ? 'admin.gameSettings.defaultOn' : 'admin.gameSettings.defaultOff')}
            </small>
          </label>
        ) : (
          <label key={key}>
            <span>
              {t(`admin.gameSettings.params.${gameId}.${key}`)}
              {spec.unit && <span className="admin-muted"> ({spec.unit})</span>}
            </span>
            <input
              type="number"
              className="admin-input"
              min={spec.min}
              max={spec.max}
              step={spec.step}
              value={draft[key] ?? ''}
              onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
              required
            />
            <small className="admin-muted">
              {t('admin.gameSettings.range', { min: spec.min, max: spec.max, def: spec.default })}
            </small>
          </label>
        )
      )}
      <button type="submit" className="admin-button" disabled={saving || disabled}>
        {saving ? t('admin.login.processing') : t('admin.gameSettings.save')}
      </button>
    </form>
  );
};

const GameSettingsPanel = ({ all, loading, error, selected, onSelect, onSave }) => {
  const { t } = useTranslation();
  const current = CONFIGURABLE.some((g) => g.id === selected) ? selected : CONFIGURABLE[0].id;

  return (
    <section className="dashboard-section" aria-labelledby="admin-games-title">
      <div className="section-head">
        <div>
          <h2 id="admin-games-title">{t('admin.gameSettings.title')}</h2>
          <p className="admin-muted">{t('admin.gameSettings.subtitle')}</p>
        </div>
      </div>

      {error && <p className="admin-error" role="alert">{t(error)}</p>}
      {loading && <p className="admin-muted">{t('admin.loading')}</p>}

      <div className="game-tabs" role="group" aria-label={t('admin.gameSettings.pick')}>
        {CONFIGURABLE.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`game-tab ${g.id === current ? 'active' : ''}`}
            onClick={() => onSelect(g.id)}
            aria-pressed={g.id === current}
          >
            <span aria-hidden="true">{g.emoji}</span> {t(`games.items.${g.id}.title`)}
          </button>
        ))}
      </div>

      {!loading && (
        <GameForm key={current} gameId={current} values={all[current]} disabled={loading} onSave={onSave} />
      )}
    </section>
  );
};

export default GameSettingsPanel;
