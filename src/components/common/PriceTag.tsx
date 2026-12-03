import Typography, { type TypographyProps } from '@mui/material/Typography';
import type { Money } from '@/api/types';
import { formatMoney } from '@/utils/format';

interface PriceTagProps {
  price: Money;
  variant?: TypographyProps['variant'];
}

/** Renders a server-computed amount (integer paise) as rupees. It never calculates prices. */
export function PriceTag({ price, variant = 'subtitle1' }: PriceTagProps) {
  return (
    <Typography component="span" variant={variant} sx={{ fontWeight: 700 }}>
      {formatMoney(price)}
    </Typography>
  );
}
