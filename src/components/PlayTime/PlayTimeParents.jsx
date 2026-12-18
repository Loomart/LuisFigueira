import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import usePlayTime from '../../hooks/usePlayTime';
import { EXTRA_MINUTES, LIMIT_OPTIONS, playTime } from '../../lib/playTime';
import './PlayTime.css';

const randomQuestion = () => {
  const n = () => 3 + Math.floor(Math.random() * 7); // 3–9: fácil para un adulto, difícil para un peque
  return { a: n(), b: n() };
};

/** Pregunta de mates para que solo un adulto pueda seguir (límite de juego, cuenta de jugador). */
export const ParentGate = ({ onPass, intro }) => {
  const { t } = useTranslation();
  const [question, setQuestion] = useState(randomQuestion);
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (Number(answer) === question.a * question.b) {
      onPass();
      return;
    }
    setWrong(true);
    setAnswer('');
    setQuestion(randomQuestion());
  };

  return (
    <form className="pt-gate" onSubmit={submit}>
      <p className="pt-gate-intro">{intro ?? t('games.playTime.gateIntro')}</p>
      <label className="pt-gate-question" htmlFor="pt-gate-answer">
        {t('games.playTime.gateQuestion', { a: question.a, b: question.b })}
      </label>
      <div className="pt-gate-row">
        <input
          id="pt-gate-answer"
          className="pt-gate-input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          maxLength={3}
          value={answer}
          onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ''))}
          aria-describedby={wrong ? 'pt-gate-wrong' : undefined}
        />
        <button type="submit" className="pt-btn pt-btn-primary" disabled={!answer}>
          {t('games.playTime.gateCheck')}
        </button>
      </div>
      {wrong && (
        <p id="pt-gate-wrong" className="pt-gate-wrong" role="alert">
          {t('games.playTime.gateWrong')}
        </p>
      )}
    </form>
  );
};

/** Ajustes del límite diario (después de la pregunta de mates). */
const PlayTimeSettings = ({ canPersist, onDone }) => {
  const { t } = useTranslation();
  const state = usePlayTime();
  const used = playTime.usedMinutes();
  const total = state.limit + state.extra;

  return (
    <div className="pt-settings">
      <h3 className="pt-settings-title">{t('games.playTime.settingsTitle')}</h3>
      <p className="pt-settings-help">{t('games.playTime.settingsHelp')}</p>

      <div className="pt-options" role="group" aria-label={t('games.playTime.settingsTitle')}>
        {LIMIT_OPTIONS.map((min) => (
          <button
            key={min}
            type="button"
            className="pt-option"
            aria-pressed={state.limit === min}
            onClick={() => playTime.setLimit(min)}
          >
            {min === 0 ? t('games.playTime.off') : t('games.playTime.minutes', { count: min })}
          </button>
        ))}
      </div>

      {state.enabled && (
        <div className="pt-today">
          <p className="pt-today-used">
            {state.locked ? '🌙 ' : '⏳ '}
            {t('games.playTime.usedToday', { used: Math.min(used, total), total })}
          </p>
          <div className="pt-today-actions">
            <button type="button" className="pt-btn" onClick={playTime.addExtra}>
              {t('games.playTime.addExtra', { count: EXTRA_MINUTES })}
            </button>
            <button type="button" className="pt-btn" onClick={playTime.resetToday}>
              {t('games.playTime.resetToday')}
            </button>
          </div>
        </div>
      )}

      {!canPersist && <p className="pt-note">{t('games.playTime.noConsent')}</p>}

      <div className="pt-settings-footer">
        <button type="button" className="pt-btn pt-btn-primary" onClick={onDone}>
          {t('games.playTime.done')}
        </button>
      </div>
    </div>
  );
};

const PlayTimeParents = ({ canPersist, onDone }) => {
  const [unlocked, setUnlocked] = useState(false);
  return unlocked ? (
    <PlayTimeSettings canPersist={canPersist} onDone={onDone} />
  ) : (
    <ParentGate onPass={() => setUnlocked(true)} />
  );
};

export default PlayTimeParents;
