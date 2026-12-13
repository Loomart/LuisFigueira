import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './TicTacToe.css';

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

const TicTacToe = () => {
  const { t } = useTranslation();
  const [board, setBoard] = useState(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState(true);

  const result = getWinner(board);
  const isDraw = !result && board.every(Boolean);

  const play = (i) => {
    if (board[i] || result) return;
    const next = board.slice();
    next[i] = xIsNext ? 'X' : 'O';
    setBoard(next);
    setXIsNext(!xIsNext);
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setXIsNext(true);
  };

  let status;
  if (result) status = t('games.ticTacToe.wins', { player: result.player });
  else if (isDraw) status = t('games.ticTacToe.draw');
  else status = t('games.ticTacToe.turn', { player: xIsNext ? 'X' : 'O' });

  return (
    <div className="ttt">
      <p className="ttt-status" role="status" aria-live="polite">{status}</p>
      <div className="ttt-board">
        {board.map((cell, i) => (
          <button
            key={i}
            type="button"
            className={`ttt-cell ${cell ? `ttt-${cell}` : ''} ${result?.line.includes(i) ? 'ttt-win' : ''}`}
            onClick={() => play(i)}
            aria-label={t('games.ticTacToe.cell', { n: i + 1, value: cell || t('games.ticTacToe.empty') })}
          >
            {cell}
          </button>
        ))}
      </div>
      <button type="button" className="ttt-reset" onClick={reset}>
        {t('games.ticTacToe.restart')}
      </button>
    </div>
  );
};

export default TicTacToe;
