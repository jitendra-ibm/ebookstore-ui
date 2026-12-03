import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useParams, useSearchParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { AppBreadcrumbs } from '@/components/common/AppBreadcrumbs';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageLoading } from '@/components/common/PageLoading';
import { useAuthor } from '@/features/book-detail/hooks';
import { BookResults } from '@/features/catalogue/BookResults';
import { parsePage } from '@/features/catalogue/catalogueParams';
import { FollowAuthorButton } from '@/features/writers/FollowAuthorButton';

/** Author bio, a follow button ("My Writers") and their books. */
export function Component() {
  const { authorId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const author = useAuthor(authorId);

  if (author.isPending) return <PageLoading />;

  if (author.isError) {
    if (isApiError(author.error) && author.error.status === 404) {
      return <EmptyState title="Author not found" description="We could not find this author." />;
    }
    return (
      <ErrorState
        message={isApiError(author.error) ? author.error.message : undefined}
        onRetry={() => void author.refetch()}
      />
    );
  }

  const { data } = author;

  return (
    <Box>
      <AppBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: data.name }]} />
      <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', mb: 4 }}>
        <Avatar src={data.photoUrl} alt="" sx={{ width: 96, height: 96 }}>
          {data.name.charAt(0)}
        </Avatar>
        <Box>
          <Typography component="h1" variant="h5">
            {data.name}
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 640, mb: 1.5 }}>
            {data.bio}
          </Typography>
          <FollowAuthorButton authorId={data.id} name={data.name} />
        </Box>
      </Box>

      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Books by {data.name}
      </Typography>
      <BookResults
        query={{ authorId: data.id }}
        page={parsePage(searchParams)}
        onPageChange={(next) => setSearchParams(next > 1 ? { page: String(next) } : {})}
        label={`Books by ${data.name}`}
      />
    </Box>
  );
}
