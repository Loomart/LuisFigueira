import { useCallback, useEffect, useRef, useState } from 'react';
import { logger } from '../../../lib/logger';
import {
  fetchOverview, fetchPerformance, predictorConfigured, runPipeline, setTrading,
} from '../../../lib/predictor/api';

// The API sleeps when idle; after this long without an answer we say it is waking up.
const WAKING_AFTER_MS = 4000;

/**
 * Data and actions of the Predictor section. `enabled` must come from the REAL role
 * (the API checks it again). `error` is '' or a code from PredictorError
 * (notConfigured, noSession, forbidden, unreachable, server).
 */
export const usePredictor = (enabled) => {
  const [overview, setOverview] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [days, setDays] = useState(14);
  const [horizon, setHorizon] = useState(60);
  const [loading, setLoading] = useState(false);
  const [waking, setWaking] = useState(false);
  const [error, setError] = useState(enabled && !predictorConfigured ? 'notConfigured' : '');
  const [busy, setBusy] = useState(''); // '', 'trading' or 'pipeline'
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!predictorConfigured) { setError('notConfigured'); return; }
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    const wakingTimer = setTimeout(() => { if (requestId.current === id) setWaking(true); }, WAKING_AFTER_MS);
    try {
      const [nextOverview, nextPerformance] = await Promise.all([
        fetchOverview(),
        fetchPerformance(days, horizon),
      ]);
      if (requestId.current !== id) return;
      setOverview(nextOverview);
      setPerformance(nextPerformance);
    } catch (err) {
      if (requestId.current !== id) return;
      logger.error('Predictor load failed:', err);
      setError(err?.code || 'server');
    } finally {
      clearTimeout(wakingTimer);
      if (requestId.current === id) { setLoading(false); setWaking(false); }
    }
  }, [days, horizon]);

  useEffect(() => {
    if (enabled) load();
    else { requestId.current += 1; setOverview(null); setPerformance(null); }
  }, [enabled, load]);

  /** Both return true on success. */
  const toggleTrading = useCallback(async (next) => {
    setBusy('trading');
    try {
      const result = await setTrading(next);
      setOverview((prev) => (prev ? { ...prev, trading_enabled: Boolean(result.enabled) } : prev));
      return true;
    } catch (err) {
      logger.error('Predictor trading switch failed:', err);
      return false;
    } finally {
      setBusy('');
    }
  }, []);

  const runNow = useCallback(async () => {
    setBusy('pipeline');
    try {
      await runPipeline();
      await load();
      return true;
    } catch (err) {
      logger.error('Predictor manual run failed:', err);
      return false;
    } finally {
      setBusy('');
    }
  }, [load]);

  return {
    overview, performance, loading, waking, error, busy,
    days, setDays, horizon, setHorizon,
    reload: load, toggleTrading, runNow,
  };
};
