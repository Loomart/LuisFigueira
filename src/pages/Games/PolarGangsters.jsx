import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import MusicControl from '../../components/MusicControl';
import { STORAGE_KEYS } from '../../config/constants';
import { useConsent } from '../../context/useConsent';
import { backgroundMusic } from '../../lib/backgroundMusic';
import { createSfx } from '../../games/polarGangsters/sfx';
import { createIceTrack } from '../../games/polarGangstersQuick/music';
import {
  BEAR_Y, LANES, createRun, progressOf, setLane, starsFor, step,
} from '../../games/polarGangstersQuick/engine';
import './PolarGangsters.css';

// "Polar Gangsters" (juego rápido): el pingüino se mueve entre 3 carriles para atrapar monedas mientras un oso
// le lanza sierras desde arriba. Reglas y dificultad en src/games/polarGangstersQuick/engine.js (ver su GAME.md).
// Música propia mientras el juego está abierto (backgroundMusic.setGameTrack) y efectos de la Aventura (sfx.js).
// El mejor tiempo por meta y el silencio se guardan solo con consentimiento de preferencias.

// Sprites recortados de la hoja "Polar Gangsters".
const sprites = import.meta.glob('../../assets/images/polarGangsters/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const img = (name) => sprites[`../../assets/images/polarGangsters/${name}.webp`];

const HEROES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
const VILLAINS = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
const LEGEND = [
  { key: 'coin', sprite: 'coin1' },
  { key: 'shield', sprite: 'orbR' },
  { key: 'heart', sprite: 'orbG' },
  { key: 'magnet', sprite: 'orbB' },
  { key: 'saw', sprite: 'saw1', bad: true },
];
const FLAKES = Array.from({ length: 9 }, (_, i) => ({
  x: (i * 37 + 11) % 100, y: (i * 53) % 100, r: 3 + (i % 3) * 2, v: 0.25 + (i % 4) * 0.08,
}));
const SOUND_OF = {
  coin: 'coin', orb: 'orb', life: 'life', shield: 'orb', magnet: 'orb', block: 'shield', hurt: 'hurt', throw: 'tick',
};

const laneX = (x) => `${(x + 0.5) * (100 / LANES)}%`;

let memoryPrefs = { best: {}, muted: false };

const loadPrefs = (canPersist) => {
  if (!canPersist) return memoryPrefs;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.POLAR_GANGSTERS_PREFS)) || {};
    return {
      best: saved.best && typeof saved.best === 'object' ? { ...memoryPrefs.best, ...saved.best } : memoryPrefs.best,
      muted: typeof saved.muted === 'boolean' ? saved.muted : memoryPrefs.muted,
    };
  } catch {
    return memoryPrefs;
  }
};

const savePrefs = (prefs, canPersist) => {
  memoryPrefs = prefs;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.POLAR_GANGSTERS_PREFS, JSON.stringify(prefs)); } catch { /* sin almacenamiento */ }
};

const Play = ({ hero, settings, muted, onMute, onEnd, track }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const runRef = useRef(null);
  const sfxRef = useRef(null);
  const fieldRef = useRef(null);
  const draggingRef = useRef(false);
  const [, setFrame] = useState(0);
  const [villain] = useState(() => VILLAINS[Math.floor(Math.random() * VILLAINS.length)]);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  if (!runRef.current) {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    runRef.current = createRun(settings, { reduced });
  }
  const s = runRef.current;

  useEffect(() => { sfxRef.current?.setMuted(muted); }, [muted]);

  const move = useCallback((dir) => setLane(runRef.current, runRef.current.lane + dir), []);
  const goTo = useCallback((lane) => setLane(runRef.current, lane), []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { move(-1); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { move(1); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  useEffect(() => {
    const sfx = createSfx();
    sfx.setMuted(muted);
    sfxRef.current = sfx;
    speak(t('games.polarGangsters.startSpeech'));
    track?.setTempo(1);
    let raf;
    let last = performance.now();
    let endTimer;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const run = runRef.current;
      const events = step(run, dt);
      events.forEach((e) => {
        if (SOUND_OF[e]) sfx.play(SOUND_OF[e]);
        if (e === 'go') sfx.play('select');
      });
      if (events.length) track?.setTempo(1 + 0.15 * progressOf(run));
      setFrame((f) => f + 1);
      if (run.status === 'win' || run.status === 'lose') {
        sfx.play(run.status);
        endTimer = setTimeout(() => onEndRef.current(run, villain), 700);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(endTimer);
      track?.setTempo(1);
      sfx.destroy();
    };
    // muted se aplica aparte, para no reiniciar la partida al silenciar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speak, t, track, villain]);

  // Tocar o arrastrar el dedo por el campo lleva al pingüino a ese carril.
  const laneAt = (e) => {
    const rect = fieldRef.current.getBoundingClientRect();
    return Math.floor(((e.clientX - rect.left) / rect.width) * LANES);
  };
  const onPointerDown = (e) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    goTo(laneAt(e));
  };
  const onPointerMove = (e) => { if (draggingRef.current) goTo(laneAt(e)); };
  const onPointerUp = () => { draggingRef.current = false; };

  const blinking = s.t < s.invulnUntil && Math.floor(s.t * 10) % 2 === 0;
  const magnet = s.magnetUntil > s.t;
  const progress = progressOf(s);
  const throwing = s.bear.throwUntil > s.t;

  return (
    <div className="pg pg-play">
      <div className="pg-hud">
        <span className="pg-stat" aria-label={t('games.polarGangsters.progress', { coins: s.coins, goal: s.goal })}>
          <img src={img('hudCoin')} alt="" />
          <span className="pg-num">{s.coins}/{s.goal}</span>
        </span>
        <span className="pg-powers" aria-live="polite">
          {s.shield && <img src={img('hudShield')} alt={t('games.polarGangsters.legend.shield.name')} className="pg-power" />}
          {magnet && <span className="pg-power pg-power-magnet" role="img" aria-label={t('games.polarGangsters.legend.magnet.name')}>🧲</span>}
        </span>
        <span className="pg-lives" role="img" aria-label={t('games.polarGangsters.lives', { count: Math.max(0, s.lives) })}>
          {Array.from({ length: s.maxLives }, (_, i) => (
            <img key={i} src={img('hudHeart')} alt="" className={i < s.lives ? 'on' : ''} />
          ))}
        </span>
        <MusicControl variant="game" />
        <button
          type="button"
          className="pg-mute"
          onClick={onMute}
          aria-pressed={muted}
          aria-label={t(muted ? 'games.polarGangsters.soundOn' : 'games.polarGangsters.soundOff')}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>
      <div className="pg-progress" aria-hidden="true">
        <span style={{ width: `${progress * 100}%` }} />
      </div>

      <div
        ref={fieldRef}
        className="pg-field"
        role="application"
        aria-label={t('games.polarGangsters.fieldLabel')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="pg-ice" style={{ transform: `translateY(${(s.scroll % 10) / 2}%)` }} aria-hidden="true" />
        {FLAKES.map((f, i) => (
          <span
            key={i}
            className="pg-flake"
            aria-hidden="true"
            style={{ left: `${f.x}%`, top: `${((f.y + s.scroll * f.v) % 110) - 5}%`, width: f.r * 2, height: f.r * 2 }}
          />
        ))}
        {Array.from({ length: LANES }, (_, i) => (
          <button
            key={i}
            type="button"
            className="pg-lane"
            tabIndex={-1}
            onClick={(e) => { if (e.detail === 0) goTo(i); }}
            aria-label={t('games.polarGangsters.lane', { n: i + 1 })}
          />
        ))}

        <img
          src={img(villain)}
          alt=""
          className={`pg-bear${throwing ? ' pg-throw' : ''}`}
          style={{ left: laneX(s.bear.x), top: `${BEAR_Y}%` }}
        />

        {s.items.map((it) => (
          <img
            key={it.id}
            src={img(it.type === 'coin' ? `coin${(Math.floor(s.t * 10 + it.spin) % 5) + 1}` : it.type)}
            alt=""
            className={`pg-item pg-${it.type.startsWith('saw') ? 'saw' : it.type}`}
            style={{ left: laneX(it.x), top: `${it.y}%` }}
          />
        ))}

        <div
          className={`pg-hero-wrap${blinking ? ' pg-blink' : ''}`}
          style={{ left: laneX(s.heroX), transform: `translate(-50%, -50%) rotate(${s.lean * 12}deg)` }}
        >
          {magnet && <span className="pg-magnet-ring" aria-hidden="true" />}
          <img src={img(hero)} alt="" className="pg-hero" />
          {s.shield && <span className="pg-bubble" aria-hidden="true" />}
        </div>

        {s.popups.map((p) => (
          <span key={p.id} className={`pg-pop pg-pop-${p.kind}`} style={{ left: laneX(p.x), top: `${p.y}%` }} aria-hidden="true">
            {p.text}
          </span>
        ))}

        {s.status === 'ready' && (
          <div className="pg-ready" aria-live="assertive">
            {s.t < 0.8
              ? <span key="ready">{t('games.polarGangsters.ready')}</span>
              : <span key="go">{t('games.polarGangsters.go')}</span>}
          </div>
        )}
      </div>

      <div className="pg-controls">
        <button type="button" className="pg-arrow" onPointerDown={(e) => { e.preventDefault(); move(-1); }} onClick={(e) => { if (e.detail === 0) move(-1); }} aria-label={t('games.polarGangsters.left')}>◀</button>
        <button type="button" className="pg-arrow" onPointerDown={(e) => { e.preventDefault(); move(1); }} onClick={(e) => { if (e.detail === 0) move(1); }} aria-label={t('games.polarGangsters.right')}>▶</button>
      </div>
    </div>
  );
};

const PolarGangsters = ({ settings }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const { consent } = useConsent() || { consent: { preferences: false } };
  const canPersist = Boolean(consent?.preferences);
  const [prefs, setPrefs] = useState(() => loadPrefs(canPersist));
  const [hero, setHero] = useState(null);
  const [phase, setPhase] = useState('pick'); // pick | play | end
  const [run, setRun] = useState(0);
  const [result, setResult] = useState(null);

  // Música del juego mientras está abierto; al cerrarlo vuelve la de la web.
  const [track] = useState(createIceTrack);
  useEffect(() => {
    backgroundMusic.setGameTrack(track);
    return () => backgroundMusic.setGameTrack(null);
  }, [track]);
  useEffect(() => { backgroundMusic.setGameTrackMuted(prefs.muted); }, [prefs.muted, track]);

  // El consentimiento llega de forma asíncrona: recarga al cambiar.
  useEffect(() => { setPrefs(loadPrefs(canPersist)); }, [canPersist]);

  const updatePrefs = useCallback((patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next, canPersist);
      return next;
    });
  }, [canPersist]);

  const start = (h = hero) => {
    setHero(h);
    setResult(null);
    setRun((r) => r + 1);
    setPhase('play');
  };

  const bestFor = prefs.best?.[settings.goal] ?? 0;

  const finish = useCallback((r, villain) => {
    const won = r.status === 'win';
    const seconds = Math.max(1, Math.round(r.elapsed));
    const record = won && (!bestFor || seconds < bestFor);
    if (record) updatePrefs({ best: { ...prefs.best, [settings.goal]: seconds } });
    setResult({ won, seconds, coins: r.coins, stars: won ? starsFor(r) : 0, record, villain });
    setPhase('end');
  }, [bestFor, prefs.best, settings.goal, updatePrefs]);

  // Se anuncia en un efecto: al desmontarse, la partida corta la voz que estuviera sonando.
  useEffect(() => {
    if (!result) return;
    const line = t(result.won ? 'games.polarGangsters.win' : 'games.polarGangsters.lose');
    const record = t('games.polarGangsters.newRecord');
    speak(result.record ? { text: `${line} ${record}`, parts: [line, record] } : line, { full: true });
  }, [result, speak, t]);

  if (phase === 'play') {
    return (
      <Play
        key={run}
        hero={hero}
        settings={settings}
        muted={prefs.muted}
        onMute={() => updatePrefs({ muted: !prefs.muted })}
        onEnd={finish}
        track={track}
      />
    );
  }

  if (phase === 'end' && result) {
    return (
      <>
        <div className="pg-corner"><MusicControl variant="game" /></div>
        <div className="pg pg-end" role="status">
          {result.won ? (
            <div className="pg-stars" role="img" aria-label={t('games.polarGangsters.stars', { count: result.stars })}>
              {[1, 2, 3].map((n) => <span key={n} className={n <= result.stars ? 'on' : ''}>⭐</span>)}
            </div>
          ) : null}
          <img src={img(result.won ? hero : result.villain)} alt="" className={`pg-end-img${result.won ? ' pg-bounce' : ''}`} />
          <p className="pg-end-text">{t(result.won ? 'games.polarGangsters.win' : 'games.polarGangsters.lose')}</p>
          {result.won ? (
            <p className="pg-end-detail">⏱ {t('games.polarGangsters.time', { count: result.seconds })}</p>
          ) : (
            <p className="pg-end-detail">{t('games.polarGangsters.caught', { count: result.coins, goal: settings.goal })}</p>
          )}
          {result.record && <p className="pg-record">🏆 {t('games.polarGangsters.newRecord')}</p>}
          {!result.record && bestFor > 0 && <p className="pg-best">{t('games.polarGangsters.best', { count: bestFor })}</p>}
          <div className="pg-end-actions">
            <button type="button" className="pg-btn" onClick={() => start()}>🔄 {t('games.polarGangsters.again')}</button>
            <button type="button" className="pg-btn pg-btn-alt" onClick={() => setPhase('pick')}>🐧 {t('games.polarGangsters.changeHero')}</button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="pg-corner"><MusicControl variant="game" /></div>
      <div className="pg pg-intro">
        <p className="pg-pick">{t('games.polarGangsters.pick')}</p>
        <ul className="pg-heroes">
          {HEROES.map((h) => (
            <li key={h}>
              <button
                type="button"
                className={`pg-hero-btn${h === hero ? ' is-last' : ''}`}
                onClick={() => start(h)}
              >
                <img src={img(h)} alt="" />
                <span>{t(`games.polarGangsters.heroes.${h}`)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="pg-hint">{t('games.polarGangsters.hint', { goal: settings.goal })}</p>
        <ul className="pg-legend">
          {LEGEND.map(({ key, sprite, bad }) => (
            <li key={key} className={bad ? 'pg-legend-bad' : ''}>
              <img src={img(sprite)} alt="" />
              <span className="pg-legend-name">{t(`games.polarGangsters.legend.${key}.name`)}</span>
              <span className="pg-legend-value">{t(`games.polarGangsters.legend.${key}.value`)}</span>
            </li>
          ))}
        </ul>
        {bestFor > 0 && <p className="pg-best">{t('games.polarGangsters.best', { count: bestFor })}</p>}
      </div>
    </>
  );
};

const PolarGangstersWithSettings = () => (
  <GameSettingsGate gameId="polarGangsters">{(settings) => <PolarGangsters settings={settings} />}</GameSettingsGate>
);

export default PolarGangstersWithSettings;
