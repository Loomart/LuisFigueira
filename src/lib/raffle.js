/**
 * Christmas raffle ticket (Supabase RPC in supabase/raffle.sql).
 * The server hands out one 5-digit ticket per player and decides the result;
 * the browser only shows it.
 */
import { supabase } from './supabase';
import { logger } from './logger';

/** @returns {Promise<{ticket: string|null, winningNumber: string|null, won: boolean}|null>} null if it fails */
export async function fetchMyRaffle() {
  const { data, error } = await supabase.rpc('my_raffle');
  if (error || !data) {
    logger.warn('Raffle ticket not loaded:', error?.message);
    return null;
  }
  return { ticket: data.ticket ?? null, winningNumber: data.winning_number ?? null, won: Boolean(data.won) };
}
