// Partidas guardadas del puzzle: solo en este navegador.
// Con consentimiento de preferencias, en IndexedDB (base `jigsaw`, almacén `saves`), así que se
// pueden seguir tras cerrar la página. Sin él, en memoria mientras la página siga abierta.
// Cada partida lleva la imagen (la foto recortada como JPEG, o el id del dibujo de inicio),
// la semilla del corte y dónde está cada grupo de piezas. Se borra al terminar el puzzle.
// La foto se guarda como bytes (`photo: { bytes, type }`) y no como Blob: algunos navegadores (Safari,
// ventanas privadas) no guardan Blobs en IndexedDB y la partida se perdía entera.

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

// Los bytes de cada foto, para no volver a leer el Blob en cada guardado automático.
const bytesOf = new WeakMap();
const toStored = async (save) => {
  const { blob, ...rest } = save;
  if (!(typeof Blob !== 'undefined' && blob instanceof Blob)) return save;
  let bytes = bytesOf.get(blob);
  if (!bytes) {
    bytes = await blob.arrayBuffer();
    bytesOf.set(blob, bytes);
  }
  return { ...rest, photo: { bytes, type: blob.type || 'image/jpeg' } };
};

/** Blob de la foto de una partida guardada (nueva con bytes o antigua con Blob), o null. */
export const photoOf = (save) => {
  if (save?.photo?.bytes) return new Blob([save.photo.bytes], { type: save.photo.type || 'image/jpeg' });
  return save?.blob || null;
};

const prune = async (canPersist) => {
  const all = await listSaves(canPersist);
  const extra = all.slice(MAX_SAVES).map((s) => s.id);
  extra.forEach((id) => memory.delete(id));
  if (!canPersist || !extra.length) return;
  try { await run('readwrite', (s) => { extra.forEach((id) => s.delete(id)); }); } catch { /* no-op */ }
};

export const putSave = async (save, canPersist) => {
  memory.set(save.id, save);
  if (canPersist) {
    try {
      // Primero se escribe (puede ser al cerrar la página, con poco tiempo) y luego se recorta la lista.
      const stored = await toStored(save);
      await run('readwrite', (s) => s.put(stored));
      memory.delete(save.id); // ya está en el navegador
    } catch { /* se queda en memoria */ }
  }
  await prune(canPersist);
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
