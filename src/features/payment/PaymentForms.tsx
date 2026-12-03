import { useId, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import type { PaymentInput } from '@/features/payment/gateway';
import {
  cardSchema,
  collectErrors,
  upiSchema,
  walletSchema,
  WALLET_PROVIDERS,
  type FieldErrors,
} from '@/features/payment/paymentSchemas';

/**
 * These forms are deliberately uncontrolled: the typed values are read from the DOM with FormData on submit and
 * handed straight to `onSubmit`. They are never kept in React state, so card data cannot leak into app state.
 */
interface MethodFormProps {
  busy: boolean;
  onSubmit: (input: PaymentInput) => void;
  /** Accessible name of the <form>, for example "Credit Card payment". */
  label: string;
}

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};

function PaymentFormShell({
  label,
  busy,
  onSubmit,
  children,
}: Pick<MethodFormProps, 'label' | 'busy'> & {
  onSubmit: (data: FormData) => void;
  children: ReactNode;
}) {
  return (
    <Box
      component="form"
      aria-label={label}
      noValidate
      onSubmit={(event: React.SyntheticEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
      sx={{ display: 'grid', gap: 2 }}
    >
      <Box
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}
      >
        {children}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          {busy ? 'Processing…' : 'Pay Now'}
        </Button>
      </Box>
    </Box>
  );
}

/** Credit and debit cards (same fields, slide 07). */
export function CardForm({ busy, onSubmit, label }: MethodFormProps) {
  const id = useId();
  const [errors, setErrors] = useState<FieldErrors>({});

  const handle = (data: FormData) => {
    const parsed = cardSchema.safeParse({
      number: text(data, 'number'),
      name: text(data, 'name'),
      cvv: text(data, 'cvv'),
      expiry: text(data, 'expiry'),
    });
    if (!parsed.success) {
      setErrors(collectErrors(parsed.error));
      return;
    }
    setErrors({});
    onSubmit({ method: 'CARD', ...parsed.data });
  };

  return (
    <PaymentFormShell label={label} busy={busy} onSubmit={handle}>
      <TextField
        id={`${id}-number`}
        name="number"
        label="Card Number"
        placeholder="XXXX XXXX XXXX XXXX"
        autoComplete="cc-number"
        required
        error={Boolean(errors.number)}
        helperText={errors.number}
        slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 23 } }}
      />
      <TextField
        id={`${id}-name`}
        name="name"
        label="Name on Card"
        placeholder="Name"
        autoComplete="cc-name"
        required
        error={Boolean(errors.name)}
        helperText={errors.name}
        slotProps={{ htmlInput: { maxLength: 60 } }}
      />
      <TextField
        id={`${id}-cvv`}
        name="cvv"
        label="CVV"
        placeholder="XXX"
        type="password"
        autoComplete="cc-csc"
        required
        error={Boolean(errors.cvv)}
        helperText={errors.cvv}
        slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 4 } }}
      />
      <TextField
        id={`${id}-expiry`}
        name="expiry"
        label="Date of Expiry"
        placeholder="MM/YYYY"
        autoComplete="cc-exp"
        required
        error={Boolean(errors.expiry)}
        helperText={errors.expiry}
        slotProps={{ htmlInput: { maxLength: 9 } }}
      />
    </PaymentFormShell>
  );
}

export function UpiForm({ busy, onSubmit, label }: MethodFormProps) {
  const id = useId();
  const [errors, setErrors] = useState<FieldErrors>({});

  const handle = (data: FormData) => {
    const parsed = upiSchema.safeParse({ vpa: text(data, 'vpa') });
    if (!parsed.success) {
      setErrors(collectErrors(parsed.error));
      return;
    }
    setErrors({});
    onSubmit({ method: 'UPI', ...parsed.data });
  };

  return (
    <PaymentFormShell label={label} busy={busy} onSubmit={handle}>
      <TextField
        id={`${id}-vpa`}
        name="vpa"
        label="UPI ID"
        placeholder="name@bank"
        autoComplete="off"
        required
        error={Boolean(errors.vpa)}
        helperText={errors.vpa}
        slotProps={{ htmlInput: { maxLength: 100 } }}
      />
    </PaymentFormShell>
  );
}

export function WalletForm({ busy, onSubmit, label }: MethodFormProps) {
  const id = useId();
  const [errors, setErrors] = useState<FieldErrors>({});

  const handle = (data: FormData) => {
    const parsed = walletSchema.safeParse({ provider: text(data, 'provider') });
    if (!parsed.success) {
      setErrors(collectErrors(parsed.error));
      return;
    }
    setErrors({});
    onSubmit({ method: 'WALLET', ...parsed.data });
  };

  return (
    <PaymentFormShell label={label} busy={busy} onSubmit={handle}>
      <TextField
        id={`${id}-provider`}
        name="provider"
        label="Wallet"
        select
        defaultValue=""
        required
        error={Boolean(errors.provider)}
        helperText={errors.provider}
      >
        {WALLET_PROVIDERS.map((provider) => (
          <MenuItem key={provider} value={provider}>
            {provider}
          </MenuItem>
        ))}
      </TextField>
    </PaymentFormShell>
  );
}
