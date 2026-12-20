// Partidas guardadas del puzzle: solo en este navegador.
// Con consentimiento de preferencias, en IndexedDB (base `jigsaw`, almacén `saves`), así que se
// pueden seguir tras cerrar la página. Sin él, en memoria mientras la página siga abierta.
// Cada partida lleva la imagen (la foto recortada como JPEG, o el id del dibujo de inicio),
// la semilla del corte y dónde está cada grupo de piezas. Se borra al terminar el puzzle.

const DB = 'jigsaw';
const STORE = 'saves';
export const MAX_SAVES = 6;

const memory = new Map();

let dbPromise = null;
const openDb = () => {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('idb')); return; }
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch((e) => { dbPromise = null; throw e; });
  }
  return dbPromise;
};

const run = async (mode, fn) => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

const byDate = (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0);

/** Partidas guardadas, la más reciente primero. */
export const listSaves = async (canPersist) => {
  const mem = [...memory.values()];
  if (!canPersist) return mem.sort(byDate);
  try {
    const stored = (await run('readonly', (s) => s.getAll())) || [];
    const ids = new Set(stored.map((s) => s.id));
    return [...stored, ...mem.filter((m) => !ids.has(m.id))].sort(byDate);
  } catch {
    return mem.sort(byDate);
  }
};

export const putSave = async (save, canPersist) => {
  memory.set(save.id, save);
  // Solo las más recientes.
  const all = await listSaves(canPersist);
  const extra = all.slice(MAX_SAVES).map((s) => s.id);
  extra.forEach((id) => memory.delete(id));
  if (!canPersist) return;
  try {
    await run('readwrite', (s) => { const r = s.put(save); extra.forEach((id) => s.delete(id)); return r; });
    memory.delete(save.id); // ya está en el navegador
  } catch { /* se queda en memoria */ }
};

export const deleteSave = async (id, canPersist) => {
  memory.delete(id);
  if (!canPersist) return;
  try { await run('readwrite', (s) => s.delete(id)); } catch { /* no-op */ }
};

/** Borra todas las partidas (al cambiar de cuenta en el mismo navegador). */
export const clearSaves = async () => {
  memory.clear();
  if (typeof indexedDB === 'undefined') return;
  try { await run('readwrite', (s) => s.clear()); } catch { /* no-op */ }
};
