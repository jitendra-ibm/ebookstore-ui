import { Navigate, type RouteObject } from 'react-router';
import { GuestOnlyRoute, ProtectedRoute } from '@/app/routeGuards';
import { PageLoading } from '@/components/common/PageLoading';
import { RootLayout } from '@/components/layout/RootLayout';
import { RouteErrorPage } from '@/components/layout/RouteErrorPage';

// Every page is code-split via `lazy`; each module exports `Component`.
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    // Shown while the first (lazy) route module loads.
    HydrateFallback: PageLoading,
    children: [
      // Public
      { index: true, lazy: () => import('@/features/catalogue/CataloguePage') },
      { path: 'category/:categorySlug', lazy: () => import('@/features/catalogue/CataloguePage') },
      { path: 'search', lazy: () => import('@/features/catalogue/CataloguePage') },
      { path: 'publishers/:publisherId', lazy: () => import('@/features/catalogue/CataloguePage') },
      { path: 'books/:bookId', lazy: () => import('@/features/book-detail/BookDetailPage') },
      { path: 'authors/:authorId', lazy: () => import('@/features/writers/AuthorPage') },
      { path: 'cart', element: <Navigate to="/checkout" replace /> },

      // Guests only
      {
        element: <GuestOnlyRoute />,
        children: [
          { path: 'login', lazy: () => import('@/features/auth/LoginPage') },
          { path: 'register', lazy: () => import('@/features/auth/RegisterPage') },
        ],
      },

      // Signed-in users only
      {
        element: <ProtectedRoute />,
        children: [
          { path: 'checkout', lazy: () => import('@/features/checkout/CheckoutPage') },
          { path: 'checkout/payment', lazy: () => import('@/features/payment/PaymentPage') },
          {
            path: 'checkout/success/:orderId',
            lazy: () => import('@/features/payment/PurchaseSuccessPage'),
          },
          { path: 'orders', lazy: () => import('@/features/orders/OrdersPage') },
          { path: 'orders/:orderId', lazy: () => import('@/features/orders/OrderDetailPage') },
          { path: 'wishlist', lazy: () => import('@/features/wishlist/WishlistPage') },
          { path: 'writers', lazy: () => import('@/features/writers/WritersPage') },
        ],
      },

      { path: '*', lazy: () => import('@/components/layout/NotFoundPage') },
    ],
  },
];
