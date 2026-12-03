import Typography from '@mui/material/Typography';
import { formatDeliveryDate } from '@/utils/format';

interface DeliveryDateProps {
  /** ISO-8601 date (YYYY-MM-DD). */
  date: string;
  prefix?: string;
}

/** "Delivery by Mon, 21 Jul". Renders nothing when the date is missing or malformed. */
export function DeliveryDate({ date, prefix = 'Delivery by' }: DeliveryDateProps) {
  const label = formatDeliveryDate(date);
  if (!label) return null;

  return (
    <Typography variant="caption" color="text.secondary">
      {prefix}{' '}
      <time dateTime={date.slice(0, 10)}>
        <strong>{label}</strong>
      </time>
    </Typography>
  );
}
