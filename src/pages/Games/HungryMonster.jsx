import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { Bubble, LevelGame, PlayTop } from '../../components/LearnKit';
import { STORAGE_KEYS } from '../../config/constants';
import { numberWord, voiceLine } from '../../lib/voice/text';
import { kidSfx } from '../../games/shared/kidSfx';
import { useRounds, useSayThen } from '../../games/shared/useRounds';
import { LEVELS, LEVEL_IDS, check, eatenTotal, feed, giveBack, makeOrder } from '../../games/hungryMonster/engine';
import './HungryMonster.css';

// «El monstruo comilón»: pide un número de galletas (o el resultado de una cuenta) y el niño se las da una a
// una; se ven en la barriga y la voz las cuenta. Ver src/games/hungryMonster/GAME.md.

// Cinco monstruos: color, barriga y rasgos.
const SKINS = [
  { body: '#8b5cf6', belly: '#ddd6fe', eyes: [[118, 78, 24], [182, 78, 24]], top: 'horns' },
  { body: '#22c55e', belly: '#dcfce7', eyes: [[150, 72, 34]], top: 'antennae' },
  { body: '#f97316', belly: '#ffedd5', eyes: [[102, 82, 18], [150, 66, 22], [198, 82, 18]], top: 'hair' },
  { body: '#0ea5e9', belly: '#e0f2fe', eyes: [[120, 78, 26], [184, 78, 20]], top: 'spikes' },
  { body: '#ec4899', belly: '#fce7f3', eyes: [[118, 80, 22], [182, 80, 22]], top: 'ears' },
];

const Top = ({ kind, color }) => {
  switch (kind) {
    case 'horns': return <path d="M92,46 Q70,28 74,4 Q100,14 116,32 Z M208,46 Q230,28 226,4 Q200,14 184,32 Z" fill="#fde68a" />;
    case 'antennae': return <g stroke={color} strokeWidth="7" fill="none"><path d="M124,36 Q112,16 96,12 M176,36 Q188,16 204,12" /><circle cx="94" cy="12" r="9" fill="#fde047" stroke="none" /><circle cx="206" cy="12" r="9" fill="#fde047" stroke="none" /></g>;
    case 'hair': return <path d="M112,40 L104,6 L130,26 L150,0 L170,26 L196,6 L188,40 Z" fill="#7c2d12" />;
    case 'spikes': return <path d="M84,58 L78,28 L106,38 L118,10 L140,30 L160,8 L178,32 L206,22 L212,56 Z" fill="#0369a1" />;
    default: return <g><circle cx="88" cy="40" r="28" fill={color} /><circle cx="212" cy="40" r="28" fill={color} /><circle cx="88" cy="40" r="14" fill="#fbcfe8" /><circle cx="212" cy="40" r="14" fill="#fbcfe8" /></g>;
  }
};

const Monster = ({ skin, mood }) => {
  const { body, belly, eyes, top } = SKINS[skin % SKINS.length];
  return (
    <svg viewBox="0 0 300 300" className={`hm-monster is-${mood}`} aria-hidden="true">
      <Top kind={top} color={body} />
      <g className="hm-arms" stroke={body} strokeWidth="24" strokeLinecap="round" fill="none">
        <path className="hm-arm-l" d="M58,170 Q24,176 18,140" />
        <path className="hm-arm-r" d="M242,170 Q276,176 282,140" />
      </g>
      <ellipse cx="108" cy="284" rx="32" ry="14" fill={body} />
      <ellipse cx="192" cy="284" rx="32" ry="14" fill={body} />
      <path d="M150,26 C226,26 252,92 254,172 C256,250 222,284 150,284 C78,284 44,250 46,172 C48,92 74,26 150,26 Z" fill={body} />
      <ellipse cx="150" cy="212" rx="88" ry="62" fill={belly} />
      {eyes.map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#fff" />
          {mood === 'happy'
            ? <path d={`M${x - r * 0.55},${y + 4} Q${x},${y - r * 0.8} ${x + r * 0.55},${y + 4}`} stroke="#1e293b" strokeWidth="6" fill="none" strokeLinecap="round" />
            : <g><circle className="hm-pupil" cx={x} cy={y + r * 0.25} r={r * 0.5} fill="#1e293b" /><circle cx={x + r * 0.18} cy={y + r * 0.05} r={r * 0.16} fill="#fff" /></g>}
        </g>
      ))}
      {mood === 'chomp' && <g><ellipse cx="150" cy="126" rx="34" ry="21" fill="#450a0a" /><path d="M128,111 l8,11 l8,-13 Z M156,109 l8,13 l8,-11 Z" fill="#fff" /></g>}
      {mood === 'full' && <g><circle cx="150" cy="128" r="11" fill="#450a0a" /><circle cx="88" cy="112" r="11" fill="#f43f5e" opacity="0.45" /><circle cx="212" cy="112" r="11" fill="#f43f5e" opacity="0.45" /></g>}
      {(mood === 'wait' || mood === 'happy') && (
        <g>
          <path d={mood === 'happy' ? 'M108,112 Q150,160 192,112 Z' : 'M116,120 Q150,142 184,120'} fill={mood === 'happy' ? '#450a0a' : 'none'} stroke="#450a0a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M134,127 l7,12 l7,-10 Z" fill="#fff" />
        </g>
      )}
    </svg>
  );
};

const Play = ({ level, title, settings, onSolved, onLevels, renderDone }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);
  const speak = useSpeech();
  const sayThen = useSayThen(speak);
  const { q, setQ, round, finished, next, restart } = useRounds({
    gameId: 'hungryMonster',
    scope: level.id,
    rounds: settings.rounds,
    make: (last) => makeOrder(level, last),
    onSolved,
  });
  const [mood, setMood] = useState('wait'); // wait | chomp | full | happy
  const [message, setMessage] = useState('');
  const [bite, setBite] = useState(null); // { key, n }: lo que vuela a la boca
  const bites = useRef(0);
  const timer = useRef(null);
  const total = eatenTotal(q);
  const happy = mood === 'happy';
  const sum = q.b != null;

  const askKey = sum ? `games.hungryMonster.ask${level.kind === 'plus' ? 'Plus' : 'Minus'}` : 'games.hungryMonster.ask';
  const ask = () => voiceLine(
    { t, lang }, askKey, sum ? { a: q.a, b: q.b } : { n: q.answer },
    { numbers: sum ? ['a', 'b'] : ['n'] },
  );
  // El navegador lee «3 + 2» de muchas maneras: el texto hablado lleva los números en palabras.
  const spoken = () => ({
    ...ask(),
    text: t(askKey, sum ? { a: numberWord(q.a, lang), b: numberWord(q.b, lang) } : { n: numberWord(q.answer, lang) }),
  });

  const orderKey = `${round}:${q.a ?? ''}:${q.b ?? ''}:${q.answer}`;
  useEffect(() => {
    if (finished) speak(t('games.lettersNumbers.levelDone'));
    else speak(spoken());
    // Solo al cambiar de pedido (no con cada bocado).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderKey, finished, speak]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const moodFor = (m, ms) => {
    setMood(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMood('wait'), ms);
  };

  const say = (key) => { setMessage(t(key)); speak(t(key)); };

  const give = (n) => {
    if (happy) return;
    const fed = feed(q, n);
    if (!fed) {
      kidSfx.burp();
      moodFor('full', 1200);
      say('games.hungryMonster.tooMuch');
      return;
    }
    setMessage('');
    setQ(fed);
    setBite({ key: ++bites.current, n });
    kidSfx.munch();
    moodFor('chomp', 380);
    speak(numberWord(eatenTotal(fed), lang));
  };

  const back = () => {
    if (happy || !q.eaten.length) return;
    setMessage('');
    setQ(giveBack(q));
    kidSfx.burp();
    moodFor('full', 500);
  };

  const ready = () => {
    if (happy) return;
    const result = check(q);
    if (result === 'ok') {
      clearTimeout(timer.current);
      setMood('happy');
      kidSfx.win();
      const number = numberWord(q.answer, lang);
      const line = t('games.lettersNumbers.correctNumber', { number: number.charAt(0).toLocaleUpperCase() + number.slice(1) });
      setMessage(sum ? `${q.a} ${level.kind === 'plus' ? '+' : '−'} ${q.b} = ${q.answer}` : t('games.hungryMonster.yum'));
      sayThen(line, () => { setMood('wait'); setMessage(''); setBite(null); next(); }, { min: 1900 });
      return;
    }
    if (result === 'more') kidSfx.burp(); else kidSfx.oops();
    moodFor(result === 'more' ? 'full' : 'wait', 1200);
    say(result === 'more' ? 'games.hungryMonster.tooMuch' : 'games.hungryMonster.stillHungry');
  };

  if (finished) return renderDone(restart);
  return (
    <div className="lk">
      <PlayTop title={title} onBack={onLevels} round={round} total={settings.rounds} solved={happy} />
      <Bubble onListen={() => { if (!happy) speak(spoken()); }}>
        {t('games.hungryMonster.want')} <b>{sum ? `${q.a} ${level.kind === 'plus' ? '+' : '−'} ${q.b}` : q.answer}</b> <span className="hm-food" aria-hidden="true">{q.food}</span>
      </Bubble>
      <div className="hm-stage">
        <Monster skin={q.skin} mood={mood} />
        <button type="button" className="hm-belly" onClick={back} aria-label={t('games.hungryMonster.belly', { n: total })}>
          <span className={`hm-eaten${q.eaten.length > 12 ? ' is-many' : ''}`} aria-hidden="true">
            {q.eaten.map((n, i) => (n === 10 ? <i key={i} className="hm-pack">{q.food}10</i> : <i key={i}>{q.food}</i>))}
          </span>
        </button>
        {bite && !happy && <span key={bite.key} className="hm-bite" aria-hidden="true">{bite.n === 10 ? '📦' : q.food}</span>}
        {!!settings.showCount && <span className="hm-count" aria-hidden="true">{total}</span>}
      </div>
      <p className="lk-caption" aria-live="polite">{message}</p>
      <div className="hm-tray">
        <button type="button" className="hm-give hm-minus" onClick={back} disabled={!q.eaten.length || happy} aria-label={t('games.hungryMonster.takeOut')}>↩️</button>
        {level.packs && (
          <button type="button" className="hm-give" onClick={() => give(10)} disabled={happy} aria-label={t('games.hungryMonster.givePack')}>
            <span className="hm-give-food">📦</span><small>10 {q.food}</small>
          </button>
        )}
        <button type="button" className="hm-give" onClick={() => give(1)} disabled={happy} aria-label={t('games.hungryMonster.giveOne')}>
          <span className="hm-give-food">{q.food}</span><small>1</small>
        </button>
        <button type="button" className="hm-give hm-ready" onClick={ready} disabled={happy}>
          <span className="hm-give-food" aria-hidden="true">✔</span><small>{t('games.hungryMonster.ready')}</small>
        </button>
      </div>
    </div>
  );
};

const HungryMonster = () => (
  <GameSettingsGate gameId="hungryMonster">
    {(settings) => (
      <LevelGame
        gameId="hungryMonster"
        emoji="👾"
        storageKey={STORAGE_KEYS.HUNGRY_MONSTER}
        levels={LEVELS}
        levelIds={LEVEL_IDS}
        settings={settings}
        Play={Play}
      />
    )}
  </GameSettingsGate>
);

export default HungryMonster;
