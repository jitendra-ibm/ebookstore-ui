import { Navigate, useLocation, useNavigate } from 'react-router';
import { BookstoreBackdrop } from '@/components/common/BookstoreBackdrop';
import { PaymentDialog } from '@/features/payment/PaymentDialog';
import { isSessionExpired, readCheckoutSession } from '@/features/payment/checkoutSession';

/** /checkout/payment: needs the checkout session from router state, otherwise returns to /checkout. */
export function Component() {
  const location = useLocation();
  const navigate = useNavigate();
  const session = readCheckoutSession(location.state);

  if (!session || isSessionExpired(session)) {
    return <Navigate to="/checkout" replace />;
  }

  return (
    // Slide 07: the bookstore image fills the content area, with the payment dialog centred on it.
    <BookstoreBackdrop>
      <PaymentDialog
        session={session}
        onClose={() => void navigate('/checkout', { replace: true })}
        // replace: Back from the confirmation must not return to a payment that already went through.
        onPaid={(orderId) =>
          void navigate(`/checkout/success/${encodeURIComponent(orderId)}`, { replace: true })
        }
      />
    </BookstoreBackdrop>
  );
}
