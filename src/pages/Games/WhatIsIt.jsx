import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useGameSettings } from '../../hooks/useGameSettings';
import { CATEGORIES } from '../../data/whatIsIt';
import './WhatIsIt.css';
import { useResumeState } from '../../lib/gameResume';

// Sin interacción del niño: se muestra una imagen, hay una cuenta atrás y al
// acabar se revela (texto + voz) la respuesta para que un adulto la verifique.
// El tiempo y el número de elementos los fija el panel admin (game_settings).

const SHAPES = {
  circle: <circle cx="50" cy="50" r="42" />,
  square: <rect x="14" y="14" width="72" height="72" />,
  triangle: <polygon points="50,10 93,88 7,88" />,
  rectangle: <rect x="6" y="26" width="88" height="48" />,
  star: <polygon points="50,5 61,38 96,38 68,59 79,92 50,72 21,92 32,59 4,38 39,38" />,
  heart: <path d="M50 90 C8 58 4 30 24 17 C37 9 48 17 50 26 C52 17 63 9 76 17 C96 30 92 58 50 90Z" />,
  diamond: <polygon points="50,4 92,50 50,96 8,50" />,
  oval: <ellipse cx="50" cy="50" rx="44" ry="28" />,
  hexagon: <polygon points="50,5 90,27 90,73 50,95 10,73 10,27" />,
  pentagon: <polygon points="50,6 95,38 78,92 22,92 5,38" />,
};

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const buildDeck = (categoryId, count) => {
  const pool = categoryId === 'mix'
    ? CATEGORIES.flatMap((c) => c.items.map((it) => ({ ...it, cat: c.id })))
    : CATEGORIES.find((c) => c.id === categoryId).items.map((it) => ({ ...it, cat: categoryId }));
  return shuffle(pool).slice(0, count);
};

const Visual = ({ item }) => {
  if (item.kind === 'emoji') return <span className="wii-emoji" aria-hidden="true">{item.value}</span>;
  if (item.kind === 'color') {
    return <span className="wii-color" style={{ background: item.value }} aria-hidden="true" />;
  }
  return (
    <svg className="wii-shape" viewBox="0 0 100 100" aria-hidden="true">
      <g fill="#3498db" stroke="#1f6fa5" strokeWidth="3" strokeLinejoin="round">{SHAPES[item.value]}</g>
    </svg>
  );
};

const WhatIsIt = () => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const { settings, loading } = useGameSettings('whatIsIt');

  const [category, setCategory] = useResumeState('whatIsIt', 'category', null); // null = menú
  const [deck, setDeck] = useResumeState('whatIsIt', 'deck', []);
  const [index, setIndex] = useResumeState('whatIsIt', 'index', 0);
  const [revealed, setRevealed] = useResumeState('whatIsIt', 'revealed', false);
  const [left, setLeft] = useResumeState('whatIsIt', 'left', 0);
  const [done, setDone] = useResumeState('whatIsIt', 'done', false);
  const timer = useRef(null);

  const item = deck[index];
  const name = item ? t(`games.whatIsIt.items.${item.cat}.${item.id}`) : '';

  const start = (cat) => {
    setCategory(cat);
    setDeck(buildDeck(cat, settings.rounds));
    setIndex(0);
    setRevealed(false);
    setDone(false);
  };

  const backToMenu = () => {
    clearInterval(timer.current);
    setCategory(null);
  };

  // Cuenta atrás de cada elemento; al llegar a 0 se revela la respuesta.
  useEffect(() => {
    if (!item || revealed) return undefined;
    speak(t(`games.whatIsIt.questions.${item.cat}`));
    setLeft(settings.seconds);
    timer.current = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          clearInterval(timer.current);
          setRevealed(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer.current);
  }, [item, revealed, settings.seconds, speak, t, setLeft, setRevealed]);

  // Al revelar, se dice el nombre en voz alta.
  useEffect(() => {
    if (revealed && name) speak(name);
  }, [revealed, name, speak]);

  const next = useCallback(() => {
    if (index + 1 >= deck.length) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setRevealed(false);
  }, [index, deck.length, setDone, setIndex, setRevealed]);

  if (!category) {
    return (
      <div className="wii">
        <p className="wii-hint">{t('games.whatIsIt.pick')}</p>
        <div className="wii-menu">
          {[...CATEGORIES, { id: 'mix', icon: '🎲' }].map((c) => (
            <button key={c.id} type="button" className="wii-cat" onClick={() => start(c.id)} disabled={loading}>
              <span className="wii-cat-icon" aria-hidden="true">{c.icon}</span>
              <span>{t(`games.whatIsIt.categories.${c.id}`)}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="wii">
        <div className="wii-trophy" role="img" aria-label={t('games.whatIsIt.finished')}>🏆</div>
        <p className="wii-hint">{t('games.whatIsIt.finished')}</p>
        <div className="wii-actions">
          <button type="button" className="wii-btn" onClick={() => start(category)} aria-label={t('games.whatIsIt.playAgain')}>🔄</button>
          <button type="button" className="wii-btn" onClick={backToMenu} aria-label={t('games.whatIsIt.menu')}>🏠</button>
        </div>
      </div>
    );
  }

  return (
    <div className="wii">
      <div className="wii-top">
        <button type="button" className="wii-btn wii-small" onClick={backToMenu} aria-label={t('games.whatIsIt.menu')}>🏠</button>
        <span className="wii-progress" aria-live="polite">
          {t('games.whatIsIt.progress', { n: index + 1, total: deck.length })}
        </span>
        <button
          type="button"
          className="wii-btn wii-small"
          onClick={() => speak(revealed ? name : t(`games.whatIsIt.questions.${item.cat}`))}
          aria-label={t('games.whatIsIt.listen')}
        >
          🔊
        </button>
      </div>

      <div className="wii-card">
        <Visual item={item} />
      </div>

      {revealed ? (
        <p className="wii-answer" aria-live="polite">{name}</p>
      ) : (
        <>
          <p className="wii-question">{t(`games.whatIsIt.questions.${item.cat}`)}</p>
          <div className="wii-timer" aria-live="off">
            <div
              key={`${index}-${settings.seconds}`}
              className="wii-bar"
              style={{ animationDuration: `${settings.seconds}s` }}
            />
          </div>
          <p className="wii-count" aria-label={t('games.whatIsIt.secondsLeft', { count: left })}>{left}</p>
        </>
      )}

      <div className="wii-actions">
        {!revealed && (
          <button type="button" className="wii-btn" onClick={() => setRevealed(true)} aria-label={t('games.whatIsIt.skip')}>⏩</button>
        )}
        {revealed && (
          <button type="button" className="wii-btn wii-next" onClick={next} aria-label={t('games.whatIsIt.next')}>➡️</button>
        )}
      </div>
    </div>
  );
};

export default WhatIsIt;
