import AddShoppingCartOutlined from '@mui/icons-material/AddShoppingCartOutlined';
import Button from '@mui/material/Button';
import { useLocation, useNavigate } from 'react-router';
import { useNotify } from '@/components/feedback/useNotify';
import { useAuth } from '@/features/auth/useAuth';
import { useAddToCart } from '@/features/cart/hooks';

interface AddToCartButtonProps {
  bookId: string;
  title: string;
}

/** Adds one copy to the cart. A guest is sent to log in and returns to this page (there is no guest cart). */
export function AddToCartButton({ bookId, title }: AddToCartButtonProps) {
  const { status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useNotify();
  const addToCart = useAddToCart();

  const handleClick = () => {
    if (status !== 'authenticated') {
      void navigate('/login', { state: { from: location } });
      return;
    }
    // Failures are reported by the global mutation error handler.
    addToCart.mutate(
      { bookId },
      { onSuccess: () => notify(`Added "${title}" to your cart.`, 'success') },
    );
  };

  return (
    <Button
      variant="contained"
      startIcon={<AddShoppingCartOutlined />}
      disabled={status === 'loading' || addToCart.isPending}
      onClick={handleClick}
    >
      Add to Cart
    </Button>
  );
}
