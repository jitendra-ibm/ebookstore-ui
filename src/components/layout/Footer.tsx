import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export function Footer() {
  return (
    <Box
      component="footer"
      sx={{ py: 2, textAlign: 'center', borderTop: 1, borderColor: 'divider' }}
    >
      <Typography variant="caption" color="text.secondary">
        © {new Date().getFullYear()} Book Worm
      </Typography>
    </Box>
  );
}
