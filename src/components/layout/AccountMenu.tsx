import { useState } from 'react';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import { Link as RouterLink } from 'react-router';
import { useAuth } from '@/features/auth/useAuth';
import { useThemeMode } from '@/theme/useThemeMode';

export function AccountMenu() {
  const { status, user, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const close = () => setAnchorEl(null);

  return (
    <>
      <IconButton
        color="inherit"
        aria-label="Account menu"
        aria-haspopup="menu"
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        <AccountCircleOutlined />
      </IconButton>
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={close}>
        {status === 'authenticated' && user
          ? [
              <MenuItem key="name" disabled>
                <ListItemText primary={user.name} secondary={user.email} />
              </MenuItem>,
              <MenuItem
                key="logout"
                onClick={() => {
                  close();
                  logout();
                }}
              >
                Log out
              </MenuItem>,
            ]
          : [
              <MenuItem key="login" component={RouterLink} to="/login" onClick={close}>
                Log in
              </MenuItem>,
              <MenuItem key="register" component={RouterLink} to="/register" onClick={close}>
                Register
              </MenuItem>,
            ]}
        <Divider />
        <MenuItem
          onClick={() => {
            close();
            toggleMode();
          }}
        >
          {mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        </MenuItem>
      </Menu>
    </>
  );
}
