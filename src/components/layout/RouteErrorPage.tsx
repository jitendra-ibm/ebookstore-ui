import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useRouteError } from 'react-router';

/** Route-level error screen. Shows a generic message only; details are never exposed to the user. */
export function RouteErrorPage() {
  const error = useRouteError();
  if (import.meta.env.DEV) {
    console.error(error);
  }

  return (
    <Box role="alert" sx={{ p: 4, textAlign: 'center' }}>
      <Typography component="h1" variant="h5" gutterBottom>
        Something went wrong
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Please try again, or return to the home page.
      </Typography>
      <Button component={RouterLink} to="/" variant="contained">
        Go to home page
      </Button>
    </Box>
  );
}
