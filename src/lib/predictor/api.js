import { supabase } from '../supabase';

/**
 * Client for the Predictator API (repo predictator-back), used by the admin panel.
 *
 * Every call carries the admin's Supabase session (Authorization: Bearer …); the API
 * asks Supabase whether that session belongs to an admin, so there is no key in the
 * browser. The API runs on a free host that sleeps when idle: the first call can take
 * up to a minute, hence the long timeout.
 */
const rawUrl = import.meta.env.VITE_PREDICTOR_API_URL || '';
export const predictorApiUrl = rawUrl.replace(/\/+$/, '');
export const predictorConfigured = Boolean(predictorApiUrl);

const TIMEOUT_MS = 90_000;

/** Error whose `code` is one of: notConfigured, noSession, forbidden, unreachable, server. */
export class PredictorError extends Error {
  constructor(code, status = 0) {
    super(code);
    this.name = 'PredictorError';
    this.code = code;
    this.status = status;
  }
}

const accessToken = async () => {
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
};

export const predictorFetch = async (path, { method = 'GET', params } = {}) => {
  if (!predictorConfigured) throw new PredictorError('notConfigured');
  const token = await accessToken();
  if (!token) throw new PredictorError('noSession');

  const url = new URL(predictorApiUrl + path);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
  } catch {
    throw new PredictorError('unreachable');
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401 || response.status === 403) throw new PredictorError('forbidden', response.status);
  if (!response.ok) throw new PredictorError('server', response.status);
  return response.json();
};

export const fetchOverview = (limit = 20) => predictorFetch('/admin/overview', { params: { limit } });

export const fetchPerformance = (days, horizonMinutes) =>
  predictorFetch('/admin/performance', { params: { days, horizon_minutes: horizonMinutes } });

export const setTrading = (enabled) =>
  predictorFetch(`/admin/trading/${enabled ? 'enable' : 'disable'}`, { method: 'POST' });

export const runPipeline = () => predictorFetch('/admin/run-pipeline', { method: 'POST' });
