/** Formatos de número del idioma de la página, con pocas cifras: en obra nadie pesa gramos salvo en cantidades pequeñas. */
export const makeFormat = (lang) => {
  const nf = (digits) => new Intl.NumberFormat(lang, { maximumFractionDigits: digits });
  const [d0, d1, d2] = [nf(0), nf(1), nf(2)];
  const num = (v) => (v >= 100 ? d0 : v >= 10 ? d1 : d2).format(v);
  return {
    num, int: (v) => d0.format(v), small: (v) => (v >= 10 ? d1 : d2).format(v),
    kg: (v) => (v < 1 ? `${d0.format(v * 1000)} g` : `${num(v)} kg`),
    litres: (v) => (v < 1 ? `${d0.format(v * 1000)} ml` : `${num(v)} L`),
  };
};
