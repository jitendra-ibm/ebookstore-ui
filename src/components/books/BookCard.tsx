import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import type { BookSummary } from '@/api/types';
import { BookCover } from '@/components/common/BookCover';
import { DeliveryDate } from '@/components/common/DeliveryDate';
import { PriceTag } from '@/components/common/PriceTag';
import { RatingStars } from '@/components/common/RatingStars';
import { formatBookFormat } from '@/utils/format';

interface BookCardProps {
  book: BookSummary;
  /** Optional actions under the card, e.g. "Add to cart" or "Buy In Again". */
  actions?: ReactNode;
}

/** Catalogue card (slides 03/04): cover on the left, details on the right. */
export function BookCard({ book, actions }: BookCardProps) {
  const titleId = `book-card-${book.id}`;
  const bookPath = `/books/${encodeURIComponent(book.id)}`;

  return (
    <Box component="article" aria-labelledby={titleId} sx={{ display: 'flex', gap: 2, minWidth: 0 }}>
      <Link component={RouterLink} to={bookPath} tabIndex={-1} aria-hidden sx={{ flexShrink: 0 }}>
        <BookCover src={book.coverUrl} title={book.title} width={110} decorative />
      </Link>

      <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Typography id={titleId} component="h3" variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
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

        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
        >
          {book.shortDescription}
        </Typography>

        <Typography variant="caption">{formatBookFormat(book.format)}</Typography>
        {book.genres.length > 0 && (
          <Typography variant="caption" color="text.secondary">
            {book.genres.map((genre) => genre.name).join(', ')}
          </Typography>
        )}
        {book.rating && <RatingStars value={book.rating.average} count={book.rating.count} />}

        <PriceTag price={book.price} />
        <DeliveryDate date={book.estimatedDeliveryDate} />
        {actions && <Box sx={{ mt: 0.5 }}>{actions}</Box>}
      </Box>
    </Box>
  );
}
