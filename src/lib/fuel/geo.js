/** Distancias y zonas a pedir alrededor de un punto. El punto no sale del navegador: solo la zona. */
import { DISTRICT_CELLS } from './districts.js';
import { CELL, PROVINCE_CELLS } from './provinces.js';

const RAD = Math.PI / 180;
/** Kilómetros en línea recta. */
export const distance = (a, b) => {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2
    + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Celdas [fila, columna] de `size` grados a menos de `km` del punto. */
export const cellsNear = (p, km, size) => {
  const dLat = km / 110.5; const dLon = km / (111.3 * Math.cos(p.lat * RAD));
  const out = [];
  for (let y = Math.floor((p.lat - dLat) / size); y <= Math.floor((p.lat + dLat) / size); y++) {
    for (let x = Math.floor((p.lon - dLon) / size); x <= Math.floor((p.lon + dLon) / size); x++) {
      const near = { lat: clamp(p.lat, y * size, (y + 1) * size), lon: clamp(p.lon, x * size, (x + 1) * size) };
      if (distance(p, near) <= km) out.push([y, x]);
    }
  }
  return out;
};

const invert = (areas) => {
  const byCell = {};
  for (const [code, rows] of Object.entries(areas)) {
    for (const row of rows.split(' ')) {
      const [y, runs] = row.split(':');
      for (const run of runs.split(',')) {
        const [a, b = a] = run.split('_').map(Number);
        for (let x = a; x <= b; x++) (byCell[`${y},${x}`] ||= []).push(code);
      }
    }
  }
  return byCell;
};
let provinces = null; let districts = null;
const areasNear = (byCell, p, km) => [...new Set(cellsNear(p, km, CELL).flatMap(([y, x]) => byCell[`${y},${x}`] || []))].sort();
/** Códigos de las provincias españolas que pueden tener algo a menos de `km` del punto. */
export const provincesNear = (p, km) => areasNear(provinces ||= invert(PROVINCE_CELLS), p, km);
/** Distritos portugueses. Solo se conocen las celdas con gasolineras: se mira 10 km más allá por si abre una nueva. */
export const districtsNear = (p, km) => areasNear(districts ||= invert(DISTRICT_CELLS), p, km + 10);

/** Casillas de 1° en las que se reparten los puntos de recarga. */
export const tileOf = (p) => `${Math.floor(p.lat)}_${Math.floor(p.lon)}`;
export const tilesNear = (p, km) => cellsNear(p, km, 1).map(([y, x]) => `${y}_${x}`);

/** Enlaces que abren la ruta en coche desde donde esté la persona. */
export const routesTo = ({ lat, lon }) => ({
  google: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=driving`,
  apple: `https://maps.apple.com/?daddr=${lat},${lon}&dirflg=d`,
  waze: `https://www.waze.com/ul?ll=${lat},${lon}&navigate=yes`,
});
