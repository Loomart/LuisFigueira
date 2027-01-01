// Tiempo que cada visita pasa en cada sección (solo con la pestaña visible).
// Se guarda en Supabase con la función track_time() (supabase/page_time.sql) y se lee
// en el panel privado, pestaña «Visitas». El identificador de visita vive solo en la
// memoria de la pestaña: no hay cookie ni almacenamiento, y recargar empieza otra.
// Si la persona ha iniciado sesión, Supabase añade el id de su cuenta (lo explica la
// política de privacidad). Sin claves de Supabase no hace nada.

import { supabase, supabaseConfigured } from './supabase';

const URL = import.meta.env.VITE_SUPABASE_URL;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Ruta -> sección. Mantén la lista en sintonía con supabase/page_time.sql.
const PATHS = {
  '/': 'about',
  '/portfolio': 'portfolio',
  '/cv': 'cv',
  '/certificaciones': 'certifications',
  '/ia': 'ai',
  '/musica': 'music',
  '/agricultura': 'agriculture',
  '/gasolineras': 'fuel',
  '/construccion': 'building',
  '/formula1': 'f1',
  '/contacto': 'contact',
  '/games': 'games',
  '/cuentos': 'stories',
  '/crypto': 'crypto',
  '/genealogia': 'genealogy',
  '/privacidad': 'privacy',
};
const IGNORED = [/^\/panel-privado-8743/, /^\/montimel-preview\//];
const FLUSH_MS = 30000;
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export const sectionOf = (path) => PATHS[path.replace(/\/+$/, '') || '/'] || 'other';

const uuid = () => (crypto.randomUUID
  ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

const enabled = () => {
  if (!supabaseConfigured || typeof window === 'undefined') return false;
  if (LOCAL_HOSTS.includes(window.location.hostname)) return false;
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return false;
  return true;
};

let sessionId = null;
let token = null;
let section = null;
let detail = '';
let mark = null; // cuándo empezó a contar el tramo actual (null = pausado)
let timer = null;
let started = false;

const send = (sec, det, seconds) => {
  if (!sessionId || seconds < 1) return;
  try {
    fetch(`${URL}/rest/v1/rpc/track_time`, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        apikey: ANON,
        Authorization: `Bearer ${token || ANON}`,
      },
      body: JSON.stringify({ p_session: sessionId, p_section: sec, p_detail: det, p_seconds: seconds }),
    }).catch(() => {});
  } catch { /* sin red: se pierde ese tramo */ }
};

const flush = () => {
  if (!section || mark === null) return;
  const now = Date.now();
  const seconds = Math.round((now - mark) / 1000);
  mark = now;
  send(section, detail, Math.min(seconds, 120));
};

const resume = () => { if (section && document.visibilityState === 'visible') mark = Date.now(); };

const start = () => {
  if (started) return;
  started = true;
  sessionId = uuid();
  supabase.auth.getSession().then(({ data }) => { token = data?.session?.access_token || token; }).catch(() => {});
  supabase.auth.onAuthStateChange((_e, s) => { token = s?.access_token || null; });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { flush(); mark = null; } else resume();
  });
  window.addEventListener('pagehide', () => { flush(); mark = null; });
  timer = setInterval(flush, FLUSH_MS);
};

/** Se llama en cada cambio de ruta. */
export const trackSection = (path) => {
  if (!enabled()) return;
  if (IGNORED.some((re) => re.test(path))) { flush(); section = null; mark = null; return; }
  start();
  const next = sectionOf(path);
  if (next === section) return;
  flush();
  section = next;
  detail = '';
  resume();
};

/** Juego abierto ahora ('' = ninguno), aunque la medición esté desactivada. */
let openDetail = '';
export const currentDetail = () => openDetail;

/** Dentro de una sección, el detalle (p. ej. el juego abierto). '' = ninguno. */
export const trackDetail = (value) => {
  const clean = String(value || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  openDetail = clean; // también sin medición: lo usa el aviso de incidencias
  if (!enabled() || !section) return;
  if (clean === detail) return;
  flush();
  detail = clean;
  resume();
};

export const stopActivity = () => { if (timer) clearInterval(timer); };
