import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './PolarGangsters.css';

// Sprites recortados de la hoja "Polar Gangsters".
const sprites = import.meta.glob('../../assets/images/polarGangsters/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const img = (name) => sprites[`../../assets/images/polarGangsters/${name}.webp`];

const HEROES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
const VILLAINS = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
const LANES = 3;
const HIT_FROM = 76; // % de altura donde empieza la zona del pingüino
const HIT_TO = 96;

const pickType = () => {
  const r = Math.random();
  if (r < 0.62) return 'coin';
  if (r < 0.78) return 'orbR';
  return Math.random() < 0.5 ? 'saw1' : 'saw2';
};

const Play = ({ hero, settings, onExit }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [lane, setLane] = useState(1);
  const [items, setItems] = useState([]);
  const [coins, setCoins] = useState(0);
  const [lives, setLives] = useState(settings.lives);
  const [flash, setFlash] = useState(null); // 'good' | 'bad'
  const [villain] = useState(() => VILLAINS[Math.floor(Math.random() * VILLAINS.length)]);

  const laneRef = useRef(1);
  const stateRef = useRef({ items: [], coins: 0, lives: settings.lives, spawn: 0.4, id: 0, over: false });
  const status = lives <= 0 ? 'lose' : coins >= settings.goal ? 'win' : 'play';

  const move = useCallback((dir) => {
    const next = Math.min(LANES - 1, Math.max(0, laneRef.current + dir));
    laneRef.current = next;
    setLane(next);
  }, []);
  const goTo = (n) => { laneRef.current = n; setLane(n); };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') move(-1);
      else if (e.key === 'ArrowRight') move(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  useEffect(() => {
    if (status === 'win') speak(t('games.polarGangsters.win'));
    else if (status === 'lose') speak(t('games.polarGangsters.lose'));
  }, [status, speak, t]);

  useEffect(() => {
    if (status !== 'play') return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const speed = settings.speed * (reduced ? 0.7 : 1); // % de altura por segundo
    let raf;
    let last = performance.now();
    let flashTimer;
    const s = stateRef.current;

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      s.spawn -= dt;
      if (s.spawn <= 0) {
        s.items.push({ id: s.id++, type: pickType(), lane: Math.floor(Math.random() * LANES), y: -12 });
        s.spawn = 1.1 - Math.min(0.4, s.coins * 0.01);
      }
      let gained = 0;
      let lost = 0;
      s.items = s.items.filter((it) => {
        it.y += speed * dt;
        if (it.lane === laneRef.current && it.y > HIT_FROM && it.y < HIT_TO) {
          if (it.type.startsWith('saw')) lost += 1;
          else gained += it.type === 'coin' ? 1 : 3;
          return false;
        }
        return it.y < 110;
      });
      setItems(s.items.slice());
      if (gained) { s.coins += gained; setCoins(s.coins); setFlash('good'); }
      if (lost) { s.lives -= lost; setLives(s.lives); setFlash('bad'); }
      if (gained || lost) {
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => setFlash(null), 250);
      }
      if (s.coins < settings.goal && s.lives > 0) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(flashTimer); };
  }, [status, settings.speed, settings.goal]);

  return (
    <div className="pg">
      <div className="pg-hud" aria-live="polite">
        <span className="pg-stat"><img src={img('coin')} alt="" />{coins}/{settings.goal}</span>
        <span className="pg-lives" aria-label={t('games.polarGangsters.lives', { count: Math.max(0, lives) })}>
          {Array.from({ length: settings.lives }, (_, i) => (
            <span key={i} className={i < lives ? 'on' : ''}>❤️</span>
          ))}
        </span>
      </div>

      <div className={`pg-field ${flash ? `pg-${flash}` : ''}`}>
        {Array.from({ length: LANES }, (_, i) => (
          <button
            key={i}
            type="button"
            className="pg-lane"
            onClick={() => goTo(i)}
            aria-label={t('games.polarGangsters.lane', { n: i + 1 })}
          />
        ))}
        {items.map((it) => (
          <img
            key={it.id}
            src={img(it.type)}
            alt=""
            className={`pg-item ${it.type.startsWith('saw') ? 'pg-saw' : ''}`}
            style={{ left: `${(it.lane + 0.5) * (100 / LANES)}%`, top: `${it.y}%` }}
          />
        ))}
        <img
          src={img(hero)}
          alt=""
          className="pg-hero"
          style={{ left: `${(lane + 0.5) * (100 / LANES)}%` }}
        />

        {status !== 'play' && (
          <div className="pg-overlay" role="status">
            {status === 'win'
              ? <img src={img(hero)} alt="" className="pg-end-img pg-bounce" />
              : <img src={img(villain)} alt="" className="pg-end-img" />}
            <p className="pg-end-text">{t(`games.polarGangsters.${status}`)}</p>
            <div className="pg-end-actions">
              <button type="button" className="pg-btn" onClick={onExit}>{t('games.polarGangsters.again')}</button>
            </div>
          </div>
        )}
      </div>

      <div className="pg-controls">
        <button type="button" className="pg-btn pg-arrow" onClick={() => move(-1)} aria-label={t('games.polarGangsters.left')}>⬅️</button>
        <button type="button" className="pg-btn pg-arrow" onClick={() => move(1)} aria-label={t('games.polarGangsters.right')}>➡️</button>
      </div>
    </div>
  );
};

const PolarGangsters = ({ settings }) => {
  const { t } = useTranslation();
  const [hero, setHero] = useState(null);
  const [run, setRun] = useState(0);

  if (!hero) {
    return (
      <div className="pg">
        <p className="pg-pick">{t('games.polarGangsters.pick')}</p>
        <p className="pg-hint">{t('games.polarGangsters.hint')}</p>
        <ul className="pg-heroes">
          {HEROES.map((h) => (
            <li key={h}>
              <button
                type="button"
                className="pg-hero-btn"
                onClick={() => { setHero(h); setRun((r) => r + 1); }}
                aria-label={t(`games.polarGangsters.heroes.${h}`)}
              >
                <img src={img(h)} alt="" />
                <span>{t(`games.polarGangsters.heroes.${h}`)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return <Play key={run} hero={hero} settings={settings} onExit={() => setHero(null)} />;
};

const PolarGangstersWithSettings = () => (
  <GameSettingsGate gameId="polarGangsters">{(settings) => <PolarGangsters settings={settings} />}</GameSettingsGate>
);

export default PolarGangstersWithSettings;
