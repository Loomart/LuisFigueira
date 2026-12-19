import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './Vowels.css';
import { useResumeState } from '../../lib/gameResume';

// Para niños que empiezan con las letras: se ve el dibujo, se oye la palabra
// y hay que elegir la vocal con la que empieza.
const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const COLORS = { A: '#e74c3c', E: '#3498db', I: '#2ecc71', O: '#e67e22', U: '#9b59b6' };

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Primera letra sin tilde: "árbol" → A, "ímã" → I.
const vowelOf = (word) => word.normalize('NFD').charAt(0).toUpperCase();

const Vowels = ({ settings }) => {
  const { t, i18n } = useTranslation();
  const ROUNDS = settings.rounds;
  const speak = useSpeech();

  const deck = useRef([]);
  const items = useMemo(
    () => {
      deck.current = []; // cambio de idioma: mazo nuevo
      return t('games.vowels.items', { returnObjects: true });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language],
  );

  // Mazo barajado: no se repite ningún dibujo hasta agotar todos los demás,
  // ni dentro de una partida ni entre partidas seguidas.
  const pick = () => {
    if (!deck.current.length) {
      const all = shuffle([...Array(items.length).keys()]);
      deck.current = all;
    }
    return deck.current.pop();
  };

  const [idx, setIdx] = useResumeState('vowels', 'idx', pick);
  const [round, setRound] = useResumeState('vowels', 'round', 1);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useResumeState('vowels', 'finished', false);
  const timer = useRef(null);

  const item = items[idx] || items[0];
  const answer = vowelOf(item.word);
  const question = t('games.vowels.question', { word: item.word });

  useEffect(() => {
    if (!finished) speak(question);
  }, [question, finished, speak]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const advance = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      speak(t('games.vowels.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    setIdx(pick());
    setSolved(false);
    setWrongs([]);
  };

  const choose = (v) => {
    if (solved) return;
    if (v === answer) {
      setSolved(true);
      speak(t('games.vowels.correct', { vowel: v, word: item.word }));
      timer.current = setTimeout(advance, 2800);
    } else {
      setWrongs((w) => (w.includes(v) ? w : [...w, v]));
      setShake(v);
      speak(t('games.vowels.tryAgain'));
      setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    clearTimeout(timer.current);
    setIdx(pick());
    setRound(1);
    setSolved(false);
    setWrongs([]);
    setFinished(false);
  };

  const stars = (
    <div className="vow-stars" aria-label={t('games.vowels.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="vow">
        {stars}
        <div className="vow-trophy" role="img" aria-label={t('games.vowels.wellDone')}>🏆</div>
        <button type="button" className="vow-round-btn" onClick={restart} aria-label={t('games.vowels.playAgain')}>
          🔄
        </button>
      </div>
    );
  }


  return (
    <div className="vow">
      {stars}

      <button type="button" className="vow-round-btn" onClick={() => speak(question)} aria-label={t('games.vowels.listen')}>
        🔊
      </button>

      <div className="vow-picture" role="img" aria-label={item.word}>{item.emoji}</div>

      <div className="vow-word" aria-live="polite">
        {solved ? (
          <>
            <strong className="vow-first" style={{ color: COLORS[answer] }}>{item.word.charAt(0)}</strong>
            {item.word.slice(1)}
          </>
        ) : ' '}
      </div>

      <div className="vow-options">
        {VOWELS.map((v) => {
          const classes = ['vow-option'];
          if (solved && v === answer) classes.push('vow-right');
          if (wrongs.includes(v)) classes.push('vow-faded');
          if (shake === v) classes.push('vow-shake');
          return (
            <button
              key={v}
              type="button"
              className={classes.join(' ')}
              style={{ '--dot': COLORS[v] }}
              onClick={() => choose(v)}
              disabled={wrongs.includes(v)}
              aria-label={v}
            >
              {v}
            </button>
          );
        })}
      </div>

      <div className="vow-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
    </div>
  );
};

const VowelsWithSettings = () => (
  <GameSettingsGate gameId="vowels">{(settings) => <Vowels settings={settings} />}</GameSettingsGate>
);

export default VowelsWithSettings;
