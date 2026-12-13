import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './Chores.css';

const ROUNDS = 10;

// Each chore: id (i18n key games.chores.names.<id>) and a clue made of emojis.
const CHORES = [
  { id: 'washDishes', clue: '🍽️🧽🫧' },
  { id: 'sweep', clue: '🧹🍂' },
  { id: 'laundry', clue: '👕🧺🫧' },
  { id: 'makeBed', clue: '🛏️✨' },
  { id: 'trash', clue: '🗑️🍌' },
  { id: 'vacuum', clue: '🌀🧼🛋️' },
  { id: 'cook', clue: '🍳🥕🔥' },
  { id: 'water', clue: '🪴💧' },
  { id: 'dust', clue: '🪶🖼️' },
  { id: 'setTable', clue: '🍴🥄🍽️' },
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

const newQuestion = (prevId) => {
  const pool = CHORES.filter((c) => c.id !== prevId);
  const chore = pool[rand(pool.length)];
  const distractors = shuffle(CHORES.filter((c) => c.id !== chore.id)).slice(0, 3);
  return { chore, options: shuffle([chore, ...distractors]) };
};

const Chores = () => {
  const { t } = useTranslation();
  const [q, setQ] = useState(() => newQuestion(null));
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState(null);
  const [finished, setFinished] = useState(false);

  const answered = picked !== null;
  const name = (id) => t(`games.chores.names.${id}`);

  const choose = (id) => {
    if (answered) return;
    setPicked(id);
    if (id === q.chore.id) setScore((s) => s + 1);
  };

  const next = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      return;
    }
    setRound((r) => r + 1);
    setQ(newQuestion(q.chore.id));
    setPicked(null);
  };

  const restart = () => {
    setQ(newQuestion(null));
    setRound(1);
    setScore(0);
    setPicked(null);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="chores">
        <p className="chores-status" role="status">
          {t('games.chores.result', { score, total: ROUNDS })}
        </p>
        <button type="button" className="chores-btn" onClick={restart}>
          {t('games.chores.playAgain')}
        </button>
      </div>
    );
  }

  return (
    <div className="chores">
      <p className="chores-progress">
        {t('games.chores.progress', { round, total: ROUNDS })} · {t('games.chores.score', { score })}
      </p>
      <p className="chores-question">{t('games.chores.question')}</p>

      <div className="chores-clue" role="img" aria-label={t('games.chores.clueLabel')}>
        {q.chore.clue}
      </div>

      <div className="chores-options">
        {q.options.map((c) => {
          let state = '';
          if (answered && c.id === q.chore.id) state = 'chores-right';
          else if (answered && c.id === picked) state = 'chores-wrong';
          return (
            <button
              key={c.id}
              type="button"
              className={`chores-option ${state}`}
              onClick={() => choose(c.id)}
              disabled={answered}
            >
              {name(c.id)}
            </button>
          );
        })}
      </div>

      <p className="chores-feedback" role="status" aria-live="polite">
        {answered && (picked === q.chore.id
          ? t('games.chores.correct', { chore: name(q.chore.id) })
          : t('games.chores.wrong', { chore: name(q.chore.id) }))}
      </p>

      {answered && (
        <button type="button" className="chores-btn" onClick={next}>
          {round >= ROUNDS ? t('games.chores.finish') : t('games.chores.next')}
        </button>
      )}
    </div>
  );
};

export default Chores;
