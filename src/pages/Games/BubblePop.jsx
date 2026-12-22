import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { Bubble, LevelGame, PlayTop } from '../../components/LearnKit';
import { STORAGE_KEYS } from '../../config/constants';
import { numberWord } from '../../lib/voice/text';
import { kidSfx } from '../../games/shared/kidSfx';
import { useRounds, useSayThen } from '../../games/shared/useRounds';
import { LEVELS, LEVEL_IDS, expected, makeRound, nextLabel, roundsOf } from '../../games/bubblePop/engine';
import './BubblePop.css';

// «Burbujas del mar»: suben burbujas con letras o números y hay que explotar las que pide el pez.
// Sin prisa ni castigo: las que se escapan vuelven a salir por abajo. Ver src/games/bubblePop/GAME.md.
//
// Las burbujas van por carriles, dos por carril y separadas media vuelta, así nunca se tapan. Se mueven con
// requestAnimationFrame escribiendo el `transform`; React solo pinta cuando cambia lo que llevan.

const HUES = [200, 330, 45, 140, 265, 15];
const SPEED = 42; // píxeles por segundo con el ajuste al 100 %
const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

const Sea = ({ q, speed, faceOf, nameOf, paused, onTap }) => {
  const box = useRef(null);
  const nodes = useRef(new Map());
  const list = useRef([]);
  const size = useRef({ w: 0, h: 0, d: 80 });
  const latest = useRef(q);
  latest.current = q;
  const stopped = useRef(paused);
  stopped.current = paused;
  const [, repaint] = useReducer((n) => n + 1, 0);

  const live = () => list.current.filter((b) => !b.popped);

  // Tamaño del mar y carriles.
  useLayoutEffect(() => {
    const el = box.current;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const lanes = w < 520 ? 4 : 6;
      size.current = { w, h, lanes, d: Math.min(92, (w / lanes) * 0.9) };
      if (list.current.length !== lanes * 2) {
        list.current = [];
        for (let i = 0; i < lanes * 2; i++) {
          const lane = i % lanes;
          list.current.push({
            id: i, lane, popped: false, gen: 0, ...nextLabel(latest.current, list.current),
            // De 0 (abajo) a 1 (arriba): carriles desfasados, y la segunda burbuja media vuelta después.
            at: (((lane * 0.37) % 0.5) + (i < lanes ? 0 : 0.5)) % 1,
            pace: 0.85 + ((lane * 7) % 5) * 0.08,
          });
        }
      }
      repaint();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Ronda nueva: burbujas nuevas.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const seen = [];
    list.current.forEach((b) => {
      const label = nextLabel(latest.current, seen);
      Object.assign(b, { v: undefined, creature: undefined, popped: false, wrong: false, gen: b.gen + 1 }, label);
      seen.push(b);
    });
    repaint();
  }, [q.seq]);

  useEffect(() => {
    let raf;
    let prev = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const { w, h, lanes, d } = size.current;
      let changed = false;
      list.current.forEach((b) => {
        if (!stopped.current) b.at += (SPEED * speed * b.pace * dt) / (h + d);
        if (b.at >= 1) {
          b.at -= 1;
          const others = live().filter((o) => o !== b);
          Object.assign(b, { v: undefined, creature: undefined, popped: false, wrong: false, gen: b.gen + 1 }, nextLabel(latest.current, others));
          changed = true;
        }
        const node = nodes.current.get(b.id);
        if (node) {
          const x = ((b.lane + 0.5) * w) / lanes - d / 2 + Math.sin(b.at * 9 + b.id) * w * 0.006;
          node.style.transform = `translate(${x}px, ${h - b.at * (h + d)}px)`;
        }
      });
      if (changed) repaint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speed]);

  const tap = (b) => {
    if (b.popped || stopped.current) return;
    const good = onTap(b);
    if (good) {
      b.popped = true;
    } else {
      b.wrong = true;
      setTimeout(() => { b.wrong = false; repaint(); }, 450);
    }
    repaint();
  };

  return (
    <div className="bp-sea" ref={box}>
      <span className="bp-weed" style={{ left: '4%' }} aria-hidden="true">🌿</span>
      <span className="bp-weed" style={{ left: '46%' }} aria-hidden="true">🪸</span>
      <span className="bp-weed" style={{ right: '5%' }} aria-hidden="true">🌿</span>
      {list.current.map((b) => (
        <button
          key={b.id}
          type="button"
          ref={(node) => { if (node) nodes.current.set(b.id, node); else nodes.current.delete(b.id); }}
          className={`bp-bubble${b.popped ? ' is-popped' : ''}${b.wrong ? ' is-wrong' : ''}`}
          style={{ '--bp-d': `${size.current.d}px`, '--bp-hue': HUES[(b.id + b.gen) % HUES.length] }}
          // Se mueven: cuenta el momento de apoyar el dedo. El clic solo vale para el teclado (detail 0).
          onPointerDown={() => tap(b)}
          onClick={(e) => { if (e.detail === 0) tap(b); }}
          disabled={b.popped}
          aria-label={b.creature || nameOf(b.v)}
        >
          <span className="bp-ball"><span className={b.creature ? 'bp-creature' : ''}>{b.creature || faceOf(b.v)}</span></span>
          {b.popped && <span className="bp-splash" aria-hidden="true">{b.creature || '💦'}</span>}
        </button>
      ))}
    </div>
  );
};

const Play = ({ level, title, settings, onSolved, onLevels, renderDone }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);
  const speak = useSpeech();
  const sayThen = useSayThen(speak);
  const letters = t('games.alphabet.letters', { returnObjects: true });
  const isLetters = level.group === 'letters';
  const ROUNDS = roundsOf(level, settings);
  const { q, setQ, round, finished, next, restart } = useRounds({
    gameId: 'bubblePop',
    scope: `${i18n.language}:${level.id}`,
    rounds: ROUNDS,
    make: (last, r) => makeRound(level, { letters: letters.map((l) => l.letter), pops: settings.pops }, last, r),
    onSolved,
  });
  const [solved, setSolved] = useState(false);
  const isOrder = level.kind === 'order';
  const want = expected(q) ?? q.seq[q.seq.length - 1];

  const upper = (v) => (isLetters ? letters[v].letter : String(v));
  const face = (v) => (v == null ? '' : level.lower ? upper(v).toLocaleLowerCase() : upper(v));
  const name = (v) => (isLetters ? letters[v]?.name : numberWord(v, lang));

  let prompt;
  if (level.id === 'abc') prompt = t('games.lettersNumbers.orderLetters');
  else if (level.id === 'up') prompt = t('games.lettersNumbers.orderNumbers');
  else if (level.id === 'down') prompt = t('games.bubblePop.down');
  else prompt = isLetters ? t('games.alphabet.prompt', { name: name(q.seq[0]) }) : t('games.lettersNumbers.findNumber', { number: name(q.seq[0]) });

  useEffect(() => { speak(finished ? t('games.lettersNumbers.levelDone') : prompt); }, [q.seq, finished, prompt, speak, t]);

  const onTap = (b) => {
    if (solved) return false;
    if (b.creature) { kidSfx.pop(); kidSfx.win(); return true; }
    if (b.v !== expected(q)) {
      kidSfx.oops();
      speak(name(b.v)); // dice cuál era, para aprender también de los fallos
      return false;
    }
    kidSfx.pop();
    kidSfx.step(q.pos);
    const pos = q.pos + 1;
    setQ({ ...q, pos });
    if (pos < q.seq.length) {
      speak(name(b.v));
      return true;
    }
    setSolved(true);
    const line = isOrder ? t('games.lettersNumbers.orderDone')
      : isLetters ? t('games.alphabet.correct', { name: capitalize(name(b.v)), word: letters[b.v].word })
        : t('games.lettersNumbers.correctNumber', { number: capitalize(name(b.v)) });
    sayThen(line, () => { setSolved(false); next(); }, { min: 1500 });
    return true;
  };

  if (finished) return renderDone(restart);
  const left = q.seq.length - q.pos;
  return (
    <div className="lk">
      <PlayTop title={title} onBack={onLevels} round={round} total={ROUNDS} solved={solved} />
      <Bubble onListen={() => { if (!solved) speak(prompt); }}>
        <span className={`bp-ask${isOrder ? ' is-order' : ''}`}>
          <span className="bp-fish" aria-hidden="true">🐡</span>
          <span>{isOrder ? prompt : t('games.bubblePop.find')}</span>
          <b>{level.byEar && q.pos === 0 ? '👂' : upper(want)}</b>
          {!isOrder && <span className="bp-left" aria-label={t('games.bubblePop.left', { n: left })}>{'🫧'.repeat(Math.max(0, left))}</span>}
        </span>
      </Bubble>
      <Sea
        q={q}
        speed={settings.speed / 100}
        paused={solved}
        faceOf={face}
        nameOf={face}
        onTap={onTap}
      />
    </div>
  );
};

// La clave por idioma vuelve a empezar al cambiar de idioma: cambia el abecedario.
const BubblePop = () => {
  const { i18n } = useTranslation();
  return (
    <GameSettingsGate gameId="bubblePop">
      {(settings) => (
        <LevelGame
          key={i18n.language}
          gameId="bubblePop"
          emoji="🫧"
          storageKey={STORAGE_KEYS.BUBBLE_POP}
          levels={LEVELS}
          levelIds={LEVEL_IDS}
          settings={settings}
          Play={Play}
        />
      )}
    </GameSettingsGate>
  );
};

export default BubblePop;
