import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { useAuthor } from '@/features/book-detail/hooks';

/** "About the writer" (slide 05): photo, name and bio. Renders nothing if the author cannot be loaded. */
export function AuthorBio({ authorId }: { authorId: string }) {
  const author = useAuthor(authorId);

  if (author.isError) return null;

  return (
    <Box component="section" aria-labelledby="about-writer" sx={{ mt: 4 }}>
      <Typography id="about-writer" component="h2" variant="h6" sx={{ mb: 2 }}>
        About the writer
      </Typography>
      {author.isPending ? (
        <Box aria-hidden sx={{ display: 'flex', gap: 2 }}>
          <Skeleton variant="circular" width={72} height={72} />
          <Box sx={{ flexGrow: 1 }}>
            <Skeleton width="30%" />
            <Skeleton />
            <Skeleton width="80%" />
          </Box>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Avatar src={author.data.photoUrl} alt="" sx={{ width: 72, height: 72, flexShrink: 0 }}>
            {author.data.name.charAt(0)}
          </Avatar>
          <Box>
            <Link
              component={RouterLink}
              to={`/authors/${encodeURIComponent(author.data.id)}`}
              variant="subtitle1"
              color="inherit"
              underline="hover"
              sx={{ fontWeight: 700 }}
            >
              {author.data.name}
            </Link>
            <Typography variant="body2" color="text.secondary">
              {author.data.bio}
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  );
}
