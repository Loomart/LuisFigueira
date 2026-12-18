// Cómo se trocea una frase hablada para reproducirla con audios pregrabados.
// Lo usan la web (al hablar) y el inventario (scripts/voice/inventory.mjs, al decidir qué grabar),
// así que las dos partes siempre trocean igual.
//
// Orden en que la web busca audio para una frase (src/lib/voice/player.js):
//  1. La frase entera.
//  2. Sus oraciones, una tras otra ("¡Sí! La vaca hace muu." → "¡Sí!" + "La vaca hace muu.").
//  3. Sus trozos (`parts`), cuando el juego los da: frases con demasiadas combinaciones
//     (parejas de dibujos, puntuaciones) se graban por piezas y se encadenan.
// Si falta cualquier pieza, se usa la voz del navegador para la frase entera.

import { normalizeText } from './key.js';

/** Parte un texto en oraciones (después de . ! ? … seguidos de espacio). "¡" y "¿" van con la siguiente. */
export const splitSentences = (text) =>
  normalizeText(text)
    .split(/(?<=[.!?…])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);

// Un trozo solo cuenta si tiene alguna letra o número (fuera "!", ":", "." sueltos).
const speakable = (s) => /[\p{L}\p{N}]/u.test(s);

/* ------------------------------------------------------------------ números en palabras */

const ES_0_29 = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
  'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const ES_TENS = { 3: 'treinta', 4: 'cuarenta', 5: 'cincuenta', 6: 'sesenta', 7: 'setenta', 8: 'ochenta', 9: 'noventa' };
const ES_HUNDREDS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

const EN_0_19 = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = { 2: 'twenty', 3: 'thirty', 4: 'forty', 5: 'fifty', 6: 'sixty', 7: 'seventy', 8: 'eighty', 9: 'ninety' };

// Portugués de Portugal (dezasseis, dezanove).
const PT_0_19 = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez',
  'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'];
const PT_TENS = { 2: 'vinte', 3: 'trinta', 4: 'quarenta', 5: 'cinquenta', 6: 'sessenta', 7: 'setenta', 8: 'oitenta', 9: 'noventa' };
const PT_HUNDREDS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

const FR_0_16 = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const FR_TENS = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante' };

const below100 = {
  es: (n) => {
    if (n < 30) return ES_0_29[n];
    const u = n % 10;
    return u ? `${ES_TENS[Math.floor(n / 10)]} y ${ES_0_29[u]}` : ES_TENS[n / 10];
  },
  en: (n) => {
    if (n < 20) return EN_0_19[n];
    const u = n % 10;
    return u ? `${EN_TENS[Math.floor(n / 10)]}-${EN_0_19[u]}` : EN_TENS[n / 10];
  },
  pt: (n) => {
    if (n < 20) return PT_0_19[n];
    const u = n % 10;
    return u ? `${PT_TENS[Math.floor(n / 10)]} e ${PT_0_19[u]}` : PT_TENS[n / 10];
  },
  fr: (n) => {
    if (n <= 16) return FR_0_16[n];
    if (n < 20) return `dix-${FR_0_16[n - 10]}`;
    if (n < 70) {
      const u = n % 10;
      const tens = FR_TENS[Math.floor(n / 10)];
      if (!u) return tens;
      return u === 1 ? `${tens} et un` : `${tens}-${FR_0_16[u]}`;
    }
    if (n < 80) return n === 71 ? 'soixante et onze' : `soixante-${below100.fr(n - 60)}`;
    if (n === 80) return 'quatre-vingts';
    return `quatre-vingt-${below100.fr(n - 80)}`;
  },
};

// Centenas: [forma suelta (300), forma seguida de más número (300 + algo)].
const hundredsWord = {
  es: (h) => (h === 1 ? ['cien', 'ciento'] : [ES_HUNDREDS[h], ES_HUNDREDS[h]]),
  en: (h) => [`${EN_0_19[h]} hundred`, `${EN_0_19[h]} hundred`],
  pt: (h) => (h === 1 ? ['cem', 'cento e'] : [PT_HUNDREDS[h], `${PT_HUNDREDS[h]} e`]),
  fr: (h) => (h === 1 ? ['cent', 'cent'] : [`${FR_0_16[h]} cents`, `${FR_0_16[h]} cent`]),
};

// Millares (1-9): [forma suelta, forma seguida de más número].
const thousandsWord = {
  es: (k) => { const w = k === 1 ? 'mil' : `${ES_0_29[k]} mil`; return [w, w]; },
  en: (k) => { const w = `${EN_0_19[k]} thousand`; return [w, w]; },
  pt: (k) => { const w = k === 1 ? 'mil' : `${PT_0_19[k]} mil`; return [w, w]; },
  fr: (k) => { const w = k === 1 ? 'mille' : `${FR_0_16[k]} mille`; return [w, w]; },
};

export const NUMBER_LANGS = Object.keys(below100);
export const MAX_SPELLED = 9999;

/**
 * Un número (0-9999) en trozos que se graban una sola vez y se encadenan:
 * 357 → ['trescientos', 'cincuenta y siete']. Con estos trozos bastan unos 120 audios
 * por idioma para decir cualquier puntuación. Fuera de rango: [String(n)].
 */
export const numberParts = (n, lang) => {
  const words = below100[lang];
  if (!words || !Number.isInteger(n) || n < 0 || n > MAX_SPELLED) return [String(n)];
  if (n < 100) return [words(n)];
  const parts = [];
  let rest = n;
  if (rest >= 1000) {
    const k = Math.floor(rest / 1000);
    rest %= 1000;
    // Portugués: "mil e cem", "dois mil e cinquenta" (resto < 100 o centenas justas).
    const joinE = lang === 'pt' && rest > 0 && (rest < 100 || rest % 100 === 0);
    const [bare, joined] = thousandsWord[lang](k);
    parts.push(rest ? (joinE ? `${joined} e` : joined) : bare);
  }
  if (rest >= 100) {
    const h = Math.floor(rest / 100);
    rest %= 100;
    const [bare, joined] = hundredsWord[lang](h);
    parts.push(rest ? joined : bare);
  }
  if (rest > 0) parts.push(words(rest));
  return parts;
};

/** Un número en palabras, de una pieza: 23 → "veintitrés". Por encima de 99 une los trozos con espacios. */
export const numberWord = (n, lang) => numberParts(n, lang).join(' ');

/* ------------------------------------------------------------------ frases por trozos */

const SENTINEL = '\u0001';

/**
 * Plantilla i18n sin rellenar, con el plural ya elegido: "¡Has conseguido {{count}} puntos!".
 * Los huecos quedan como \u0001nombre\u0001.
 */
const rawTemplate = (t, key, params) =>
  t(key, { ...params, interpolation: { prefix: '\u0002\u0002', suffix: '\u0003\u0003' } })
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, name) => `${SENTINEL}${name}${SENTINEL}`);

/**
 * Texto de una frase de un juego y, si hace falta, sus trozos para encadenar audios.
 *  - `cut: 'pair'`: en cada oración con varios huecos corta tras cada hueco menos el último:
 *    "{{A}} y {{b}}." → ["Manzana roja", "y manzana verde."] (parejas de dibujos).
 *  - `numbers: ['count']`: esos huecos se dicen con numberParts, en trozos aparte:
 *    "¡Has conseguido {{count}} puntos!" → ["¡Has conseguido", "trescientos", "cincuenta y siete", "puntos!"].
 * Sin `cut` ni `numbers` devuelve solo { text }.
 */
export const voiceLine = ({ t, lang }, key, params = {}, { cut, numbers = [] } = {}) => {
  const text = t(key, params);
  if (!cut && !numbers.length) return { text };
  const value = (name) => {
    const v = params[name];
    return v === undefined || v === null ? '' : String(v);
  };
  const parts = [];
  splitSentences(rawTemplate(t, key, params)).forEach((sentence) => {
    // Trozos de la oración: texto suelto y huecos (los impares de split son nombres de hueco).
    const bits = sentence.split(SENTINEL);
    const holes = bits.filter((_, i) => i % 2 === 1);
    let buf = '';
    let seen = 0;
    const flush = () => {
      const s = normalizeText(buf);
      if (speakable(s)) parts.push(s);
      buf = '';
    };
    bits.forEach((bit, i) => {
      if (i % 2 === 0) { buf += bit; return; }
      seen += 1;
      if (numbers.includes(bit)) {
        flush();
        numberParts(Number(params[bit]), lang).forEach((p) => parts.push(p));
        return;
      }
      buf += value(bit);
      if (cut === 'pair' && seen < holes.length) flush();
    });
    flush();
  });
  return { text, parts };
};
