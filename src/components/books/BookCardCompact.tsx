import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import type { BookSummary } from '@/api/types';
import { BookCover } from '@/components/common/BookCover';
import { DeliveryDate } from '@/components/common/DeliveryDate';
import { PriceTag } from '@/components/common/PriceTag';
import { formatBookFormat } from '@/utils/format';

/** Card for the Related Reads panel (slide 05): cover, title, author, format, genres, price and delivery date. */
export function BookCardCompact({ book }: { book: BookSummary }) {
  const titleId = `book-compact-${book.id}`;
  const bookPath = `/books/${encodeURIComponent(book.id)}`;

  return (
    <Box component="article" aria-labelledby={titleId} sx={{ display: 'flex', gap: 1.5, minWidth: 0 }}>
      <Link component={RouterLink} to={bookPath} tabIndex={-1} aria-hidden sx={{ flexShrink: 0 }}>
        <BookCover src={book.coverUrl} title={book.title} width={72} decorative />
      </Link>
      <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.25 }}>
        <Typography id={titleId} component="h3" variant="body2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
          <Link component={RouterLink} to={bookPath} color="inherit" underline="hover">
            {book.title}
          </Link>
        </Typography>
        {book.authors[0] && (
          <Typography variant="caption" color="text.secondary">
            by {book.authors[0].name}
          </Typography>
        )}
        <Typography variant="caption">{formatBookFormat(book.format)}</Typography>
        {book.genres.length > 0 && (
          <Typography variant="caption" color="text.secondary">
            {book.genres.map((genre) => genre.name).join(', ')}
          </Typography>
        )}
        <PriceTag price={book.price} variant="body2" />
        <DeliveryDate date={book.estimatedDeliveryDate} />
      </Box>
    </Box>
  );
}
