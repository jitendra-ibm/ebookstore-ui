import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { QueryProvider } from '@/app/QueryProvider';
import { NotificationProvider } from '@/components/feedback/NotificationProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ThemeModeProvider } from '@/theme/ThemeModeProvider';
import { routes } from '@/app/routes';

const router = createBrowserRouter(routes);

export function App() {
  return (
    <ThemeModeProvider>
      <NotificationProvider>
        <QueryProvider>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </QueryProvider>
      </NotificationProvider>
    </ThemeModeProvider>
  );
}
