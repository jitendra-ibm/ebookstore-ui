import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import Favorite from '@mui/icons-material/Favorite';
import Button from '@mui/material/Button';
import { useLocation, useNavigate } from 'react-router';
import { useNotify } from '@/components/feedback/useNotify';
import { useAuth } from '@/features/auth/useAuth';
import { useToggleWishlist, useWishlist } from '@/features/wishlist/hooks';

interface AddToWishlistButtonProps {
  bookId: string;
  title: string;
}

/** Toggles the book in the wishlist. A guest is sent to log in and returns to this page. */
export function AddToWishlistButton({ bookId, title }: AddToWishlistButtonProps) {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useNotify();
  const wishlist = useWishlist(signedIn);
  const toggle = useToggleWishlist();

  const inWishlist = wishlist.data?.some((book) => book.id === bookId) ?? false;
  // The direction of the toggle depends on the list, so wait for it.
  const busy = status === 'loading' || (signedIn && wishlist.isPending) || toggle.isPending;

  const handleClick = () => {
    if (!signedIn) {
      void navigate('/login', { state: { from: location } });
      return;
    }
    toggle.mutate(
      { bookId, inWishlist },
      {
        onSuccess: () =>
          notify(
            inWishlist
              ? `Removed "${title}" from your wishlist.`
              : `Added "${title}" to your wishlist.`,
            'success',
          ),
      },
    );
  };

  return (
    <Button
      variant="outlined"
      color="inherit"
      aria-pressed={inWishlist}
      startIcon={inWishlist ? <Favorite /> : <FavoriteBorder />}
      disabled={busy}
      onClick={handleClick}
    >
      {inWishlist ? 'In Wishlist' : 'Add to Wishlist'}
    </Button>
  );
}
