import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeState } from '../../lib/gameResume';
import { useLevelProgress } from '../../games/shared/levelProgress';
import { kidSfx } from '../../games/shared/kidSfx';
import './LearnKit.css';

// Piezas comunes de los juegos de letras y números (tren, monstruo, burbujas, puntos y rana): menú de niveles,
// cabecera con estrellas, bocadillo que repite la consigna y final con confeti.
// Los textos generales son los de «Letras y números» (games.lettersNumbers.*), que ya tienen audio grabado.

export const LevelMenu = ({ gameId, emoji, levels, progress, canPersist, onPick }) => {
  const { t } = useTranslation();
  const done = levels.filter((lv) => progress[lv.id]).length;
  const next = levels.findIndex((lv) => !progress[lv.id]);
  return (
    <div className="lk lk-menu">
      <div className="lk-hero" aria-hidden="true">{emoji}</div>
      <p className="lk-intro">{t(`games.${gameId}.intro`)}</p>
      <p className="lk-muted">{t('games.lettersNumbers.menuProgress', { done, total: levels.length })}</p>
      {!canPersist && <p className="lk-muted lk-small">{t('games.lettersNumbers.noSave')}</p>}
      <ul className="lk-levels">
        {levels.map((lv, i) => (
          <li key={lv.id}>
            <button
              type="button"
              className={`lk-level${progress[lv.id] ? ' is-done' : ''}${i === next ? ' is-next' : ''}`}
              onClick={() => onPick(i)}
            >
              <span className="lk-level-emoji" aria-hidden="true">{lv.emoji}</span>
              <span className="lk-level-text">
                <strong>{i + 1}. {t(`games.${gameId}.names.${lv.id}`)}</strong>
                <small>{t(`games.${gameId}.hints.${lv.id}`)}</small>
              </span>
              {progress[lv.id] && <span className="lk-level-mark" role="img" aria-label={t('games.lettersNumbers.solved')}>⭐</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Botón de los efectos de sonido (la voz y la música tienen el suyo en la cabecera de la ventana). */
const SoundButton = () => {
  const { t } = useTranslation();
  const [muted, setMuted] = useResumeState('learnKit', 'muted', false);
  useEffect(() => { kidSfx.setMuted(muted); }, [muted]);
  return (
    <button
      type="button"
      className="lk-pill"
      onClick={() => setMuted(!muted)}
      aria-pressed={!muted}
      aria-label={t('games.learnKit.sounds')}
    >
      <span aria-hidden="true">{muted ? '🔕' : '🔔'}</span>
    </button>
  );
};

/** Cabecera: volver, nombre y estrellas (una por ronda). `total` 0: sin estrellas. */
export const PlayTop = ({ title, onBack, backLabel, round = 1, total = 0, solved = false }) => {
  const { t } = useTranslation();
  return (
    <div className="lk-top">
      <button type="button" className="lk-pill" onClick={onBack}>
        <span aria-hidden="true">◀</span> {backLabel || t('games.lettersNumbers.levels')}
      </button>
      <strong className="lk-title">{title}</strong>
      <SoundButton />
      {total > 0 && (
        <div className="lk-stars" role="img" aria-label={t('games.lettersNumbers.progress', { round: Math.min(round, total), total })}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={i < round - 1 || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
          ))}
        </div>
      )}
    </div>
  );
};

/** Bocadillo con la consigna: al tocarlo se vuelve a oír. */
export const Bubble = ({ onListen, children, className = '' }) => {
  const { t } = useTranslation();
  return (
    <button type="button" className={`lk-bubble ${className}`} onClick={onListen}>
      <span className="lk-bubble-icon" role="img" aria-label={t('games.lettersNumbers.listenAgain')}>🔊</span>
      <span>{children}</span>
    </button>
  );
};

const CONFETTI = ['#f43f5e', '#f59e0b', '#22c55e', '#0ea5e9', '#a855f7'];
export const Confetti = () => (
  <div className="lk-confetti" aria-hidden="true">
    {Array.from({ length: 24 }, (_, i) => (
      <i key={i} style={{ left: `${(i * 41) % 100}%`, background: CONFETTI[i % 5], animationDelay: `${(i % 8) * 0.11}s` }} />
    ))}
  </div>
);

const LevelDone = ({ title, emoji, onBack, onAgain, onNext }) => {
  const { t } = useTranslation();
  return (
    <div className="lk">
      <PlayTop title={title} onBack={onBack} />
      <Confetti />
      <div className="lk-trophy" aria-hidden="true">{emoji}🏆</div>
      <p className="lk-done">{t('games.lettersNumbers.levelDone')}</p>
      <div className="lk-actions">
        <button type="button" className="lk-btn" onClick={onAgain}>🔄 {t('games.lettersNumbers.playAgain')}</button>
        {onNext && (
          <button type="button" className="lk-btn lk-btn-main" onClick={onNext}>{t('games.lettersNumbers.nextLevel')} ▶</button>
        )}
      </div>
    </div>
  );
};

/**
 * Juego por niveles: menú → nivel → trofeo. `Play` recibe { level, title, settings, onSolved, onLevels, renderDone }
 * y se vuelve a montar en cada nivel.
 */
export const LevelGame = (props) => {
  const { gameId, emoji, storageKey, levels, levelIds, settings, Play } = props;
  const { t } = useTranslation();
  const { progress, markDone, canPersist } = useLevelProgress(storageKey, levelIds);
  const [index, setIndex] = useResumeState(gameId, 'level', null);
  const level = levels[index];
  if (index == null || !level) {
    return <LevelMenu gameId={gameId} emoji={emoji} levels={levels} progress={progress} canPersist={canPersist} onPick={setIndex} />;
  }
  const title = `${level.emoji} ${t(`games.${gameId}.names.${level.id}`)}`;
  const onLevels = () => setIndex(null);
  return (
    <Play
      key={level.id}
      level={level}
      title={title}
      settings={settings}
      onSolved={() => markDone(level.id)}
      onLevels={onLevels}
      renderDone={(again) => (
        <LevelDone
          title={title}
          emoji={emoji}
          onBack={onLevels}
          onAgain={again}
          onNext={index + 1 < levels.length ? () => setIndex(index + 1) : null}
        />
      )}
    />
  );
};
