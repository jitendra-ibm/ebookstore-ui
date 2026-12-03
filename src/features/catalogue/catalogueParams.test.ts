import {
  applyParamPatch,
  hasActiveFilters,
  parseFilters,
  parsePage,
  toBookQuery,
} from '@/features/catalogue/catalogueParams';
import { buildPriceBuckets, findBucket } from '@/features/catalogue/priceBuckets';

const params = (search: string) => new URLSearchParams(search);

describe('parseFilters', () => {
  it('reads valid values', () => {
    expect(parseFilters(params('q=focus&language=English&format=HARDCOVER&minPrice=10000&maxPrice=39999&sort=price-asc'))).toEqual({
      q: 'focus',
      language: 'English',
      format: 'HARDCOVER',
      minPrice: 10000,
      maxPrice: 39999,
      sort: 'price-asc',
    });
  });

  it('uses defaults for an empty query string', () => {
    expect(parseFilters(params(''))).toEqual({
      q: '',
      language: '',
      format: '',
      minPrice: undefined,
      maxPrice: undefined,
      sort: 'relevance',
    });
  });

  it('drops invalid or hostile values instead of passing them to the API', () => {
    const filters = parseFilters(
      params(`format=PDF&minPrice=-5&maxPrice=abc&q=${'x'.repeat(101)}&language=${'y'.repeat(200)}`),
    );
    expect(filters.format).toBe('');
    expect(filters.minPrice).toBeUndefined();
    expect(filters.maxPrice).toBeUndefined();
    expect(filters.q).toBe('');
    expect(filters.language).toBe('');
  });

  it('rejects exponent, decimal and huge price values', () => {
    expect(parseFilters(params('minPrice=1e5')).minPrice).toBeUndefined();
    expect(parseFilters(params('minPrice=10.5')).minPrice).toBeUndefined();
    expect(parseFilters(params('maxPrice=999999999')).maxPrice).toBeUndefined();
  });

  it('trims the search text', () => {
    expect(parseFilters(params('q=%20%20focus%20')).q).toBe('focus');
  });
});

describe('parsePage', () => {
  it.each([
    ['', 1],
    ['page=3', 3],
    ['page=0', 1],
    ['page=-2', 1],
    ['page=abc', 1],
    ['page=2.5', 1],
    ['page=99999', 1],
  ])('maps %j to page %i', (search, expected) => {
    expect(parsePage(params(search))).toBe(expected);
  });
});

describe('hasActiveFilters and toBookQuery', () => {
  it('treats the default view as having no active filters', () => {
    expect(hasActiveFilters(parseFilters(params('')))).toBe(false);
  });

  it.each(['q=a', 'language=English', 'format=EBOOK', 'minPrice=0', 'maxPrice=100', 'sort=rating'])(
    'treats %s as active',
    (search) => {
      expect(hasActiveFilters(parseFilters(params(search)))).toBe(true);
    },
  );

  it('builds an API query that omits empty values and the default sort', () => {
    const query = toBookQuery(parseFilters(params('q=focus&sort=relevance')), { category: 'self-help' });
    expect(query).toEqual({
      category: 'self-help',
      q: 'focus',
      language: undefined,
      format: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      sort: undefined,
    });
  });
});

describe('applyParamPatch', () => {
  it('sets and removes values', () => {
    const next = applyParamPatch(params('q=a&language=Hindi'), { q: 'b', language: '' });
    expect(next.toString()).toBe('q=b');
  });

  it('resets to page 1 when any filter changes', () => {
    expect(applyParamPatch(params('q=a&page=4'), { format: 'EBOOK' }).toString()).toBe('q=a&format=EBOOK');
  });

  it('keeps the page when only the page changes, and drops it for page 1', () => {
    expect(applyParamPatch(params('q=a'), { page: '3' }).toString()).toBe('q=a&page=3');
    expect(applyParamPatch(params('q=a&page=3'), { page: '1' }).toString()).toBe('q=a');
  });

  it('removes the sort param when set back to the default', () => {
    expect(applyParamPatch(params('sort=rating'), { sort: 'relevance' }).toString()).toBe('');
  });

  it('does not mutate the original params', () => {
    const original = params('q=a');
    applyParamPatch(original, { q: 'b' });
    expect(original.toString()).toBe('q=a');
  });
});

describe('buildPriceBuckets', () => {
  // The mock catalogue runs from ₹99 to ₹499.
  const buckets = buildPriceBuckets({ min: 9900, max: 49900 });

  it('covers the whole range with contiguous, non-overlapping buckets', () => {
    expect(buckets.map((b) => b.label)).toEqual(['Under ₹200', '₹200 – ₹400', '₹400 & above']);
    expect(buckets.map((b) => [b.min, b.max])).toEqual([
      [undefined, 19999],
      [20000, 39999],
      [40000, undefined],
    ]);
  });

  it('gives each bucket a unique id', () => {
    expect(new Set(buckets.map((b) => b.id)).size).toBe(buckets.length);
  });

  it('returns nothing when there is no useful split', () => {
    expect(buildPriceBuckets({ min: 0, max: 0 })).toEqual([]);
    expect(buildPriceBuckets({ min: 5000, max: 9000 })).toEqual([]);
    expect(buildPriceBuckets({ min: 0, max: Number.NaN })).toEqual([]);
  });

  it('finds the bucket that matches the URL exactly', () => {
    expect(findBucket(buckets, 20000, 39999)?.label).toBe('₹200 – ₹400');
    expect(findBucket(buckets, undefined, 19999)?.label).toBe('Under ₹200');
    expect(findBucket(buckets, 12345, undefined)).toBeUndefined();
  });
});
