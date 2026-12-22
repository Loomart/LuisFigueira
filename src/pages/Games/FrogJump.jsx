import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { Bubble, LevelGame, PlayTop } from '../../components/LearnKit';
import { STORAGE_KEYS } from '../../config/constants';
import { numberWord, voiceLine } from '../../lib/voice/text';
import { kidSfx } from '../../games/shared/kidSfx';
import { useRounds, useSayThen } from '../../games/shared/useRounds';
import { LEVELS, LEVEL_IDS, hopsOf, layout, makeJump, roundsOf } from '../../games/frogJump/engine';
import './FrogJump.css';

// «La rana saltarina»: la recta numérica es una charca. El niño toca la hoja a la que tiene que llegar la rana;
// si acierta, salta (contando hoja a hoja en los niveles de avanzar y retroceder) y se come la mosca.
// Ver src/games/frogJump/GAME.md.

const HOP_MS = 620;

const Pond = ({ level, q, frog, hop, wrong, glow, eaten, onTap }) => {
  const { width, height, pads } = layout(level.max);
  const at = pads[frog];
  return (
    <svg className="fj-pond" viewBox={`0 0 ${width} ${height}`} role="group">
      {[0.2, 0.55, 0.85].map((f, i) => <ellipse key={f} className="fj-ripple" cx={width * f} cy={height * (0.35 + 0.25 * i)} rx="70" ry="14" />)}
      {pads.map(({ x, y }, n) => {
        const hidden = q.hidden.includes(n) && !(eaten && n === q.answer);
        return (
          <g
            key={n}
            transform={`translate(${x} ${y})`}
            className={`fj-pad${wrong === n ? ' is-wrong' : ''}${glow === n ? ' is-glow' : ''}${frog === n ? ' is-here' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={hidden ? '?' : String(n)}
            onClick={() => onTap(n)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(n); } }}
          >
            <rect x="-50" y="-52" width="100" height="125" fill="transparent" />
            <g className="fj-leaf">
              <ellipse cx="0" cy="25" rx="46" ry="34" fill="#14532d" opacity="0.35" />
              <path d="M0,18 L30,-6 A45,33 0 1 1 12,-13 Z" fill={hidden ? '#86efac' : '#22c55e'} stroke="#15803d" strokeWidth="3" strokeLinejoin="round" />
              <text y="25" textAnchor="middle" dominantBaseline="central" fontSize="40" fontWeight="800">{hidden ? '?' : n}</text>
            </g>
          </g>
        );
      })}
      {eaten && <text className="fj-fly" x={pads[q.answer].x + 26} y={pads[q.answer].y - 48} fontSize="30" textAnchor="middle" aria-hidden="true">🪰</text>}
      <g className="fj-frog" style={{ transform: `translate(${at.x}px, ${at.y}px)` }} aria-hidden="true">
        <g key={hop} className={hop ? 'fj-hop' : ''}>
          <text y="-26" fontSize="56" textAnchor="middle" dominantBaseline="central">🐸</text>
        </g>
      </g>
    </svg>
  );
};

const Play = ({ level, title, settings, onSolved, onLevels, renderDone }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);
  const speak = useSpeech();
  const sayThen = useSayThen(speak);
  const ROUNDS = roundsOf(level, settings);
  const { q, setQ, round, finished, next, restart } = useRounds({
    gameId: 'frogJump',
    scope: level.id,
    rounds: ROUNDS,
    make: (last, r) => makeJump(level, last, r),
    onSolved,
  });
  const [frog, setFrog] = useState(q.from);
  const [hop, setHop] = useState(0); // sube en cada salto (vuelve a lanzar la animación)
  const [busy, setBusy] = useState(false);
  const [eaten, setEaten] = useState(false);
  const [wrong, setWrong] = useState(null);
  const [misses, setMisses] = useState(0);
  const timers = useRef([]);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const word = (n) => numberWord(n, lang);
  const promptKey = level.kind === 'jump' ? `games.frogJump.${q.dir > 0 ? 'forward' : 'back'}` : null;
  let prompt; // lo que se dice
  let written; // lo que se lee
  if (level.kind === 'find') {
    prompt = t('games.lettersNumbers.findNumber', { number: word(q.answer) });
    written = t('games.lettersNumbers.findNumber', { number: q.answer });
  } else if (level.kind === 'skip') {
    prompt = t(`games.frogJump.skip${q.step}`);
    written = prompt;
  } else {
    // El texto con el número en palabras, y sus trozos para encadenar audios.
    prompt = { text: t(promptKey, { n: word(q.step) }), parts: voiceLine({ t, lang }, promptKey, { n: q.step }, { numbers: ['n'] }).parts };
    written = t(promptKey, { n: q.step });
  }

  const roundKey = `${round}:${q.step ?? ''}:${level.kind === 'skip' ? '' : `${q.from}:${q.answer}`}`;
  useEffect(() => {
    speak(finished ? t('games.lettersNumbers.levelDone') : prompt);
    // Solo al cambiar de ronda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey, finished, speak]);
  // Ronda nueva: la rana, en su hoja de salida.
  useEffect(() => { setFrog(q.from); }, [roundKey, q.from]);

  const leap = (n) => {
    setFrog(n);
    setHop((h) => h + 1);
    kidSfx.hop();
  };

  const arrive = () => {
    const isLast = level.kind !== 'skip' || q.answer + q.step > level.max;
    if (!isLast) {
      speak(word(q.answer));
      setQ({ ...q, from: q.answer, answer: q.answer + q.step });
      setBusy(false);
      return;
    }
    setEaten(true);
    kidSfx.win();
    const number = word(q.answer);
    sayThen(t('games.lettersNumbers.correctNumber', { number: number.charAt(0).toLocaleUpperCase() + number.slice(1) }), () => {
      setEaten(false);
      setBusy(false);
      next();
    }, { min: 1500 });
  };

  const tap = (n) => {
    if (busy) return;
    if (n !== q.answer) {
      kidSfx.oops();
      setWrong(n);
      setMisses((m) => m + 1);
      later(() => setWrong(null), 500);
      speak(t('games.lettersNumbers.tryAgain'));
      return;
    }
    setBusy(true);
    setMisses(0);
    const hops = hopsOf(level, q);
    hops.forEach((pad, i) => later(() => {
      leap(pad);
      // Cuenta en voz alta las hojas por las que pasa; la última la dice el acierto.
      if (i < hops.length - 1) speak(word(pad));
    }, i * HOP_MS));
    later(arrive, (hops.length - 1) * HOP_MS + (level.kind === 'skip' ? 300 : HOP_MS));
  };

  if (finished) return renderDone(restart);
  return (
    <div className="lk">
      <PlayTop title={title} onBack={onLevels} round={round} total={ROUNDS} solved={eaten} />
      <Bubble onListen={() => { if (!busy) speak(prompt); }}>{written}</Bubble>
      <Pond
        level={level}
        q={q}
        frog={frog}
        hop={hop}
        wrong={wrong}
        glow={settings.hints && misses >= 2 ? q.answer : null}
        eaten={eaten}
        onTap={tap}
      />
    </div>
  );
};

const FrogJump = () => (
  <GameSettingsGate gameId="frogJump">
    {(settings) => (
      <LevelGame
        gameId="frogJump"
        emoji="🐸"
        storageKey={STORAGE_KEYS.FROG_JUMP}
        levels={LEVELS}
        levelIds={LEVEL_IDS}
        settings={settings}
        Play={Play}
      />
    )}
  </GameSettingsGate>
);

export default FrogJump;
