import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ADJECTIVES, ANIMALS, ANIMAL_IDS, formatNickname, randomNickname, randomNumber } from '../../data/playerNames';
import { playerStore } from '../../lib/player';

/**
 * Builds the nickname from fixed word lists (no typing). On first use a
 * grown-up must also tick the consent box before anything is saved.
 */
const NicknamePicker = ({ initial, needsConsent, onDone, onCancel }) => {
  const { t } = useTranslation();
  const [nick, setNick] = useState(() => initial ?? randomNickname());
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const gender = t(`games.player.animalGender.${nick.animal}`, { defaultValue: '' });
  const word = (adj) => t(`games.player.adjectives.${adj}`, gender ? { context: gender } : undefined);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    const res = await playerStore.save(nick);
    setBusy(false);
    if (res === 'ok') {
      onDone?.();
    } else if (res === 'taken') {
      setNick((n) => ({ ...n, number: randomNumber() }));
      setMessage(t('games.player.nameTaken'));
    } else {
      setMessage(t('games.player.saveError'));
    }
  };

  return (
    <div className="pl-picker">
      <div className="pl-preview" aria-live="polite">
        <span className="pl-avatar" aria-hidden="true">{ANIMALS[nick.animal]}</span>
        <span className="pl-preview-name">{formatNickname(t, nick)}</span>
        <button type="button" className="pt-btn" onClick={() => setNick(randomNickname())}>
          <span aria-hidden="true">🎲</span> {t('games.player.surprise')}
        </button>
      </div>

      <fieldset className="pl-fieldset">
        <legend>{t('games.player.pickAnimal')}</legend>
        <div className="pl-animals">
          {ANIMAL_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className="pl-animal"
              aria-pressed={nick.animal === id}
              aria-label={t(`games.player.animals.${id}`)}
              onClick={() => setNick((n) => ({ ...n, animal: id }))}
            >
              <span aria-hidden="true">{ANIMALS[id]}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="pl-fieldset">
        <legend>{t('games.player.pickWord')}</legend>
        <div className="pl-words">
          {ADJECTIVES.map((adj) => (
            <button
              key={adj}
              type="button"
              className="pt-option pl-word"
              aria-pressed={nick.adjective === adj}
              onClick={() => setNick((n) => ({ ...n, adjective: adj }))}
            >
              {word(adj)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="pl-number">
        <span>{t('games.player.number', { number: nick.number })}</span>
        <button type="button" className="pt-btn" onClick={() => setNick((n) => ({ ...n, number: randomNumber() }))}>
          <span aria-hidden="true">🎲</span> {t('games.player.newNumber')}
        </button>
      </div>

      {needsConsent && (
        <label className="pl-consent">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{t('games.player.consent')}</span>
        </label>
      )}

      {message && <p className="pl-message is-error" role="alert">{message}</p>}

      <div className="pl-actions">
        {onCancel && (
          <button type="button" className="pt-btn" onClick={onCancel}>{t('games.player.cancel')}</button>
        )}
        <button
          type="button"
          className="pt-btn pt-btn-primary"
          onClick={save}
          disabled={busy || (needsConsent && !consent)}
        >
          {needsConsent ? t('games.player.create') : t('games.player.saveName')}
        </button>
      </div>
    </div>
  );
};

export default NicknamePicker;
