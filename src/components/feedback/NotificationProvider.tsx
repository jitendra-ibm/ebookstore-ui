import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { setGlobalErrorReporter } from '@/api/queryClient';
import {
  NotificationContext,
  type NotificationContextValue,
  type NotificationSeverity,
} from '@/components/feedback/notificationContext';

interface Message {
  id: number;
  text: string;
  severity: NotificationSeverity;
}

const AUTO_HIDE_MS = 6000;

/** One snackbar at a time (latest wins). Also receives the global API error reports. */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<Message | null>(null);
  const [open, setOpen] = useState(false);

  const notify = useCallback<NotificationContextValue['notify']>((text, severity = 'info') => {
    setMessage((previous) => ({ id: (previous?.id ?? 0) + 1, text, severity }));
    setOpen(true);
  }, []);

  useEffect(() => {
    setGlobalErrorReporter((text) => notify(text, 'error'));
    return () => setGlobalErrorReporter(null);
  }, [notify]);

  const value = useMemo(() => ({ notify }), [notify]);

  const handleClose = (_event: unknown, reason?: string) => {
    if (reason === 'clickaway') return;
    setOpen(false);
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Snackbar
        key={message?.id}
        open={open}
        autoHideDuration={AUTO_HIDE_MS}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={message?.severity ?? 'info'}
          variant="filled"
          onClose={(event) => handleClose(event)}
          sx={{ width: '100%' }}
        >
          {message?.text}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  );
}
