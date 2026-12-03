import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useLocation } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { FormTextField } from '@/components/forms/FormTextField';
import { useAuth } from '@/features/auth/useAuth';
import { registerSchema, type RegisterFormValues } from '@/features/auth/schemas';

const SERVER_FIELDS: ReadonlySet<string> = new Set(['name', 'email', 'password']);

export function Component() {
  const { register } = useAuth();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setFormError(null);
    try {
      // On success GuestOnlyRoute sees the new session and redirects to the original page.
      await register({ name, email, password });
    } catch (error) {
      if (!isApiError(error)) {
        setFormError('Something went wrong. Please try again.');
        return;
      }
      let mapped = false;
      for (const { field, message } of error.fieldErrors) {
        if (SERVER_FIELDS.has(field)) {
          setError(field as 'name' | 'email' | 'password', { type: 'server', message });
          mapped = true;
        }
      }
      if (!mapped) setFormError(error.message);
    }
  });

  return (
    <Paper component="section" sx={{ maxWidth: 440, mx: 'auto', p: { xs: 2, sm: 4 } }} aria-labelledby="register-title">
      <Typography id="register-title" variant="h5" component="h1" gutterBottom>
        Create your account
      </Typography>
      <Box component="form" onSubmit={onSubmit} noValidate sx={{ display: 'grid', gap: 2 }}>
        {formError && (
          <Alert severity="error" role="alert">
            {formError}
          </Alert>
        )}
        <FormTextField control={control} name="name" label="Name" autoComplete="name" autoFocus required />
        <FormTextField control={control} name="email" label="E-mail" type="email" autoComplete="email" required />
        <FormTextField
          control={control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          helperText="At least 8 characters."
          required
        />
        <FormTextField
          control={control}
          name="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
        />
        <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Register'}
        </Button>
        <Typography variant="body2">
          Already have an account?{' '}
          <Link component={RouterLink} to="/login" state={location.state}>
            Log in
          </Link>
        </Typography>
      </Box>
    </Paper>
  );
}
