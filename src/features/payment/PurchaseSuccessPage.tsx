import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useNavigate, useParams } from 'react-router';
import { BookCard } from '@/components/books/BookCard';
import { BookstoreBackdrop } from '@/components/common/BookstoreBackdrop';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageLoading } from '@/components/common/PageLoading';
import { isApiError } from '@/api/ApiError';
import { useOrder } from '@/features/orders/hooks';

/** Confirmation dialog (slide 09): the purchased books and "Continue your Shopping". */
export function Component() {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const { data: order, isLoading, isError, error, refetch } = useOrder(orderId);

  const goShopping = () => void navigate('/');

  if (isLoading) return <PageLoading />;
  if (isError || !order) {
    return isApiError(error) && error.status === 404 ? (
      <EmptyState
        title="Order not found"
        description="We could not find this order."
        action={
          <Button component={RouterLink} to="/orders" variant="contained">
            My Orders
          </Button>
        }
      />
    ) : (
      <ErrorState
        message="We could not load your order. Please try again."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    // Slide 08: same bookstore background as the payment screen, with the confirmation centred on it.
    <BookstoreBackdrop>
      <Dialog
        open
        slotProps={{ backdrop: { sx: { bgcolor: 'transparent' } } }}
        onClose={goShopping}
        aria-labelledby="purchase-success-title"
        fullWidth
        maxWidth="md"
      >
        <DialogContent sx={{ textAlign: 'center', pt: 4 }}>
          <CheckCircle color="success" sx={{ fontSize: 48 }} aria-hidden />
          <Typography id="purchase-success-title" component="h1" variant="h6" sx={{ mt: 1, mb: 3 }}>
            Your purchase of the following reads is successful
          </Typography>

          <Box
            component="ul"
            aria-label="Purchased books"
            sx={{
              listStyle: 'none',
              m: 0,
              p: 0,
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
              textAlign: 'left',
            }}
          >
            {order.items.map((line) => (
              <li key={line.book.id}>
                <BookCard book={line.book} />
                {line.quantity > 1 && (
                  <Typography variant="caption" color="text.secondary">
                    Quantity: {line.quantity}
                  </Typography>
                )}
              </li>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
          <Button variant="contained" size="large" onClick={goShopping} autoFocus>
            Continue your Shopping
          </Button>
        </DialogActions>
      </Dialog>
    </BookstoreBackdrop>
  );
}
