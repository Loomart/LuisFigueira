import { supabase } from '../supabase';

/**
 * Client for the genealogy API (repo genealogia-api), which searches WikiTree.
 *
 * Every call carries the visitor's Supabase session (Authorization: Bearer …); the API
 * asks Supabase whether it belongs to an account. The API runs on a free host that
 * sleeps when idle: the first call can take up to a minute, hence the long timeout.
 */
const rawUrl = import.meta.env.VITE_GENEALOGY_API_URL || '';
export const genealogyApiUrl = rawUrl.replace(/\/+$/, '');
export const genealogyConfigured = Boolean(genealogyApiUrl);

const TIMEOUT_MS = 90_000;

/** Error whose `code` is one of: notConfigured, forbidden, unreachable, source, server. */
export class GenealogyError extends Error {
  constructor(code, status = 0) {
    super(code);
    this.name = 'GenealogyError';
    this.code = code;
    this.status = status;
  }
}

const accessToken = async () => {
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
};

const genealogyFetch = async (path, params) => {
  if (!genealogyConfigured) throw new GenealogyError('notConfigured');
  const token = await accessToken();

  const url = new URL(genealogyApiUrl + path);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: controller.signal,
    });
  } catch {
    throw new GenealogyError('unreachable');
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401 || response.status === 403) throw new GenealogyError('forbidden', response.status);
  if (response.status === 502) throw new GenealogyError('source', response.status);
  if (!response.ok) throw new GenealogyError('server', response.status);
  return response.json();
};

/** → { total, inicio, limite, personas: [...] } */
export const searchPeople = ({ firstName, lastName, place, limit = 20, start = 0 }) =>
  genealogyFetch('/api/personas', {
    nombre: firstName,
    apellido: lastName,
    lugar: place,
    limite: limit,
    inicio: start,
  });

/** → the person and their ancestors; `padreId` / `madreId` point to another entry's `id`. */
export const fetchAncestors = (key, generations = 4) =>
  genealogyFetch(`/api/personas/${encodeURIComponent(key)}/antepasados`, { generaciones: generations });
