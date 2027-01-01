/**
 * Soldadura casera de hierro y acero: del grueso de la pieza al electrodo o hilo, los amperios y cuánto se gasta.
 *
 * - Amperios del electrodo E6013 por diámetro: fichas de Lincoln Electric (6013 y Arcweld 6013), unidas.
 * - Inoxidable E308L: ficha de Lincoln INOX 308L. Se usa también para E309L.
 * - MAG: 1 A por milésima de pulgada (≈ 39 A/mm) y metros de hilo por amperio, guía de Miller Electric.
 * - Fundición: níquel, cordones de 2,5 cm (Inspenet).
 * - ESTIMACIONES: diámetro por grueso, amperios del electrodo de níquel, sección del cordón, metal que se aprovecha y
 *   tono de la careta (orden de la UNE-EN 379; la OSHA pide al menos 10 con electrodos de hasta 4 mm).
 */
export const METALS = ['steel', 'stainless', 'mixed', 'cast'];
export const PROCESSES = ['stick', 'mag'];
const AMPS = {
  steel: { 2: [50, 70], 2.5: [60, 90], 3.2: [100, 135], 4: [130, 180] },
  stainless: { 2: [35, 55], 2.5: [50, 75], 3.2: [70, 100], 4: [100, 140] },
  cast: { 2: [35, 55], 2.5: [50, 80], 3.2: [75, 110], 4: [100, 140] },
};
const FILLER = { steel: 'E6013', stainless: 'E308L', mixed: 'E309L', cast: 'ENi-CI' };
const WIRE = { steel: 'ER70S-6 (G3Si1)', stainless: 'ER308L', mixed: 'ER309L' };
const STICK_MM = { 2: 300, 2.5: 350, 3.2: 350, 4: 350 };
const STEEL = 7.85e-3; // g por mm³
export const WIRE_SPEED = { 0.8: 2 * 0.0254, 1: 1.6 * 0.0254 }; // m/min por amperio

/** Sección del cordón en mm²: en ángulo, garganta de 0,7 veces el grueso; a tope, la separación y el bisel en V. */
export const beadArea = (joint, t) => (joint === 'fillet' ? Math.max(2, 0.7 * t) ** 2 : t * 2 + (t > 4 ? t * t * 0.58 : 2));
const shade = (process, amps) => (process === 'mag' ? (amps <= 125 ? 11 : 12) : (amps <= 80 ? 10 : 11));

/** `thick` en mm (la pieza más fina), `length` de cordón en cm. */
export const weld = ({ process, metal, joint, thick, length }) => {
  if (!(thick > 0) || !(length > 0)) return null;
  const grams = beadArea(joint, thick) * length * 10 * STEEL;
  const notes = [];
  if (thick > 4) notes.push('bevel');
  if (thick > 10) notes.push('heavy');
  if (process === 'mag') {
    if (metal === 'cast') return { process, blocked: 'castMag' };
    const factor = metal === 'steel' ? 1 : 0.88;
    const wire = thick < 3.5 ? 0.8 : 1;
    const amps = Math.min(Math.max(30, 39.4 * thick * factor), wire === 0.8 ? 140 : 180);
    if (thick < 1) notes.push('thin');
    return { process, filler: WIRE[metal], size: wire, amps: [amps * 0.9, amps * 1.1], shade: shade(process, amps), grams: grams / 0.9, speed: amps * WIRE_SPEED[wire], notes };
  }
  const size = thick <= 2 ? 2 : thick <= 4 ? 2.5 : thick <= 8 ? 3.2 : 4;
  const table = AMPS[metal === 'mixed' ? 'stainless' : metal];
  const perRod = (Math.PI / 4) * size ** 2 * (STICK_MM[size] - 50) * STEEL * 0.9;
  if (thick < 1.5) notes.push('thinStick');
  return { process, filler: FILLER[metal], size, amps: table[size], shade: shade(process, table[size][1]), grams, rods: Math.max(1, Math.ceil((grams / perRod) * 1.1 - 1e-9)), notes };
};
