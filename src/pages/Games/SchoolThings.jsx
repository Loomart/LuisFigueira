import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './SchoolThings.css';

// Para niños de 2-5 años que aún no leen: la voz pide una cosa del cole
// ("¡Busca el lápiz!"), un bocadillo muestra el nombre, y el niño toca el dibujo.
// Al acertar, la voz dice para qué sirve ("Escribimos con él.").

// Objetos en orden de familiaridad: el ajuste `itemCount` usa los N primeros.
// Nombres: games.schoolThings.names.<id>; usos: games.schoolThings.uses.<id>
const ITEMS = [
  { id: 'backpack', emoji: '🎒' },
  { id: 'pencil', emoji: '✏️' },
  { id: 'book', emoji: '📖' },
  { id: 'scissors', emoji: '✂️' },
  { id: 'crayon', emoji: '🖍️' },
  { id: 'ruler', emoji: '📏' },
  { id: 'paintbrush', emoji: '🖌️' },
  { id: 'notebook', emoji: '📓' },
  { id: 'schoolBus', emoji: '🚌' },
  { id: 'abacus', emoji: '🧮' },
  { id: 'bell', emoji: '🔔' },
  { id: 'globe', emoji: '🌍' },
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

// No repite objetos dentro de una partida mientras queden sin preguntar.
const newQuestion = (pool, usedIds, options) => {
  let candidates = pool.filter((a) => !usedIds.includes(a.id));
  if (!candidates.length) candidates = pool.filter((a) => a.id !== usedIds[usedIds.length - 1]);
  const target = candidates[rand(candidates.length)];
  const others = shuffle(pool.filter((a) => a.id !== target.id)).slice(0, options - 1);
  return { target, options: shuffle([target, ...others]) };
};

const SchoolThings = ({ settings }) => {
  const { t } = useTranslation();
  const { rounds: ROUNDS, options: OPTIONS } = settings;
  const pool = ITEMS.slice(0, Math.max(settings.itemCount, OPTIONS));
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
  // Identifica el avance pendiente, para que un fin de frase tardío no avance dos veces.
  const pending = useRef(0);

  const name = (id) => t(`games.schoolThings.names.${id}`);
  const usage = (id) => t(`games.schoolThings.uses.${id}`);
  const prompt = t('games.schoolThings.prompt', { item: name(q.target.id) });

  // La voz pide el objeto al empezar cada ronda.
  useEffect(() => {
    if (!finished) speak(prompt);
  }, [q, finished, prompt, speak]);

  useEffect(() => () => {
    pending.current += 1;
    clearTimeout(timer.current);
    clearTimeout(shakeTimer.current);
  }, []);

  const advance = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      speak(t('games.schoolThings.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    const next = newQuestion(pool, used.current, OPTIONS);
    used.current = used.current.length >= pool.length ? [next.target.id] : [...used.current, next.target.id];
    setQ(next);
    setSolved(false);
    setWrongs([]);
  };

  const choose = (item) => {
    if (solved) return;
    if (item.id === q.target.id) {
      setSolved(true);
      // Pasa a la siguiente cuando la voz termina de explicar para qué sirve,
      // con un tope por si el navegador nunca avisa del final.
      const id = ++pending.current;
      const go = () => {
        if (pending.current !== id) return;
        pending.current += 1;
        clearTimeout(timer.current);
        advance();
      };
      const spoke = speak(t('games.schoolThings.correct', { item: name(item.id), use: usage(item.id) }), {
        onEnd: () => { timer.current = setTimeout(go, 700); },
      });
      timer.current = setTimeout(go, spoke ? 10000 : 2600);
    } else {
      setWrongs((w) => (w.includes(item.id) ? w : [...w, item.id]));
      setShake(item.id);
      // Dice qué objeto ha tocado, para que también aprenda de los fallos.
      speak(t('games.schoolThings.tryAgain', { item: name(item.id) }));
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    pending.current += 1;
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
    <div className="st-stars" aria-label={t('games.schoolThings.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="st">
        {stars}
        <div className="st-trophy" role="img" aria-label={t('games.schoolThings.wellDone')}>🏆</div>
        <button type="button" className="st-round-btn" onClick={restart} aria-label={t('games.schoolThings.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  // Con pocas opciones la pista llega antes (con 2 o 3, tras el primer fallo).
  const hint = wrongs.length >= Math.max(1, OPTIONS - 2);

  return (
    <div className="st">
      {stars}

      {/* El bocadillo muestra el nombre y lo repite al tocarlo. */}
      <button
        type="button"
        className={`st-bubble${solved ? ' st-bubble-solved' : ''}`}
        onClick={() => speak(prompt)}
        aria-label={`${t('games.schoolThings.listen')}: ${prompt}`}
      >
        <span className="st-bubble-icon" aria-hidden="true">🔊</span>
        <span className="st-bubble-text">{name(q.target.id)}</span>
      </button>

      <div className="st-options">
        {q.options.map((item) => {
          const classes = ['st-option'];
          if (solved && item.id === q.target.id) classes.push('st-right');
          if (wrongs.includes(item.id)) classes.push('st-faded');
          if (shake === item.id) classes.push('st-shake');
          if (hint && !solved && item.id === q.target.id) classes.push('st-hint');
          return (
            <button
              key={item.id}
              type="button"
              className={classes.join(' ')}
              onClick={() => choose(item)}
              disabled={wrongs.includes(item.id)}
              aria-label={name(item.id)}
            >
              {item.emoji}
            </button>
          );
        })}
      </div>

      <div className="st-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
      <p className="st-use">{solved ? usage(q.target.id) : ''}</p>
    </div>
  );
};

const SchoolThingsWithSettings = () => (
  <GameSettingsGate gameId="schoolThings">{(settings) => <SchoolThings settings={settings} />}</GameSettingsGate>
);

export default SchoolThingsWithSettings;
