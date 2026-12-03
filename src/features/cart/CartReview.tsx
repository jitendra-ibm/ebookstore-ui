import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import type { Cart, CartLine } from '@/api/types';
import { BookCover } from '@/components/common/BookCover';
import { DeliveryDate } from '@/components/common/DeliveryDate';
import { PriceTag } from '@/components/common/PriceTag';
import { QuantityStepper } from '@/components/common/QuantityStepper';
import { useNotify } from '@/components/feedback/useNotify';
import { useRemoveCartItem, useSetCartQuantity } from '@/features/cart/hooks';
import { formatBookFormat } from '@/utils/format';

function CartLineItem({
  line,
  busy,
  onQuantity,
  onRemove,
}: {
  line: CartLine;
  busy: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const { book } = line;
  const titleId = `cart-line-${book.id}`;
  const bookPath = `/books/${encodeURIComponent(book.id)}`;

  return (
    <Box
      component="li"
      aria-labelledby={titleId}
      sx={{ display: 'flex', gap: 2, width: { xs: '100%', md: 'calc(50% - 16px)' }, minWidth: 0 }}
    >
      <Link component={RouterLink} to={bookPath} tabIndex={-1} aria-hidden sx={{ flexShrink: 0 }}>
        <BookCover src={book.coverUrl} title={book.title} width={96} decorative />
      </Link>

      <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Typography
          id={titleId}
          component="h3"
          variant="subtitle1"
          sx={{ fontWeight: 700, lineHeight: 1.3 }}
        >
          <Link component={RouterLink} to={bookPath} color="inherit" underline="hover">
            {book.title}
          </Link>
        </Typography>
        {book.authors.length > 0 && (
          <Typography variant="caption" color="text.secondary">
            by{' '}
            {book.authors.map((author, index) => (
              <span key={author.id}>
                {index > 0 && ', '}
                <Link component={RouterLink} to={`/authors/${encodeURIComponent(author.id)}`}>
                  {author.name}
                </Link>
              </span>
            ))}
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary">
          {book.shortDescription}
        </Typography>
        <Typography variant="caption">{formatBookFormat(book.format)}</Typography>
        <PriceTag price={book.price} />
        <DeliveryDate date={book.estimatedDeliveryDate} />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
          <QuantityStepper
            value={line.quantity}
            onChange={onQuantity}
            disabled={busy}
            itemLabel={book.title}
          />
          <Button
            size="small"
            color="inherit"
            disabled={busy}
            onClick={onRemove}
            aria-label={`Remove ${book.title} from cart`}
          >
            Remove
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

/** "Shopping Cart" strip at the top of slide 06: one entry per line with a quantity stepper. */
export function CartReview({ cart }: { cart: Cart }) {
  const notify = useNotify();
  const setQuantity = useSetCartQuantity();
  const removeItem = useRemoveCartItem();
  // Totals are server-computed, so wait for each response before allowing the next change.
  const busy = setQuantity.isPending || removeItem.isPending;

  return (
    <Paper component="section" aria-labelledby="cart-heading" sx={{ p: { xs: 2, md: 3 } }}>
      <Typography id="cart-heading" component="h2" variant="h6" sx={{ mb: 2 }}>
        Your items
      </Typography>
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 4,
        }}
      >
        {cart.items.map((line) => (
          <CartLineItem
            key={line.book.id}
            line={line}
            busy={busy}
            onQuantity={(quantity) => setQuantity.mutate({ bookId: line.book.id, quantity })}
            onRemove={() =>
              removeItem.mutate(line.book.id, {
                onSuccess: () => notify(`Removed "${line.book.title}" from your cart.`, 'info'),
              })
            }
          />
        ))}
      </Box>
    </Paper>
  );
}
