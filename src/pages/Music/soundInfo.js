import { BUILTIN, isBuiltin } from '../../music/beatMaker/model';
import { builtinSamples, peaksOf, RATE } from '../../music/beatMaker/sounds';
import { memory } from '../../music/beatMaker/storage';

const GROUP = new Map(BUILTIN.map((s) => [s.id, s.group]));
const buffers = new Map();

/** AudioBuffer de un sonido incluido o subido, o null. */
export const getBuffer = (id) => {
  if (!isBuiltin(id)) return memory.samples.get(id)?.buffer || null;
  if (!buffers.has(id)) {
    const data = builtinSamples(id);
    const buffer = new AudioBuffer({ length: data.length, numberOfChannels: 1, sampleRate: RATE });
    buffer.copyToChannel(data, 0);
    buffers.set(id, buffer);
  }
  return buffers.get(id);
};

export const secsOf = (id) => getBuffer(id)?.duration || 0.5;
export const groupOf = (id) => GROUP.get(id) || 'own';
export const nameOf = (id, t) => (isBuiltin(id) ? t(`musicPage.sounds.${id}`) : memory.samples.get(id)?.name || '—');

const waves = new Map();
/**
 * Dibujo de la onda como imagen de fondo. `fill` es la parte del ancho que ocupa el sonido
 * (menos de 1 si después hay silencio hasta la siguiente repetición).
 */
export const waveImage = (id, fill = 1) => {
  const key = `${id}|${fill.toFixed(3)}`;
  if (!waves.has(key)) {
    const secs = secsOf(id);
    const bins = Math.min(240, Math.max(16, Math.round(secs * 30)));
    const peaks = peaksOf(getBuffer(id)?.getChannelData(0) || new Float32Array(1), bins);
    const top = peaks.map((p, i) => `${i},${(50 - p * 40).toFixed(1)}`);
    const low = peaks.map((p, i) => `${i},${(50 + p * 40).toFixed(1)}`).reverse();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${(bins / fill).toFixed(2)} 100" preserveAspectRatio="none"><path d="M${[...top, ...low].join('L')}Z" fill="rgba(16,18,28,.34)"/></svg>`;
    waves.set(key, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }
  return waves.get(key);
};
