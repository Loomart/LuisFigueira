import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import GameSettingsGate from '../../components/GameSettingsGate';
import './TicTacToe.css';
import { useResumeState } from '../../lib/gameResume';

// Para niños de 3-5 años: piezas con animales en vez de X/O, rival
// automático (modo fácil), y resultados con iconos + voz.
const PIECES = { A: '🐱', B: '🐶' };
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const getWinner = (board) => {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line: [a, b, c] };
    }
  }
  return null;
};

// Busca una casilla que complete una línea para `who`.
const findLineMove = (board, who) => {
  for (const line of LINES) {
    const vals = line.map((i) => board[i]);
    if (vals.filter((v) => v === who).length === 2 && vals.includes(null)) {
      return line[vals.indexOf(null)];
    }
  }
  return null;
};

const computerMove = (board, blockChance) => {
  const win = findLineMove(board, 'B');
  if (win !== null) return win;
  // Bloquea solo a veces, para que el niño pueda ganar.
  const block = findLineMove(board, 'A');
  if (block !== null && Math.random() < blockChance) return block;
  const empty = board.map((v, i) => (v ? null : i)).filter((i) => i !== null);
  return empty[Math.floor(Math.random() * empty.length)];
};

const TicTacToe = ({ settings }) => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [board, setBoard] = useResumeState('ticTacToe', 'board', () => Array(9).fill(null));
  const [turn, setTurn] = useResumeState('ticTacToe', 'turn', 'A');
  const [vsComputer, setVsComputer] = useResumeState('ticTacToe', 'vsComputer', true);

  const result = getWinner(board);
  const isDraw = !result && board.every(Boolean);
  const over = Boolean(result) || isDraw;
  const computerTurn = vsComputer && turn === 'B' && !over;

  // Voz al terminar la partida.
  useEffect(() => {
    if (result) {
      speak(vsComputer && result.player === 'B' ? t('games.ticTacToe.lose') : t('games.ticTacToe.win'));
    } else if (isDraw) {
      speak(t('games.ticTacToe.draw'));
    }
  }, [result, isDraw, vsComputer, speak, t]);

  const place = useCallback((i) => {
    setBoard((b) => {
      const next = b.slice();
      next[i] = turn;
      return next;
    });
    setTurn((p) => (p === 'A' ? 'B' : 'A'));
  }, [turn, setBoard, setTurn]);

  // Turno del ordenador, con una pequeña pausa para que se vea.
  useEffect(() => {
    if (!computerTurn) return undefined;
    const id = setTimeout(() => place(computerMove(board, settings.blockChance / 100)), settings.computerDelay);
    return () => clearTimeout(id);
  }, [computerTurn, board, place, settings.blockChance, settings.computerDelay]);

  const play = (i) => {
    if (board[i] || over || computerTurn) return;
    place(i);
  };

  const reset = (mode = vsComputer) => {
    setBoard(Array(9).fill(null));
    setTurn('A');
    setVsComputer(mode);
  };

  let banner;
  if (result) banner = <span className="ttt-big">{PIECES[result.player]}🎉</span>;
  else if (isDraw) banner = <span className="ttt-big">🤝</span>;
  else banner = <span className={`ttt-big ttt-turn ${computerTurn ? 'wait' : ''}`}>{PIECES[turn]}</span>;

  return (
    <div className="ttt">
      <div className="ttt-banner" role="status" aria-live="polite">{banner}</div>

      <div className="ttt-board">
        {board.map((cell, i) => (
          <button
            key={i}
            type="button"
            className={`ttt-cell ${result?.line.includes(i) ? 'ttt-win' : ''}`}
            onClick={() => play(i)}
            aria-label={t('games.ticTacToe.cell', { n: i + 1, value: cell ? PIECES[cell] : t('games.ticTacToe.empty') })}
          >
            {cell && PIECES[cell]}
          </button>
        ))}
      </div>

      <div className="ttt-actions">
        <button type="button" className="ttt-round-btn" onClick={() => reset()} aria-label={t('games.ticTacToe.restart')}>
          🔄
        </button>
        <div className="ttt-modes" role="group" aria-label={t('games.ticTacToe.mode')}>
          <button
            type="button"
            className={`ttt-mode ${vsComputer ? 'active' : ''}`}
            onClick={() => !vsComputer && reset(true)}
            aria-pressed={vsComputer}
            aria-label={t('games.ticTacToe.vsComputer')}
          >
            🤖
          </button>
          <button
            type="button"
            className={`ttt-mode ${!vsComputer ? 'active' : ''}`}
            onClick={() => vsComputer && reset(false)}
            aria-pressed={!vsComputer}
            aria-label={t('games.ticTacToe.twoPlayers')}
          >
            👥
          </button>
        </div>
      </div>
    </div>
  );
};

const TicTacToeWithSettings = () => (
  <GameSettingsGate gameId="ticTacToe">{(settings) => <TicTacToe settings={settings} />}</GameSettingsGate>
);

export default TicTacToeWithSettings;
