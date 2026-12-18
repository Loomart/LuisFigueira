import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ANIMALS, formatNickname } from '../../data/playerNames';
import { fetchLeaderboard, fetchMyRank, RANKED_GAMES } from '../../lib/scores';
import '../PlayTime/PlayTime.css';
import './Player.css';

const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

/** Public rankings: top players per game, by nickname only. */
const Rankings = ({ state, onSignIn }) => {
  const { t } = useTranslation();
  const [gameId, setGameId] = useState(RANKED_GAMES[0].id);
  const [data, setData] = useState({ gameId: null, rows: null, mine: null });
  const ready = state.status === 'ready';
  const game = RANKED_GAMES.find((g) => g.id === gameId);

  useEffect(() => {
    if (state.status === 'unavailable') return undefined;
    let active = true;
    Promise.all([fetchLeaderboard(gameId), ready ? fetchMyRank(gameId) : null]).then(([rows, mine]) => {
      if (active) setData({ gameId, rows, mine });
    });
    return () => { active = false; };
  }, [gameId, ready, state.status, state.userId]);

  if (state.status === 'unavailable') return <p className="pl-intro">{t('games.player.unavailable')}</p>;

  const loading = data.gameId !== gameId;
  const rows = loading ? null : data.rows;
  const mine = loading ? null : data.mine;
  const meListed = rows?.some((r) => r.is_me);
  const scoreText = (score) => t(`games.rankings.${game.kind}`, { count: score });

  return (
    <div className="rk">
      <div className="rk-tabs" role="group" aria-label={t('games.rankings.pickGame')}>
        {RANKED_GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            className="pt-option rk-tab"
            aria-pressed={g.id === gameId}
            onClick={() => setGameId(g.id)}
          >
            {t(`games.items.${g.id}.title`)}
          </button>
        ))}
      </div>

      <p className="pl-note">{t(`games.rankings.help.${game.kind}`)}</p>

      {loading && <p className="pl-intro">{t('games.loading')}</p>}
      {!loading && rows === null && <p className="pl-message is-error" role="alert">{t('games.rankings.error')}</p>}
      {!loading && rows?.length === 0 && <p className="rk-empty">{t('games.rankings.empty')}</p>}

      {rows?.length > 0 && (
        <ol className="rk-list">
          {rows.map((r) => (
            <li key={`${r.adjective}-${r.animal}-${r.number}`} className={`rk-row${r.is_me ? ' is-me' : ''}`}>
              <span className="rk-rank">{MEDALS[r.rank] ?? r.rank}</span>
              <span className="rk-avatar" aria-hidden="true">{ANIMALS[r.animal]}</span>
              <span className="rk-name">
                {formatNickname(t, r)}
                {r.is_me && <span className="rk-you"> {t('games.rankings.you')}</span>}
              </span>
              <span className="rk-score">{scoreText(r.score)}</span>
            </li>
          ))}
        </ol>
      )}

      {ready && !loading && rows && !meListed && (
        <p className="rk-mine">
          {mine
            ? t('games.rankings.myPlace', { rank: mine.rank, score: scoreText(mine.score) })
            : t('games.rankings.notYet')}
        </p>
      )}

      {!ready && (
        <div className="rk-join">
          <p>{t('games.rankings.join')}</p>
          <button type="button" className="pt-btn pt-btn-primary" onClick={onSignIn}>
            <span aria-hidden="true">👤</span> {t('games.player.button')}
          </button>
        </div>
      )}
    </div>
  );
};

export default Rankings;
