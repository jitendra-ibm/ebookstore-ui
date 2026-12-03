import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import type { BookDetail } from '@/api/types';
import { DeliveryDate } from '@/components/common/DeliveryDate';
import { PriceTag } from '@/components/common/PriceTag';
import { RatingStars } from '@/components/common/RatingStars';
import { AddToCartButton } from '@/features/book-detail/AddToCartButton';
import { AddToWishlistButton } from '@/features/book-detail/AddToWishlistButton';
import { formatBookFormat } from '@/utils/format';

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box>
      <Typography component="dt" variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0 }}>
        {children}
      </Typography>
    </Box>
  );
}

/** Title, author, publisher, format, price, delivery date, actions and facts (slide 05). */
export function BookSummaryPanel({ book }: { book: BookDetail }) {
  const copies = new Intl.NumberFormat('en-IN').format(book.soldCount);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
      <Typography component="h1" variant="h5">
        {book.title}
      </Typography>

      {book.authors.length > 0 && (
        <Typography variant="body2">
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

      <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
        {book.description}
      </Typography>

      <Typography variant="body2">
        Published by{' '}
        <Link component={RouterLink} to={`/publishers/${encodeURIComponent(book.publisher.id)}`}>
          {book.publisher.name}
        </Link>
      </Typography>

      <Typography variant="body2" sx={{ mt: 1 }}>
        {formatBookFormat(book.format)}
      </Typography>
      {book.genres.length > 0 && (
        <Typography variant="body2" color="text.secondary">
          {book.genres.map((genre) => genre.name).join(', ')}
        </Typography>
      )}

      <Box sx={{ mt: 2 }}>
        <PriceTag price={book.price} variant="h5" />
        <Box>
          <DeliveryDate date={book.estimatedDeliveryDate} />
        </Box>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1 }}>
        <AddToCartButton bookId={book.id} title={book.title} />
        <AddToWishlistButton bookId={book.id} title={book.title} />
      </Box>

      <Box component="dl" sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, m: 0, mt: 2 }}>
        <Fact label="Language">{book.language}</Fact>
        {book.rating && (
          <Fact label="Rating">
            <RatingStars value={book.rating.average} count={book.rating.count} />
          </Fact>
        )}
        <Fact label="Sold">{copies} copies sold</Fact>
      </Box>
    </Box>
  );
}
