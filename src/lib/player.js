/**
 * Player account store (outside React, like playTime.js).
 *
 * status:
 *   'unavailable' – Supabase is not configured in this build
 *   'loading'     – checking the session / player row
 *   'signedOut'   – nobody signed in
 *   'needsPlayer' – signed in, but no nickname yet (first visit)
 *   'ready'       – signed in with a player: scores are saved and ranked
 *   'error'       – the player row could not be read
 *
 * The signed-in user comes from AuthContext; usePlayer() calls sync(userId).
 */
import { authReturn, onAuthReturnChange, supabase, supabaseConfigured } from './supabase';
import { logger } from './logger';

// notice: why a sign-in link that came back did not sign in
// ('otherBrowser' | 'expired' | 'error'), shown by the sign-in panel.
const noticeOf = () => (['otherBrowser', 'expired', 'error'].includes(authReturn.status) ? authReturn.status : null);

let state = {
  status: supabaseConfigured ? 'loading' : 'unavailable',
  userId: null,
  player: null,
  notice: noticeOf(),
};
const listeners = new Set();
let syncing = null; // userId being loaded

const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

onAuthReturnChange(() => set({ notice: noticeOf() }));

/**
 * Where social and email sign-ins come back to (?player=1 reopens the sign-in panel there):
 * the games page by default, or the page the header's "Sign in" button was pressed on.
 */
export const authRedirectUrl = (path = '/games') => `${window.location.origin}${path}?player=1`;

const PLAYER_FIELDS = 'id, adjective, animal, number';

export const playerStore = {
  get: () => state,

  clearNotice: () => set({ notice: null }),

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** Loads the player row of the signed-in user (null = signed out). */
  async sync(userId, { force = false } = {}) {
    if (!supabaseConfigured) return;
    if (!userId) {
      syncing = null;
      if (state.status !== 'signedOut') set({ status: 'signedOut', userId: null, player: null });
      return;
    }
    if (!force && (syncing === userId || (state.userId === userId && state.status !== 'loading'))) return;
    syncing = userId;
    set({ status: 'loading', userId, player: null });
    const { data, error } = await supabase.from('players').select(PLAYER_FIELDS).eq('id', userId).maybeSingle();
    if (syncing !== userId) return; // the user changed meanwhile
    syncing = null;
    if (error) {
      logger.error('Error loading player:', error);
      set({ status: 'error' });
      return;
    }
    set({ status: data ? 'ready' : 'needsPlayer', player: data ?? null, notice: null });
  },

  /** Creates the player (first visit) or changes the nickname. Returns 'ok' | 'taken' | 'error'. */
  async save(nickname) {
    const { userId, player } = state;
    if (!userId) return 'error';
    const fields = { adjective: nickname.adjective, animal: nickname.animal, number: nickname.number };
    const query = player
      ? supabase.from('players').update(fields).eq('id', userId)
      : supabase.from('players').insert([{ id: userId, ...fields }]);
    const { error } = await query;
    if (error) {
      if (error.code === '23505') return 'taken'; // nickname already used
      logger.error('Error saving player:', error);
      return 'error';
    }
    set({ status: 'ready', player: { id: userId, ...fields } });
    return 'ok';
  },

  async signInWithProvider({ provider, scopes }, returnTo) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: authRedirectUrl(returnTo), ...(scopes ? { scopes } : {}) },
    });
    if (error) logger.error('OAuth sign-in error:', error);
    return !error;
  },

  /**
   * Emails a sign-in link (and a 6-digit code, if the email template includes it).
   * Returns { status: 'ok' | 'cooldown' | 'hourly' | 'error', seconds? }.
   * Supabase answers 429 for two different limits: the per-address wait between emails
   * ("…only request this after 37 seconds") and the project's emails-per-hour cap
   * (only 2 an hour with the built-in sender, until custom SMTP is set up).
   */
  async sendEmailCode(email, returnTo) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: authRedirectUrl(returnTo) },
    });
    if (!error) return { status: 'ok' };
    logger.error('Email sign-in error:', error);
    if (error.status !== 429 && !/rate limit/i.test(error.message || '')) return { status: 'error' };
    const wait = /after (\d+) seconds?/i.exec(error.message || '');
    return wait ? { status: 'cooldown', seconds: Number(wait[1]) } : { status: 'hourly' };
  },

  async verifyEmailCode(email, token) {
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
    return !error;
  },

  async signOut() {
    await supabase.auth.signOut();
  },

  /** Deletes the account, the player and all scores. */
  async deleteAccount() {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      logger.error('Error deleting account:', error);
      return false;
    }
    await supabase.auth.signOut();
    return true;
  },
};
