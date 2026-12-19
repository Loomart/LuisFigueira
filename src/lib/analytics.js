// Estadísticas de visitas con GoatCounter (https://www.goatcounter.com): sin cookies,
// sin identificadores ni huella del navegador, y sin guardar la dirección IP completa.
// Cada visita se envía como una imagen de 1 píxel, así que no hace falta cargar ningún
// script externo ni tocar la CSP (`img-src` ya permite https:).
// Solo funciona si se define VITE_GOATCOUNTER_CODE (el subdominio de goatcounter.com).

// Acepta el código solo («miweb») o la dirección que enseña GoatCounter
// («https://miweb.goatcounter.com/count»): en los dos casos sale «miweb».
const RAW = (import.meta.env.VITE_GOATCOUNTER_CODE || '').trim().toLowerCase();
const CODE = (RAW.match(/^(?:https?:\/\/)?([a-z0-9-]+)\.goatcounter\.com/) || [])[1] || RAW;
const VALID_CODE = /^[a-z0-9][a-z0-9-]{0,62}$/.test(CODE);

// Páginas que no se cuentan: el panel privado y la copia de Montimel.
const IGNORED = [/^\/panel-privado-8743/, /^\/montimel-preview\//];

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export const analyticsEnabled = () => {
  if (!VALID_CODE || typeof window === 'undefined') return false;
  if (LOCAL_HOSTS.includes(window.location.hostname)) return false;
  // Respeta «No rastrear» del navegador.
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return false;
  return true;
};

let lastPath = null;

export const trackPageview = (path) => {
  if (!analyticsEnabled()) return;
  if (IGNORED.some((re) => re.test(path))) return;
  if (path === lastPath) return;
  lastPath = path;

  const params = new URLSearchParams({
    p: path,
    t: document.title || '',
    // Referencia externa solo en la primera visita de la sesión; dentro del sitio no hace falta.
    r: document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : '',
    s: [window.screen.width, window.screen.height, window.devicePixelRatio || 1].join(','),
    rnd: Math.random().toString(36).slice(2, 8),
  });
  const img = new Image(1, 1);
  img.referrerPolicy = 'no-referrer-when-downgrade';
  img.src = `https://${CODE}.goatcounter.com/count?${params.toString()}`;
};
