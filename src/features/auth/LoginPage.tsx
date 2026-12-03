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
import { loginSchema, type LoginFormValues } from '@/features/auth/schemas';

export function Component() {
  const { login } = useAuth();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      // On success GuestOnlyRoute sees the new session and redirects to the original page.
      await login(values);
    } catch (error) {
      // Same message for every credential failure, so the form never reveals which part was wrong.
      setFormError(
        isApiError(error) && error.status === 401
          ? 'E-mail or password is incorrect.'
          : isApiError(error)
            ? error.message
            : 'Something went wrong. Please try again.',
      );
    }
  });

  return (
    <Paper component="section" sx={{ maxWidth: 440, mx: 'auto', p: { xs: 2, sm: 4 } }} aria-labelledby="login-title">
      <Typography id="login-title" variant="h5" component="h1" gutterBottom>
        Log in
      </Typography>
      {Boolean(location.state && (location.state as { from?: unknown }).from) && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Please log in to continue.
        </Alert>
      )}
      <Box component="form" onSubmit={onSubmit} noValidate sx={{ display: 'grid', gap: 2 }}>
        {formError && (
          <Alert severity="error" role="alert">
            {formError}
          </Alert>
        )}
        <FormTextField control={control} name="email" label="E-mail" type="email" autoComplete="email" autoFocus required />
        <FormTextField
          control={control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
        />
        <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </Button>
        <Typography variant="body2">
          New to Book Worm?{' '}
          <Link component={RouterLink} to="/register" state={location.state}>
            Create an account
          </Link>
        </Typography>
      </Box>
    </Paper>
  );
}
