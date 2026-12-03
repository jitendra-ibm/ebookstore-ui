import { useState } from 'react';
import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import { banners } from '@/images';

interface BookCoverProps {
  src: string;
  title: string;
  /** Width in px; the height follows a 2:3 ratio. */
  width?: number;
  /** Use when a link or heading beside the cover already names the book. */
  decorative?: boolean;
  sx?: SxProps<Theme>;
}

/** Book cover with a fixed 2:3 box (no layout shift). If the image is missing or fails, the title is shown over the bookstore pattern. */
export function BookCover({ src, title, width = 110, decorative = false, sx }: BookCoverProps) {
  // Remember which src failed, so a new src is tried again without an effect.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const box = { width, flexShrink: 0, aspectRatio: '2 / 3', borderRadius: 1 } as const;

  if (!src || failedSrc === src) {
    return (
      <Box
        {...(decorative
          ? { 'aria-hidden': true }
          : { role: 'img', 'aria-label': `Cover of ${title}` })}
        sx={[
          box,
          {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 1,
            textAlign: 'center',
            color: 'common.white',
            fontWeight: 700,
            overflow: 'hidden',
            bgcolor: 'primary.dark',
            backgroundImage: `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.35)), url(${banners.portrait})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            typography: 'caption',
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        {title}
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={src}
      alt={decorative ? '' : `Cover of ${title}`}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      sx={[
        box,
        { display: 'block', objectFit: 'cover', bgcolor: 'action.hover' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      decoding="async"
    />
  );
}
