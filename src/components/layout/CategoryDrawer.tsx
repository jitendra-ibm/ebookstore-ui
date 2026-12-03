import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { NavLink } from 'react-router';
import { NAV_LINKS } from '@/components/layout/navLinks';
import { useCategories } from '@/features/catalogue/hooks';

export const DRAWER_WIDTH = 240;
const SKELETON_ROWS = 8;

interface CategoryDrawerProps {
  open: boolean;
  isDesktop: boolean;
  onClose: () => void;
}

/** Category sidebar (slide 04): persistent on desktop, a temporary drawer on mobile. Items come from GET /categories. */
export function CategoryDrawer({ open, isDesktop, onClose }: CategoryDrawerProps) {
  const categories = useCategories();
  const items = [{ slug: '', name: 'All' }, ...(categories.data ?? [])];
  const closeOnMobile = isDesktop ? undefined : onClose;

  return (
    <Drawer
      variant={isDesktop ? 'persistent' : 'temporary'}
      open={open}
      onClose={onClose}
      ModalProps={{ keepMounted: true }}
      sx={{
        width: isDesktop && open ? DRAWER_WIDTH : 0,
        flexShrink: 0,
        '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
      }}
    >
      <Toolbar />
      {/* The header hides these links on narrow screens, so the mobile drawer offers them instead. */}
      {!isDesktop && (
        <>
          <nav aria-label="Account pages">
            <List dense>
              {NAV_LINKS.map((link) => (
                <ListItem key={link.to} disablePadding>
                  <ListItemButton component={NavLink} to={link.to} onClick={onClose}>
                    <ListItemText primary={link.label} />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </nav>
          <Divider />
        </>
      )}
      <nav aria-label="Book categories">
        <List dense>
          {items.map((item) => (
            <ListItem key={item.slug || 'all'} disablePadding>
              <ListItemButton
                component={NavLink}
                to={item.slug ? `/category/${encodeURIComponent(item.slug)}` : '/'}
                end={!item.slug}
                onClick={closeOnMobile}
                sx={{ '&.active': { bgcolor: 'action.selected' } }}
              >
                <ListItemText primary={item.name} />
              </ListItemButton>
            </ListItem>
          ))}
          {categories.isPending &&
            Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <ListItem key={index} aria-hidden>
                <Skeleton width="70%" />
              </ListItem>
            ))}
        </List>
        {categories.isError && (
          <Typography role="alert" variant="caption" color="text.secondary" sx={{ px: 2 }}>
            Categories could not be loaded.
          </Typography>
        )}
      </nav>
    </Drawer>
  );
}
