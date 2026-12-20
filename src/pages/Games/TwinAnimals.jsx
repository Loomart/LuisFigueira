import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import { ANIMALS, cardLayout } from '../../games/twinAnimals/deck';
import {
  MAX_PLAYERS, MODES, centerCard, modeOf, newGame, scoreOf, tap, topCard,
} from '../../games/twinAnimals/engine';
import './TwinAnimals.css';
import { useResumeState } from '../../lib/gameResume';

// "Animales gemelos": juego de rapidez para 2-4 niños en la misma pantalla
// (una tableta en la mesa, cada uno toca en su lado). Dos cartas cualesquiera comparten un
// solo animal: quien lo encuentra antes y lo toca, juega. Cinco modos de juego.
// Reglas en src/games/twinAnimals/engine.js; guía en src/games/twinAnimals/GAME.md.

const COLOR_HEX = { red: '#ef4444', blue: '#3b82f6', green: '#22c55e', yellow: '#eab308' };
const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);
// Nombre de un jugador (su color) para las frases: {{player}} en minúscula y {{Player}} al empezar la frase.
const who = (t, color) => {
  const player = t(`games.twinAnimals.colors.${color}`);
  return { player, Player: capitalize(player) };
};

/** Una carta redonda con sus seis animales. onTap(animal) o nada si no se puede tocar. */
const Card = ({ card, onTap, down, label, small, highlight }) => {
  const { t } = useTranslation();
  if (down) {
    return <div className={`ta-card ta-card-back${small ? ' ta-small' : ''}`} role="img" aria-label={t('games.twinAnimals.flipped')}><span>🐾</span></div>;
  }
  return (
    <div className={`ta-card${small ? ' ta-small' : ''}`} role="group" aria-label={label}>
      {cardLayout(card).map(({ animal, x, y, size, rot }) => {
        const style = { left: `${x}%`, top: `${y}%`, fontSize: `${size}cqi`, '--rot': `${rot}deg` };
        const cls = `ta-animal${highlight === animal ? ' ta-hit' : ''}`;
        const name = t(`games.twinAnimals.animals.${ANIMALS[animal].id}`);
        return onTap ? (
          <button key={animal} type="button" className={cls} style={style} aria-label={name}
            onPointerDown={(e) => { e.preventDefault(); onTap(animal); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(animal); } }}
          >
            {ANIMALS[animal].emoji}
          </button>
        ) : (
          <span key={animal} className={cls} style={style} aria-label={name} role="img">{ANIMALS[animal].emoji}</span>
        );
      })}
    </div>
  );
};

// Columnas y filas para n cartas pequeñas.
const gridFor = (n) => {
  const cols = n <= 2 ? Math.max(n, 1) : Math.ceil(n / 2);
  return { '--cols': cols, '--rows': Math.ceil(n / cols) };
};

/** La zona de un niño: la carta del centro (su copia, mirando hacia él) y las suyas. */
const Panel = ({ game, seat, rotated, onTap, now }) => {
  const { t } = useTranslation();
  const p = game.players[seat];
  const color = t(`games.twinAnimals.colors.${p.color}`);
  const frozen = now < p.frozenUntil;
  const center = centerCard(game);
  const last = game.last;
  const mine = last && last.seat === seat;
  const hit = mine && last.ok ? last.animal : null;
  const tapOn = (source) => (frozen ? undefined : (animal) => onTap(seat, animal, source));

  let side;
  let count = 1;
  if (game.phase === 'duel') {
    side = game.duel.seats.includes(seat)
      ? <Card card={game.duel.cards[seat]} onTap={tapOn({ kind: 'own', index: 0 })} label={t('games.twinAnimals.yourCard')} highlight={hit} />
      : <p className="ta-wait">{t('games.twinAnimals.watchDuel')}</p>;
  } else if (game.mode === 'flip' || game.mode === 'handOut') {
    count = game.players[seat].hand.length;
    side = (
      <div className="ta-hand">
        {p.hand.map((h, i) => (
          <Card key={h.card} card={h.card} down={h.down} small onTap={tapOn({ kind: 'own', index: i })}
            label={t('games.twinAnimals.yourCard')} />
        ))}
        {p.hand.length === 0 && <span className="ta-empty">🎉</span>}
      </div>
    );
  } else if (game.mode === 'gift') {
    const others = game.players.map((_, s) => s).filter((s) => s !== seat);
    count = others.length;
    side = (
      <div className="ta-hand">
        {others.map((s) => (
          <div key={s} className="ta-opp" style={{ '--seat': COLOR_HEX[game.players[s].color] }}>
            <Card card={topCard(game, s)} small onTap={tapOn({ kind: 'opp', seat: s })}
              label={t('games.twinAnimals.cardOf', who(t, game.players[s].color))} />
          </div>
        ))}
      </div>
    );
  } else {
    const top = topCard(game, seat);
    side = top === undefined
      ? <span className="ta-empty">🎉</span>
      : <Card card={top} onTap={tapOn({ kind: 'own', index: 0 })} label={t('games.twinAnimals.yourCard')} highlight={game.mode === 'collect' ? null : hit} />;
  }
  const big = game.phase === 'duel' || !(game.mode === 'flip' || game.mode === 'handOut' || game.mode === 'gift');

  return (
    <div
      role="region"
      className={`ta-panel${rotated ? ' ta-rotated' : ''}${frozen ? ' ta-frozen' : ''}`}
      style={{ '--seat': COLOR_HEX[p.color] }}
      aria-label={t('games.twinAnimals.zoneOf', who(t, p.color))}
    >
      <div className={`ta-panel-inner${big ? ' ta-two' : ''}`} style={gridFor(count)}>
        <div className="ta-center">
          <Card card={center} onTap={tapOn({ kind: 'center' })} label={t('games.twinAnimals.centerCard')} highlight={hit} />
        </div>
        {side}
      </div>
      <span className="ta-tag">{capitalize(color)} · {scoreOf(game, seat)} 🃏</span>
      {mine && (
        <span key={last.n} className={`ta-burst${last.ok ? '' : ' ta-burst-bad'}`} aria-hidden="true">
          {last.ok ? '✔️' : frozen ? '⏳' : '❌'}
        </span>
      )}
    </div>
  );
};

/** Marcador de todos los jugadores (también del ordenador). */
const Scoreboard = ({ game }) => {
  const { t } = useTranslation();
  return (
    <div className="ta-score" aria-live="polite">
      {game.players.map((p, s) => (
        <span key={p.color} className={`ta-chip${game.last?.seat === s && game.last.ok ? ' ta-chip-hit' : ''}`} style={{ '--seat': COLOR_HEX[p.color] }}
          role="img" aria-label={`${t(`games.twinAnimals.colors.${p.color}`)}: ${scoreOf(game, s)}`}>
          {p.kind === 'bot' ? '🤖' : '🧒'} {scoreOf(game, s)}
        </span>
      ))}
      {modeOf(game.mode).drawPile && game.phase === 'play' && <span className="ta-chip ta-chip-pile">🂠 {game.draw.length}</span>}
      {game.phase === 'duel' && <span className="ta-chip ta-chip-pile">⚔️ {t('games.twinAnimals.duel')}</span>}
    </div>
  );
};

const TwinAnimals = ({ settings }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [mode, setMode] = useResumeState('twinAnimals', 'mode', 'flip');
  const [kids, setKids] = useResumeState('twinAnimals', 'kids', 2);
  // La partida a medias se recuerda: al volver, cuenta atrás y se sigue donde se dejó.
  const [game, setGame] = useResumeState('twinAnimals', 'game', null);
  const [stage, setStage] = useState(() => {
    if (!game) return 'setup';
    return game.phase === 'over' ? 'play' : 'countdown';
  }); // setup | countdown | play
  const [count, setCount] = useState(3);
  const [now, setNow] = useState(() => Date.now());
  const gameRef = useRef(game);
  const stageRef = useRef(stage);
  useEffect(() => { stageRef.current = stage; }, [stage]);
  const penaltyMs = settings.penaltyMs;

  const rule = t(`games.twinAnimals.modes.${mode}.rule`);
  const animalName = useCallback((a) => capitalize(t(`games.twinAnimals.animals.${ANIMALS[a].id}`)), [t]);

  const apply = useCallback((next) => {
    const prev = gameRef.current;
    if (next === prev) return;
    gameRef.current = next;
    setGame(next);
    setNow(Date.now());
    if (next.last?.ok && next.last.n !== prev?.last?.n) {
      if (next.phase === 'over') {
        speak(t('games.twinAnimals.wins', who(t, next.players[next.winners[0]].color)), { full: true });
      } else if (next.phase === 'duel' && prev.phase !== 'duel') {
        speak(t('games.twinAnimals.tie'), { full: true });
      } else {
        speak(animalName(next.last.animal));
      }
    }
  }, [speak, t, animalName, setGame]);

  // Último acierto de cada niño: un segundo toque al mismo animal justo después (dedo que
  // rebota, o tocarlo también en la otra carta) no cuenta como fallo.
  const lastHit = useRef({});
  const onTap = useCallback((seat, animal, source) => {
    const g = gameRef.current;
    if (!g || stageRef.current !== 'play') return;
    const now = Date.now();
    const prev = lastHit.current[seat];
    if (prev && prev.animal === animal && now - prev.at < 1200) return;
    const next = tap(g, seat, animal, source, { now, penaltyMs });
    if (next.last?.ok && next.last.seat === seat) lastHit.current[seat] = { animal, at: now };
    apply(next);
  }, [apply, penaltyMs]);

  // Quita el "congelado" de un niño que ha fallado cuando se acaba su pausa.
  useEffect(() => {
    if (!game) return undefined;
    const until = Math.max(0, ...game.players.map((p) => p.frozenUntil));
    if (until <= now) return undefined;
    const id = setTimeout(() => setNow(Date.now()), until - now + 20);
    return () => clearTimeout(id);
  }, [game, now]);

  // Cuenta atrás 3, 2, 1, ¡Ya!
  useEffect(() => {
    if (stage !== 'countdown') return undefined;
    if (count === 0) {
      speak(t('games.twinAnimals.go'));
      const id = setTimeout(() => setStage('play'), 600);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setCount((c) => c - 1), 700);
    return () => clearTimeout(id);
  }, [stage, count, speak, t]);

  const start = () => {
    const seats = Array(kids).fill('human');
    const g = newGame({ mode, seats, handSize: settings.handSize });
    gameRef.current = g;
    setGame(g);
    setCount(3);
    setStage('countdown');
  };

  const toSetup = () => {
    gameRef.current = null;
    setGame(null);
    setStage('setup');
  };

  if (stage === 'setup') {
    return (
      <div className="ta ta-setup">
        <h3 className="ta-h">{t('games.twinAnimals.chooseGame')}</h3>
        <div className="ta-modes" role="radiogroup" aria-label={t('games.twinAnimals.chooseGame')}>
          {MODES.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={mode === m.id}
              className={`ta-mode${mode === m.id ? ' ta-on' : ''}`} onClick={() => { setMode(m.id); }}>
              <span className="ta-mode-emoji" aria-hidden="true">{m.emoji}</span>
              <span>{t(`games.twinAnimals.modes.${m.id}.title`)}</span>
            </button>
          ))}
        </div>
        <button type="button" className="ta-rule" onClick={() => speak(rule, { full: true })}>
          <span aria-hidden="true">🔊</span> {rule}
        </button>

        <div className="ta-count">
          <span className="ta-count-label">{t('games.twinAnimals.kids')}</span>
          <div className="ta-pick">
            {Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => i + 2).map((k) => (
              <button key={k} type="button" className={kids === k ? 'ta-on' : ''} aria-pressed={kids === k}
                aria-label={t('games.twinAnimals.players', { count: k })} onClick={() => setKids(k)}>
                {'🧒'.repeat(k)}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="ta-play" onClick={start}>▶️ {t('games.twinAnimals.play')}</button>
      </div>
    );
  }

  // Asientos de los niños: el 1.º abajo, el 2.º arriba (girado); con 3-4, dos abajo y el resto arriba.
  const humans = game.players.map((p, s) => (p.kind === 'human' ? s : -1)).filter((s) => s >= 0);
  const bottom = humans.length <= 2 ? humans.slice(0, 1) : humans.slice(0, 2);
  const top = humans.length <= 2 ? humans.slice(1) : humans.slice(2);

  if (game.phase === 'over') {
    const order = game.players.map((_, s) => s).sort((a, b) => {
      if (game.winners.includes(a)) return -1;
      if (game.winners.includes(b)) return 1;
      const end = modeOf(game.mode).end;
      return end === 'most' ? scoreOf(game, b) - scoreOf(game, a) : scoreOf(game, a) - scoreOf(game, b);
    });
    return (
      <div className="ta ta-over">
        <div className="ta-trophy" aria-hidden="true">🏆</div>
        <p className="ta-winner" style={{ color: COLOR_HEX[game.players[game.winners[0]].color] }}>
          {t('games.twinAnimals.wins', who(t, game.players[game.winners[0]].color))}
        </p>
        <ol className="ta-ranking">
          {order.map((s) => (
            <li key={s} style={{ '--seat': COLOR_HEX[game.players[s].color] }}>
              {game.winners.includes(s) ? '🥇' : '🙂'} {game.players[s].kind === 'bot' ? '🤖' : '🧒'}{' '}
              {capitalize(t(`games.twinAnimals.colors.${game.players[s].color}`))} · {scoreOf(game, s)} 🃏
            </li>
          ))}
        </ol>
        <div className="ta-actions">
          <button type="button" className="ta-round" onClick={start} aria-label={t('games.twinAnimals.playAgain')}>🔄</button>
          <button type="button" className="ta-round" onClick={toSetup} aria-label={t('games.twinAnimals.changeGame')}>🏠</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`ta ta-board ta-h${top.length ? 2 : 1}`}>
      {top.length > 0 && (
        <div className="ta-row">
          {top.slice().reverse().map((s) => <Panel key={s} game={game} seat={s} rotated onTap={onTap} now={now} />)}
        </div>
      )}
      <div className="ta-mid">
        <Scoreboard game={game} />
        <button type="button" className="ta-exit" onClick={toSetup} aria-label={t('games.twinAnimals.changeGame')}>🏠</button>
      </div>
      <div className="ta-row">
        {bottom.map((s) => <Panel key={s} game={game} seat={s} onTap={onTap} now={now} />)}
      </div>
      {stage === 'countdown' && (
        <div className="ta-countdown" aria-live="assertive">
          <span key={count}>{count > 0 ? count : t('games.twinAnimals.go')}</span>
        </div>
      )}
    </div>
  );
};

const TwinAnimalsWithSettings = () => (
  <GameSettingsGate gameId="twinAnimals">{(settings) => <TwinAnimals settings={settings} />}</GameSettingsGate>
);

export default TwinAnimalsWithSettings;
