import type { Format, Money } from '@/api/types';

const WHOLE_RUPEES = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const WITH_PAISE = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Money is integer paise. Whole-rupee amounts show without decimals ("₹399"), others with ("₹499.50"). */
export function formatMoney(money: Money): string {
  const rupees = money.amount / 100;
  return (money.amount % 100 === 0 ? WHOLE_RUPEES : WITH_PAISE).format(rupees);
}

// Fixed English abbreviations: Intl output for "Sep"/"Sept" differs between ICU versions.
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** Formats an ISO date (YYYY-MM-DD) as "Mon, 21 Jul". The calendar date is never shifted by time zone. */
export function formatDeliveryDate(isoDate: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  // Reject impossible dates such as 2025-02-31 (Date.UTC would roll them over).
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${WEEKDAYS[date.getUTCDay()]}, ${day} ${MONTHS[month - 1]}`;
}

/** Formats an ISO timestamp as "30 Jun 2025" using the UTC calendar date, so the text is the same in every time zone. */
export function formatDate(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

const FORMAT_LABELS: Record<Format, string> = {
  PAPERBACK: 'Paperback',
  HARDCOVER: 'Hard Cover',
  EBOOK: 'eBook',
};

export function formatBookFormat(format: Format): string {
  return FORMAT_LABELS[format];
}
