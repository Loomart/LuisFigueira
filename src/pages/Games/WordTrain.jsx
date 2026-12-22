import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { Bubble, LevelGame, PlayTop } from '../../components/LearnKit';
import { STORAGE_KEYS } from '../../config/constants';
import { kidSfx } from '../../games/shared/kidSfx';
import { useRounds, useSayThen } from '../../games/shared/useRounds';
import { LEVELS, LEVEL_IDS, charsOf, isComplete, makeWord, placeTile } from '../../games/wordTrain/engine';
import './WordTrain.css';

// «El tren de las palabras»: un pasajero (el dibujo) espera en la locomotora y cada vagón lleva una letra de
// su nombre. El niño toca las letras en orden; con la palabra completa, el tren pita y se va.
// Ver src/games/wordTrain/GAME.md.

const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#0ea5e9', '#a855f7', '#ec4899'];
const LOCO = 170;
const WAGON = 100;

const Wheels = ({ xs, r = 15 }) => xs.map((x) => (
  <g key={x} transform={`translate(${x} 158)`}>
    <g className="wt-wheel">
      <circle r={r} fill="#334155" />
      <circle r={r * 0.45} fill="#cbd5e1" />
      <path d={`M${-r},0 H${r} M0,${-r} V${r}`} stroke="#94a3b8" strokeWidth="2.5" />
    </g>
  </g>
));

const Train = ({ q, level, status, label }) => {
  const chars = charsOf(q);
  const show = (ch) => (level.lower ? ch.toLocaleLowerCase() : ch);
  const next = q.filled.indexOf(false);
  const width = LOCO + chars.length * WAGON + 10;
  return (
    <div className="wt-scene">
      <div className="wt-hills" aria-hidden="true" />
      <div className="wt-track" aria-hidden="true" />
      <svg className={`wt-train is-${status}`} viewBox={`0 0 ${width} 180`} style={{ '--wt-w': width }} role="img" aria-label={label}>
        {/* Locomotora: mira a la izquierda, así la palabra se lee detrás en su orden. */}
        <g className="wt-loco">
          {[0, 1, 2].map((i) => <circle key={i} className="wt-smoke" cx="42" cy="34" r="10" style={{ animationDelay: `${i * 0.5}s` }} />)}
          <rect x="32" y="42" width="20" height="36" rx="3" fill="#475569" />
          <rect x="26" y="34" width="32" height="12" rx="5" fill="#334155" />
          <rect x="18" y="74" width="80" height="62" rx="26" fill="#ef4444" />
          <circle cx="26" cy="104" r="11" fill="#fde047" stroke="#b45309" strokeWidth="3" />
          <rect x="82" y="32" width="78" height="104" rx="10" fill="#dc2626" />
          <rect x="74" y="22" width="94" height="14" rx="7" fill="#7f1d1d" />
          <rect x="90" y="44" width="62" height="60" rx="10" fill="#e0f2fe" stroke="#fde047" strokeWidth="4" />
          <text x="121" y="76" fontSize="44" textAnchor="middle" dominantBaseline="central">{q.emoji}</text>
          <path d="M4,158 L26,128 L26,158 Z" fill="#fde047" />
          <rect x="22" y="132" width="140" height="12" rx="6" fill="#334155" />
          <Wheels xs={[48, 88]} />
          <Wheels xs={[134]} r={19} />
        </g>
        {chars.map((ch, i) => {
          const x = LOCO + i * WAGON;
          const full = q.filled[i];
          return (
            <g key={i} transform={`translate(${x} 0)`}>
              <path d="M-12,138 H8" stroke="#334155" strokeWidth="7" />
              <rect x="6" y="62" width="88" height="78" rx="14" fill={full ? COLORS[i % COLORS.length] : '#f8fafc'} stroke={i === next ? '#4f46e5' : '#94a3b8'} strokeWidth={i === next ? 6 : 4} strokeDasharray={full ? undefined : '9 7'} />
              <Wheels xs={[28, 72]} />
              {(full || level.ghost) && (
                <text className={full ? 'wt-letter' : 'wt-ghost'} x="50" y="103" fontSize="62" fontWeight="800" textAnchor="middle" dominantBaseline="central">
                  {show(ch)}
                </text>
              )}
              {!full && !level.ghost && i === next && <text x="50" y="103" fontSize="46" fontWeight="800" fill="#4f46e5" textAnchor="middle" dominantBaseline="central">?</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const Play = ({ level, title, settings, onSolved, onLevels, renderDone }) => {
  const { t, i18n } = useTranslation();
  const speak = useSpeech();
  const sayThen = useSayThen(speak);
  const words = t('games.wordTrain.words', { returnObjects: true });
  const letters = t('games.alphabet.letters', { returnObjects: true });
  const ROUNDS = settings.rounds;
  const { q, setQ, round, finished, next, restart } = useRounds({
    gameId: 'wordTrain',
    scope: `${i18n.language}:${level.id}`,
    rounds: ROUNDS,
    make: (last) => makeWord(level, words, letters.map((l) => l.letter), settings.extraTiles, last),
    onSolved,
  });
  const [status, setStatus] = useState('in'); // in: llega, go: se va
  const [shake, setShake] = useState(null);
  const shakeTimer = useRef(null);
  const nameOf = (ch) => letters.find((l) => l.letter === ch)?.name || ch;
  const prompt = t('games.wordTrain.prompt', { word: q.word });

  useEffect(() => { speak(finished ? t('games.lettersNumbers.levelDone') : prompt); }, [finished, prompt, speak, t]);
  useEffect(() => () => clearTimeout(shakeTimer.current), []);

  const leave = () => {
    setStatus('go');
    kidSfx.whistle();
    const Word = q.word.charAt(0).toLocaleUpperCase() + q.word.slice(1);
    sayThen(t('games.wordTrain.done', { word: q.word, Word }), () => { next(); setStatus('in'); }, { min: 2600, pause: 300 });
  };

  const tap = (i) => {
    if (status === 'go' || q.tiles[i].used) return;
    const placed = placeTile(q, i);
    if (!placed) {
      kidSfx.oops();
      setShake(i);
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(null), 400);
      speak(t('games.lettersNumbers.tryAgain'));
      return;
    }
    kidSfx.click();
    setQ(placed);
    if (isComplete(placed)) leave();
    else speak(nameOf(q.tiles[i].ch));
  };

  // Con teclado se puede escribir la palabra.
  useEffect(() => {
    if (finished) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
      const ch = e.key.toLocaleUpperCase();
      const i = q.tiles.findIndex((tile) => !tile.used && tile.ch === ch);
      if (i >= 0) tap(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished) return renderDone(restart);
  return (
    <div className="lk">
      <PlayTop title={title} onBack={onLevels} round={round} total={ROUNDS} solved={status === 'go'} />
      <Bubble onListen={() => { if (status !== 'go') speak(prompt); }}><span className="wt-picture" aria-hidden="true">{q.emoji}</span> {t('games.wordTrain.ask')}</Bubble>
      <Train
        key={`${round}-${q.word}`}
        q={q}
        level={level}
        status={status}
        label={charsOf(q).map((ch, i) => (q.filled[i] ? ch : '?')).join(' ')}
      />
      <div className="wt-tiles">
        {q.tiles.map((tile, i) => (
          <button
            key={i}
            type="button"
            className={`wt-tile${tile.used ? ' is-used' : ''}${shake === i ? ' lk-shake' : ''}`}
            style={{ '--wt-color': COLORS[(i + round) % COLORS.length] }}
            onClick={() => tap(i)}
            disabled={tile.used}
          >
            {level.lower ? tile.ch.toLocaleLowerCase() : tile.ch}
          </button>
        ))}
      </div>
    </div>
  );
};

// La clave por idioma vuelve a empezar al cambiar de idioma: son otras palabras.
const WordTrain = () => {
  const { i18n } = useTranslation();
  return (
    <GameSettingsGate gameId="wordTrain">
      {(settings) => (
        <LevelGame
          key={i18n.language}
          gameId="wordTrain"
          emoji="🚂"
          storageKey={STORAGE_KEYS.WORD_TRAIN}
          levels={LEVELS}
          levelIds={LEVEL_IDS}
          settings={settings}
          Play={Play}
        />
      )}
    </GameSettingsGate>
  );
};

export default WordTrain;
