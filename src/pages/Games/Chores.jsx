import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './Chores.css';

// Para niños de 3-5 años que aún no leen: la voz dice la tarea y el niño
// elige la imagen correcta (sin texto que leer).

// Each chore: id (i18n key games.chores.names.<id>) and a clue made of emojis.
const CHORES = [
  { id: 'washDishes', clue: '🍽️🧽🫧' },
  { id: 'sweep', clue: '🧹🍂' },
  { id: 'laundry', clue: '👕🧺🫧' },
  { id: 'makeBed', clue: '🛏️✨' },
  { id: 'trash', clue: '🗑️🍌' },
  { id: 'vacuum', clue: '🌀🛋️💨' },
  { id: 'cook', clue: '🍳🥕🔥' },
  { id: 'water', clue: '🪴💧' },
  { id: 'dust', clue: '🪶🖼️' },
  { id: 'setTable', clue: '🪑🍴🥄' },
  { id: 'mop', clue: '🪣🧼🚿' },
  { id: 'toys', clue: '🧸🚗📦' },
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

// No repite tareas dentro de una partida mientras queden sin preguntar.
const newQuestion = (usedIds, options) => {
  let pool = CHORES.filter((c) => !usedIds.includes(c.id));
  if (!pool.length) pool = CHORES.filter((c) => c.id !== usedIds[usedIds.length - 1]);
  const chore = pool[rand(pool.length)];
  const distractors = shuffle(CHORES.filter((c) => c.id !== chore.id)).slice(0, options - 1);
  return { chore, options: shuffle([chore, ...distractors]) };
};

const Chores = ({ settings }) => {
  const { t } = useTranslation();
  const ROUNDS = settings.rounds;
  const speak = useSpeech();
  const [q, setQ] = useState(() => newQuestion([], settings.options));
  const used = useRef([q.chore.id]);
  const [round, setRound] = useState(1);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useState(false);
  const timer = useRef(null);

  const name = (id) => t(`games.chores.names.${id}`);
  const prompt = t('games.chores.prompt', { chore: name(q.chore.id) });

  // La voz dice qué tarea buscar al empezar cada ronda.
  useEffect(() => {
    if (!finished) speak(prompt);
  }, [q, finished, prompt, speak]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const advance = () => {
    if (round >= ROUNDS) {
      // La felicitación ya sonó con la última respuesta.
      setFinished(true);
      return;
    }
    setRound((r) => r + 1);
    const next = newQuestion(used.current, settings.options);
    used.current = used.current.length >= CHORES.length ? [next.chore.id] : [...used.current, next.chore.id];
    setQ(next);
    setSolved(false);
    setWrongs([]);
  };

  const choose = (id) => {
    if (solved) return;
    if (id === q.chore.id) {
      setSolved(true);
      speak(t('games.chores.correct', { chore: name(id) }));
      timer.current = setTimeout(advance, 2400);
    } else {
      setWrongs((w) => (w.includes(id) ? w : [...w, id]));
      setShake(id);
      speak(t('games.chores.tryAgain'));
      setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    clearTimeout(timer.current);
    const first = newQuestion([], settings.options);
    used.current = [first.chore.id];
    setQ(first);
    setRound(1);
    setSolved(false);
    setWrongs([]);
    setFinished(false);
  };

  const stars = (
    <div className="chores-stars" aria-label={t('games.chores.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="chores">
        {stars}
        <div className="chores-trophy" role="img" aria-label={t('games.chores.wellDone')}>🏆</div>
        <button type="button" className="chores-round-btn" onClick={restart} aria-label={t('games.chores.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  // Con pocas opciones la pista llega antes (con 3, tras el primer fallo).
  const hint = wrongs.length >= Math.max(1, settings.options - 2);

  return (
    <div className="chores">
      {stars}

      <button
        type="button"
        className="chores-round-btn"
        onClick={() => speak(prompt)}
        aria-label={t('games.chores.listen')}
      >
        🔊
      </button>

      <div className="chores-options">
        {q.options.map((c) => {
          const classes = ['chores-option'];
          if (solved && c.id === q.chore.id) classes.push('chores-right');
          if (wrongs.includes(c.id)) classes.push('chores-faded');
          if (shake === c.id) classes.push('chores-shake');
          if (hint && !solved && c.id === q.chore.id) classes.push('chores-hint');
          return (
            <button
              key={c.id}
              type="button"
              className={classes.join(' ')}
              onClick={() => choose(c.id)}
              disabled={wrongs.includes(c.id)}
              aria-label={name(c.id)}
            >
              {c.clue}
            </button>
          );
        })}
      </div>

      <div className="chores-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
    </div>
  );
};

const ChoresWithSettings = () => (
  <GameSettingsGate gameId="chores">{(settings) => <Chores settings={settings} />}</GameSettingsGate>
);

export default ChoresWithSettings;
