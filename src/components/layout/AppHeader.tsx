import AppBar from '@mui/material/AppBar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import MenuIcon from '@mui/icons-material/Menu';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import { Link as RouterLink, NavLink } from 'react-router';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { NAV_LINKS } from '@/components/layout/navLinks';

interface AppHeaderProps {
  onToggleDrawer: () => void;
  /** Whether the category drawer is open (for `aria-expanded`). */
  drawerOpen?: boolean;
  /** Total copies in the signed-in user's cart (0 for guests). */
  cartCount?: number;
}

export function AppHeader({ onToggleDrawer, drawerOpen = false, cartCount = 0 }: AppHeaderProps) {
  return (
    <AppBar position="fixed" color="default" enableColorOnDark sx={{ zIndex: 'drawer' }}>
      <Toolbar variant="dense">
        <IconButton
          edge="start"
          color="inherit"
          aria-label="Toggle categories"
          aria-expanded={drawerOpen}
          onClick={onToggleDrawer}
        >
          <MenuIcon />
        </IconButton>
        <Typography
          component={RouterLink}
          to="/"
          variant="subtitle1"
          sx={{ fontWeight: 600, color: 'inherit', textDecoration: 'none', mx: 1 }}
        >
          Book Worm
        </Typography>
        <Box
          component="nav"
          aria-label="Primary"
          sx={{ display: { xs: 'none', sm: 'flex' }, ml: 2 }}
        >
          {NAV_LINKS.map((link) => (
            <Button
              key={link.to}
              component={NavLink}
              to={link.to}
              color="inherit"
              size="small"
              sx={{ '&.active': { textDecoration: 'underline' } }}
            >
              {link.label}
            </Button>
          ))}
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <IconButton
          component={RouterLink}
          to="/checkout"
          color="inherit"
          aria-label={`Cart, ${cartCount} items`}
        >
          <Badge badgeContent={cartCount} color="error">
            <ShoppingCartOutlined />
          </Badge>
        </IconButton>
        <AccountMenu />
      </Toolbar>
    </AppBar>
  );
}
