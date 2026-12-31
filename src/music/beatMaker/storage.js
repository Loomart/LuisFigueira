// Dónde vive el proyecto del creador de ritmos. Nunca sale del navegador.
//  - En memoria siempre (sobrevive a cambiar de página dentro de la web).
//  - En IndexedDB (base `beatMaker`) solo con cookies de preferencias o cuenta iniciada (useCanPersist).
//    Los sonidos subidos se guardan como bytes, no como Blob (Safari), y solo los que usa el proyecto.
//  - En un archivo `.beat.json`, cuando la persona pulsa «Guardar proyecto»: lleva dentro los sonidos subidos.
import { isUploadId, sanitizeProject, usedSounds } from './model';
import { RATE } from './sounds';

const DB = 'beatMaker';
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_SOUND_SECONDS = 60;

/** Proyecto y sonidos subidos de esta visita: { project, samples: Map(id → { id, name, bytes, buffer }) }. */
export const memory = { project: null, samples: new Map() };

let dbPromise = null;
const openDb = () => {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('idb')); return; }
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('project');
        req.result.createObjectStore('samples', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch((e) => { dbPromise = null; throw e; });
  }
  return dbPromise;
};

const run = async (stores, mode, fn) => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const out = fn(tx);
    tx.oncomplete = () => resolve(out);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

/** Convierte los bytes de un archivo de audio en un AudioBuffer de como mucho un minuto. */
export const decode = async (bytes) => {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const full = await new Offline(1, 1, RATE).decodeAudioData(bytes.slice(0)); // se queda con la copia
  const max = Math.round(MAX_SOUND_SECONDS * full.sampleRate);
  if (full.length <= max) return full;
  const cut = new AudioBuffer({ length: max, numberOfChannels: Math.min(2, full.numberOfChannels), sampleRate: full.sampleRate });
  for (let c = 0; c < cut.numberOfChannels; c += 1) cut.copyToChannel(full.getChannelData(c).subarray(0, max), c);
  return cut;
};

const decodeAll = async (list) => {
  const out = new Map();
  for (const s of list) {
    if (!isUploadId(s?.id) || !s.bytes) continue;
    try {
      out.set(s.id, { id: s.id, name: String(s.name || '').slice(0, 60), bytes: s.bytes, buffer: await decode(s.bytes) });
    } catch { /* un sonido roto no impide abrir el resto */ }
  }
  return out;
};

/** Lo guardado en este navegador: { project, samples } o null. */
export const loadSaved = async () => {
  try {
    const reqs = await run(['project', 'samples'], 'readonly', (tx) => [tx.objectStore('project').get('current'), tx.objectStore('samples').getAll()]);
    if (!reqs[0].result) return null;
    const samples = await decodeAll(reqs[1].result);
    const project = sanitizeProject(reqs[0].result, (id) => samples.has(id));
    return project && { project, samples };
  } catch {
    return null;
  }
};

/** Guarda en este navegador. Devuelve si se pudo (sin sitio o en ventana privada puede fallar). */
export const saveNow = async (project, samples) => {
  try {
    const used = [...usedSounds(project)].filter((id) => samples.has(id));
    await run(['project', 'samples'], 'readwrite', (tx) => {
      tx.objectStore('project').put(project, 'current');
      const store = tx.objectStore('samples');
      const req = store.getAllKeys();
      req.onsuccess = () => {
        const stored = new Set(req.result);
        req.result.forEach((id) => { if (!used.includes(id)) store.delete(id); });
        used.forEach((id) => {
          if (stored.has(id)) return;
          const { name, bytes } = samples.get(id);
          store.put({ id, name, bytes });
        });
      };
    });
    return true;
  } catch {
    return false;
  }
};

/** Olvida todo (al cambiar de cuenta en el mismo navegador). */
export const clearBeats = async () => {
  memory.project = null;
  memory.samples = new Map();
  if (typeof indexedDB === 'undefined') return;
  try {
    await run(['project', 'samples'], 'readwrite', (tx) => { tx.objectStore('project').clear(); tx.objectStore('samples').clear(); });
  } catch { /* no-op */ }
};

const toBase64 = (bytes) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(new Blob([bytes]));
});
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;

/** Archivo del proyecto, con los sonidos subidos que usa. */
export const projectFile = async (project, samples) => {
  const list = [];
  for (const id of usedSounds(project)) {
    const s = samples.get(id);
    if (s) list.push({ id, name: s.name, data: await toBase64(s.bytes) });
  }
  return new Blob([JSON.stringify({ app: 'beat-maker', v: 1, project, samples: list })], { type: 'application/json' });
};

/** Lee un archivo de proyecto: { project, samples } o null si no es válido. */
export const readProjectFile = async (file) => {
  try {
    const data = JSON.parse(await file.text());
    if (data?.app !== 'beat-maker') return null;
    const samples = await decodeAll((data.samples || []).map((s) => ({ id: s.id, name: s.name, bytes: fromBase64(s.data) })));
    const project = sanitizeProject(data.project, (id) => samples.has(id));
    return project && { project, samples };
  } catch {
    return null;
  }
};
