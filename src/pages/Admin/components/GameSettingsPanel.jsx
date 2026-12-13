import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LIMITS } from '../../../data/whatIsIt';

const GameSettingsPanel = ({ settings, loading, error, onSave }) => {
  const { t } = useTranslation();
  const [seconds, setSeconds] = useState(String(settings.seconds));
  const [rounds, setRounds] = useState(String(settings.rounds));
  const [saving, setSaving] = useState(false);

  // Sincroniza el formulario cuando llegan los valores guardados.
  useEffect(() => {
    setSeconds(String(settings.seconds));
    setRounds(String(settings.rounds));
  }, [settings]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave({ seconds, rounds });
    setSaving(false);
  };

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

      <form onSubmit={submit} className="game-settings-form">
        <label>
          {t('admin.gameSettings.seconds')}
          <input
            type="number"
            className="admin-input"
            min={LIMITS.seconds[0]}
            max={LIMITS.seconds[1]}
            value={seconds}
            onChange={(e) => setSeconds(e.target.value)}
            required
          />
        </label>
        <label>
          {t('admin.gameSettings.rounds')}
          <input
            type="number"
            className="admin-input"
            min={LIMITS.rounds[0]}
            max={LIMITS.rounds[1]}
            value={rounds}
            onChange={(e) => setRounds(e.target.value)}
            required
          />
        </label>
        <button type="submit" className="admin-button" disabled={saving || loading}>
          {saving ? t('admin.login.processing') : t('admin.gameSettings.save')}
        </button>
      </form>
    </section>
  );
};

export default GameSettingsPanel;
