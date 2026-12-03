import { useState } from 'react';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Toolbar from '@mui/material/Toolbar';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { Outlet, useLocation } from 'react-router';
import { AppHeader } from '@/components/layout/AppHeader';
import { CategoryDrawer, DRAWER_WIDTH } from '@/components/layout/CategoryDrawer';
import { Footer } from '@/components/layout/Footer';
import { useCart } from '@/features/cart/useCart';

/** Pages that list books (slide 04). Every other page uses the full width (slides 05 to 08). */
const isCataloguePath = (pathname: string) =>
  pathname === '/' ||
  pathname.startsWith('/category/') ||
  pathname === '/search' ||
  pathname.startsWith('/publishers/');

export function RootLayout() {
  const theme = useTheme();
  const { itemCount } = useCart();
  const { pathname } = useLocation();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const onCataloguePage = isCataloguePath(pathname);
  // The menu button's choice only applies to the kind of page it was made on; moving between a catalogue
  // page and a full-width page goes back to that page's default (open on desktop catalogue pages only).
  const [choice, setChoice] = useState<{ onCataloguePage: boolean; open: boolean } | null>(null);
  const open =
    choice && choice.onCataloguePage === onCataloguePage
      ? choice.open
      : isDesktop && onCataloguePage;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* First tab stop: lets keyboard users jump past the header and drawer (WCAG 2.4.1). */}
      <Link
        href="#main-content"
        sx={{
          position: 'absolute',
          left: 8,
          top: -48,
          zIndex: 'tooltip',
          px: 2,
          py: 1,
          bgcolor: 'background.paper',
          '&:focus': { top: 8 },
        }}
      >
        Skip to main content
      </Link>
      <AppHeader
        onToggleDrawer={() => setChoice({ onCataloguePage, open: !open })}
        drawerOpen={open}
        cartCount={itemCount}
      />
      <CategoryDrawer
        open={open}
        isDesktop={isDesktop}
        onClose={() => setChoice({ onCataloguePage, open: false })}
      />
      <Box
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          ml: isDesktop && open ? `${DRAWER_WIDTH}px` : 0,
          transition: theme.transitions.create('margin-left'),
        }}
      >
        <Toolbar variant="dense" />
        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{ flexGrow: 1, p: { xs: 2, md: 3 }, outline: 'none' }}
        >
          <Outlet />
        </Box>
        <Footer />
      </Box>
    </Box>
  );
}
