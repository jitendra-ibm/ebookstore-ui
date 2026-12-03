import { formatMoney } from '@/utils/format';

export interface PriceBucket {
  id: string;
  label: string;
  /** Paise, inclusive. */
  min?: number;
  /** Paise, inclusive. Absent for the open-ended top bucket. */
  max?: number;
}

const rupees = (value: number) => formatMoney({ amount: value * 100, currency: 'INR' });

/**
 * Splits the catalogue's price bounds (paise, from GET /books/filters) into about four ranges
 * starting at zero, with step sizes that are multiples of ₹100. Returns [] when no useful split exists.
 */
export function buildPriceBuckets(range: { min: number; max: number }): PriceBucket[] {
  if (!Number.isFinite(range.max) || range.max <= 0) return [];

  const topRupees = Math.ceil(range.max / 100);
  const step = Math.max(100, Math.ceil(topRupees / 4 / 100) * 100);
  const count = Math.ceil(topRupees / step);
  if (count < 2) return [];

  return Array.from({ length: count }, (_, index) => {
    const from = index * step;
    const to = from + step;
    const isFirst = index === 0;
    const isLast = index === count - 1;

    return {
      id: `${isFirst ? '' : from * 100}-${isLast ? '' : to * 100 - 1}`,
      label: isFirst ? `Under ${rupees(to)}` : isLast ? `${rupees(from)} & above` : `${rupees(from)} – ${rupees(to)}`,
      min: isFirst ? undefined : from * 100,
      max: isLast ? undefined : to * 100 - 1,
    };
  });
}

/** The bucket matching the URL's min/max exactly, or undefined for a hand-edited range. */
export function findBucket(buckets: PriceBucket[], min?: number, max?: number): PriceBucket | undefined {
  return buckets.find((bucket) => bucket.min === min && bucket.max === max);
}
