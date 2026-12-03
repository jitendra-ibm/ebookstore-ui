import { useContext } from 'react';
import { NotificationContext, type NotificationContextValue } from '@/components/feedback/notificationContext';

export function useNotify(): NotificationContextValue['notify'] {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotify must be used within NotificationProvider');
  }
  return context.notify;
}
