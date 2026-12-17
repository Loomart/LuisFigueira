import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './Alphabet.css';

// Para niños de 4 años: la voz dice "¿Dónde está la be?" y aparecen unas pocas
// letras grandes. Al acertar se ve un dibujo con su palabra ("B de barco").
// Al fallar, la voz dice qué letra ha tocado y repite la pregunta.
// No hace falta leer: el bocadillo no muestra la letra, solo repite la voz.

// El abecedario es distinto en cada idioma (el español tiene Ñ), así que las
// letras, su nombre hablado y la palabra de cada una están en
// games.alphabet.letters del idioma: [{ letter, name, word, emoji }].
// `name` es como se pronuncia la letra ("be", "bee", "bê"): así la voz no la
// confunde con una palabra (la "A" inglesa sonaría como el artículo "a").

// Colores fijos por letra, con buen contraste para letras blancas en ambos temas.
const COLORS = ['#d63031', '#0984e3', '#00875a', '#c0570b', '#8e44ad', '#00838f', '#c2185b'];

const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

const rand = (n) => Math.floor(Math.random() * n);

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Mazo barajado de letras objetivo: no se repite ninguna hasta agotar las demás.
// Al rebarajar, evita empezar por la última que salió.
const drawFrom = (deck, pool, last) => {
  if (!deck.length) {
    let next = shuffle(pool.map((_, i) => i));
    if (next.length > 1 && next[next.length - 1] === last) next = [next.pop(), ...next];
    deck.push(...next);
  }
  return deck.pop();
};

const newQuestion = (pool, options, target) => {
  const others = shuffle(pool.map((_, i) => i).filter((i) => i !== target)).slice(0, options - 1);
  return { target, options: shuffle([target, ...others]) };
};

const Alphabet = ({ settings }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const letters = t('games.alphabet.letters', { returnObjects: true });
  const pool = Array.isArray(letters) ? letters.slice(0, Math.max(2, settings.letterCount)) : [];
  const ROUNDS = settings.rounds;
  const OPTIONS = Math.min(settings.options, pool.length);

  // El primer mazo se crea dentro del inicializador con un array propio: así, si React
  // lo llama dos veces (StrictMode), la llamada descartada no gasta una letra del mazo real.
  const [initial] = useState(() => {
    const d = [];
    return { deck: d, q: newQuestion(pool, OPTIONS, drawFrom(d, pool, -1)) };
  });
  const deck = useRef(initial.deck);
  const [q, setQ] = useState(initial.q);
  const [round, setRound] = useState(1);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useState(false);
  const [caption, setCaption] = useState('');
  const timer = useRef(null);
  const shakeTimer = useRef(null);
  // Identifica el avance pendiente, para que un fin de frase tardío no avance dos veces.
  const pending = useRef(0);

  const target = pool[q.target];
  // Texto hablado (con el nombre de la letra) y texto escrito (con la letra).
  const prompt = t('games.alphabet.prompt', { name: target.name });

  // La voz hace la pregunta al empezar cada ronda.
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
      speak(t('games.alphabet.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    setQ(newQuestion(pool, OPTIONS, drawFrom(deck.current, pool, q.target)));
    setSolved(false);
    setWrongs([]);
    setCaption('');
  };

  const choose = (i) => {
    if (solved || wrongs.includes(i)) return;
    if (i === q.target) {
      setSolved(true);
      setCaption(t('games.alphabet.correct', { name: target.letter, word: target.word }));
      // Pasa a la siguiente cuando la voz termina, con un tope por si el navegador nunca avisa.
      const id = ++pending.current;
      const go = () => {
        if (pending.current !== id) return;
        pending.current += 1;
        clearTimeout(timer.current);
        advance();
      };
      const spoke = speak(t('games.alphabet.correct', { name: capitalize(target.name), word: target.word }), {
        onEnd: () => { timer.current = setTimeout(go, 1200); },
      });
      timer.current = setTimeout(go, spoke ? 10000 : 3500);
    } else {
      const tapped = pool[i];
      setWrongs((w) => [...w, i]);
      setShake(i);
      setCaption(t('games.alphabet.tryAgain', { name: tapped.letter, target: target.letter }));
      speak(t('games.alphabet.tryAgain', { name: tapped.name, target: target.name }));
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    pending.current += 1;
    clearTimeout(timer.current);
    setQ(newQuestion(pool, OPTIONS, drawFrom(deck.current, pool, q.target)));
    setRound(1);
    setSolved(false);
    setWrongs([]);
    setCaption('');
    setFinished(false);
  };

  const stars = (
    <div className="abc-stars" aria-label={t('games.alphabet.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="abc">
        {stars}
        <div className="abc-trophy" role="img" aria-label={t('games.alphabet.wellDone')}>🏆</div>
        <button type="button" className="abc-round-btn" onClick={restart} aria-label={t('games.alphabet.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  // Pista: tras unos fallos la letra correcta empieza a latir (con 2-3 opciones, tras el primero).
  const hint = wrongs.length >= Math.max(1, OPTIONS - 2);
  const word = target.word;

  return (
    <div className="abc">
      {stars}

      {/* Repite la pregunta al tocarlo. Tras acertar no hace nada: cortaría la frase
          y su fin adelantaría la ronda. */}
      <button
        type="button"
        className={`abc-bubble${solved ? ' abc-bubble-solved' : ''}`}
        onClick={() => { if (!solved) speak(prompt); }}
        aria-label={t('games.alphabet.listen')}
      >
        <span className="abc-bubble-icon" aria-hidden="true">🔊</span>
        <span className="abc-bubble-text">{t('games.alphabet.bubble')}</span>
      </button>

      <div className="abc-options" style={{ '--abc-cols': OPTIONS === 4 ? 2 : OPTIONS }}>
        {q.options.map((i) => {
          const item = pool[i];
          const classes = ['abc-option'];
          if (solved && i === q.target) classes.push('abc-right');
          if (solved && i !== q.target) classes.push('abc-dim');
          if (wrongs.includes(i)) classes.push('abc-wrong');
          if (shake === i) classes.push('abc-shake');
          if (hint && !solved && i === q.target) classes.push('abc-hint');
          return (
            <button
              key={item.letter}
              type="button"
              className={classes.join(' ')}
              style={{ '--abc-color': COLORS[i % COLORS.length] }}
              onClick={() => choose(i)}
              disabled={wrongs.includes(i)}
              aria-label={item.letter}
            >
              <span className="abc-upper">{item.letter}</span>
              <span className="abc-lower">{item.letter.toLocaleLowerCase()}</span>
            </button>
          );
        })}
      </div>

      {/* Al acertar: el dibujo y la palabra, con la primera letra destacada. */}
      <div className="abc-reveal" aria-live="polite">
        {solved && (
          <>
            <span className="abc-picture" aria-hidden="true">{target.emoji}</span>
            <span className="abc-word">
              <span className="abc-first" style={{ color: COLORS[q.target % COLORS.length] }}>{word.charAt(0)}</span>
              {word.slice(1)}
            </span>
          </>
        )}
      </div>
      <p className="abc-caption">{caption}</p>
    </div>
  );
};

// La clave por idioma reinicia el juego al cambiar de idioma (cambia el abecedario).
const AlphabetWithSettings = () => {
  const { i18n } = useTranslation();
  return (
    <GameSettingsGate gameId="alphabet">
      {(settings) => <Alphabet key={i18n.language} settings={settings} />}
    </GameSettingsGate>
  );
};

export default AlphabetWithSettings;
