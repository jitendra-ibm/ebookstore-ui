import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { isApiError } from '@/api/ApiError';
import type { Address } from '@/api/types';
import { FormTextField } from '@/components/forms/FormTextField';
import { useAddresses } from '@/features/cart/hooks';
import {
  ADDRESS_FORM_ID,
  addressSchema,
  COUNTRIES,
  EMPTY_ADDRESS,
  isAddressField,
  PHONE_CODES,
  toAddress,
  toFormValues,
  type AddressFormValues,
} from '@/features/checkout/addressSchema';

export type CheckoutAddress = { addressId: string } | { address: Address };

interface AddressFormProps {
  /** Starts checkout. A rejected promise is shown on the form (field errors are mapped onto the fields). */
  onSubmit: (address: CheckoutAddress) => Promise<void>;
}

/**
 * Delivery address (slide 06). "Use Saved Address" fills the form from /me/addresses and locks it;
 * the saved id is then sent instead of the fields. Submitted by the Pay Now button in the summary card.
 */
export function AddressForm({ onSubmit }: AddressFormProps) {
  const { data: saved = [] } = useAddresses();
  const [useSaved, setUseSaved] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, reset, setError } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: EMPTY_ADDRESS,
  });

  const chosen = saved.find((address) => address.id === savedId);

  const selectSaved = (id: string) => {
    const address = saved.find((candidate) => candidate.id === id);
    if (!address) return;
    setSavedId(id);
    reset(toFormValues(address));
  };

  const toggleSaved = (checked: boolean) => {
    setUseSaved(checked);
    setFormError(null);
    if (checked && saved[0]?.id) {
      selectSaved(saved[0].id);
    } else {
      setSavedId(null);
      reset(EMPTY_ADDRESS);
    }
  };

  const submit = async (request: CheckoutAddress) => {
    setFormError(null);
    try {
      await onSubmit(request);
    } catch (error) {
      if (!isApiError(error)) {
        setFormError('Something went wrong. Please try again.');
        return;
      }
      let mapped = false;
      for (const { field, message } of error.fieldErrors) {
        if (isAddressField(field)) {
          setError(field, { type: 'server', message });
          mapped = true;
        }
      }
      if (!mapped) setFormError(error.message);
    }
  };

  const handleFormSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    if (useSaved && chosen?.id) {
      event.preventDefault();
      void submit({ addressId: chosen.id });
      return;
    }
    void handleSubmit((values) => submit({ address: toAddress(values) }))(event);
  };

  const locked = useSaved;

  return (
    <Paper component="section" aria-labelledby="address-heading" sx={{ p: { xs: 2, md: 3 } }}>
      <Typography id="address-heading" component="h2" variant="h6" gutterBottom>
        Address
      </Typography>

      <Box
        component="form"
        id={ADDRESS_FORM_ID}
        aria-labelledby="address-heading"
        onSubmit={handleFormSubmit}
        noValidate
        sx={{ display: 'grid', gap: 2 }}
      >
        {formError && (
          <Alert severity="error" role="alert">
            {formError}
          </Alert>
        )}

        {saved.length > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={useSaved}
                  onChange={(event) => toggleSaved(event.target.checked)}
                />
              }
              label="Use Saved Address"
            />
            {useSaved && saved.length > 1 && (
              <TextField
                select
                size="small"
                label="Saved address"
                value={savedId ?? ''}
                onChange={(event) => selectSaved(event.target.value)}
                sx={{ minWidth: 240 }}
              >
                {saved.map((address) => (
                  <MenuItem key={address.id} value={address.id}>
                    {address.line1}, {address.city}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>
        )}

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
          }}
        >
          <FormTextField
            control={control}
            name="firstName"
            label="First Name"
            autoComplete="given-name"
            required
            disabled={locked}
          />
          <FormTextField
            control={control}
            name="lastName"
            label="Last Name"
            autoComplete="family-name"
            required
            disabled={locked}
          />
          <FormTextField
            control={control}
            name="line1"
            label="Address"
            autoComplete="address-line1"
            required
            disabled={locked}
          />
          <FormTextField
            control={control}
            name="line2"
            label="Address Line 2"
            autoComplete="address-line2"
            disabled={locked}
          />
          <FormTextField
            control={control}
            name="email"
            label="E-mail"
            type="email"
            autoComplete="email"
            required
            disabled={locked}
          />
          <FormTextField
            control={control}
            name="city"
            label="City"
            autoComplete="address-level2"
            required
            disabled={locked}
          />
          <FormTextField
            control={control}
            name="pin"
            label="Pin"
            autoComplete="postal-code"
            required
            disabled={locked}
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
          />
          <FormTextField
            control={control}
            name="state"
            label="State"
            autoComplete="address-level1"
            required
            disabled={locked}
          />
          <FormTextField
            control={control}
            name="country"
            label="Country"
            select
            autoComplete="country-name"
            required
            disabled={locked}
          >
            {COUNTRIES.map((country) => (
              <MenuItem key={country} value={country}>
                {country}
              </MenuItem>
            ))}
          </FormTextField>
          <Box
            sx={{
              display: 'grid',
              gap: 1,
              gridTemplateColumns: '110px 1fr',
              gridColumn: { sm: '1 / -1', md: 'auto' },
            }}
          >
            <FormTextField
              control={control}
              name="phoneCountryCode"
              label="Code"
              select
              required
              disabled={locked}
            >
              {PHONE_CODES.map((code) => (
                <MenuItem key={code} value={code}>
                  {code}
                </MenuItem>
              ))}
            </FormTextField>
            <FormTextField
              control={control}
              name="phone"
              label="Phone Number"
              type="tel"
              autoComplete="tel-national"
              required
              disabled={locked}
              slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 14 } }}
            />
          </Box>
        </Box>
      </Box>
    </Paper>
  );
}
