// Number/date formatting for the Crypto page, following the current UI language.

const cache = new Map();
function nf(locale, opts) {
  const key = locale + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new Intl.NumberFormat(locale, opts));
  return cache.get(key);
}

/** Price with enough decimals for sub-cent coins. */
export function fmtPrice(v, locale, currency) {
  if (v == null || !Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  if (abs > 0 && abs < 0.01) {
    return nf(locale, { style: 'currency', currency, minimumSignificantDigits: 2, maximumSignificantDigits: 4 }).format(v);
  }
  const max = abs >= 100 ? 2 : abs >= 1 ? 3 : 4;
  return nf(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: max }).format(v);
}

/** Big money values in compact form (1,2 B €). */
export function fmtCompactMoney(v, locale, currency) {
  if (v == null || !Number.isFinite(v)) return '—';
  return nf(locale, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 2 }).format(v);
}

export function fmtCompact(v, locale) {
  if (v == null || !Number.isFinite(v)) return '—';
  return nf(locale, { notation: 'compact', maximumFractionDigits: 2 }).format(v);
}

export function fmtPct(v, locale) {
  if (v == null || !Number.isFinite(v)) return '—';
  return nf(locale, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' }).format(v / 100);
}

/** Axis label: short, adapts decimals to the step size. */
export function fmtAxis(v, locale, currency, { money = true, step } = {}) {
  const abs = Math.abs(v);
  if (abs >= 100000) return money ? fmtCompactMoney(v, locale, currency) : fmtCompact(v, locale);
  let digits = 0;
  if (step) {
    // Nice steps are 1, 2, 2.5 or 5 × 10^k: show exactly the decimals the step needs.
    const k = Math.floor(Math.log10(step));
    const mantissa = Math.round((step / 10 ** k) * 10) / 10;
    digits = Math.max(0, Math.min(8, -k + (mantissa === 2.5 ? 1 : 0)));
  } else if (abs < 1) digits = 4;
  else if (abs < 100) digits = 2;
  const opts = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  return nf(locale, money ? { style: 'currency', currency, ...opts } : opts).format(v);
}

export function fmtDate(ts, locale, days) {
  const d = new Date(ts);
  if (days === '1') return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  if (days === '7') return d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric' });
  if (days === '30' || days === '90') return d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  return d.toLocaleDateString(locale, { month: 'short', year: 'numeric' });
}

export function fmtDateTime(ts, locale, days) {
  const d = new Date(ts);
  if (days === '1' || days === '7') return d.toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeAgo(date, locale) {
  if (!date) return '';
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  const s = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return rtf.format(s, 'second');
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour');
  return rtf.format(Math.round(s / 86400), 'day');
}
