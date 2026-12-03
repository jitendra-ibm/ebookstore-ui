import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { isApiError } from '@/api/ApiError';
import type { BookSummary } from '@/api/types';
import { BookGrid } from '@/components/books/BookGrid';
import { AppBreadcrumbs } from '@/components/common/AppBreadcrumbs';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { useNotify } from '@/components/feedback/useNotify';
import { useAddToCart } from '@/features/cart/hooks';
import { useToggleWishlist, useWishlist } from '@/features/wishlist/hooks';

function WishlistActions({ book }: { book: BookSummary }) {
  const notify = useNotify();
  const addToCart = useAddToCart();
  const toggle = useToggleWishlist();
  const busy = addToCart.isPending || toggle.isPending;

  const moveToCart = () =>
    // Failures are reported by the global mutation error handler. The book leaves the wishlist only once it is in the cart.
    addToCart.mutate(
      { bookId: book.id },
      {
        onSuccess: () =>
          toggle.mutate(
            { bookId: book.id, inWishlist: true },
            { onSuccess: () => notify(`Moved "${book.title}" to your cart.`, 'success') },
          ),
      },
    );

  const remove = () =>
    toggle.mutate(
      { bookId: book.id, inWishlist: true },
      { onSuccess: () => notify(`Removed "${book.title}" from your wishlist.`, 'success') },
    );

  return (
    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
      <Button
        size="small"
        variant="contained"
        disabled={busy}
        onClick={moveToCart}
        aria-label={`Move ${book.title} to cart`}
      >
        Move to cart
      </Button>
      <Button
        size="small"
        disabled={busy}
        onClick={remove}
        aria-label={`Remove ${book.title} from wishlist`}
      >
        Remove
      </Button>
    </Box>
  );
}

/** "My Wishlist" (nav link). The layout is inferred: the slides show no wishlist screen. */
export function Component() {
  const { data, isPending, isError, error, refetch } = useWishlist();

  return (
    <Box>
      <AppBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My Wishlist' }]} />
      <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
        My Wishlist
      </Typography>

      {isPending && <BookGrid books={[]} loading label="Loading wishlist" />}

      {isError && (
        <ErrorState
          message={isApiError(error) ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      )}

      {data && data.length === 0 && (
        <EmptyState
          title="Your wishlist is empty"
          description="Save books you want to read later."
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Browse books
            </Button>
          }
        />
      )}

      {data && data.length > 0 && (
        <BookGrid
          books={data}
          label="Wishlist"
          renderActions={(book) => <WishlistActions book={book} />}
        />
      )}
    </Box>
  );
}
