import type { BookQuery, Format } from '@/api/types';

export const PAGE_SIZE = 12;
export const DEFAULT_SORT = 'relevance';

const FORMATS: readonly Format[] = ['PAPERBACK', 'HARDCOVER', 'EBOOK'];
const MAX_TEXT_LENGTH = 100;
const MAX_PAGE = 1000;
const MAX_PAISE = 100_000_000;

/** Filters that live in the URL query string. Everything is validated; unknown values are dropped. */
export interface CatalogueFilters {
  q: string;
  language: string;
  format: Format | '';
  /** Paise. */
  minPrice?: number;
  maxPrice?: number;
  sort: string;
}

export interface CatalogueScope {
  category?: string;
  publisherId?: string;
  authorId?: string;
}

type FilterKey = keyof CatalogueFilters;
export type ParamPatch = Partial<Record<FilterKey | 'page', string | undefined>>;

function readText(value: string | null): string {
  const text = (value ?? '').trim();
  return text.length > 0 && text.length <= MAX_TEXT_LENGTH ? text : '';
}

function readInt(value: string | null, max: number): number | undefined {
  if (value === null || !/^\d{1,9}$/.test(value)) return undefined;
  const parsed = Number(value);
  return parsed <= max ? parsed : undefined;
}

export function parseFilters(params: URLSearchParams): CatalogueFilters {
  const format = params.get('format');
  return {
    q: readText(params.get('q')),
    language: readText(params.get('language')),
    format: FORMATS.includes(format as Format) ? (format as Format) : '',
    minPrice: readInt(params.get('minPrice'), MAX_PAISE),
    maxPrice: readInt(params.get('maxPrice'), MAX_PAISE),
    sort: readText(params.get('sort')) || DEFAULT_SORT,
  };
}

/** A missing, malformed or out-of-range page falls back to page 1. */
export function parsePage(params: URLSearchParams): number {
  const page = readInt(params.get('page'), MAX_PAGE);
  return page && page >= 1 ? page : 1;
}

/** True when any filter, search or non-default sort is active (the landing sections then give way to results). */
export function hasActiveFilters(filters: CatalogueFilters): boolean {
  return Boolean(
    filters.q ||
      filters.language ||
      filters.format ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.sort !== DEFAULT_SORT,
  );
}

/** The API query for the current view, without paging (BookResults adds page and page size). */
export function toBookQuery(filters: CatalogueFilters, scope: CatalogueScope = {}): BookQuery {
  return {
    ...scope,
    q: filters.q || undefined,
    language: filters.language || undefined,
    format: filters.format || undefined,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    sort: filters.sort === DEFAULT_SORT ? undefined : filters.sort,
  };
}

/** Returns new params with the patch applied. Any change other than `page` resets paging to page 1. */
export function applyParamPatch(current: URLSearchParams, patch: ParamPatch): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === '' || (key === 'sort' && value === DEFAULT_SORT)) next.delete(key);
    else next.set(key, value);
  }
  if (!('page' in patch)) next.delete('page');
  if (patch.page === '1') next.delete('page');
  return next;
}
