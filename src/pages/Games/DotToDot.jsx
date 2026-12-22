import { createElement, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { Bubble, Confetti, PlayTop } from '../../components/LearnKit';
import { STORAGE_KEYS } from '../../config/constants';
import { numberWord } from '../../lib/voice/text';
import { useResumeState } from '../../lib/gameResume';
import { kidSfx } from '../../games/shared/kidSfx';
import { useLevelProgress } from '../../games/shared/levelProgress';
import { DRAWINGS, DRAWING_IDS, dotAt, labelOf, labelPlace } from '../../games/dotToDot/drawings';
import './DotToDot.css';

// «Une los puntos»: tocar (o arrastrar por) los puntos en orden dibuja la línea; al cerrarla, el dibujo cobra
// color y se guarda en el álbum. Ver src/games/dotToDot/GAME.md.

const pathOf = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');

const Picture = ({ drawing }) => (
  <g className="dd-picture">
    <path d={`${pathOf(drawing.points)} Z`} fill={drawing.fill} />
    {drawing.details.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
    <path d={`${pathOf(drawing.points)} Z`} fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
  </g>
);

const Play = ({ drawing, title, settings, onSolved, onBack, onNext }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);
  const speak = useSpeech();
  const svg = useRef(null);
  const total = drawing.points.length;
  const [joined, setJoined] = useResumeState('dotToDot', 'joined', 0, drawing.id); // puntos unidos
  const count = useRef(joined); // al arrastrar llegan varios toques antes de que React repinte
  const [finger, setFinger] = useState(null);
  const [wrong, setWrong] = useState(null);
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const dragging = useRef(false);
  const timer = useRef(null);

  const letters = t('games.alphabet.letters', { returnObjects: true });
  const isLetters = drawing.kind === 'letters';
  const shown = (i) => (isLetters ? letters[i].letter : String(labelOf(drawing, i)));
  const said = (i) => (isLetters ? letters[i].name : numberWord(labelOf(drawing, i), lang));
  const prompt = t(`games.dotToDot.prompts.${drawing.kind}`);
  const reveal = t('games.dotToDot.reveal', { thing: t(`games.dotToDot.things.${drawing.id}`) });

  useEffect(() => { speak(prompt); }, [prompt, speak]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const at = (e) => {
    const r = svg.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 108 - 4, ((e.clientY - r.top) / r.height) * 108 - 4];
  };

  const join = () => {
    const n = count.current + 1;
    count.current = n;
    setMisses(0);
    kidSfx.step(n - 1);
    if (n < total) {
      setJoined(n);
      speak(said(n - 1));
      return;
    }
    // Terminado: se guarda en el álbum y queda listo para volver a empezar.
    setJoined(0);
    setDone(true);
    setFinger(null);
    dragging.current = false;
    kidSfx.win();
    onSolved(drawing.id);
    speak(reveal, { full: true });
  };

  const onDown = (e) => {
    if (done) return;
    const [x, y] = at(e);
    const i = dotAt(drawing, x, y, count.current);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragging.current = true;
    if (i === count.current) { join(); return; }
    if (i < 0 || i < count.current) return; // en el papel, o desde un punto ya unido: puede seguir arrastrando
    dragging.current = false;
    kidSfx.oops();
    speak(t('games.lettersNumbers.tryAgain'));
    setMisses((m) => m + 1);
    setWrong(i);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setWrong(null), 450);
  };
  const onMove = (e) => {
    if (!dragging.current || done) return;
    const [x, y] = at(e);
    setFinger([x, y]);
    // Al arrastrar solo cuenta pasar por el siguiente; pasar por encima de otros no es un fallo.
    if (count.current < total && Math.hypot(drawing.points[count.current][0] - x, drawing.points[count.current][1] - y) < 5.5) join();
  };
  const onUp = () => { dragging.current = false; setFinger(null); };

  const again = () => { count.current = 0; setJoined(0); setDone(false); speak(prompt); };

  const showHint = joined === 0 || (settings.hints && misses >= 2);
  const line = drawing.points.slice(0, joined);
  return (
    <div className="lk">
      <PlayTop title={done ? title : '✏️ ?'} onBack={onBack} backLabel={t('games.dotToDot.album')} />
      <Bubble onListen={() => speak(done ? reveal : prompt)}>{done ? reveal : prompt}</Bubble>
      <div className="dd-paper">
        {done && <Confetti />}
        <svg
          ref={svg}
          viewBox="-4 -4 108 108"
          className="dd-board"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          role="group"
          aria-label={prompt}
        >
          {done ? <Picture drawing={drawing} /> : (
            <>
              {line.length > 0 && <path className="dd-line" d={pathOf(line)} />}
              {finger && line.length > 0 && <path className="dd-line dd-loose" d={pathOf([line[line.length - 1], finger])} />}
              {drawing.points.map(([x, y], i) => {
                const [lx, ly] = labelPlace(drawing, i);
                const isNext = i === joined;
                return (
                  <g
                    key={i}
                    className={`dd-dot${i < joined ? ' is-on' : ''}${wrong === i ? ' is-wrong' : ''}`}
                    role="button"
                    tabIndex={isNext ? 0 : -1}
                    aria-label={shown(i)}
                    onKeyDown={(e) => { if (isNext && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); join(); } }}
                  >
                    {isNext && showHint && <circle className="dd-pulse" cx={x} cy={y} r="4.5" />}
                    <circle cx={x} cy={y} r="2.3" />
                    <text x={lx} y={ly} textAnchor="middle" dominantBaseline="central">{shown(i)}</text>
                  </g>
                );
              })}
            </>
          )}
        </svg>
      </div>
      {done && (
        <div className="lk-actions">
          <button type="button" className="lk-btn" onClick={again}>🔄 {t('games.lettersNumbers.playAgain')}</button>
          <button type="button" className="lk-btn lk-btn-main" onClick={onNext}>{t('games.dotToDot.next')} ▶</button>
        </div>
      )}
    </div>
  );
};

/** Álbum: los dibujos terminados en color; los demás, solo sus puntos. */
const Album = ({ progress, canPersist, onPick }) => {
  const { t } = useTranslation();
  const letters = t('games.alphabet.letters', { returnObjects: true });
  const done = DRAWINGS.filter((d) => progress[d.id]).length;
  const next = DRAWINGS.find((d) => !progress[d.id])?.id;
  const text = (d, i) => (d.kind === 'letters' ? letters[labelOf(d, i)].letter : labelOf(d, i));
  return (
    <div className="lk">
      <p className="lk-intro">{t('games.dotToDot.intro')}</p>
      <p className="lk-muted">{t('games.dotToDot.albumProgress', { done, total: DRAWINGS.length })}</p>
      {!canPersist && <p className="lk-muted lk-small">{t('games.lettersNumbers.noSave')}</p>}
      <ul className="dd-album">
        {DRAWINGS.map((d, n) => {
          const solved = !!progress[d.id];
          const range = `${text(d, 0)} → ${text(d, d.points.length - 1)}`;
          return (
            <li key={d.id}>
              <button
                type="button"
                className={`dd-card${solved ? ' is-done' : ''}${d.id === next ? ' is-next' : ''}`}
                onClick={() => onPick(d.id)}
                aria-label={`${n + 1}. ${solved ? t(`games.dotToDot.things.${d.id}`) : '?'} (${range})`}
              >
                <svg viewBox="-4 -4 108 108" aria-hidden="true">
                  {solved ? <Picture drawing={d} /> : d.points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" className="dd-card-dot" />)}
                </svg>
                <span>{range}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const DotToDot = ({ settings }) => {
  const { t } = useTranslation();
  const { progress, markDone, canPersist } = useLevelProgress(STORAGE_KEYS.DOT_TO_DOT, DRAWING_IDS);
  const [id, setId] = useResumeState('dotToDot', 'drawing', null);
  const index = DRAWING_IDS.indexOf(id);
  if (index < 0) return <Album progress={progress} canPersist={canPersist} onPick={setId} />;
  return (
    <Play
      key={id}
      drawing={DRAWINGS[index]}
      title={t(`games.dotToDot.things.${id}`)}
      settings={settings}
      onSolved={markDone}
      onBack={() => setId(null)}
      onNext={() => setId(DRAWING_IDS[(index + 1) % DRAWING_IDS.length])}
    />
  );
};

const DotToDotWithSettings = () => (
  <GameSettingsGate gameId="dotToDot">{(settings) => <DotToDot settings={settings} />}</GameSettingsGate>
);

export default DotToDotWithSettings;
