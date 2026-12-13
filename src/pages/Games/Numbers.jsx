import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './Numbers.css';

const ROUNDS = 10;
const ITEMS = ['🍎', '⭐', '🐟', '🎈', '🐥', '🚗', '🍪', '🌼'];

const rand = (n) => Math.floor(Math.random() * n);

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const newQuestion = (prev) => {
  let answer = rand(11);
  while (answer === prev) answer = rand(11);
  const distractors = shuffle([...Array(11).keys()].filter((n) => n !== answer)).slice(0, 3);
  return {
    answer,
    item: ITEMS[rand(ITEMS.length)],
    options: shuffle([answer, ...distractors]),
  };
};

const Numbers = () => {
  const { t } = useTranslation();
  const [q, setQ] = useState(() => newQuestion(-1));
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState(null);
  const [finished, setFinished] = useState(false);

  const answered = picked !== null;
  const correct = picked === q.answer;

  const choose = (n) => {
    if (answered) return;
    setPicked(n);
    if (n === q.answer) setScore((s) => s + 1);
  };

  const next = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      return;
    }
    setRound((r) => r + 1);
    setQ(newQuestion(q.answer));
    setPicked(null);
  };

  const restart = () => {
    setQ(newQuestion(-1));
    setRound(1);
    setScore(0);
    setPicked(null);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="num">
        <p className="num-status" role="status">
          {t('games.numbers.result', { score, total: ROUNDS })}
        </p>
        <button type="button" className="num-btn" onClick={restart}>
          {t('games.numbers.playAgain')}
        </button>
      </div>
    );
  }

  return (
    <div className="num">
      <p className="num-progress">
        {t('games.numbers.progress', { round, total: ROUNDS })} · {t('games.numbers.score', { score })}
      </p>
      <p className="num-question">{t('games.numbers.question')}</p>

      <div
        className="num-items"
        role="img"
        aria-label={t('games.numbers.itemsLabel', { count: q.answer })}
      >
        {q.answer === 0
          ? <span className="num-empty">∅</span>
          : Array.from({ length: q.answer }, (_, i) => <span key={i}>{q.item}</span>)}
      </div>

      <div className="num-options">
        {q.options.map((n) => {
          let state = '';
          if (answered && n === q.answer) state = 'num-right';
          else if (answered && n === picked) state = 'num-wrong';
          return (
            <button
              key={n}
              type="button"
              className={`num-option ${state}`}
              onClick={() => choose(n)}
              disabled={answered}
            >
              {n}
            </button>
          );
        })}
      </div>

      <p className="num-feedback" role="status" aria-live="polite">
        {answered && (correct
          ? t('games.numbers.correct', { n: q.answer, word: t(`games.numbers.words.${q.answer}`) })
          : t('games.numbers.wrong', { n: q.answer, word: t(`games.numbers.words.${q.answer}`) }))}
      </p>

      {answered && (
        <button type="button" className="num-btn" onClick={next}>
          {round >= ROUNDS ? t('games.numbers.finish') : t('games.numbers.next')}
        </button>
      )}
    </div>
  );
};

export default Numbers;
