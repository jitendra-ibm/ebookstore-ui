import { useCallback, useMemo } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useLocation, useParams, useSearchParams } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { CatalogueToolbar } from '@/features/catalogue/CatalogueToolbar';
import { BookResults } from '@/features/catalogue/BookResults';
import { LandingSections } from '@/features/catalogue/LandingSections';
import {
  applyParamPatch,
  hasActiveFilters,
  parseFilters,
  parsePage,
  toBookQuery,
  type ParamPatch,
} from '@/features/catalogue/catalogueParams';
import { useBookFilters, useCategories } from '@/features/catalogue/hooks';

const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;

/** Landing (`/`), category (`/category/:slug`), search (`/search`) and publisher (`/publishers/:id`) views. */
export function Component() {
  const { categorySlug, publisherId } = useParams();
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const page = parsePage(searchParams);
  const categories = useCategories();
  const filterOptions = useBookFilters();

  const update = useCallback(
    (patch: ParamPatch, replace = false) =>
      setSearchParams((current) => applyParamPatch(current, patch), { replace }),
    [setSearchParams],
  );
  // Typing replaces the history entry, so Back does not step through every search term.
  const onSearch = useCallback((q: string) => update({ q }, true), [update]);
  const clearFilters = useCallback(() => setSearchParams({}), [setSearchParams]);

  const category = categorySlug
    ? categories.data?.find((item) => item.slug === categorySlug)
    : undefined;
  const unknownCategory = Boolean(categorySlug) && categories.isSuccess && !category;
  const isLanding = !categorySlug && !publisherId && pathname === '/' && !hasActiveFilters(filters);

  const title = category
    ? category.name
    : categorySlug
      ? 'Books'
      : publisherId
        ? 'Books from this publisher'
        : filters.q
          ? `Search results for “${filters.q}”`
          : 'All books';

  const query = toBookQuery(filters, {
    category: categorySlug,
    publisherId,
  });

  return (
    <Box>
      <CatalogueToolbar
        filters={filters}
        options={filterOptions.data}
        onChange={update}
        onSearch={onSearch}
      />

      {isLanding ? (
        <>
          <Typography component="h1" sx={visuallyHidden}>
            Catalogue
          </Typography>
          <LandingSections />
        </>
      ) : unknownCategory ? (
        <EmptyState title="Category not found" description="Pick a category from the list." />
      ) : (
        <>
          <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
            {title}
          </Typography>
          <BookResults
            query={query}
            page={page}
            onPageChange={(next) => update({ page: String(next) })}
            onClear={hasActiveFilters(filters) ? clearFilters : undefined}
            label={title}
          />
        </>
      )}
    </Box>
  );
}
