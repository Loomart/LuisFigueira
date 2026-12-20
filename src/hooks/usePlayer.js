import { useEffect, useSyncExternalStore } from 'react';
import { useAuth } from '../context/useAuth';
import { playerStore } from '../lib/player';
import { submitScore } from '../lib/scores';
import { progressSync } from '../lib/progressSync';

/** Player state only (no syncing): for games that submit scores. */
export const usePlayerState = () => useSyncExternalStore(playerStore.subscribe, playerStore.get);

/** Player state kept in step with the signed-in user. Used by the Games page. */
const usePlayer = () => {
  const { user, loading } = useAuth();
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!loading) playerStore.sync(userId);
  }, [userId, loading]);
  const state = usePlayerState();
  const ready = state.status === 'ready';
  // El progreso de los juegos viaja con la cuenta del jugador.
  useEffect(() => {
    if (ready && userId) progressSync.start(userId);
    else if (!loading && !userId) progressSync.stop();
  }, [ready, userId, loading]);
  return state;
};

/**
 * Sends a game's best score (or levels solved) to the rankings whenever it
 * changes, and again once a player signs in, so earlier progress counts too.
 */
export const useRankedScore = (gameId, score) => {
  const { status, userId } = usePlayerState();
  useEffect(() => {
    if (status === 'ready') submitScore(gameId, score);
  }, [gameId, score, status, userId]);
};

export default usePlayer;
