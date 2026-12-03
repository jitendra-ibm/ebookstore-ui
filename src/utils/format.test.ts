import { formatBookFormat, formatDate, formatDeliveryDate, formatMoney } from '@/utils/format';

describe('formatMoney', () => {
  it('formats whole rupees without decimals, using Indian grouping', () => {
    expect(formatMoney({ amount: 39900, currency: 'INR' })).toBe('₹399');
    expect(formatMoney({ amount: 123456700, currency: 'INR' })).toBe('₹12,34,567');
    expect(formatMoney({ amount: 0, currency: 'INR' })).toBe('₹0');
  });

  it('shows paise when the amount is not a whole rupee', () => {
    expect(formatMoney({ amount: 49950, currency: 'INR' })).toBe('₹499.50');
    expect(formatMoney({ amount: 5, currency: 'INR' })).toBe('₹0.05');
  });
});

describe('formatDeliveryDate', () => {
  it('formats an ISO date as "Mon, 21 Jul"', () => {
    expect(formatDeliveryDate('2025-07-21')).toBe('Mon, 21 Jul');
    expect(formatDeliveryDate('2025-12-01')).toBe('Mon, 1 Dec');
  });

  it('accepts a full ISO timestamp and keeps the calendar date', () => {
    expect(formatDeliveryDate('2025-07-21T23:30:00Z')).toBe('Mon, 21 Jul');
  });

  it.each(['', 'soon', '21/07/2025', '2025-02-31', '2025-13-01'])('returns null for %j', (value) => {
    expect(formatDeliveryDate(value)).toBeNull();
  });
});

describe('formatDate', () => {
  it('formats an ISO timestamp as "30 Jun 2025" in UTC', () => {
    expect(formatDate('2025-06-30T10:00:00.000Z')).toBe('30 Jun 2025');
    expect(formatDate('2025-12-31T23:59:59Z')).toBe('31 Dec 2025');
  });

  it.each(['', 'yesterday'])('returns null for %j', (value) => {
    expect(formatDate(value)).toBeNull();
  });
});

describe('formatBookFormat', () => {
  it('uses the labels from the reference slides', () => {
    expect(formatBookFormat('PAPERBACK')).toBe('Paperback');
    expect(formatBookFormat('HARDCOVER')).toBe('Hard Cover');
    expect(formatBookFormat('EBOOK')).toBe('eBook');
  });
});
