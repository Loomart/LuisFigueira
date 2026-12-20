import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { cancelVoice } from '../../lib/voice/player';
import { holdGameAudio, releaseGameAudio } from '../../lib/gameAudio';
import { useResumeState } from '../../lib/gameResume';
import { CHALLENGES, DICE, WHAT_IFS, rollFace, shuffle } from '../../games/storyMaker/data';
import './StoryMaker.css';

// Inventa historias (peques): dos modos para imaginar en voz alta.
//  - Dados de cuentos: cuatro dados (quién, dónde, qué aparece, sorpresa). Al tirarlos sale
//    el principio de una historia que la voz lee; el niño inventa cómo sigue. Tocar un dado
//    lo vuelve a tirar solo a él.
//  - ¿Y si…?: una pregunta disparatada con su dibujo para contestar con la imaginación.
//  - Retos: una consigna para contar (cantando, con voz de robot, que acabe con un abrazo…).
// Todo el contenido es fijo (data.js + locales): no se llama a ninguna IA.
// «Seguir donde lo dejé»: el modo, los dados y la pregunta o reto en curso se recuerdan
// (useResumeState); la grabación no, a propósito.
// En los dos se puede grabar la historia con el micrófono y escucharla. La grabación solo
// vive en la memoria de la página: no se guarda ni se envía a ningún sitio.

const ROLL_MS = 650;
const MAX_RECORD_S = 180;
const AUDIO_KEY = 'storyMakerRecorder';
const GAME = 'storyMaker';

const faceOf = (die, id) => die.faces.find((f) => f.id === id);
const randomRoll = () => Object.fromEntries(DICE.map((d) => [d.id, rollFace(d)]));

const canRecord = () => typeof window !== 'undefined'
  && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder === 'function';

/** Grabar y escuchar la historia del niño. Se borra al cambiar `resetKey` o al salir. */
const Recorder = ({ resetKey }) => {
  const { t } = useTranslation();
  const [state, setState] = useState('idle'); // idle | asking | recording | ready | playing | denied
  const [seconds, setSeconds] = useState(0);
  const [url, setUrl] = useState(null);
  const rec = useRef(null);
  const stream = useRef(null);
  const audio = useRef(null);
  const timer = useRef(null);
  const urlRef = useRef(null);

  const stopStream = () => {
    stream.current?.getTracks().forEach((tr) => tr.stop());
    stream.current = null;
  };

  const clear = useCallback(() => {
    clearInterval(timer.current);
    if (rec.current && rec.current.state !== 'inactive') {
      rec.current.ondataavailable = null;
      rec.current.onstop = null;
      rec.current.stop();
    }
    rec.current = null;
    stopStream();
    audio.current?.pause();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setUrl(null);
    setSeconds(0);
    setState('idle');
    releaseGameAudio(AUDIO_KEY);
  }, []);

  // Historia nueva o salir del juego: fuera la grabación anterior.
  useEffect(() => clear, [resetKey, clear]);

  const stop = () => {
    clearInterval(timer.current);
    if (rec.current && rec.current.state !== 'inactive') rec.current.stop();
  };

  const start = async () => {
    clear();
    cancelVoice();
    setState('asking');
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState('denied');
      return;
    }
    const chunks = [];
    const mr = new MediaRecorder(stream.current);
    rec.current = mr;
    mr.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    mr.onstop = () => {
      stopStream();
      releaseGameAudio(AUDIO_KEY);
      if (!chunks.length) { setState('idle'); return; }
      const blobUrl = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }));
      urlRef.current = blobUrl;
      setUrl(blobUrl);
      setState('ready');
    };
    holdGameAudio(AUDIO_KEY); // la música calla mientras se graba
    mr.start();
    setSeconds(0);
    setState('recording');
    timer.current = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_RECORD_S) stop();
        return s + 1;
      });
    }, 1000);
  };

  const play = () => {
    if (!audio.current) return;
    cancelVoice();
    holdGameAudio(AUDIO_KEY);
    audio.current.currentTime = 0;
    audio.current.play().then(() => setState('playing')).catch(() => releaseGameAudio(AUDIO_KEY));
  };

  const ended = () => {
    releaseGameAudio(AUDIO_KEY);
    if (urlRef.current) setState('ready');
  };

  if (!canRecord()) return null;

  const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div className="sm-rec">
      {url && <audio ref={audio} src={url} onEnded={ended} onPause={ended} preload="auto" />}
      {state === 'recording' ? (
        <button type="button" className="sm-btn sm-rec-stop" onClick={stop}>
          <span className="sm-rec-dot" aria-hidden="true" /> ⏹️ {t('games.storyMaker.stop')}
          <span className="sm-rec-time" aria-live="off">{mmss}</span>
        </button>
      ) : (
        <button type="button" className="sm-btn sm-rec-start" onClick={start} disabled={state === 'asking'}>
          🎙️ {t(url ? 'games.storyMaker.recordAgain' : 'games.storyMaker.record')}
        </button>
      )}
      {url && state !== 'recording' && (
        <>
          <button type="button" className="sm-btn sm-rec-play" onClick={state === 'playing' ? () => audio.current?.pause() : play}>
            {state === 'playing' ? '⏸️' : '▶️'} {t('games.storyMaker.listenMine')}
          </button>
          <button type="button" className="sm-btn sm-small" onClick={clear} aria-label={t('games.storyMaker.deleteRecording')}>🗑️</button>
        </>
      )}
      {state === 'denied' && <p className="sm-note" role="status">{t('games.storyMaker.micDenied')}</p>}
      {state === 'idle' && !url && <p className="sm-note">{t('games.storyMaker.micNote')}</p>}
    </div>
  );
};

const StoryDice = ({ onMenu }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  // Si cambian las caras de los dados (nueva versión), se descarta lo guardado.
  const [faces, setFaces] = useResumeState(GAME, 'faces', randomRoll, DICE.map((d) => d.faces.length).join('-'));
  const [rolling, setRolling] = useState(() => DICE.map((d) => d.id));
  const [story, setStory] = useState(0); // cambia con cada tirada completa: borra la grabación
  const facesRef = useRef(faces);
  const timer = useRef(null);

  const lineOf = useCallback((dieId, faceId) => t(`games.storyMaker.dice.${dieId}.${faceId}`), [t]);
  const storyText = useCallback(
    (f) => [...DICE.map((d) => lineOf(d.id, f[d.id])), t('games.storyMaker.yourTurn')].join(' '),
    [lineOf, t],
  );

  // Gira los dados indicados y, al pararse, lee la historia (o solo la cara nueva).
  const roll = useCallback((ids, readAll) => {
    clearTimeout(timer.current);
    const next = { ...facesRef.current };
    ids.forEach((id) => { next[id] = rollFace(DICE.find((d) => d.id === id), next[id]); });
    facesRef.current = next;
    setFaces(next);
    setRolling(ids);
    timer.current = setTimeout(() => {
      setRolling([]);
      speak(readAll ? storyText(next) : lineOf(ids[0], next[ids[0]]));
    }, ROLL_MS);
  }, [speak, storyText, lineOf, setFaces]);

  // Al entrar, los dados giran una vez y se lee la primera historia.
  useEffect(() => {
    timer.current = setTimeout(() => {
      setRolling([]);
      speak(storyText(facesRef.current));
    }, ROLL_MS);
    return () => clearTimeout(timer.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const rollAll = () => {
    setStory((s) => s + 1);
    roll(DICE.map((d) => d.id), true);
  };

  return (
    <div className="sm-play">
      <div className="sm-top">
        <button type="button" className="sm-btn sm-small" onClick={onMenu} aria-label={t('games.storyMaker.menu')}>🏠</button>
        <span className="sm-title">🎲 {t('games.storyMaker.modes.dice.title')}</span>
        <button type="button" className="sm-btn sm-small" onClick={() => speak(storyText(faces))} aria-label={t('games.storyMaker.listen')}>🔊</button>
      </div>

      <div className="sm-dice">
        {DICE.map((die) => {
          const face = faceOf(die, faces[die.id]);
          const spinning = rolling.includes(die.id);
          return (
            <button
              key={die.id}
              type="button"
              className={`sm-die${spinning ? ' sm-spin' : ''}`}
              style={{ '--c': die.color }}
              onClick={() => roll([die.id], false)}
              disabled={rolling.length > 0}
              aria-label={`${t(`games.storyMaker.diceNames.${die.id}`)}: ${lineOf(die.id, face.id)} ${t('games.storyMaker.tapToChange')}`}
            >
              <span className="sm-die-label">{t(`games.storyMaker.diceNames.${die.id}`)}</span>
              <span className="sm-die-face" aria-hidden="true">{spinning ? '🎲' : face.emoji}</span>
            </button>
          );
        })}
      </div>

      <div className={`sm-story${rolling.length ? ' sm-hidden' : ''}`} aria-live="polite">
        {DICE.map((die) => (
          <p key={die.id} style={{ '--c': die.color }}>{lineOf(die.id, faces[die.id])}</p>
        ))}
        <p className="sm-your-turn">{t('games.storyMaker.yourTurn')}</p>
      </div>

      <div className="sm-actions">
        <button type="button" className="sm-btn sm-go" onClick={rollAll} disabled={rolling.length > 0}>
          🎲 {t('games.storyMaker.rollAll')}
        </button>
      </div>
      <p className="sm-tip">{t('games.storyMaker.tapToChange')}</p>
      <Recorder resetKey={story} />
    </div>
  );
};

// Tarjetas de una en una (¿Y si…? y Retos): baraja sin repetir hasta acabarla.
const Cards = ({ onMenu, mode, items, textKey, icon, anotherKey }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  // Se guarda el orden (ids) y la posición; si la lista cambia de tamaño, se baraja de nuevo.
  const [deal, setDeal] = useResumeState(GAME, mode, () => ({ ids: shuffle(items).map((x) => x.id), index: 0 }), items.length);
  const byId = (id) => items.find((x) => x.id === id);
  const item = byId(deal.ids[deal.index]) || items[0];
  const text = t(`games.storyMaker.${textKey}.${item.id}`);

  useEffect(() => { speak(text); }, [text, speak]);

  const next = () => {
    if (deal.index + 1 >= deal.ids.length) {
      // Nueva vuelta: la última sale al final para no repetirla seguida.
      setDeal({ ids: shuffle(deal.ids.filter((id) => id !== item.id)).concat(item.id), index: 0 });
    } else setDeal({ ...deal, index: deal.index + 1 });
  };

  return (
    <div className="sm-play">
      <div className="sm-top">
        <button type="button" className="sm-btn sm-small" onClick={onMenu} aria-label={t('games.storyMaker.menu')}>🏠</button>
        <span className="sm-title">{icon} {t(`games.storyMaker.modes.${mode}.title`)}</span>
        <button type="button" className="sm-btn sm-small" onClick={() => speak(text)} aria-label={t('games.storyMaker.listen')}>🔊</button>
      </div>
      <div className="sm-cloud" key={item.id}>
        <span className="sm-cloud-emoji" aria-hidden="true">{item.emoji}</span>
        <p className="sm-cloud-text">{text}</p>
      </div>
      <div className="sm-actions">
        <button type="button" className="sm-btn sm-go" onClick={next}>➡️ {t(anotherKey)}</button>
      </div>
      <Recorder resetKey={item.id} />
    </div>
  );
};

const MODES = [
  { id: 'dice', icon: '🎲' },
  { id: 'whatIf', icon: '💭', items: WHAT_IFS, textKey: 'whatIf', anotherKey: 'games.storyMaker.another' },
  { id: 'challenge', icon: '🏅', items: CHALLENGES, textKey: 'challenges', anotherKey: 'games.storyMaker.anotherChallenge' },
];

const StoryMaker = () => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [mode, setMode] = useResumeState(GAME, 'mode', null);

  useEffect(() => {
    if (!mode) speak(t('games.storyMaker.intro'));
  }, [mode, speak, t]);

  if (mode === 'dice') return <div className="sm"><StoryDice onMenu={() => setMode(null)} /></div>;
  const cardMode = MODES.find((m) => m.id === mode && m.items);
  if (cardMode) {
    return (
      <div className="sm">
        <Cards key={cardMode.id} mode={cardMode.id} onMenu={() => setMode(null)} {...cardMode} />
      </div>
    );
  }

  return (
    <div className="sm">
      <div className="sm-menu-head">
        <span className="sm-logo" aria-hidden="true">✨📖✨</span>
        <p className="sm-intro">{t('games.storyMaker.intro')}</p>
      </div>
      <div className="sm-menu">
        {MODES.map((m) => (
          <button key={m.id} type="button" className={`sm-mode sm-mode-${m.id}`} onClick={() => setMode(m.id)}>
            <span className="sm-mode-icon" aria-hidden="true">{m.icon}</span>
            <span className="sm-mode-title">{t(`games.storyMaker.modes.${m.id}.title`)}</span>
            <span className="sm-mode-text">{t(`games.storyMaker.modes.${m.id}.text`)}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default StoryMaker;
