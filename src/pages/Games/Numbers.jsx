import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import './Numbers.css';

// Pensado para niños de 3-5 años que aún no leen: todo es visual y se
// refuerza con voz (Web Speech API). El texto solo sirve para accesibilidad.
const ROUNDS = 5;
const OPTIONS = 3;
const ITEMS = ['🍎', '⭐', '🐟', '🎈', '🐥', '🚗', '🍪', '🌼'];
const DOT_COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22'];
const SPEECH_LANG = { es: 'es-ES', en: 'en-US', pt: 'pt-PT' };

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
  // Opciones cercanas a la respuesta para que haya que contar de verdad.
  const near = [...Array(11).keys()].filter((n) => n !== answer && Math.abs(n - answer) <= 3);
  const distractors = shuffle(near).slice(0, OPTIONS - 1);
  return {
    answer,
    item: ITEMS[rand(ITEMS.length)],
    options: shuffle([answer, ...distractors]),
  };
};

const Numbers = () => {
  const { t, i18n } = useTranslation();
  const [q, setQ] = useState(() => newQuestion(-1));
  const [round, setRound] = useState(1);
  const [counted, setCounted] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useState(false);
  const timer = useRef(null);

  const speak = useCallback((text) => {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = SPEECH_LANG[i18n.language?.slice(0, 2)] || 'en-US';
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch {
      /* sin voz: el juego sigue funcionando visualmente */
    }
  }, [i18n.language]);

  const word = (n) => t(`games.numbers.words.${n}`);

  // Pregunta hablada al empezar cada ronda; se limpia todo al salir.
  useEffect(() => {
    if (finished) return;
    speak(t('games.numbers.question'));
  }, [q, finished, speak, t]);

  useEffect(() => () => {
    clearTimeout(timer.current);
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
  }, []);

  const countItem = (i) => {
    if (solved || i !== counted) return; // se cuenta en orden: 1, 2, 3…
    setCounted(i + 1);
    speak(word(i + 1));
  };

  const advance = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      speak(t('games.numbers.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    setQ(newQuestion(q.answer));
    setCounted(0);
    setSolved(false);
    setWrongs([]);
  };

  const choose = (n) => {
    if (solved) return;
    if (n === q.answer) {
      setSolved(true);
      speak(`${word(n)}! ${t('games.numbers.wellDone')}`);
      timer.current = setTimeout(advance, 2200);
    } else {
      setWrongs((w) => (w.includes(n) ? w : [...w, n]));
      setShake(n);
      speak(t('games.numbers.tryAgain'));
      setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    clearTimeout(timer.current);
    setQ(newQuestion(-1));
    setRound(1);
    setCounted(0);
    setSolved(false);
    setWrongs([]);
    setFinished(false);
  };

  const stars = (
    <div className="num-stars" aria-label={t('games.numbers.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || (finished || (solved && i === round - 1)) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="num">
        {stars}
        <div className="num-trophy" role="img" aria-label={t('games.numbers.wellDone')}>🏆</div>
        <button type="button" className="num-round-btn" onClick={restart} aria-label={t('games.numbers.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  const hint = wrongs.length >= 2; // tras 2 fallos, la respuesta correcta pulsa

  return (
    <div className="num">
      {stars}

      <button
        type="button"
        className="num-round-btn"
        onClick={() => speak(t('games.numbers.question'))}
        aria-label={t('games.numbers.listen')}
      >
        🔊
      </button>

      <div className="num-items" aria-label={t('games.numbers.itemsLabel', { count: q.answer })}>
        {q.answer === 0 ? (
          <span className="num-plate" aria-hidden="true">🍽️</span>
        ) : (
          Array.from({ length: q.answer }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`num-item ${i < counted ? 'counted' : ''} ${i === counted && !solved ? 'next' : ''}`}
              onClick={() => countItem(i)}
              aria-label={String(i + 1)}
            >
              <span className="num-emoji">{q.item}</span>
              {i < counted && <span className="num-badge">{i + 1}</span>}
            </button>
          ))
        )}
      </div>

      <div className="num-options">
        {q.options.map((n, idx) => {
          const classes = ['num-option'];
          if (solved && n === q.answer) classes.push('num-right');
          if (wrongs.includes(n)) classes.push('num-faded');
          if (shake === n) classes.push('num-shake');
          if (hint && !solved && n === q.answer) classes.push('num-hint');
          return (
            <button
              key={n}
              type="button"
              className={classes.join(' ')}
              style={{ '--dot': DOT_COLORS[(n + idx) % DOT_COLORS.length] }}
              onClick={() => choose(n)}
              disabled={wrongs.includes(n)}
              aria-label={`${n}`}
            >
              {n}
            </button>
          );
        })}
      </div>

      <div className="num-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
    </div>
  );
};

export default Numbers;
