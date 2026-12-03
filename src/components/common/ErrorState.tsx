import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';

interface ErrorStateProps {
  /** Must be a user-safe message (ApiError.message already is). Never pass raw server text. */
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'We could not load this. Please try again.', onRetry }: ErrorStateProps) {
  return (
    <Alert
      severity="error"
      role="alert"
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    >
      {message}
    </Alert>
  );
}
