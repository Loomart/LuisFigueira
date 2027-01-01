/** Fechas, números y países en el idioma de la página. Las horas salen en la zona horaria del visitante. */
const day = (iso) => new Date(`${iso}T12:00:00Z`);

export const makeFormat = (lang, a) => {
  const fmt = (o) => new Intl.DateTimeFormat(lang, o);
  const full = fmt({ day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const short = fmt({ day: 'numeric', month: 'short', timeZone: 'UTC' });
  const session = fmt({ weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const places = new Intl.DisplayNames([lang], { type: 'region' });
  const ago = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const country = (cc) => { try { return cc ? places.of(cc) : ''; } catch { return cc; } };
  return {
    date: (iso) => full.format(day(iso)),
    shortDate: (iso) => short.format(day(iso)),
    session: (date) => session.format(date),
    num: (n) => number.format(n),
    country,
    /** Nombre del gran premio: el país traducido, o el lugar si no lleva el nombre de un país. */
    gp: (race) => (race.id === 'great-britain' ? a('greatBritain') : race.gpCountry ? country(race.cc) : race.gp),
    ago: (iso) => {
      const min = (Date.parse(iso) - Date.now()) / 60e3;
      if (min > -60) return ago.format(Math.round(min), 'minute');
      if (min > -1440) return ago.format(Math.round(min / 60), 'hour');
      return ago.format(Math.round(min / 1440), 'day');
    },
  };
};
