// Clave estable de una frase hablada: el nombre de su audio pregrabado.
// La usan la web (src/lib/voice/player.js) y el inventario (scripts/voice/inventory.mjs),
// así que cualquier cambio aquí obliga a regenerar todos los audios.

/** Texto normalizado: mismo texto, misma clave (Unicode NFC, espacios simples, sin bordes). */
export const normalizeText = (text) => String(text ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

// cyrb53: hash de 53 bits, rápido y con muy pocas colisiones para unos miles de frases.
const cyrb53 = (str, seed = 0) => {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
};

/** "¡Muy bien!" → "0f3a9c41d2b7e" (14 caracteres hex). */
export const voiceKey = (text) => cyrb53(normalizeText(text)).toString(16).padStart(14, '0');
