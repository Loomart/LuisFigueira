/**
 * Tipos de vehículo y lo que puede repostar cada uno. `fields` son los nombres de los precios en la API
 * del Ministerio (se comparan sin tildes ni mayúsculas); `range`, los precios creíbles: fuera de ahí el
 * dato se toma por una errata de la gasolinera.
 */
export const FUELS = {
  g95: { fields: ['Precio Gasolina 95 E5'] },
  g95e10: { fields: ['Precio Gasolina 95 E10'] },
  g95plus: { fields: ['Precio Gasolina 95 E5 Premium'] },
  g98: { fields: ['Precio Gasolina 98 E5', 'Precio Gasolina 98 E10'] },
  e85: { fields: ['Precio Gasolina 95 E85', 'Precio Bioetanol'] },
  diesel: { fields: ['Precio Gasoleo A'] },
  dieselPlus: { fields: ['Precio Gasoleo Premium'] },
  dieselRenewable: { fields: ['Precio Diésel Renovable'] },
  biodiesel: { fields: ['Precio Biodiesel'] },
  dieselB: { fields: ['Precio Gasoleo B'] },
  adblue: { fields: ['Precio Adblue'], range: [0.2, 4] },
  lpg: { fields: ['Precio Gases licuados del petróleo'], range: [0.3, 2.5] },
  cng: { fields: ['Precio Gas Natural Comprimido'], unit: 'kg' },
  lng: { fields: ['Precio Gas Natural Licuado'], unit: 'kg' },
  hydrogen: { fields: ['Precio Hidrogeno'], unit: 'kg', range: [2, 30] },
};
export const DEFAULT_RANGE = [0.5, 4];

const PETROL = ['g95', 'g95e10', 'g95plus', 'g98'];
export const VEHICLES = [
  { id: 'petrol', icon: '⛽', fuels: [...PETROL, 'e85'] },
  { id: 'diesel', icon: '🛢️', fuels: ['diesel', 'dieselPlus', 'dieselRenewable', 'biodiesel', 'adblue'] },
  { id: 'hybrid', icon: '🍃', fuels: [...PETROL, 'diesel', 'dieselPlus'] },
  { id: 'phev', icon: '🔌', fuels: [...PETROL, 'diesel', 'dieselPlus'], electric: { battery: 13, carAc: 3.7, carDc: 0, use: 20 } },
  { id: 'electric', icon: '⚡', fuels: [], electric: { battery: 60, carAc: 11, carDc: 120, use: 17 } },
  { id: 'lpg', icon: '🔵', fuels: ['lpg', ...PETROL] },
  { id: 'gas', icon: '💨', fuels: ['cng', 'lng', ...PETROL] },
  { id: 'hydrogen', icon: '💧', fuels: ['hydrogen'] },
  { id: 'farm', icon: '🚜', fuels: ['dieselB', 'diesel', 'adblue'] },
];
export const vehicleOf = (id) => VEHICLES.find((v) => v.id === id) || VEHICLES[0];
