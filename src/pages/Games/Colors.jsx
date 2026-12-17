import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './Colors.css';

// Para niños de 3-5 años que aún no leen: la voz dice un color, un círculo
// grande lo muestra, y el niño toca el dibujo de ese color.

// Colores en orden de aprendizaje: el ajuste `colorCount` usa los N primeros.
// Nombres: games.colors.names.<id>; dibujos: games.colors.items.<item>
const COLORS = [
  { id: 'red', hex: '#e53935', items: { apple: '🍎', strawberry: '🍓', fireTruck: '🚒', ladybug: '🐞' } },
  { id: 'blue', hex: '#1e88e5', items: { whale: '🐳', blueberries: '🫐', drop: '💧', cap: '🧢' } },
  { id: 'yellow', hex: '#fdd835', items: { banana: '🍌', chick: '🐥', sunflower: '🌻', lemon: '🍋' } },
  { id: 'green', hex: '#43a047', items: { frog: '🐸', broccoli: '🥦', cactus: '🌵', clover: '🍀' } },
  { id: 'orange', hex: '#fb8c00', items: { orange: '🍊', carrot: '🥕', pumpkin: '🎃', fox: '🦊' } },
  { id: 'purple', hex: '#8e24aa', items: { grapes: '🍇', eggplant: '🍆', crystalBall: '🔮', purpleHeart: '💜' } },
  { id: 'pink', hex: '#ec407a', items: { pig: '🐷', blossom: '🌸', flamingo: '🦩', ribbon: '🎀' } },
  { id: 'brown', hex: '#795548', items: { bear: '🐻', chocolate: '🍫', chestnut: '🌰', log: '🪵' } },
  { id: 'black', hex: '#212121', items: { topHat: '🎩', eightBall: '🎱', blackHeart: '🖤', blackCat: '🐈‍⬛' } },
  { id: 'white', hex: '#ffffff', items: { cloud: '☁️', snowman: '⛄', sheep: '🐑', egg: '🥚' } },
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

const randomItem = (color) => {
  const keys = Object.keys(color.items);
  const key = keys[rand(keys.length)];
  return { key, emoji: color.items[key], color: color.id };
};

// No repite colores dentro de una partida mientras queden sin preguntar.
// Cada opción es de un color distinto, así solo hay una respuesta válida.
const newQuestion = (palette, usedIds, options) => {
  let pool = palette.filter((c) => !usedIds.includes(c.id));
  if (!pool.length) pool = palette.filter((c) => c.id !== usedIds[usedIds.length - 1]);
  const target = pool[rand(pool.length)];
  const others = shuffle(palette.filter((c) => c.id !== target.id)).slice(0, options - 1);
  return { target, options: shuffle([target, ...others].map(randomItem)) };
};

const Colors = ({ settings }) => {
  const { t } = useTranslation();
  const { rounds: ROUNDS, options: OPTIONS } = settings;
  const palette = COLORS.slice(0, Math.max(settings.colorCount, OPTIONS));
  const speak = useSpeech();
  const [q, setQ] = useState(() => newQuestion(palette, [], OPTIONS));
  const used = useRef([q.target.id]);
  const [round, setRound] = useState(1);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useState(false);
  const timer = useRef(null);
  const shakeTimer = useRef(null);

  const colorName = (id) => t(`games.colors.names.${id}`);
  const itemName = (key) => t(`games.colors.items.${key}`);
  const prompt = t('games.colors.prompt', { color: colorName(q.target.id) });

  // La voz dice qué color buscar al empezar cada ronda.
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
      speak(t('games.colors.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    const next = newQuestion(palette, used.current, OPTIONS);
    used.current = used.current.length >= palette.length ? [next.target.id] : [...used.current, next.target.id];
    setQ(next);
    setSolved(false);
    setWrongs([]);
  };

  const choose = (item) => {
    if (solved) return;
    if (item.color === q.target.id) {
      setSolved(true);
      speak(t('games.colors.correct', { item: itemName(item.key), color: colorName(item.color) }));
      timer.current = setTimeout(advance, 2600);
    } else {
      setWrongs((w) => (w.includes(item.key) ? w : [...w, item.key]));
      setShake(item.key);
      // Dice el color que ha tocado, para que también aprenda de los fallos.
      speak(t('games.colors.tryAgain', { color: colorName(item.color) }));
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    clearTimeout(timer.current);
    const first = newQuestion(palette, [], OPTIONS);
    used.current = [first.target.id];
    setQ(first);
    setRound(1);
    setSolved(false);
    setWrongs([]);
    setFinished(false);
  };

  const stars = (
    <div className="col-stars" aria-label={t('games.colors.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="col">
        {stars}
        <div className="col-trophy" role="img" aria-label={t('games.colors.wellDone')}>🏆</div>
        <button type="button" className="col-round-btn" onClick={restart} aria-label={t('games.colors.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  // Con pocas opciones la pista llega antes (con 2 o 3, tras el primer fallo).
  const hint = wrongs.length >= Math.max(1, OPTIONS - 2);

  return (
    <div className="col">
      {stars}

      {/* El círculo de color también repite la pregunta al tocarlo. */}
      <button
        type="button"
        className={`col-swatch${solved ? ' col-swatch-solved' : ''}`}
        style={{ '--swatch': q.target.hex }}
        onClick={() => speak(prompt)}
        aria-label={`${t('games.colors.listen')}: ${prompt}`}
      >
        <span aria-hidden="true">🔊</span>
      </button>

      <div className="col-options">
        {q.options.map((item) => {
          const classes = ['col-option'];
          if (solved && item.color === q.target.id) classes.push('col-right');
          if (wrongs.includes(item.key)) classes.push('col-faded');
          if (shake === item.key) classes.push('col-shake');
          if (hint && !solved && item.color === q.target.id) classes.push('col-hint');
          return (
            <button
              key={item.key}
              type="button"
              className={classes.join(' ')}
              onClick={() => choose(item)}
              disabled={wrongs.includes(item.key)}
              aria-label={itemName(item.key)}
            >
              {item.emoji}
            </button>
          );
        })}
      </div>

      <div className="col-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
    </div>
  );
};

const ColorsWithSettings = () => (
  <GameSettingsGate gameId="colors">{(settings) => <Colors settings={settings} />}</GameSettingsGate>
);

export default ColorsWithSettings;
