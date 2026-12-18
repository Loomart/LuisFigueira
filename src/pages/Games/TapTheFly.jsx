import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GameSettingsGate from '../../components/GameSettingsGate';
import MusicControl from '../../components/MusicControl';
import { STORAGE_KEYS } from '../../config/constants';
import { useRankedScore } from '../../hooks/usePlayer';
import { useConsent } from '../../context/useConsent';
import useSpeech from '../../hooks/useSpeech';
import { voiceLine } from '../../lib/voice/text';
import { createEngine } from '../../games/tapTheFly/engine';
import { createSfx } from '../../games/tapTheFly/sfx';
import { createChaseTrack } from '../../games/tapTheFly/music';
import { backgroundMusic } from '../../lib/backgroundMusic';
import { FLY_TYPES, drawFly, drawLadybug } from '../../games/tapTheFly/sprites';
import './TapTheFly.css';

// "Atrapa la mosca": toca las moscas antes de que se acabe el tiempo.
// Cada tipo de mosca vale distinto; con el tiempo hay más y van más rápido.
// La mariquita no se toca (resta puntos); la mosca del reloj da segundos extra.
// El récord y el silencio se guardan solo con consentimiento de preferencias; si no,
// duran mientras la página esté abierta.
// Música: mientras el juego está abierto suena su propia persecución cómica (games/tapTheFly/music.js) en
// lugar de la lounge de la web, con el mismo control de música (botón 🎵 dentro del juego). Se acelera poco
// a poco con la partida; el botón de silencio del juego también la calla.

// Tempo de la música según el tiempo jugado: de 1 a 1.2 (152 → ~182 bpm) en el primer minuto.
const tempoFor = (elapsed) => 1 + 0.2 * Math.min(1, elapsed / 60);

const LEGEND = ['fly', 'fat', 'zippy', 'golden', 'clock', 'ladybug'];

let memoryPrefs = { best: 0, muted: false };

const loadPrefs = (canPersist) => {
  if (!canPersist) return memoryPrefs;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.TAP_THE_FLY_PREFS)) || {};
    return {
      best: Math.max(memoryPrefs.best, Number.isFinite(saved.best) ? saved.best : 0),
      muted: typeof saved.muted === 'boolean' ? saved.muted : memoryPrefs.muted,
    };
  } catch {
    return memoryPrefs;
  }
};

const savePrefs = (prefs, canPersist) => {
  memoryPrefs = prefs;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.TAP_THE_FLY_PREFS, JSON.stringify(prefs)); } catch { /* sin almacenamiento */ }
};

// Estrellas del final según los puntos por segundo de partida.
const starsFor = (score, seconds) => {
  const perSecond = score / Math.max(1, seconds);
  if (perSecond >= 8) return 3;
  if (perSecond >= 4) return 2;
  return 1;
};

/** Dibujo pequeño de un bicho (leyenda y resumen final). */
const BugIcon = ({ kind, size = 56 }) => {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    const r = size * (kind === 'ladybug' ? 0.3 : 0.32) * (FLY_TYPES[kind].r > 25 ? 1.05 : 1);
    ctx.translate(size / 2, size * 0.55);
    if (kind === 'ladybug') {
      ctx.rotate(-Math.PI / 2);
      drawLadybug(ctx, r, 0.3, { dark });
    } else {
      drawFly(ctx, kind, r, 0.04, { dark });
    }
  }, [kind, size]);
  return <canvas ref={ref} className="ttf-icon" style={{ width: size, height: size }} aria-hidden="true" />;
};

const Play = ({ settings, muted, onMute, onEnd, track }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const canvasRef = useRef(null);
  const sfxRef = useRef(null);
  const [hud, setHud] = useState({ score: 0, time: settings.seconds, combo: 0, mult: 1 });
  const [bonus, setBonus] = useState(0);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  useEffect(() => {
    sfxRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const sfx = createSfx();
    sfx.setMuted(muted);
    sfx.unlock();
    sfxRef.current = sfx;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let endTimer;
    const engine = createEngine({
      canvas: canvasRef.current,
      settings,
      reduced,
      sfx,
      tx: { ready: t('games.tapTheFly.ready'), go: t('games.tapTheFly.go') },
      onHud: setHud,
      onEvent: (name, value) => {
        if (name === 'ladybug') speak(t('games.tapTheFly.ladybugOops'));
        else if (name === 'hurry') speak(t('games.tapTheFly.hurry'));
        else if (name === 'combo') speak(t('games.tapTheFly.comboSpeech', { n: value }));
        else if (name === 'clock') setBonus((b) => b + 1);
      },
      onEnd: (result) => {
        // Un momento para ver la última mancha antes del resumen.
        endTimer = setTimeout(() => onEndRef.current(result), 900);
      },
    });
    engine.start();
    track?.setTempo(1);
    const tempoTimer = setInterval(() => track?.setTempo(tempoFor(engine.getElapsed())), 1000);
    return () => {
      clearInterval(tempoTimer);
      track?.setTempo(1);
      clearTimeout(endTimer);
      engine.destroy();
      sfx.close();
    };
    // muted se aplica aparte, para no reiniciar la partida al silenciar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, speak, t, track]);

  const low = hud.time <= 5;

  return (
    <div className="ttf">
      <div className="ttf-hud">
        <span className={`ttf-stat ttf-time${low ? ' ttf-low' : ''}`} aria-label={t('games.tapTheFly.timeLeft', { count: hud.time })}>
          <span aria-hidden="true">⏱</span> {hud.time}
          {bonus > 0 && <span key={bonus} className="ttf-bonus" aria-hidden="true">+{settings.bonusSeconds}</span>}
        </span>
        <span className="ttf-stat ttf-score" aria-label={t('games.tapTheFly.points', { count: hud.score })}>
          <span aria-hidden="true">⭐</span> {hud.score}
        </span>
        <span className={`ttf-combo${hud.mult > 1 ? ' on' : ''}`} aria-live="polite">
          {hud.mult > 1 ? t('games.tapTheFly.combo', { n: hud.mult }) : ''}
        </span>
        <MusicControl variant="game" />
        <button
          type="button"
          className="ttf-mute"
          onClick={onMute}
          aria-pressed={muted}
          aria-label={t(muted ? 'games.tapTheFly.soundOn' : 'games.tapTheFly.soundOff')}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>
      <canvas ref={canvasRef} className="ttf-field" role="img" aria-label={t('games.tapTheFly.fieldLabel')} />
    </div>
  );
};

const TapTheFly = ({ settings }) => {
  const { t, i18n } = useTranslation();
  const speak = useSpeech();
  const { consent } = useConsent() || { consent: { preferences: false } };
  const canPersist = Boolean(consent?.preferences);
  const [prefs, setPrefs] = useState(() => loadPrefs(canPersist));
  const [phase, setPhase] = useState('intro'); // intro | play | end
  const [run, setRun] = useState(0);
  const [result, setResult] = useState(null);

  // Música del juego mientras está abierto; al cerrarlo vuelve la de la web.
  const [track] = useState(createChaseTrack);
  useEffect(() => {
    backgroundMusic.setGameTrack(track);
    return () => backgroundMusic.setGameTrack(null);
  }, [track]);
  useEffect(() => { backgroundMusic.setGameTrackMuted(prefs.muted); }, [prefs.muted, track]);

  // Rankings: best score (only counts with a signed-in player).
  useRankedScore('tapTheFly', prefs.best);

  // El consentimiento llega de forma asíncrona: recarga al cambiar.
  useEffect(() => { setPrefs(loadPrefs(canPersist)); }, [canPersist]);

  const updatePrefs = useCallback((patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next, canPersist);
      return next;
    });
  }, [canPersist]);

  const start = () => {
    setResult(null);
    setRun((r) => r + 1);
    setPhase('play');
    speak(t('games.tapTheFly.startSpeech'));
  };

  const finish = useCallback((res) => {
    const record = res.score > 0 && res.score > prefs.best;
    if (record) updatePrefs({ best: res.score });
    setResult({ ...res, record, stars: starsFor(res.score, settings.seconds) });
    setPhase('end');
  }, [prefs.best, settings.seconds, updatePrefs]);

  // Se anuncia en un efecto: al desmontarse, la partida corta la voz que estuviera sonando.
  useEffect(() => {
    if (!result) return;
    // La puntuación va en trozos (frase + número en palabras) para no grabar un audio por cada número.
    const line = voiceLine({ t, lang: i18n.language?.slice(0, 2) }, 'games.tapTheFly.timeUpSpeech', { count: result.score }, { numbers: ['count'] });
    const record = t('games.tapTheFly.newRecord');
    speak(result.record ? { text: `${line.text} ${record}`, parts: [...line.parts, record] } : line, { full: true });
  }, [result, speak, t, i18n.language]);

  if (phase === 'play') {
    return (
      <Play
        key={run}
        settings={settings}
        muted={prefs.muted}
        onMute={() => updatePrefs({ muted: !prefs.muted })}
        onEnd={finish}
        track={track}
      />
    );
  }

  if (phase === 'end' && result) {
    const splatted = LEGEND.filter((k) => k !== 'ladybug' && result.counts[k] > 0);
    return (
      <>
      <div className="ttf-corner"><MusicControl variant="game" /></div>
      <div className="ttf ttf-end" role="status">
        <div className="ttf-stars" aria-label={t('games.tapTheFly.stars', { count: result.stars })}>
          {[1, 2, 3].map((n) => <span key={n} className={n <= result.stars ? 'on' : ''}>⭐</span>)}
        </div>
        <div className="ttf-trophy" aria-hidden="true">{result.record ? '🏆' : result.stars === 3 ? '🥇' : result.stars === 2 ? '🥈' : '🥉'}</div>
        <p className="ttf-end-title">{t('games.tapTheFly.timeUp')}</p>
        <p className="ttf-end-score">{t('games.tapTheFly.points', { count: result.score })}</p>
        {result.record && <p className="ttf-record">{t('games.tapTheFly.newRecord')}</p>}
        {!result.record && prefs.best > 0 && <p className="ttf-best">{t('games.tapTheFly.best', { score: prefs.best })}</p>}

        {splatted.length > 0 && (
          <ul className="ttf-tally" aria-label={t('games.tapTheFly.splatted')}>
            {splatted.map((k) => (
              <li key={k}>
                <BugIcon kind={k} size={40} />
                <span>× {result.counts[k]}</span>
                <span className="ttf-sr">{t(`games.tapTheFly.kinds.${k}`)}</span>
              </li>
            ))}
          </ul>
        )}
        {result.counts.ladybug > 0 && (
          <p className="ttf-lady-note">
            <BugIcon kind="ladybug" size={32} /> {t('games.tapTheFly.ladybugsBumped', { count: result.counts.ladybug })}
          </p>
        )}

        <button type="button" className="ttf-btn" onClick={start}>
          🔄 {t('games.tapTheFly.again')}
        </button>
      </div>
      </>
    );
  }

  return (
    <>
    <div className="ttf-corner"><MusicControl variant="game" /></div>
    <div className="ttf ttf-intro">
      <p className="ttf-lead">{t('games.tapTheFly.intro')}</p>
      <ul className="ttf-legend">
        {LEGEND.map((k) => (
          <li key={k} className={k === 'ladybug' ? 'ttf-legend-lady' : ''}>
            <BugIcon kind={k} />
            <span className="ttf-legend-name">{t(`games.tapTheFly.kinds.${k}`)}</span>
            <span className="ttf-legend-value">
              {k === 'ladybug'
                ? t('games.tapTheFly.dontTap', { n: settings.ladybugPenalty })
                : k === 'clock'
                  ? t('games.tapTheFly.extraSeconds', { n: settings.bonusSeconds })
                  : k === 'fat'
                    ? t('games.tapTheFly.twoTaps', { n: FLY_TYPES[k].points })
                    : t('games.tapTheFly.pointsShort', { n: FLY_TYPES[k].points })}
            </span>
          </li>
        ))}
      </ul>
      <p className="ttf-tip">{t('games.tapTheFly.comboTip')}</p>
      {prefs.best > 0 && <p className="ttf-best">{t('games.tapTheFly.best', { score: prefs.best })}</p>}
      <button type="button" className="ttf-btn ttf-start" onClick={start}>
        ▶ {t('games.tapTheFly.start')}
      </button>
    </div>
    </>
  );
};

const TapTheFlyWithSettings = () => (
  <GameSettingsGate gameId="tapTheFly">{(settings) => <TapTheFly settings={settings} />}</GameSettingsGate>
);

export default TapTheFlyWithSettings;
