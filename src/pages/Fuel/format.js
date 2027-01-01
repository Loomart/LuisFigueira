/** Formatos de número, hora y duración en el idioma de la página. */
export const makeFormat = (lang) => {
  const nf = (o) => new Intl.NumberFormat(lang, o);
  const int = nf({ maximumFractionDigits: 0 }); const one = nf({ maximumFractionDigits: 1 });
  const price = nf({ minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const money = nf({ style: 'currency', currency: 'EUR' });
  const date = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric' });
  const day = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const moment = new Intl.DateTimeFormat(lang, { weekday: 'long', hour: '2-digit', minute: '2-digit' });
  return {
    point: one.format(1.5).charAt(1),
    int: (v) => int.format(v), num: (v) => one.format(v), km: (v) => one.format(v),
    price: (v) => price.format(v), money: (v) => money.format(v),
    day: (iso) => day.format(new Date(`${iso}T12:00:00Z`)),
    date: (iso) => date.format(new Date(iso)), moment: (d) => moment.format(d),
    hours: (h) => { const m = Math.max(1, Math.round(h * 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; },
  };
};
