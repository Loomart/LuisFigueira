import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './OddOneOut.css';

// Para niños de 5 años: la voz pregunta "¿Cuál no es del grupo?" y aparecen
// varios dibujos de una misma familia (frutas, animales...) y uno que no encaja.
// Al acertar, la voz explica por qué ("¡Sí! El coche no es una fruta.").
// Al fallar, dice qué es lo que ha tocado ("La manzana es una fruta.").

// Familias en orden de familiaridad: el ajuste `groupCount` usa las N primeras.
// Nombres: games.oddOneOut.names.<id>; familias: games.oddOneOut.groups.<grupo>
const GROUPS = [
  { id: 'fruits', items: [['apple', '🍎'], ['banana', '🍌'], ['watermelon', '🍉'], ['strawberry', '🍓'], ['pear', '🍐'], ['orange', '🍊']] },
  { id: 'animals', items: [['dog', '🐶'], ['cat', '🐱'], ['cow', '🐮'], ['pig', '🐷'], ['rabbit', '🐰'], ['frog', '🐸']] },
  { id: 'vehicles', items: [['car', '🚗'], ['bus', '🚌'], ['bike', '🚲'], ['train', '🚂'], ['plane', '✈️'], ['boat', '⛵']] },
  { id: 'toys', items: [['teddy', '🧸'], ['ball', '⚽'], ['kite', '🪁'], ['balloon', '🎈'], ['robot', '🤖'], ['puzzle', '🧩']] },
  { id: 'clothes', items: [['shirt', '👕'], ['coat', '🧥'], ['sock', '🧦'], ['shoe', '👟'], ['cap', '🧢'], ['dress', '👗']] },
].map((g) => ({ id: g.id, items: g.items.map(([id, emoji]) => ({ id, emoji, group: g.id })) }));

const rand = (n) => Math.floor(Math.random() * n);

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Una ronda: (options - 1) cosas de una familia y una de otra familia.
// Evita repetir la familia y el intruso de la ronda anterior.
const newQuestion = (groups, options, prev) => {
  const mains = groups.length > 1 && prev ? groups.filter((g) => g.id !== prev.group) : groups;
  const main = mains[rand(mains.length)];
  const others = groups.filter((g) => g.id !== main.id);
  const oddGroup = others[rand(others.length)];
  const oddPool = oddGroup.items.filter((it) => it.id !== prev?.odd.id);
  const odd = oddPool[rand(oddPool.length)];
  const same = shuffle(main.items).slice(0, options - 1);
  return { group: main.id, odd, options: shuffle([...same, odd]) };
};

const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

const OddOneOut = ({ settings }) => {
  const { t } = useTranslation();
  const { rounds: ROUNDS, options: OPTIONS } = settings;
  const groups = GROUPS.slice(0, Math.max(2, settings.groupCount));
  const speak = useSpeech();
  const [q, setQ] = useState(() => newQuestion(groups, OPTIONS, null));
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

  const name = (id) => t(`games.oddOneOut.names.${id}`);
  const groupName = (id) => t(`games.oddOneOut.groups.${id}`);
  const prompt = t('games.oddOneOut.prompt');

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
      speak(t('games.oddOneOut.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    setQ(newQuestion(groups, OPTIONS, q));
    setSolved(false);
    setWrongs([]);
    setCaption('');
  };

  const choose = (item) => {
    if (solved) return;
    if (item.id === q.odd.id) {
      setSolved(true);
      const line = t('games.oddOneOut.correct', { item: capitalize(name(item.id)), group: groupName(q.group) });
      setCaption(line);
      // Pasa a la siguiente cuando la voz termina de explicarlo,
      // con un tope por si el navegador nunca avisa del final.
      const id = ++pending.current;
      const go = () => {
        if (pending.current !== id) return;
        pending.current += 1;
        clearTimeout(timer.current);
        advance();
      };
      const spoke = speak(line, { onEnd: () => { timer.current = setTimeout(go, 900); } });
      timer.current = setTimeout(go, spoke ? 10000 : 3000);
    } else {
      setWrongs((w) => (w.includes(item.id) ? w : [...w, item.id]));
      setShake(item.id);
      // Dice qué es lo que ha tocado, para que entienda por qué sí es del grupo.
      const line = t('games.oddOneOut.tryAgain', { item: capitalize(name(item.id)), group: groupName(item.group) });
      setCaption(line);
      speak(line);
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    pending.current += 1;
    clearTimeout(timer.current);
    setQ(newQuestion(groups, OPTIONS, null));
    setRound(1);
    setSolved(false);
    setWrongs([]);
    setCaption('');
    setFinished(false);
  };

  const stars = (
    <div className="oo-stars" aria-label={t('games.oddOneOut.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="oo">
        {stars}
        <div className="oo-trophy" role="img" aria-label={t('games.oddOneOut.wellDone')}>🏆</div>
        <button type="button" className="oo-round-btn" onClick={restart} aria-label={t('games.oddOneOut.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  // Pista: tras unos fallos el intruso empieza a latir (con 3 opciones, tras el primero).
  const hint = wrongs.length >= Math.max(1, OPTIONS - 2);
  // 4 opciones en cuadrícula 2x2; 3 en una fila; 5 en filas de 3.
  const cols = OPTIONS === 4 ? 2 : Math.min(OPTIONS, 3);

  return (
    <div className="oo">
      {stars}

      {/* El bocadillo repite la pregunta al tocarlo; no hace falta leer. Tras acertar no hace
          nada: cortaría la explicación y su fin de frase adelantaría la ronda. */}
      <button
        type="button"
        className={`oo-bubble${solved ? ' oo-bubble-solved' : ''}`}
        onClick={() => { if (!solved) speak(prompt); }}
        aria-label={`${t('games.oddOneOut.listen')}: ${prompt}`}
      >
        <span className="oo-bubble-icon" aria-hidden="true">🔊</span>
        <span className="oo-bubble-text">{prompt}</span>
      </button>

      <div className="oo-options" style={{ '--oo-cols': cols }}>
        {q.options.map((item) => {
          const classes = ['oo-option'];
          if (solved && item.id === q.odd.id) classes.push('oo-right');
          if (solved && item.id !== q.odd.id) classes.push('oo-family');
          if (wrongs.includes(item.id)) classes.push('oo-same');
          if (shake === item.id) classes.push('oo-shake');
          if (hint && !solved && item.id === q.odd.id) classes.push('oo-hint');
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

      <div className="oo-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
      <p className="oo-caption">{caption}</p>
    </div>
  );
};

const OddOneOutWithSettings = () => (
  <GameSettingsGate gameId="oddOneOut">{(settings) => <OddOneOut settings={settings} />}</GameSettingsGate>
);

export default OddOneOutWithSettings;
