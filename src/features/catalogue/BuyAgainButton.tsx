import Button from '@mui/material/Button';
import type { BookSummary } from '@/api/types';
import { useNotify } from '@/components/feedback/useNotify';
import { useAddToCart } from '@/features/cart/hooks';

/** "Buy In Again" for a book the signed-in user has bought before (slide 04). Adds one copy to the cart. */
export function BuyAgainButton({ book }: { book: BookSummary }) {
  const notify = useNotify();
  const addToCart = useAddToCart();

  return (
    <Button
      size="small"
      variant="outlined"
      disabled={addToCart.isPending}
      aria-label={`Buy ${book.title} again`}
      onClick={() =>
        addToCart.mutate(
          { bookId: book.id },
          // Failures are reported by the global mutation error handler.
          { onSuccess: () => notify(`Added "${book.title}" to your cart.`, 'success') },
        )
      }
    >
      Buy In Again
    </Button>
  );
}
