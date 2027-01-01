/**
 * Comprueba /gasolineras: textos en los cuatro idiomas, provincias alrededor de un punto, lectura de los
 * precios del Ministerio y del registro DATEX II con ejemplos inventados, y la calculadora de carga.
 */
import { readFileSync } from 'node:fs';
import { PLUGS, nearbyChargers, readSite } from '../../src/lib/fuel/chargers.js';
import { HOME_KW, PUBLIC_KW, chargePlan } from '../../src/lib/fuel/charging.js';
import { distance, districtsNear, provincesNear, routesTo, tilesNear } from '../../src/lib/fuel/geo.js';
import { PROVINCE_CELLS } from '../../src/lib/fuel/provinces.js';
import { readPostos } from '../../src/lib/fuel/portugal.js';
import { median, nearbyStations, readStations, tidy } from '../../src/lib/fuel/stations.js';
import { FUELS, VEHICLES } from '../../src/lib/fuel/vehicles.js';
import { groupTiles, readHours, readSiteXml, splitSites } from './data/parse.mjs';

const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// Textos.
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const texts = Object.fromEntries(['es', 'en', 'pt', 'fr'].map((l) => [l, Object.fromEntries(flat(JSON.parse(readFileSync(`src/i18n/locales/${l}/translation.json`, 'utf8')).fuel))]));
const vars = (s) => JSON.stringify((s?.match(/{{\w+}}/g) || []).sort());
for (const [lang, tree] of Object.entries(texts)) {
  check(Object.keys(tree).sort().join() === Object.keys(texts.es).sort().join(), `${lang}: claves distintas del español`);
  for (const [k, v] of Object.entries(tree)) check(typeof v === 'string' && v.trim() && vars(v) === vars(texts.es[k]), `${lang}: texto vacío o variables distintas en ${k}`);
  VEHICLES.forEach((v) => check(tree[`vehicles.${v.id}`], `${lang}: falta el vehículo ${v.id}`));
  Object.keys(FUELS).forEach((id) => check(tree[`fuels.${id}`], `${lang}: falta el combustible ${id}`));
  PLUGS.forEach((id) => check(tree[`plugs.${id}`], `${lang}: falta el conector ${id}`));
  [...HOME_KW, ...PUBLIC_KW].forEach((kw) => check(tree[`charging.presets.${String(kw).replace('.', '_')}`], `${lang}: falta la potencia ${kw}`));
}
VEHICLES.forEach((v) => {
  check(v.fuels.length || v.electric, `${v.id}: no puede repostar nada`);
  v.fuels.forEach((id) => check(FUELS[id], `${v.id}: combustible desconocido ${id}`));
});

// Provincias y distancias (centros de ciudades).
const MADRID = { lat: 40.4168, lon: -3.7038 };
check(Object.keys(PROVINCE_CELLS).length === 52, 'faltan provincias');
for (const [p, code] of [[MADRID, '28'], [{ lat: 41.387, lon: 2.17 }, '08'], [{ lat: 28.124, lon: -15.43 }, '35'], [{ lat: 28.468, lon: -16.25 }, '38'], [{ lat: 39.57, lon: 2.65 }, '07'], [{ lat: 35.889, lon: -5.32 }, '51'], [{ lat: 35.292, lon: -2.94 }, '52'], [{ lat: 37.389, lon: -5.984 }, '41'], [{ lat: 43.37, lon: -8.4 }, '15']]) {
  check(provincesNear(p, 5).includes(code), `la provincia ${code} no sale en su capital`);
}
check(provincesNear(MADRID, 50).includes('45') && provincesNear(MADRID, 50).length <= 8, 'Madrid a 50 km: provincias raras');
check(provincesNear({ lat: 48.85, lon: 2.35 }, 50).length === 0, 'París no es España');
check(near(distance(MADRID, { lat: 41.387, lon: 2.17 }), 505, 5), 'distancia Madrid-Barcelona');
const LISBON = { lat: 38.72, lon: -9.14 }; const BORDER = { lat: 37.215, lon: -7.405 }; // Ayamonte, junto al Guadiana
for (const [p, d] of [[LISBON, '11'], [{ lat: 41.15, lon: -8.61 }, '13'], [{ lat: 37.02, lon: -7.93 }, '8'], [{ lat: 41.806, lon: -6.757 }, '4'], [BORDER, '8']]) check(districtsNear(p, 5).includes(d), `el distrito ${d} no sale en su capital`);
check(provincesNear(BORDER, 10).includes('21') && provincesNear(LISBON, 25).length === 0 && districtsNear(MADRID, 50).length === 0, 'países mezclados');
check(tilesNear({ lat: 40.99, lon: -3.5 }, 10).includes('41_-4'), 'falta la casilla de al lado');
for (const url of Object.values(routesTo(MADRID))) check(new URL(url).protocol === 'https:' && url.includes('40.4168,-3.7038'), `ruta mal hecha: ${url}`);

// Precios del Ministerio (ejemplo inventado con los nombres de campo reales).
const row = (o) => ({ 'C.P.': '28001', Dirección: 'CALLE DE EJEMPLO, 1', Horario: 'L-D: 24H', Latitud: '40,420000', Localidad: 'MADRID', 'Longitud (WGS84)': '-3,700000', Municipio: 'Madrid', 'Precio Gasoleo A': '1,299', 'Precio Gasolina 95 E5': '1,459', 'Precio Gasolina 98 E5': '', 'Precio Gases licuados del petróleo': '', 'Tipo Venta': 'P', Rótulo: 'EJEMPLO', IDEESS: '1', ...o });
const rows = readStations({ ListaEESSPrecio: [
  row(), row({ IDEESS: '2', Latitud: '40,430000', 'Precio Gasolina 95 E5': '1,399', 'Precio Gases licuados del petróleo': '0,959' }),
  row({ IDEESS: '3', 'Tipo Venta': 'R' }), row({ IDEESS: '4', Latitud: '0,0', 'Longitud (WGS84)': '0,0' }),
  row({ IDEESS: '5', 'Precio Gasolina 95 E5': '0,001' }), row({ IDEESS: '6', Latitud: '41,500000' }),
] });
check(rows.map((r) => r.id).join() === '1,2,5,6', `estaciones leídas: ${rows.map((r) => r.id)}`);
check(rows[0].prices.g95 === 1.459 && rows[0].prices.diesel === 1.299 && !('g98' in rows[0].prices) && rows[1].prices.lpg === 0.959, 'precios mal leídos');
check(!('g95' in rows[2].prices), 'una errata de 0,001 € cuenta como precio');
check(rows[0].name === 'Ejemplo' && rows[0].address === 'Calle De Ejemplo, 1' && tidy('McX') === 'McX', 'nombres mal escritos');
const ask = { fuel: 'g95', radius: 10 };
check(nearbyStations(rows, MADRID, { ...ask, sort: 'price' }).map((r) => r.id).join() === '2,1', 'orden por precio');
check(nearbyStations(rows, MADRID, { ...ask, sort: 'near' }).map((r) => r.id).join() === '1,2', 'orden por distancia');
check(median([3, 1, 2]) === 2 && median([1, 2, 3, 4]) === 2.5 && median([]) === null, 'mediana');
let broken = false; try { readStations({}); } catch { broken = true; }
check(broken, 'una respuesta sin lista debe dar error');

// Precios de la DGEG (ejemplo inventado con los nombres de campo reales).
const posto = (o) => ({ Id: 1, Nome: 'POSTO EXEMPLO', Municipio: 'Lisboa', Preco: '1,699 €', Combustivel: 'Gasolina 98', DataAtualizacao: '2026-12-30 09:05', Distrito: 'Lisboa', Morada: 'Rua de Exemplo, 1', Localidade: 'Lisboa', Latitude: 38.72, Longitude: -9.14, ...o });
const postos = readPostos({ status: true, resultado: [posto(), posto({ Preco: '1,659 €' }), posto({ Id: 2, Preco: '0,001 €' }), posto({ Id: 3, Latitude: 0 })] }, 'g98');
check(postos.length === 1 && postos[0].prices.g98 === 1.659 && postos[0].date === '2026-12-30' && postos[0].name === 'Posto Exemplo', `postos mal leídos: ${JSON.stringify(postos)}`);

// Registro DATEX II (ejemplo inventado).
const plug = (type, w) => `<egi:connector><egi:connectorType>${type}</egi:connectorType><egi:maxPowerAtSocket>${w}</egi:maxPowerAtSocket></egi:connector>`;
const site = (id, lat) => `<egi:energyInfrastructureSite xsi:type="x" id="${id}" version="1"><fac:name><com:values><com:value lang="es">PUNTO &amp; EJEMPLO</com:value></com:values></fac:name>
<fac:operatingHours xsi:type="fac:OpenAllHours"><fac:label>24/7</fac:label></fac:operatingHours>
<fac:locationReference><loc:coordinatesForDisplay><loc:latitude>${lat}</loc:latitude><loc:longitude>-3.70</loc:longitude></loc:coordinatesForDisplay><loc:_locationReferenceExtension><loc:facilityLocation><locx:address><locx:postcode>28001</locx:postcode>
<locx:addressLine order="1"><locx:text><com:values><com:value>Dirección: CALLE DE EJEMPLO, 2</com:value></com:values></locx:text></locx:addressLine><locx:addressLine order="2"><locx:text><com:values><com:value>Municipio: MADRID</com:value></com:values></locx:text></locx:addressLine><locx:addressLine order="3"><locx:text><com:values><com:value>Provincia: Madrid</com:value></com:values></locx:text></locx:addressLine></locx:address></loc:facilityLocation></loc:_locationReferenceExtension></fac:locationReference>
<fac:operator><fac:name><com:values><com:value>Operador de ejemplo</com:value></com:values></fac:name></fac:operator>
<egi:energyInfrastructureStation><egi:refillPoint>${plug('iec62196T2COMBO', '150000.0')}${plug('chademo', 50000)}</egi:refillPoint><egi:refillPoint>${plug('iec62196T2', 22000)}</egi:refillPoint><egi:refillPoint>${plug('iec62196T2', 22000)}</egi:refillPoint></egi:energyInfrastructureStation></egi:energyInfrastructureSite>`;
const xml = `<?xml version="1.0"?><d2:payload><egi:energyInfrastructureTable>${site('A', 40.42)}${site('B', 40.45)}${site('C', 0)}</egi:energyInfrastructureTable></d2:payload>`;
const read = [];
for await (const s of splitSites(xml.match(/[\s\S]{1,97}/g))) read.push(readSiteXml(s));
check(read.length === 3 && read[2] === null, `puntos leídos: ${read.length}`);
const expected = ['A', 'Punto & Ejemplo', 'Calle De Ejemplo, 2', 'Madrid', 40.42, -3.7, 'Operador de ejemplo', '24H', [['ccs', 150, 1], ['chademo', 50, 1], ['t2', 22, 2]]];
check(JSON.stringify(read[0]) === JSON.stringify(expected), `punto mal leído: ${JSON.stringify(read[0])}`);
const all7 = (h) => ['Martes', 'Lunes', 'Miercoles', 'Domingo', 'Sabado', 'Viernes', 'Jueves'].map((d) => `${d} (${h})`).join(' ');
check(readHours(all7('00:00 - 23:59')) === '24H' && readHours(all7('00:00 - 00:00')) === '24H' && readHours('') === '', 'horario de todo el día');
check(readHours(`Martes (08:30 - 17:30) Lunes (08:30 - 17:30) Sábado (00:00 - 00:00) Domingo (00:00 - 23:59)`) === 'L-M: 08:30-17:30; D: 24H', 'horario por días');
const mobie = readSiteXml('<a:energyInfrastructureSite id="EXE-LSB-00001"><b:name><values><value>LSB-00001</value></values></b:name><b:operatingHours xsi:type="ns5:OpenAllHours"/><b:locationReference><c:address><c:city><values><value>Lisboa</value></values></c:city><c:addressLine order="0"><c:type>street</c:type><c:text><values><value>Rua de Exemplo, 2</value></values></c:text></c:addressLine></c:address><c:pointByCoordinates><c:pointCoordinates><c:latitude>38.7</c:latitude><c:longitude>-9.1</c:longitude></c:pointCoordinates></c:pointByCoordinates></b:locationReference><b:operator><b:name><values><value>Operador</value></values></b:name></b:operator><a:refillPoint><a:connector><a:connectorType>iec62196T2</a:connectorType><a:maxPowerAtSocket>22000.0</a:maxPowerAtSocket></a:connector></a:refillPoint></a:energyInfrastructureSite>');
check(JSON.stringify(mobie) === JSON.stringify(['EXE-LSB-00001', 'Operador (LSB-00001)', 'Rua de Exemplo, 2', 'Lisboa', 38.7, -9.1, 'Operador', '24H', [['t2', 22, 1]]]), `punto de MOBI.E mal leído: ${JSON.stringify(mobie)}`);
const tiles = groupTiles([read[0], read[1], read[1]]);
check(Object.keys(tiles).join() === '40_-4' && tiles['40_-4'].length === 2, 'casillas mal repartidas');
const chargers = tiles['40_-4'].map(readSite);
const want = { radius: 10, plug: 'all', minKw: 0, sort: 'near' };
check(nearbyChargers(chargers, MADRID, want).map((c) => c.id).join() === 'A,B', 'puntos por distancia');
check(nearbyChargers(chargers, MADRID, { ...want, plug: 't2', minKw: 50 }).length === 0, 'conector y potencia deben cumplirse en el mismo conector');
check(nearbyChargers(chargers, MADRID, { ...want, plug: 't2' })[0].kw === 22, 'potencia del conector elegido');

// Calculadora de carga.
const car = { battery: 60, from: 20, to: 80, kw: 7.4, carAc: 11, carDc: 120, price: 0.15, use: 17 };
const home = chargePlan(car);
check(chargePlan({ ...car, kw: 43, dc: false }).power === 11 && chargePlan({ ...car, kw: 22.2 }).dc === false && chargePlan({ ...car, kw: 20, dc: true }).dc, 'alterna y continua');
check(near(home.hours, 36 / (7.4 * 0.88), 1e-9) && near(home.grid, 36 / 0.88, 1e-9) && near(home.cost, (36 / 0.88) * 0.15, 1e-9), 'carga en casa');
check(chargePlan({ ...car, kw: 22 }).power === 11 && chargePlan({ ...car, kw: 22 }).carLimits, 'el coche limita en alterna');
check(chargePlan({ ...car, kw: 50, to: 100 }).hours > 1.5 * chargePlan({ ...car, kw: 50 }).hours, 'por encima del 80 % va más lento');
check(chargePlan({ ...car, kw: 50, carDc: 0 }).noDc === true, 'sin carga rápida');
for (const bad of [{ to: 20 }, { to: 101 }, { battery: 0 }, { kw: null }, { from: null }]) check(chargePlan({ ...car, ...bad }) === null, `datos imposibles aceptados: ${JSON.stringify(bad)}`);
let last = Infinity;
for (const kw of [...HOME_KW, ...PUBLIC_KW]) { const { hours } = chargePlan({ ...car, kw }); check(hours > 0 && hours <= last, `${kw} kW tarda más que uno menor`); last = hours; }

if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join('\n')); process.exit(1); }
console.log(`✓ Gasolineras: ${VEHICLES.length} vehículos, ${Object.keys(FUELS).length} combustibles, 52 provincias, precios, puntos de recarga, calculadora y textos en 4 idiomas`);
