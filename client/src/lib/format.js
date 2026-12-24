/**
 * The API speaks in integer cents. These helpers are the only place the app
 * converts to and from the decimal amounts a person types or reads.
 */
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const formatMoney = (cents, currency = 'usd') =>
  currency === 'usd'
    ? usd.format((cents ?? 0) / 100)
    : `${((cents ?? 0) / 100).toFixed(2)} ${currency.toUpperCase()}`;

export const formatMoneyCompact = (cents) =>
  Math.abs(cents ?? 0) >= 1000000 ? usdCompact.format((cents ?? 0) / 100) : formatMoney(cents);

/** "1234.5" -> 123450 cents. Returns 0 for anything unparseable. */
export const toCents = (value) => {
  const parsed = Number.parseFloat(String(value).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
};

/** 123450 cents -> "1234.50", for populating an editable input. */
export const toAmountInput = (cents) => ((cents ?? 0) / 100).toFixed(2);

export const formatDate = (value) =>
  value ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value)) : '—';

export const formatRelative = (value) => {
  if (!value) return '';
  const diffDays = Math.round((new Date(value) - Date.now()) / 86400000);
  const rtf = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });
  if (Math.abs(diffDays) < 31) return rtf.format(diffDays, 'day');
  return rtf.format(Math.round(diffDays / 30), 'month');
};

export const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';
