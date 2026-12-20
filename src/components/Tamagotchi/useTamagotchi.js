import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, supabaseConfigured } from '../../lib/supabase';
import { logger } from '../../lib/logger';
import { act, newPet, nextName, reborn, sanitize, setMute, setShell, tick } from '../../games/tamagotchi/engine';

const TICK_MS = 15000;
const SAVE_MS = 1500;

/**
 * La mascota de la cuenta: se lee de la tabla `tamagotchi` (supabase/tamagotchi.sql), se hace avanzar con el
 * reloj y se guarda en la cuenta tras cada cuidado y cada minuto. Sin sesión o sin Supabase no hay mascota.
 * status: 'off' | 'loading' | 'ready' | 'error'
 */
export function useTamagotchi(userId) {
  const [status, setStatus] = useState('off');
  const [pet, setPet] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const petRef = useRef(null);
  const dirty = useRef(false);
  const saveTimer = useRef(null);

  const commit = useCallback((next, save = true) => {
    petRef.current = next;
    setPet(next);
    if (save) dirty.current = true;
  }, []);

  const flush = useCallback(async () => {
    clearTimeout(saveTimer.current);
    if (!dirty.current || !petRef.current || !userId) return;
    dirty.current = false;
    const { error } = await supabase
      .from('tamagotchi')
      .upsert({ user_id: userId, data: petRef.current, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) { dirty.current = true; logger.warn('Tamagotchi not saved:', error.message); }
  }, [userId]);

  const scheduleSave = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, SAVE_MS);
  }, [flush]);

  // Carga (o adopta un huevo la primera vez).
  useEffect(() => {
    petRef.current = null;
    dirty.current = false;
    if (!userId || !supabaseConfigured) { setStatus('off'); setPet(null); return undefined; }
    let alive = true;
    setStatus('loading');
    (async () => {
      const { data, error } = await supabase.from('tamagotchi').select('data').eq('user_id', userId).maybeSingle();
      if (!alive) return;
      if (error) { logger.warn('Tamagotchi not loaded:', error.message); setStatus('error'); return; }
      const t = Date.now();
      const saved = sanitize(data?.data);
      commit(saved ? tick(saved, t, false) : newPet(t), true);
      setNow(t);
      setStatus('ready');
      scheduleSave();
    })();
    return () => { alive = false; };
  }, [userId, commit, scheduleSave]);

  // Reloj: avanza la simulación y guarda cada minuto aprox.
  useEffect(() => {
    if (status !== 'ready') return undefined;
    let n = 0;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (!petRef.current) return;
      commit(tick(petRef.current, t, true), false);
      n += 1;
      if (n % 4 === 0) { dirty.current = true; scheduleSave(); }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [status, commit, scheduleSave]);

  // Al ocultar la pestaña se guarda; al volver se avanza lo que pasó (y se toma lo más reciente de la cuenta).
  useEffect(() => {
    if (status !== 'ready') return undefined;
    const onVis = async () => {
      if (document.visibilityState === 'hidden') { dirty.current = true; flush(); return; }
      const { data } = await supabase.from('tamagotchi').select('data').eq('user_id', userId).maybeSingle();
      const remote = sanitize(data?.data);
      const local = petRef.current;
      const t = Date.now();
      const best = remote && (!local || remote.at > local.at || remote.born !== local.born) ? remote : local;
      if (best) commit(tick(best, t, false), false);
      setNow(t);
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', flush); };
  }, [status, userId, flush, commit]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  /** Cuida a la mascota. Devuelve { ok, reason }. */
  const care = useCallback((action, extra) => {
    const t = Date.now();
    const current = tick(petRef.current, t, true);
    const res = act(current, action, t, extra);
    commit(res.pet, true);
    setNow(t);
    if (res.ok) scheduleSave();
    return res;
  }, [commit, scheduleSave]);

  const restart = useCallback(() => {
    const t = Date.now();
    commit(reborn(petRef.current, t), true);
    setNow(t);
    scheduleSave();
  }, [commit, scheduleSave]);

  const paint = useCallback((shell) => {
    commit(setShell(petRef.current, shell), true);
    scheduleSave();
  }, [commit, scheduleSave]);

  const rename = useCallback(() => {
    commit(nextName(petRef.current), true);
    scheduleSave();
  }, [commit, scheduleSave]);

  const toggleMute = useCallback(() => {
    commit(setMute(petRef.current, !petRef.current.mute), true);
    scheduleSave();
  }, [commit, scheduleSave]);

  return { status, pet, now, care, restart, paint, rename, toggleMute };
}
