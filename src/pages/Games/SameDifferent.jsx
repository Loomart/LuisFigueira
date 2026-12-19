import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { voiceLine } from '../../lib/voice/text';
import GameSettingsGate from '../../components/GameSettingsGate';
import './SameDifferent.css';
import { useResumeState } from '../../lib/gameResume';

// Para niños de 3 a 5 años: aparecen dos dibujos y la voz pregunta
// "¿Iguales o diferentes?". Se contesta con dos botones grandes (= y ≠).
// Cuando son diferentes, a veces se parecen mucho (manzana roja y manzana verde,
// oso y panda...) para obligar a mirar con atención: lo regula `similarChance`.
// Al acertar, la voz dice qué hay ("Una manzana roja y una manzana verde").
// Al fallar, lo explica y el botón correcto empieza a latir.

// Parejas que se parecen. Nombres: games.sameDifferent.names.<id>
const LOOKALIKES = [
  [['redApple', '🍎'], ['greenApple', '🍏']],
  [['bear', '🐻'], ['panda', '🐼']],
  [['orange', '🍊'], ['lemon', '🍋']],
  [['car', '🚗'], ['taxi', '🚕']],
  [['mouse', '🐭'], ['hamster', '🐹']],
  [['cat', '🐱'], ['tiger', '🐯']],
  [['dog', '🐶'], ['wolf', '🐺']],
  [['tulip', '🌷'], ['rose', '🌹']],
  [['football', '⚽'], ['basketball', '🏀']],
  [['strawberry', '🍓'], ['cherries', '🍒']],
  [['hen', '🐔'], ['chick', '🐤']],
  [['sun', '☀️'], ['star', '⭐']],
].map((pair) => pair.map(([id, emoji]) => ({ id, emoji })));

const ITEMS = LOOKALIKES.flat();

const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];

// Una ronda: la mitad de las veces iguales, pero nunca tres respuestas iguales seguidas.
// Si son diferentes, con `similarChance`% se usa una pareja que se parece; si no,
// dos dibujos cualesquiera que no sean pareja. `prev` = { answers, leftId } de rondas anteriores;
// no repite el dibujo de la izquierda de la ronda anterior.
const newQuestion = (similarChance, prev) => {
  const [a1, a2] = prev.answers.slice(-2);
  const same = a1 !== undefined && a1 === a2 ? !a1 : Math.random() < 0.5;
  const fresh = ITEMS.filter((it) => it.id !== prev.leftId);
  if (same) {
    const item = pick(fresh);
    return { left: item, right: item, same };
  }
  let pair;
  if (Math.random() * 100 < similarChance) {
    pair = pick(LOOKALIKES.filter((p) => !p.some((it) => it.id === prev.leftId)));
  } else {
    const a = pick(fresh);
    pair = [a, pick(LOOKALIKES.filter((p) => !p.includes(a)).flat().filter((it) => it.id !== prev.leftId))];
  }
  const [left, right] = Math.random() < 0.5 ? pair : [pair[1], pair[0]];
  return { left, right, same };
};

const FIRST = { answers: [], leftId: null };
// Lo que recuerda la siguiente ronda de esta.
const remember = (prev, q) => ({ answers: [...prev.answers, q.same].slice(-2), leftId: q.left.id });

const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

const SameDifferent = ({ settings }) => {
  const { t, i18n } = useTranslation();
  const { rounds: ROUNDS, similarChance } = settings;
  const speak = useSpeech();
  const history = useRef(FIRST);
  const [q, setQ] = useResumeState('sameDifferent', 'q', () => {
    const first = newQuestion(similarChance, FIRST);
    history.current = remember(FIRST, first);
    return first;
  });
  const [round, setRound] = useResumeState('sameDifferent', 'round', 1);
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(null);
  const [shake, setShake] = useState(null);
  const [finished, setFinished] = useResumeState('sameDifferent', 'finished', false);
  const [caption, setCaption] = useState('');
  const timer = useRef(null);
  const shakeTimer = useRef(null);
  // Identifica el avance pendiente, para que un fin de frase tardío no avance dos veces.
  const pending = useRef(0);

  const name = (item) => t(`games.sameDifferent.names.${item.id}`);
  const prompt = t('games.sameDifferent.prompt');

  // La voz hace la pregunta al empezar cada ronda.
  useEffect(() => {
    if (!finished) speak(prompt);
  }, [q, finished, prompt, speak]);

  useEffect(() => () => {
    pending.current += 1;
    clearTimeout(timer.current);
    clearTimeout(shakeTimer.current);
  }, []);

  const next = (prev) => {
    const nq = newQuestion(similarChance, prev);
    history.current = remember(prev, nq);
    return nq;
  };

  const advance = () => {
    if (round >= ROUNDS) {
      setFinished(true);
      speak(t('games.sameDifferent.wellDone'));
      return;
    }
    setRound((r) => r + 1);
    setQ(next(history.current));
    setSolved(false);
    setWrong(null);
    setCaption('');
  };

  const pair = { A: capitalize(name(q.left)), b: name(q.right) };

  const answer = (saysSame) => {
    if (solved) return;
    if (saysSame === q.same) {
      setSolved(true);
      // Por trozos ("Manzana roja" + "y manzana verde."): con frases enteras serían cientos de audios por idioma.
      const line = voiceLine({ t, lang: i18n.language?.slice(0, 2) }, q.same ? 'games.sameDifferent.correctSame' : 'games.sameDifferent.correctDifferent', pair, { cut: 'pair' });
      setCaption(line.text);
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
      setWrong(saysSame);
      setShake(saysSame);
      // Explica la respuesta (sin pista visual: solo queda el otro botón).
      const line = voiceLine({ t, lang: i18n.language?.slice(0, 2) }, q.same ? 'games.sameDifferent.lookSame' : 'games.sameDifferent.lookDifferent', pair, { cut: 'pair' });
      setCaption(line.text);
      speak(line, { full: true });
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(null), 400);
    }
  };

  const restart = () => {
    pending.current += 1;
    clearTimeout(timer.current);
    setQ(next(FIRST));
    setRound(1);
    setSolved(false);
    setWrong(null);
    setCaption('');
    setFinished(false);
  };

  const stars = (
    <div className="sd-stars" aria-label={t('games.sameDifferent.progress', { round: Math.min(round, ROUNDS), total: ROUNDS })}>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span key={i} className={i < round - 1 || finished || (solved && i === round - 1) ? 'on' : ''}>⭐</span>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="sd">
        {stars}
        <div className="sd-trophy" role="img" aria-label={t('games.sameDifferent.wellDone')}>🏆</div>
        <button type="button" className="sd-round-btn" onClick={restart} aria-label={t('games.sameDifferent.playAgain')}>
          🔄
        </button>
      </div>
    );
  }

  const answerButton = (saysSame) => {
    const classes = ['sd-answer', saysSame ? 'sd-answer-same' : 'sd-answer-diff'];
    if (solved && saysSame === q.same) classes.push('sd-right');
    if (wrong === saysSame) classes.push('sd-wrong');
    if (shake === saysSame) classes.push('sd-shake');
    const label = t(saysSame ? 'games.sameDifferent.same' : 'games.sameDifferent.different');
    return (
      <button
        type="button"
        className={classes.join(' ')}
        onClick={() => answer(saysSame)}
        disabled={wrong === saysSame || (solved && saysSame !== q.same)}
        aria-label={label}
      >
        <span className="sd-answer-sign" aria-hidden="true">{saysSame ? '=' : '≠'}</span>
        <span className="sd-answer-text">{label}</span>
      </button>
    );
  };

  return (
    <div className="sd">
      {stars}

      {/* El bocadillo repite la pregunta al tocarlo; no hace falta leer. Tras acertar no hace
          nada: cortaría la explicación y su fin de frase adelantaría la ronda. */}
      <button
        type="button"
        className={`sd-bubble${solved ? ' sd-bubble-solved' : ''}`}
        onClick={() => { if (!solved) speak(prompt); }}
        aria-label={`${t('games.sameDifferent.listen')}: ${prompt}`}
      >
        <span className="sd-bubble-icon" aria-hidden="true">🔊</span>
        <span className="sd-bubble-text">{prompt}</span>
      </button>

      {/* key: las cartas vuelven a entrar con animación en cada ronda. */}
      <div className="sd-pair" key={round}>
        <div className={`sd-card${solved ? ' sd-card-solved' : ''}`} role="img" aria-label={name(q.left)}>{q.left.emoji}</div>
        <div className={`sd-sign${solved ? ' sd-sign-on' : ''}`} aria-hidden="true">
          {solved ? (q.same ? '=' : '≠') : '?'}
        </div>
        <div className={`sd-card${solved ? ' sd-card-solved' : ''}`} role="img" aria-label={name(q.right)}>{q.right.emoji}</div>
      </div>

      <div className="sd-answers">
        {answerButton(true)}
        {answerButton(false)}
      </div>

      <div className="sd-celebrate" aria-live="polite">{solved ? '🎉' : ''}</div>
      <p className="sd-caption">{caption}</p>
    </div>
  );
};

const SameDifferentWithSettings = () => (
  <GameSettingsGate gameId="sameDifferent">{(settings) => <SameDifferent settings={settings} />}</GameSettingsGate>
);

export default SameDifferentWithSettings;
