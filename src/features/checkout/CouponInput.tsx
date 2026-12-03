import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { isApiError } from '@/api/ApiError';
import type { Cart } from '@/api/types';
import { useApplyCoupon, useRemoveCoupon } from '@/features/cart/hooks';

const MAX_CODE_LENGTH = 30;

/** Coupon field with Apply (slide 06). The server validates the code and returns the new totals. */
export function CouponInput({ coupon }: { coupon: Cart['coupon'] }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const apply = useApplyCoupon();
  const remove = useRemoveCoupon();

  if (coupon) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="body2" role="status">
          Coupon {coupon.code} applied
        </Typography>
        <Button
          size="small"
          color="inherit"
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
        >
          Remove coupon
        </Button>
      </Box>
    );
  }

  const submit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Enter a coupon code.');
      return;
    }
    setError(null);
    apply.mutate(trimmed, {
      onSuccess: () => setCode(''),
      // A rejected code carries a field error; anything else is reported by the global error handler.
      onError: (failure) => {
        if (isApiError(failure) && failure.fieldErrors.length > 0)
          setError('This coupon is not valid.');
      },
    });
  };

  return (
    <Box
      component="form"
      onSubmit={submit}
      noValidate
      aria-label="Apply coupon"
      sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}
    >
      <TextField
        size="small"
        fullWidth
        label="Apply Coupon"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        error={Boolean(error)}
        helperText={error}
        autoComplete="off"
        slotProps={{ htmlInput: { maxLength: MAX_CODE_LENGTH } }}
      />
      <Button type="submit" variant="contained" disabled={apply.isPending} sx={{ flexShrink: 0 }}>
        Apply
      </Button>
    </Box>
  );
}
