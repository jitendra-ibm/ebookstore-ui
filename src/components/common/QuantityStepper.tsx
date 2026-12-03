import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

interface QuantityStepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  /** The API accepts 1–10 per line. */
  max?: number;
  disabled?: boolean;
  /** Name of the item, so assistive tech hears "Increase quantity of <title>". */
  itemLabel?: string;
}

export function QuantityStepper({ value, onChange, min = 1, max = 10, disabled = false, itemLabel }: QuantityStepperProps) {
  const suffix = itemLabel ? ` of ${itemLabel}` : '';

  return (
    <Box
      role="group"
      aria-label={`Quantity${suffix}`}
      sx={{ display: 'inline-flex', alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 1 }}
    >
      <IconButton
        size="small"
        aria-label={`Decrease quantity${suffix}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <RemoveIcon fontSize="small" />
      </IconButton>
      <Typography component="output" aria-live="polite" sx={{ minWidth: 32, textAlign: 'center' }}>
        {value}
      </Typography>
      <IconButton
        size="small"
        aria-label={`Increase quantity${suffix}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <AddIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
