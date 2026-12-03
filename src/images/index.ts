// Single place that imports the bundled image assets. Vite fingerprints and emits each file,
// so components never hardcode image paths.
import artOfFocus from '@/images/books/the-art-of-focus.webp';
import artOfLearning from '@/images/books/the-art-of-learning.webp';
import pathToSuccess from '@/images/books/the-path-to-success.webp';
import midnightHour from '@/images/books/the-midnight-hour.webp';
import beneathTheStars from '@/images/books/beneath-the-stars.webp';
import finalFrontier from '@/images/books/the-final-frontier.webp';
import joyOfMinimalism from '@/images/books/the-joy-of-minimalism.webp';
import joyOfMinimalismBack from '@/images/books/the-joy-of-minimalism-backside.webp';
import vanishingHouse from '@/images/books/the-vanishing-house.webp';
import lostKitten from '@/images/books/the-lost-kitten.webp';
import danielReed from '@/images/books/daniel.webp';
import paymentBanner from '@/images/banner/payment-banner.webp';
import portraitPattern from '@/images/banner/shopping-cart-grandtotalbanner.webp';

/** Front covers, keyed by book id. */
export const bookCovers: Record<string, string> = {
  'art-of-focus': artOfFocus,
  'art-of-learning': artOfLearning,
  'path-to-success': pathToSuccess,
  'midnight-hour': midnightHour,
  'beneath-the-stars': beneathTheStars,
  'final-frontier': finalFrontier,
  'joy-of-minimalism': joyOfMinimalism,
  'vanishing-house': vanishingHouse,
  'lost-kitten': lostKitten,
};

/** Back covers, keyed by book id. Only some books have one. */
export const bookBackCovers: Record<string, string> = {
  'joy-of-minimalism': joyOfMinimalismBack,
};

/** Author portraits, keyed by author id. Authors without a portrait show an initial instead. */
export const authorPhotos: Record<string, string> = {
  'daniel-reed': danielReed,
};

export const banners = {
  /** Landscape bookstore pattern: the Payment screen background. */
  payment: paymentBanner,
  /** Portrait bookstore pattern: the side image of the Grand Total panel and the cover fallback. */
  portrait: portraitPattern,
};
