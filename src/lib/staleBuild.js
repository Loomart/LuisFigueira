// Tras un despliegue nuevo, los trozos (chunks) del build anterior dejan de
// existir. Una pestaña abierta antes (o un index.html en caché) pide el trozo
// viejo, recibe 404 y la importación falla: p. ej. al pulsar FR el francés no
// llega y todo se queda en inglés. Recargar trae el index.html nuevo, que apunta
// a los trozos buenos. Como mucho una recarga cada 30 s, para no entrar en bucle
// si el fallo es otro (sin conexión). La marca es solo técnica, en sessionStorage.
const KEY = 'site.staleReload';

export const reloadForNewVersion = () => {
  try {
    const last = Number(sessionStorage.getItem(KEY)) || 0;
    if (Date.now() - last < 30000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
};
