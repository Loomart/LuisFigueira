import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './AnimalSounds.css';

// Para niños de 2-5 años que aún no leen: la voz dice un sonido ("¿Quién hace
// muu?"), un bocadillo lo muestra, y el niño toca el animal que lo hace.

// Animales en orden de familiaridad: el ajuste `animalCount` usa los N primeros.
// Nombres: games.animalSounds.names.<id>; sonidos: games.animalSounds.sounds.<id>
const ANIMALS = [
  { id: 'cow', emoji: '🐄' },
  { id: 'dog', emoji: '🐶' },
  { id: 'cat', emoji: '🐱' },
  { id: 'duck', emoji: '🦆' },
  { id: 'pig', emoji: '🐷' },
  { id: 'sheep', emoji: '🐑' },
  { id: 'rooster', emoji: '🐓' },
  { id: 'chick', emoji: '🐥' },
  { id: 'frog', emoji: '🐸' },
  { id: 'lion', emoji: '🦁' },
];

const rand = (n) => Math.floor(Math.random() * n);

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// No repite animales dentro de una partida mientras queden sin preguntar.
const newQuestion = (pool, usedIds, options) => {
  let candidates = pool.filter((a) => !usedIds.includes(a.id));
  if (!candidates.length) candidates = pool.filter((a) => a.id !== usedIds[usedIds.length - 1]);
  const target = candidates[rand(candidates.length)];
  const others = shuffle(pool.filter((a) => a.id !== target.id)).slice(0, options - 1);
  return { target, options: shuffle([target, ...others]) };
};

const AnimalSounds = ({ settings }) => {
  const { t } = useTranslation();
  const { rounds: ROUNDS, options: OPTIONS } = settings;
  const pool = ANIMALS.slice(0, Math.max(settings.animalCount, OPTIONS));
  const speak = useSpeech();
  const [q, setQ] = useState(() => newQuestion(pool, [], OPTIONS));
  const used = useRef([q.target.id]);
  const [round, setRound] = useState(1);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useState(false);
  const timer = useRef(null);
  const shakeTimer = useRef(null);

  const name = (id) => t(`games.animalSounds.names.${id}`);
  const sound = (id) => t(`games.animalSounds.sounds.${id}`);
  const prompt = t('games.animalSounds.prompt', { sound: sound(q.target.id) });

  // La voz pregunta por el sonido al empezar cada ronda.
  useEffect(() => {
    if (!finished) speak(prompt);
  }, [q, finished, prompt, speak]);

  useEffect(() => () => {
    clearTimeout(timer.current);
    clearTimeout(shakeTimer.current);
  }, []);

  const advance = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      speak(t('games.animalSounds.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    const next = newQuestion(pool, used.current, OPTIONS);
    used.current = used.current.length >= pool.length ? [next.target.id] : [...used.current, next.target.id];
    setQ(next);
    setSolved(false);
    setWrongs([]);
  };

  const choose = (animal) => {
    if (solved) return;
    if (animal.id === q.target.id) {
      setSolved(true);
      speak(t('games.animalSounds.correct', { animal: name(animal.id), sound: sound(animal.id) }));
      timer.current = setTimeout(advance, 2600);
    } else {
      setWrongs((w) => (w.includes(animal.id) ? w : [...w, animal.id]));
      setShake(animal.id);
      // Dice qué sonido hace el animal tocado, para que también aprenda de los fallos.
      speak(t('games.animalSounds.tryAgain', { animal: name(animal.id), sound: sound(animal.id) }));
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    clearTimeout(timer.current);
    const first = newQuestion(pool, [], OPTIONS);
    used.current = [first.target.id];
    setQ(first);
    setRound(1);
    setSolved(false);
    setWrongs([]);
    setFinished(false);
  };

  const stars = (
    <div className="as-stars" aria-label={t('games.animalSounds.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="as">
        {stars}
        <div className="as-trophy" role="img" aria-label={t('games.animalSounds.wellDone')}>🏆</div>
        <button type="button" className="as-round-btn" onClick={restart} aria-label={t('games.animalSounds.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  // Con pocas opciones la pista llega antes (con 2 o 3, tras el primer fallo).
  const hint = wrongs.length >= Math.max(1, OPTIONS - 2);

  return (
    <div className="as">
      {stars}

      {/* El bocadillo muestra el sonido y lo repite al tocarlo. */}
      <button
        type="button"
        className={`as-bubble${solved ? ' as-bubble-solved' : ''}`}
        onClick={() => speak(prompt)}
        aria-label={`${t('games.animalSounds.listen')}: ${prompt}`}
      >
        <span className="as-bubble-icon" aria-hidden="true">🔊</span>
        <span className="as-bubble-text">{sound(q.target.id)}</span>
      </button>

      <div className="as-options">
        {q.options.map((animal) => {
          const classes = ['as-option'];
          if (solved && animal.id === q.target.id) classes.push('as-right');
          if (wrongs.includes(animal.id)) classes.push('as-faded');
          if (shake === animal.id) classes.push('as-shake');
          if (hint && !solved && animal.id === q.target.id) classes.push('as-hint');
          return (
            <button
              key={animal.id}
              type="button"
              className={classes.join(' ')}
              onClick={() => choose(animal)}
              disabled={wrongs.includes(animal.id)}
              aria-label={name(animal.id)}
            >
              {animal.emoji}
            </button>
          );
        })}
      </div>

      <div className="as-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
    </div>
  );
};

const AnimalSoundsWithSettings = () => (
  <GameSettingsGate gameId="animalSounds">{(settings) => <AnimalSounds settings={settings} />}</GameSettingsGate>
);

export default AnimalSoundsWithSettings;
