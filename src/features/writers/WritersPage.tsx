import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { isApiError } from '@/api/ApiError';
import type { AuthorDetail } from '@/api/types';
import { AppBreadcrumbs } from '@/components/common/AppBreadcrumbs';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { FollowAuthorButton } from '@/features/writers/FollowAuthorButton';
import { useWriters } from '@/features/writers/hooks';

function WriterRow({ writer }: { writer: AuthorDetail }) {
  const titleId = `writer-${writer.id}`;
  return (
    <Paper
      component="li"
      aria-labelledby={titleId}
      sx={{
        p: 2,
        display: 'flex',
        gap: 2,
        alignItems: 'center',
        flexWrap: 'wrap',
        listStyle: 'none',
      }}
    >
      <Avatar src={writer.photoUrl} alt="" sx={{ width: 56, height: 56 }}>
        {writer.name.charAt(0)}
      </Avatar>
      <Box sx={{ flexGrow: 1, minWidth: 180 }}>
        <Typography
          id={titleId}
          component={RouterLink}
          to={`/authors/${encodeURIComponent(writer.id)}`}
          sx={{ fontWeight: 700, color: 'inherit' }}
        >
          {writer.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {writer.bookCount} {writer.bookCount === 1 ? 'book' : 'books'}
        </Typography>
      </Box>
      <FollowAuthorButton authorId={writer.id} name={writer.name} />
    </Paper>
  );
}

/** "My Writers" (nav link): authors the user follows. The layout is inferred: the slides show no such screen. */
export function Component() {
  const { data, isPending, isError, error, refetch } = useWriters();

  return (
    <Box>
      <AppBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My Writers' }]} />
      <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
        My Writers
      </Typography>

      {isPending && (
        <Box aria-busy="true" sx={{ display: 'grid', gap: 2 }}>
          <Skeleton variant="rounded" height={88} />
          <Skeleton variant="rounded" height={88} />
        </Box>
      )}

      {isError && (
        <ErrorState
          message={isApiError(error) ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      )}

      {data && data.length === 0 && (
        <EmptyState
          title="You are not following any writers"
          description="Follow an author from their page to see them here."
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Browse books
            </Button>
          }
        />
      )}

      {data && data.length > 0 && (
        <Box
          component="ul"
          aria-label="Followed writers"
          sx={{ m: 0, p: 0, display: 'grid', gap: 2 }}
        >
          {data.map((writer) => (
            <WriterRow key={writer.id} writer={writer} />
          ))}
        </Box>
      )}
    </Box>
  );
}
