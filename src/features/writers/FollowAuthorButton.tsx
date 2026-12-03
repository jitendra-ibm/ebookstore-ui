import Button from '@mui/material/Button';
import { useLocation, useNavigate } from 'react-router';
import { useNotify } from '@/components/feedback/useNotify';
import { useAuth } from '@/features/auth/useAuth';
import { useToggleWriter, useWriters } from '@/features/writers/hooks';

interface FollowAuthorButtonProps {
  authorId: string;
  name: string;
}

/** Follows or unfollows an author ("My Writers"). A guest is sent to log in and returns to this page. */
export function FollowAuthorButton({ authorId, name }: FollowAuthorButtonProps) {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useNotify();
  const writers = useWriters(signedIn);
  const toggle = useToggleWriter();

  const following = writers.data?.some((writer) => writer.id === authorId) ?? false;
  // The direction of the toggle depends on the list, so wait for it.
  const busy = status === 'loading' || (signedIn && writers.isPending) || toggle.isPending;

  const handleClick = () => {
    if (!signedIn) {
      void navigate('/login', { state: { from: location } });
      return;
    }
    toggle.mutate(
      { authorId, following },
      {
        onSuccess: () =>
          notify(following ? `You unfollowed ${name}.` : `You now follow ${name}.`, 'success'),
      },
    );
  };

  return (
    <Button
      variant={following ? 'outlined' : 'contained'}
      size="small"
      aria-pressed={following}
      aria-label={`${following ? 'Unfollow' : 'Follow'} ${name}`}
      disabled={busy}
      onClick={handleClick}
    >
      {following ? 'Unfollow' : 'Follow'}
    </Button>
  );
}
