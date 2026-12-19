import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { ITEMS, PLACES, compatible } from '../../data/positions';
import GameSettingsGate from '../../components/GameSettingsGate';
import PositionScene from './PositionScene';
import './Positions.css';
import { useResumeState } from '../../lib/gameResume';

// Para niños de 3 a 5 años: aprender encima, debajo, al lado, delante, detrás, dentro, fuera,
// entre, cerca, lejos, arriba, a la izquierda y a la derecha.
// La voz pide "Busca el balón debajo de la mesa" y aparecen varias escenas con la misma
// cosa y el mismo mueble; solo cambia dónde está. Al acertar lo repite ("¡Sí! El balón está
// debajo de la mesa."); al fallar dice dónde está en la que ha tocado, para que compare.

const rand = (n) => Math.floor(Math.random() * n);

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Fallos tras los que la escena correcta empieza a latir, como pista (si el panel las enciende).
const HINT_AFTER = 2;

// Una ronda: una cosa, un sitio y la posición que hay que buscar, más otras posiciones del
// mismo sitio. No repite la pareja sitio-posición de la ronda anterior ni la misma cosa.
const newQuestion = (options, prev) => {
  const items = ITEMS.filter((it) => it.id !== prev?.item.id);
  const item = items[rand(items.length)];
  const pairs = PLACES.flatMap((p) => p.positions.map((pos) => ({ place: p, pos })))
    .filter(({ place, pos }) => !(prev && place.id === prev.place && pos === prev.target));
  const { place, pos } = pairs[rand(pairs.length)];
  // Otras posiciones del sitio, sin parejas que se confundan; si no llegan, salen menos escenas.
  const chosen = [pos];
  shuffle(place.positions).forEach((p) => {
    if (chosen.length < Math.max(2, options) && chosen.every((c) => c !== p && compatible(place, c, p))) chosen.push(p);
  });
  return { item, place: place.id, target: pos, options: shuffle(chosen) };
};

const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

const Positions = ({ settings }) => {
  const { t } = useTranslation();
  const { rounds: ROUNDS, options: OPTIONS } = settings;
  const hintsOn = settings.hints > 0;
  const speak = useSpeech();
  const [q, setQ] = useResumeState('positions', 'q', () => newQuestion(OPTIONS, null));
  const [round, setRound] = useResumeState('positions', 'round', 1);
  const [solved, setSolved] = useState(false);
  const [wrongs, setWrongs] = useState([]);
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useResumeState('positions', 'finished', false);
  const [caption, setCaption] = useState('');
  const timer = useRef(null);
  const shakeTimer = useRef(null);
  // Identifica el avance pendiente, para que un fin de frase tardío no avance dos veces.
  const pending = useRef(0);

  const itemName = t(`games.positions.items.${q.item.id}`);
  const where = (pos) => t(`games.positions.where.${q.place}.${pos}`);
  const prompt = t('games.positions.prompt', { item: itemName, where: where(q.target) });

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
      speak(t('games.positions.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    setQ(newQuestion(OPTIONS, q));
    setSolved(false);
    setWrongs([]);
    setCaption('');
  };

  const choose = (pos) => {
    if (solved) return;
    if (pos === q.target) {
      setSolved(true);
      const line = t('games.positions.correct', { Item: capitalize(itemName), where: where(pos) });
      setCaption(line);
      // Pasa a la siguiente cuando la voz termina, con un tope por si el navegador nunca avisa.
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
      setWrongs((w) => (w.includes(pos) ? w : [...w, pos]));
      setShake(pos);
      // Dice dónde está en la escena que ha tocado, para que note la diferencia.
      const line = t('games.positions.tryAgain', { item: itemName, where: where(pos) });
      setCaption(line);
      speak(line, { full: true });
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    pending.current += 1;
    clearTimeout(timer.current);
    setQ(newQuestion(OPTIONS, null));
    setRound(1);
    setSolved(false);
    setWrongs([]);
    setCaption('');
    setFinished(false);
  };

  const stars = (
    <div className="pos-stars" aria-label={t('games.positions.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="pos">
        {stars}
        <div className="pos-trophy" role="img" aria-label={t('games.positions.wellDone')}>🏆</div>
        <button type="button" className="pos-round-btn" onClick={restart} aria-label={t('games.positions.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  const hint = hintsOn && !solved && wrongs.length >= HINT_AFTER;

  return (
    <div className="pos">
      {stars}

      {/* El bocadillo repite la pregunta al tocarlo; no hace falta leer. Tras acertar no hace
          nada: cortaría la frase y su final adelantaría la ronda. */}
      <button
        type="button"
        className={`pos-bubble${solved ? ' pos-bubble-solved' : ''}`}
        onClick={() => { if (!solved) speak(prompt); }}
        aria-label={`${t('games.positions.listen')}: ${prompt}`}
      >
        <span className="pos-bubble-icon" aria-hidden="true">🔊</span>
        <span className="pos-bubble-text">{prompt}</span>
      </button>

      <div className={`pos-options pos-count-${q.options.length}`}>
        {q.options.map((pos) => {
          const classes = ['pos-option'];
          if (solved && pos === q.target) classes.push('pos-right');
          if (solved && pos !== q.target) classes.push('pos-other');
          if (wrongs.includes(pos)) classes.push('pos-wrong');
          if (shake === pos) classes.push('pos-shake');
          if (hint && pos === q.target) classes.push('pos-hint');
          return (
            <button
              key={pos}
              type="button"
              className={classes.join(' ')}
              onClick={() => choose(pos)}
              disabled={wrongs.includes(pos)}
              aria-label={t('games.positions.sceneLabel', { item: itemName, where: where(pos) })}
            >
              <PositionScene place={q.place} position={pos} emoji={q.item.emoji} />
            </button>
          );
        })}
      </div>

      <div className="pos-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
      <p className="pos-caption">{caption}</p>
    </div>
  );
};

const PositionsWithSettings = () => (
  <GameSettingsGate gameId="positions">{(settings) => <Positions settings={settings} />}</GameSettingsGate>
);

export default PositionsWithSettings;
