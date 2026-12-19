import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import {
  SHAPES, PLATE_SHAPES, VISION_LEVELS, CARD_SHORT_MM, DEFAULT_MM_PER_PX,
  optotypePx, visionRound, startVision, answerVision, acuityOf, visionVerdict,
  makePlate, colorRound, colorVerdict,
  HEARING_FREQS, HEARING_LEVELS, startHearing, nextHearingTrial, answerHearing, hearingTrialsLeft, hearingVerdict,
  shuffle,
} from '../../games/senseCheck/engine';
import { canPlayTones, closeTones, holdQuiet, playTone, releaseQuiet } from '../../games/senseCheck/tones';
import './SenseCheck.css';

// Super sentidos: tres juegos que dan pistas sobre la vista, los colores y el oído.
// NO es una prueba médica. Los resultados solo viven en memoria mientras el juego está abierto:
// no se guardan en el aparato ni se envían a ningún sitio.

const K = 'games.senseCheck';

/* ---------------------------------------------------------------- Figuras */

// Figuras de la prueba de vista: trazo de 1/5 del alto, como las letras de los optotipos.
const SHAPE_PATHS = {
  circle: <circle cx="50" cy="50" r="41" />,
  square: <rect x="9" y="9" width="82" height="82" />,
  heart: <path d="M50 88 C 18 66, 8 48, 10 32 C 12 14, 36 8, 50 28 C 64 8, 88 14, 90 32 C 92 48, 82 66, 50 88 Z" />,
  house: <path d="M50 8 L 92 46 L 80 46 L 80 92 L 20 92 L 20 46 L 8 46 Z" />,
  star: <path d="M50 6 L 61 38 L 95 38 L 68 58 L 78 92 L 50 72 L 22 92 L 32 58 L 5 38 L 39 38 Z" />,
  triangle: <path d="M50 8 L 94 90 L 6 90 Z" />,
};

const Shape = ({ shape, size, filled = false, className }) => (
  <svg
    className={className}
    width={size}
    height={size}
    viewBox="0 0 100 100"
    aria-hidden="true"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={filled ? 0 : 17}
    strokeLinejoin="round"
  >
    {SHAPE_PATHS[shape]}
  </svg>
);

const Disclaimer = ({ t }) => (
  <p className="sc-note" role="note">ℹ️ {t(`${K}.notMedical`)}</p>
);

/* ------------------------------------------------------------------ Vista */

const EYE_ORDER = ['left', 'right']; // primero se tapa el ojo derecho y mira el izquierdo

const VisionTest = ({ onDone, onExit }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [step, setStep] = useState('setup'); // setup → cover → test (por ojo) → fin
  const [mmPerPx, setMmPerPx] = useState(DEFAULT_MM_PER_PX);
  const [calibrated, setCalibrated] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [eyeIdx, setEyeIdx] = useState(0);
  const [state, setState] = useState(startVision);
  const [round, setRound] = useState(() => visionRound());
  const [results, setResults] = useState({});
  const [flash, setFlash] = useState(false);
  const lastShape = useRef(null);
  const asked = useRef(false);
  const timer = useRef(null);
  const eye = EYE_ORDER[eyeIdx];

  useEffect(() => { speak(t(`${K}.vision.intro`)); }, [speak, t]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const startEye = () => {
    setState(startVision());
    const r = visionRound(Math.random, lastShape.current);
    setRound(r);
    asked.current = false;
    setStep('test');
  };

  useEffect(() => {
    if (step === 'cover') speak(t(eye === 'left' ? `${K}.vision.coverRight` : `${K}.vision.coverLeft`));
    if (step === 'test' && !asked.current) {
      asked.current = true;
      speak(t(`${K}.vision.question`));
    }
  }, [step, eye, speak, t]);

  const current = round[state.tries.length];

  const answer = (shape) => {
    if (flash) return;
    const correct = shape === current;
    lastShape.current = current;
    const next = answerVision(state, correct);
    setFlash(true); // sin «bien/mal»: aquí no se aprende, se mira
    timer.current = setTimeout(() => {
      setFlash(false);
      if (next.done) {
        const res = { ...results, [eye]: next.passed };
        setResults(res);
        if (eyeIdx + 1 < EYE_ORDER.length) {
          setEyeIdx(eyeIdx + 1);
          setStep('cover');
        } else {
          onDone({ left: res.left, right: res.right, calibrated });
        }
        return;
      }
      if (next.level !== state.level) setRound(visionRound(Math.random, current));
      setState(next);
    }, 450);
  };

  if (step === 'setup') {
    // Se mide con el lado corto de la tarjeta, que cabe en la pantalla de un móvil.
    const cardPx = Math.round(CARD_SHORT_MM / mmPerPx);
    return (
      <div className="sc-panel">
        <div className="sc-big" aria-hidden="true">🦅</div>
        <h3>{t(`${K}.menu.vision.title`)}</h3>
        <ul className="sc-steps">
          <li>📏 {t(`${K}.vision.setupDistance`)}</li>
          <li>💡 {t(`${K}.vision.setupLight`)}</li>
          <li>👓 {t(`${K}.vision.setupGlasses`)}</li>
        </ul>
        <details className="sc-grownup" open={showCard} onToggle={(e) => setShowCard(e.currentTarget.open)}>
          <summary>💳 {t(`${K}.vision.calibrate`)}{calibrated ? ' ✓' : ''}</summary>
          <p>{t(`${K}.vision.calibrateHelp`)}</p>
          <div className="sc-card-box" style={{ width: `${cardPx}px` }} />
          <input
            type="range"
            min="120"
            max="600"
            step="1"
            value={cardPx}
            onChange={(e) => { setMmPerPx(CARD_SHORT_MM / Number(e.target.value)); setCalibrated(true); }}
            aria-label={t(`${K}.vision.calibrate`)}
            className="sc-slider"
          />
        </details>
        <div className="sc-actions">
          <button type="button" className="sc-btn" onClick={onExit}>⬅️ {t(`${K}.back`)}</button>
          <button type="button" className="sc-btn sc-primary" onClick={() => setStep('cover')}>{t(`${K}.start`)} ▶️</button>
        </div>
      </div>
    );
  }

  if (step === 'cover') {
    return (
      <div className="sc-panel">
        <div className={`sc-cover sc-cover-${eye}`} aria-hidden="true">🫣</div>
        <p className="sc-say">{t(eye === 'left' ? `${K}.vision.coverRight` : `${K}.vision.coverLeft`)}</p>
        <button type="button" className="sc-btn sc-primary" onClick={startEye}>{t(`${K}.ready`)} 👍</button>
      </div>
    );
  }

  const size = optotypePx(VISION_LEVELS[state.level], mmPerPx);
  return (
    <div className="sc-panel">
      <div className="sc-level" aria-label={t(`${K}.vision.level`, { n: state.level + 1, total: VISION_LEVELS.length })}>
        {VISION_LEVELS.map((_, i) => (
          <span key={i} className={i < state.level ? 'on' : i === state.level ? 'now' : ''}>⭐</span>
        ))}
      </div>
      <p className="sc-eye-tag">{t(`${K}.vision.lookingWith`, { eye: t(`${K}.eyes.${eye}`) })}</p>
      <div className={`sc-chart${flash ? ' sc-dim' : ''}`}>
        <Shape key={`${state.level}-${state.tries.length}`} shape={current} size={size} className="sc-optotype" />
      </div>
      <p className="sc-say">{t(`${K}.vision.question`)}</p>
      <div className="sc-answers">
        {SHAPES.map((s) => (
          <button key={s} type="button" className="sc-answer" onClick={() => answer(s)} aria-label={t(`${K}.shapes.${s}`)}>
            <Shape shape={s} size={56} />
          </button>
        ))}
        <button type="button" className="sc-answer sc-none" onClick={() => answer(null)}>
          <span aria-hidden="true">🤷</span>
          <small>{t(`${K}.vision.cantSee`)}</small>
        </button>
      </div>
      <button type="button" className="sc-link" onClick={onExit}>⬅️ {t(`${K}.back`)}</button>
    </div>
  );
};

/* --------------------------------------------------------------- Colores */

const Plate = ({ plate }) => {
  const dots = useMemo(() => makePlate(plate.kind, plate.shape, plate.seed), [plate]);
  return (
    <svg className="sc-plate" viewBox="-1 -1 2 2" role="img" aria-hidden="true">
      <circle r="1" fill="#f4f1ea" />
      {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={d.color} />)}
    </svg>
  );
};

const ColorTest = ({ onDone, onExit }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [plates] = useState(() => colorRound());
  const [idx, setIdx] = useState(-1); // -1: explicación
  const [answers, setAnswers] = useState([]);
  const [flash, setFlash] = useState(false);
  const timer = useRef(null);
  const options = useMemo(() => shuffle(PLATE_SHAPES), []);

  useEffect(() => { speak(t(`${K}.colors.intro`)); }, [speak, t]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (idx === 0) speak(t(`${K}.colors.question`)); }, [idx, speak, t]);

  const answer = (shape) => {
    if (flash) return;
    const plate = plates[idx];
    const list = [...answers, { kind: plate.kind, correct: shape === plate.shape }];
    setAnswers(list);
    setFlash(true);
    timer.current = setTimeout(() => {
      setFlash(false);
      if (idx + 1 >= plates.length) onDone(colorVerdict(list));
      else setIdx(idx + 1);
    }, 350);
  };

  if (idx < 0) {
    return (
      <div className="sc-panel">
        <div className="sc-big" aria-hidden="true">🌈</div>
        <h3>{t(`${K}.menu.colors.title`)}</h3>
        <p>{t(`${K}.colors.intro`)}</p>
        <ul className="sc-steps">
          <li>💡 {t(`${K}.colors.setupLight`)}</li>
          <li>🔆 {t(`${K}.colors.setupScreen`)}</li>
        </ul>
        <div className="sc-actions">
          <button type="button" className="sc-btn" onClick={onExit}>⬅️ {t(`${K}.back`)}</button>
          <button type="button" className="sc-btn sc-primary" onClick={() => setIdx(0)}>{t(`${K}.start`)} ▶️</button>
        </div>
      </div>
    );
  }

  return (
    <div className="sc-panel">
      <p className="sc-count">{t(`${K}.colors.plate`, { n: idx + 1, total: plates.length })}</p>
      <div className={`sc-plate-wrap${flash ? ' sc-dim' : ''}`}>
        <Plate key={idx} plate={plates[idx]} />
      </div>
      <p className="sc-say">{t(`${K}.colors.question`)}</p>
      <div className="sc-answers">
        {options.map((s) => (
          <button key={s} type="button" className="sc-answer" onClick={() => answer(s)} aria-label={t(`${K}.shapes.${s}`)}>
            <Shape shape={s} size={48} filled />
          </button>
        ))}
        <button type="button" className="sc-answer sc-none" onClick={() => answer(null)}>
          <span aria-hidden="true">🤷</span>
          <small>{t(`${K}.colors.nothing`)}</small>
        </button>
      </div>
      <button type="button" className="sc-link" onClick={onExit}>⬅️ {t(`${K}.back`)}</button>
    </div>
  );
};

/* ------------------------------------------------------------------ Oído */

const HearingTest = ({ onDone, onExit }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [step, setStep] = useState('setup'); // setup → practice → test
  const [practice, setPractice] = useState(() => shuffle(['left', 'right']));
  const [swapped, setSwapped] = useState(false);
  const [state, setState] = useState(() => startHearing());
  const [trial, setTrial] = useState(null);
  const [listening, setListening] = useState(false);
  const [total] = useState(() => hearingTrialsLeft(startHearing()));
  const timer = useRef(null);

  useEffect(() => { speak(t(`${K}.hearing.intro`)); }, [speak, t]);
  useEffect(() => () => { clearTimeout(timer.current); closeTones(); }, []);
  // Silencio en la web (música de fondo) durante la práctica y la prueba.
  useEffect(() => {
    if (step === 'setup') return undefined;
    holdQuiet();
    return () => releaseQuiet();
  }, [step]);

  const listen = (play) => {
    setListening(true);
    const delay = 0.4 + Math.random() * 0.8;
    const seconds = play(delay);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setListening(false), seconds * 1000 + 150);
  };

  const playPractice = (ear) => listen((delay) => playTone({ freq: 1000, ear, db: 0, delay }));

  const playTrial = (tr) => listen((delay) => (tr.silent
    ? delay + 3 * 0.38 + 0.05 // lo mismo que dura un sonido, para que el silencio no se note
    : playTone({ freq: tr.freq, ear: tr.ear, db: tr.db, delay })));

  const startPractice = () => {
    setStep('practice');
    // Primero la explicación y luego el pitido (si no hay voz, el pitido va enseguida).
    if (!speak(t(`${K}.hearing.practice`), { onEnd: () => playPractice(practice[0]) })) playPractice(practice[0]);
  };

  const answerPractice = (ear) => {
    if (listening) return;
    if (ear !== practice[0]) {
      setSwapped(true);
      if (!speak(t(`${K}.hearing.swapped`), { onEnd: () => playPractice(practice[0]) })) playPractice(practice[0]);
      return;
    }
    setSwapped(false);
    const rest = practice.slice(1);
    if (rest.length) {
      setPractice(rest);
      playPractice(rest[0]);
      return;
    }
    const tr = nextHearingTrial(state);
    setTrial(tr);
    setStep('test');
    playTrial(tr);
  };

  const answerTrial = (ans) => {
    if (listening || !trial) return;
    const next = answerHearing(state, trial, ans);
    setState(next);
    const tr = nextHearingTrial(next);
    if (!tr) {
      onDone(hearingVerdict(next));
      return;
    }
    setTrial(tr);
    playTrial(tr);
  };

  if (!canPlayTones()) {
    return (
      <div className="sc-panel">
        <p>{t(`${K}.hearing.noAudio`)}</p>
        <button type="button" className="sc-btn" onClick={onExit}>⬅️ {t(`${K}.back`)}</button>
      </div>
    );
  }

  if (step === 'setup') {
    return (
      <div className="sc-panel">
        <div className="sc-big" aria-hidden="true">🐰</div>
        <h3>{t(`${K}.menu.hearing.title`)}</h3>
        <p>{t(`${K}.hearing.intro`)}</p>
        <ul className="sc-steps">
          <li>🎧 {t(`${K}.hearing.setupHeadphones`)}</li>
          <li>🤫 {t(`${K}.hearing.setupQuiet`)}</li>
          <li>🔉 {t(`${K}.hearing.setupVolume`)}</li>
        </ul>
        <button type="button" className="sc-btn" onClick={() => playTone({ freq: 1000, ear: 'both', db: 0 })}>
          🔔 {t(`${K}.hearing.testSound`)}
        </button>
        <div className="sc-actions">
          <button type="button" className="sc-btn" onClick={onExit}>⬅️ {t(`${K}.back`)}</button>
          <button type="button" className="sc-btn sc-primary" onClick={startPractice}>{t(`${K}.start`)} ▶️</button>
        </div>
      </div>
    );
  }

  const done = step === 'test' ? total - hearingTrialsLeft(state) : 0;
  const onAnswer = step === 'practice' ? answerPractice : answerTrial;
  return (
    <div className="sc-panel">
      {step === 'test' && (
        <div className="sc-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <span style={{ width: `${Math.min(100, (done / total) * 100)}%` }} />
        </div>
      )}
      <div className={`sc-bunny${listening ? ' sc-bunny-listen' : ''}`} aria-hidden="true">🐰</div>
      <p className="sc-say" aria-live="polite">
        {listening ? t(`${K}.hearing.listen`) : swapped ? t(`${K}.hearing.swapped`) : t(`${K}.hearing.where`)}
      </p>
      <div className="sc-ears">
        <button type="button" className="sc-ear" disabled={listening} onClick={() => onAnswer('left')}>
          <span aria-hidden="true">👂🐦</span>
          <small>⬅️ {t(`${K}.hearing.left`)}</small>
        </button>
        {step === 'test' && (
          <button type="button" className="sc-ear sc-none" disabled={listening} onClick={() => onAnswer('none')}>
            <span aria-hidden="true">🙉</span>
            <small>{t(`${K}.hearing.none`)}</small>
          </button>
        )}
        <button type="button" className="sc-ear" disabled={listening} onClick={() => onAnswer('right')}>
          <span aria-hidden="true">🐦👂</span>
          <small>{t(`${K}.hearing.right`)} ➡️</small>
        </button>
      </div>
      <button type="button" className="sc-link" onClick={onExit}>⬅️ {t(`${K}.back`)}</button>
    </div>
  );
};

/* ------------------------------------------------------------- Resultados */

const Results = ({ results, onExit }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const { vision, colors, hearing } = results;
  const vVerdict = vision ? visionVerdict(vision) : null;
  const anyCheck = vVerdict === 'check' || colors?.verdict === 'check' || hearing?.verdict === 'check';
  const anyRetry = colors?.verdict === 'retry' || hearing?.verdict === 'retry';

  useEffect(() => { speak(t(`${K}.result.wellDone`)); }, [speak, t]);

  const lines = [];
  if (vision) {
    const eyesDiffer = Math.abs(vision.left - vision.right) >= 2;
    const weak = vision.left < vision.right ? 'left' : 'right';
    lines.push({
      id: 'vision',
      emoji: '🦅',
      tone: vVerdict,
      text: vVerdict === 'check' && eyesDiffer
        ? t(`${K}.result.vision.checkEye`, { eye: t(`${K}.eyes.${weak}`) })
        : t(`${K}.result.vision.${vVerdict}`),
      extra: !vision.calibrated ? t(`${K}.result.vision.notCalibrated`) : null,
      detail: ['left', 'right'].map((eye) => t(`${K}.result.vision.eyeDetail`, {
        eye: t(`${K}.eyes.${eye}`),
        n: vision[eye],
        total: VISION_LEVELS.length,
        acuity: acuityOf(vision[eye]).toLocaleString(undefined, { maximumFractionDigits: 2 }),
      })),
    });
  }
  if (colors) {
    let key = colors.verdict;
    if (key === 'check') key = colors.redGreen ? 'checkRedGreen' : 'checkBlueYellow';
    lines.push({ id: 'colors', emoji: '🌈', tone: colors.verdict, text: t(`${K}.result.colors.${key}`) });
  }
  if (hearing) {
    const key = hearing.verdict === 'check' && hearing.weakEar ? 'checkEar' : hearing.verdict;
    lines.push({
      id: 'hearing',
      emoji: '🐰',
      tone: hearing.verdict,
      text: t(`${K}.result.hearing.${key}`, { ear: hearing.weakEar ? t(`${K}.ears.${hearing.weakEar}`) : '' }),
      table: hearing.ears,
    });
  }

  return (
    <div className="sc-panel sc-results">
      <h3>{t(`${K}.result.title`)}</h3>
      {lines.map((l) => (
        <div key={l.id} className={`sc-result sc-tone-${l.tone}`}>
          <span className="sc-result-emoji" aria-hidden="true">{l.emoji}</span>
          <div>
            <p>{l.text}</p>
            {l.extra && <p className="sc-small">{l.extra}</p>}
            {(l.detail || l.table) && (
              <details className="sc-grownup">
                <summary>{t(`${K}.grownUp`)}</summary>
                {l.detail && l.detail.map((d) => <p key={d} className="sc-small">{d}</p>)}
                {l.table && (
                  <table className="sc-table">
                    <thead>
                      <tr><th />{HEARING_FREQS.map((f) => <th key={f}>{f} Hz</th>)}</tr>
                    </thead>
                    <tbody>
                      {['left', 'right'].map((ear) => (
                        <tr key={ear}>
                          <th>{t(`${K}.ears.${ear}`)}</th>
                          {HEARING_FREQS.map((f) => (
                            <td key={f}>{l.table[ear][f]}/{HEARING_LEVELS.length}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {l.table && <p className="sc-small">{t(`${K}.result.hearing.tableHelp`)}</p>}
              </details>
            )}
          </div>
        </div>
      ))}
      {anyCheck && <p className="sc-doctor sc-doctor-on">🩺 {t(`${K}.result.doctor`)}</p>}
      {!anyCheck && !anyRetry && <p className="sc-doctor">🌟 {t(`${K}.result.allGood`)}</p>}
      <p className="sc-small">{t(`${K}.result.always`)}</p>
      <p className="sc-small">🔒 {t(`${K}.privacy`)}</p>
      <button type="button" className="sc-btn sc-primary" onClick={onExit}>{t(`${K}.next`)} ▶️</button>
    </div>
  );
};

/* ------------------------------------------------------------------ Menú */

const TESTS = [
  { id: 'vision', emoji: '🦅', colors: ['#bae6fd', '#6366f1'] },
  { id: 'colors', emoji: '🌈', colors: ['#fde68a', '#f472b6'] },
  { id: 'hearing', emoji: '🐰', colors: ['#bbf7d0', '#14b8a6'] },
];

const SenseCheck = () => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [screen, setScreen] = useState('menu'); // menu | vision | colors | hearing | results
  const [results, setResults] = useState({}); // solo en memoria: nunca se guarda ni se envía
  const [last, setLast] = useState(null);

  useEffect(() => {
    if (screen === 'menu') speak(t(`${K}.menu.pick`));
  }, [screen, speak, t]);

  const finish = (id) => (res) => {
    setResults((r) => ({ ...r, [id]: res }));
    setLast(id);
    setScreen('results');
  };
  const toMenu = () => setScreen('menu');

  if (screen === 'vision') return <VisionTest onDone={finish('vision')} onExit={toMenu} />;
  if (screen === 'colors') return <ColorTest onDone={finish('colors')} onExit={toMenu} />;
  if (screen === 'hearing') return <HearingTest onDone={finish('hearing')} onExit={toMenu} />;
  if (screen === 'results') {
    return (
      <div className="sc">
        <Results key={last} results={results} onExit={toMenu} />
        <Disclaimer t={t} />
      </div>
    );
  }

  const done = Object.keys(results);
  return (
    <div className="sc">
      <p className="sc-say">{t(`${K}.menu.pick`)}</p>
      <div className="sc-menu">
        {TESTS.map((test) => (
          <button
            key={test.id}
            type="button"
            className="sc-card"
            style={{ '--from': test.colors[0], '--to': test.colors[1] }}
            onClick={() => setScreen(test.id)}
          >
            <span className="sc-card-emoji" aria-hidden="true">{test.emoji}</span>
            <strong>{t(`${K}.menu.${test.id}.title`)}</strong>
            <small>{t(`${K}.menu.${test.id}.desc`)}</small>
            {done.includes(test.id) && <span className="sc-card-done">✓ {t(`${K}.menu.done`)}</span>}
          </button>
        ))}
      </div>
      {done.length > 0 && (
        <button type="button" className="sc-btn" onClick={() => { setLast('all'); setScreen('results'); }}>
          📋 {t(`${K}.menu.results`)}
        </button>
      )}
      <Disclaimer t={t} />
      <p className="sc-small">🔒 {t(`${K}.privacy`)}</p>
    </div>
  );
};

export default SenseCheck;
