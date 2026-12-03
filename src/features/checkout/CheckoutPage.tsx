import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useNavigate } from 'react-router';
import { AppBreadcrumbs } from '@/components/common/AppBreadcrumbs';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageLoading } from '@/components/common/PageLoading';
import { CartReview } from '@/features/cart/CartReview';
import { useCart } from '@/features/cart/useCart';
import { AddressForm, type CheckoutAddress } from '@/features/checkout/AddressForm';
import { useStartCheckout, type PaymentLocationState } from '@/features/checkout/hooks';
import { OrderSummaryCard } from '@/features/checkout/OrderSummaryCard';

/** Shopping Cart + Address + Grand Total (slide 06). Pay Now starts a checkout session, then opens payment. */
export function Component() {
  const { cart, isLoading, isError, refetch } = useCart();
  const startCheckout = useStartCheckout();
  const navigate = useNavigate();

  const handleSubmit = async (request: CheckoutAddress) => {
    const session = await startCheckout.mutateAsync(request);
    const state: PaymentLocationState = { session };
    await navigate('/checkout/payment', { state });
  };

  const breadcrumbs = [{ label: 'Home', to: '/' }, { label: 'Checkout' }];

  if (isLoading) return <PageLoading />;
  if (isError || !cart) {
    return (
      <>
        <AppBreadcrumbs items={breadcrumbs} />
        <ErrorState
          message="We could not load your cart. Please try again."
          onRetry={() => void refetch()}
        />
      </>
    );
  }

  return (
    <>
      <AppBreadcrumbs items={breadcrumbs} />
      <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
        Shopping Cart
      </Typography>

      {cart.items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Add a book to start your order."
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Browse books
            </Button>
          }
        />
      ) : (
        <Box sx={{ display: 'grid', gap: 3 }}>
          <CartReview cart={cart} />
          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: '1fr', md: '3fr 2fr' },
              alignItems: 'start',
            }}
          >
            <AddressForm onSubmit={handleSubmit} />
            <OrderSummaryCard cart={cart} paying={startCheckout.isPending} />
          </Box>
        </Box>
      )}
    </>
  );
}
