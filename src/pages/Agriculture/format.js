/** Formatos de número y fecha en el idioma de la página. */
export const makeFormat = (lang) => {
  const nf = (o) => new Intl.NumberFormat(lang, o);
  const int = nf({ maximumFractionDigits: 0 });
  const one = nf({ maximumFractionDigits: 1 });
  const two = nf({ maximumFractionDigits: 2 });
  const money0 = nf({ style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const money2 = nf({ style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const month = new Intl.DateTimeFormat(lang, { month: 'short', timeZone: 'UTC' });
  const monthLong = new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' });
  const dayMonth = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const weekday = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const moment = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const ofDay = (d) => new Date(Date.UTC(2001, 0, Math.round(d)));
  return {
    num: (v) => (Math.abs(v) < 10 ? two : Math.abs(v) < 100 ? one : int).format(v),
    int: (v) => int.format(v),
    money: (v) => money0.format(Math.abs(v) < 0.5 ? 0 : v),
    money2: (v) => money2.format(v),
    pct: (v) => `${int.format(v * 100)} %`,
    temp: (v) => `${one.format(v)} °C`,
    month: (m) => month.format(new Date(Date.UTC(2001, m, 15))).replace('.', ''),
    monthLong: (m) => monthLong.format(new Date(Date.UTC(2001, m, 15))),
    day: (d) => dayMonth.format(ofDay(d)),
    date: (iso) => weekday.format(new Date(`${iso}T12:00:00Z`)),
    moment: (iso) => moment.format(new Date(iso)),
    kg: (t) => (t >= 1 ? `${(t < 10 ? two : one).format(t)} t` : `${(t * 1000 < 10 ? one : int).format(t * 1000)} kg`),
  };
};
