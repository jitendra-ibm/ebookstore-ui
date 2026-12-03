import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import { banners } from '@/images';

/**
 * Full-area bookstore background for the payment and purchase-confirmation screens (slides 07 and 08).
 * It fills the content area under the header (negative margins cancel the layout padding). The slides show
 * the image slightly muted, so a dark overlay sits on top of it; `bgcolor` is only the colour while it loads.
 * The dialogs rendered inside use a transparent backdrop, so this image stays visible around them.
 */
export function BookstoreBackdrop({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        m: { xs: -2, md: -3 },
        minHeight: 'calc(100vh - 48px)',
        bgcolor: 'primary.dark',
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.35)), url(${banners.payment})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {children}
    </Box>
  );
}
