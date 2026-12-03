import { useState } from 'react';
import Box from '@mui/material/Box';
import { BookCover } from '@/components/common/BookCover';

interface BookCoverGalleryProps {
  title: string;
  frontUrl: string;
  backUrl?: string;
}

/** Front and back cover side by side (slide 05). Without a back cover only the front is shown. */
export function BookCoverGallery({ title, frontUrl, backUrl }: BookCoverGalleryProps) {
  // A failed back cover is dropped instead of showing a second text placeholder.
  const [failedBack, setFailedBack] = useState(false);
  const showBack = Boolean(backUrl) && !failedBack;

  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
      <BookCover src={frontUrl} title={title} width={220} />
      {showBack && (
        <Box
          component="img"
          src={backUrl}
          alt={`Back cover of ${title}`}
          loading="lazy"
          onError={() => setFailedBack(true)}
          sx={{
            width: 220,
            aspectRatio: '2 / 3',
            borderRadius: 1,
            objectFit: 'cover',
            bgcolor: 'action.hover',
          }}
        />
      )}
    </Box>
  );
}
