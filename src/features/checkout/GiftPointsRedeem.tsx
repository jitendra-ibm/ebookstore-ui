import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { Cart } from '@/api/types';
import { useGiftPoints, useRedeemGiftPoints } from '@/features/cart/hooks';

/**
 * Redeem gift points (journey step 10). 1 point = ₹1; the server decides how many points are
 * actually applied and returns the new totals. Entering 0 clears the redemption.
 */
export function GiftPointsRedeem({ applied }: { applied: Cart['giftPointsDiscount'] }) {
  const { data: balance } = useGiftPoints();
  const redeem = useRedeemGiftPoints();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (balance === undefined) return null;

  const submit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{1,6}$/.test(value)) {
      setError('Enter a whole number of points.');
      return;
    }
    const points = Number(value);
    if (points > balance) {
      setError(`You have ${balance} points available.`);
      return;
    }
    setError(null);
    redeem.mutate(points, { onSuccess: () => setValue('') });
  };

  return (
    <Box
      component="form"
      onSubmit={submit}
      noValidate
      aria-label="Redeem gift points"
      sx={{ display: 'grid', gap: 0.5 }}
    >
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
        <TextField
          size="small"
          fullWidth
          label="Gift points"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          error={Boolean(error)}
          helperText={error}
          autoComplete="off"
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
        />
        <Button type="submit" variant="outlined" disabled={redeem.isPending} sx={{ flexShrink: 0 }}>
          Redeem
        </Button>
      </Box>
      <Typography variant="caption" color="text.secondary">
        {applied ? 'Points applied. Enter 0 to clear. ' : ''}Balance: {balance} points (1 point =
        ₹1)
      </Typography>
    </Box>
  );
}
