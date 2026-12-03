import Box from '@mui/material/Box';
import { useParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import type { BookDetail } from '@/api/types';
import { AppBreadcrumbs, type BreadcrumbItem } from '@/components/common/AppBreadcrumbs';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageLoading } from '@/components/common/PageLoading';
import { AuthorBio } from '@/features/book-detail/AuthorBio';
import { BookCoverGallery } from '@/features/book-detail/BookCoverGallery';
import { BookSummaryPanel } from '@/features/book-detail/BookSummaryPanel';
import { RelatedReadsPanel } from '@/features/book-detail/RelatedReadsPanel';
import { ReviewsSection } from '@/features/book-detail/ReviewsSection';
import { useBook } from '@/features/book-detail/hooks';

/**
 * Home / Non-Fiction / Self Help / <title> (slide 05). The parent is optional. It is a grouping with
 * no category page of its own in the API, so it is shown as text, not as a link to a missing page.
 */
function breadcrumbsFor(book: BookDetail): BreadcrumbItem[] {
  const { category } = book;
  return [
    { label: 'Home', to: '/' },
    ...(category.parent ? [{ label: category.parent.name }] : []),
    { label: category.name, to: `/category/${encodeURIComponent(category.slug)}` },
    { label: book.title },
  ];
}

export function Component() {
  const { bookId = '' } = useParams();
  const book = useBook(bookId);

  if (book.isPending) return <PageLoading />;

  if (book.isError) {
    if (isApiError(book.error) && book.error.status === 404) {
      return (
        <EmptyState title="Book not found" description="This book is not available any more." />
      );
    }
    return (
      <ErrorState
        message={isApiError(book.error) ? book.error.message : undefined}
        onRetry={() => void book.refetch()}
      />
    );
  }

  const { data } = book;
  const author = data.authors[0];

  return (
    <Box>
      <AppBreadcrumbs items={breadcrumbsFor(data)} />

      <Box
        sx={{
          display: 'grid',
          gap: 4,
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 300px' },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Box
            sx={{
              display: 'grid',
              gap: 4,
              gridTemplateColumns: { xs: '1fr', md: 'auto minmax(0, 1fr)' },
            }}
          >
            <BookCoverGallery
              title={data.title}
              frontUrl={data.coverUrl}
              backUrl={data.backCoverUrl}
            />
            <BookSummaryPanel book={data} />
          </Box>
          {author && <AuthorBio authorId={author.id} />}
          <ReviewsSection bookId={data.id} />
        </Box>

        <RelatedReadsPanel bookId={data.id} />
      </Box>
    </Box>
  );
}
