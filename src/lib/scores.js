/**
 * Scores and rankings for signed-in players (Supabase RPCs in supabase/players.sql).
 * Game ids and limits must match public.score_limit() there.
 *
 * kind:
 *   'points' – best score in one game (Tap the Fly)
 *   'levels' – number of levels solved (puzzle games)
 *   'sums'   – multiplications learned (Times tables)
 *   'level'  – level reached (My Farm)
 */
import { supabase } from './supabase';
import { logger } from './logger';
import { playerStore } from './player';

export const RANKED_GAMES = [
  { id: 'tapTheFly', kind: 'points', max: 100000 },
  { id: 'trafficJam', kind: 'levels', max: 40 },
  { id: 'screwJam', kind: 'levels', max: 124 },
  { id: 'sudoku', kind: 'levels', max: 124 },
  { id: 'maze', kind: 'levels', max: 108 },
  { id: 'lettersNumbers', kind: 'levels', max: 8 },
  { id: 'timesTables', kind: 'sums', max: 100 },
  { id: 'farm', kind: 'level', max: 200 },
];

const sent = new Map(); // `${userId}:${gameId}` → best score already sent this session

/** Sends a score; the server keeps the best one. Does nothing without a player. */
export async function submitScore(gameId, score) {
  const { status, userId } = playerStore.get();
  const game = RANKED_GAMES.find((g) => g.id === gameId);
  const value = Math.floor(Number(score));
  if (status !== 'ready' || !game || !(value > 0)) return;
  const key = `${userId}:${gameId}`;
  if ((sent.get(key) ?? 0) >= value) return;
  sent.set(key, Math.min(value, game.max));
  const { error } = await supabase.rpc('submit_score', { p_game: gameId, p_score: Math.min(value, game.max) });
  if (error) {
    sent.delete(key);
    logger.warn('Score not saved:', error.message);
  }
}

export async function fetchLeaderboard(gameId, limit = 20) {
  const { data, error } = await supabase.rpc('leaderboard', { p_game: gameId, p_limit: limit });
  if (error) {
    logger.warn('Leaderboard error:', error.message);
    return null;
  }
  return data ?? [];
}

/** The signed-in player's own place ({ rank, score }) or null. */
export async function fetchMyRank(gameId) {
  if (playerStore.get().status !== 'ready') return null;
  const { data, error } = await supabase.rpc('my_rank', { p_game: gameId });
  if (error) return null;
  return data?.[0] ?? null;
}
