import type { AuthorDetail, BookDetail, BookSummary, Category, Format, Review } from '@/api/types';
import { authorPhotos, bookBackCovers, bookCovers } from '@/images';

const rupees = (value: number) => ({ amount: value * 100, currency: 'INR' as const });

export const mockCategories: Category[] = [
  ['romance', 'Romance'],
  ['mystery', 'Mystery'],
  ['science-fiction', 'Science Fiction'],
  ['fantasy', 'Fantasy'],
  ['historical', 'Historical'],
  ['biography', 'Biography'],
  ['self-help', 'Self-help'],
  ['memoir', 'Memoir'],
  ['travel', 'Travel'],
  ['cooking', 'Cooking'],
  ['childrens', "Children's"],
  ['young-adult', 'Young Adult'],
  ['comics-graphic-novels', 'Comics & Graphic Novels'],
  ['poetry', 'Poetry'],
  ['drama', 'Drama'],
  ['science', 'Science'],
  ['philosophy', 'Philosophy'],
  ['religion', 'Religion'],
  ['language-learning', 'Language Learning'],
].map(([slug, name], index) => ({ id: `cat-${index + 1}`, slug, name }));

export const mockAuthors: AuthorDetail[] = [
  ['arjun-patel', 'Arjun Patel', 'Productivity writer focused on deep work and attention.'],
  ['raj-patel', 'Raj Patel', 'Educator and author on how people learn and unlearn.'],
  ['james-wright', 'James Wright', 'Writes practical guides on goals, habits and clarity.'],
  ['james-adams', 'James Adams', 'Thriller novelist known for slow-burn atmosphere.'],
  ['jessica-martin', 'Jessica Martin', 'Romance author writing across time and distance.'],
  [
    'laura-mitchell',
    'Laura Mitchell',
    'Science fiction author exploring humanity among the stars.',
  ],
  [
    'daniel-reed',
    'Daniel Reed',
    'Daniel Reed is a writer, minimalist, and productivity coach based in San Francisco. With a passion for intentional living, Daniel has dedicated his career to helping individuals simplify their lives, one space, one thought at a time.',
  ],
  ['clara-nelson', 'Clara Nelson', 'Writes gothic mysteries set in quiet, haunted houses.'],
  ['emily-parker', 'Emily Parker', "Children's author of warm, funny animal stories."],
].map(([id, name, bio], index) => ({
  id,
  name,
  bio,
  // Only some authors have a portrait; the UI shows the author's initial for the rest.
  photoUrl: authorPhotos[id] ?? '',
  bookCount: index === 6 ? 3 : 1,
}));

const author = (id: string) => {
  const found = mockAuthors.find((a) => a.id === id);
  if (!found) throw new Error(`Unknown mock author ${id}`);
  return { id: found.id, name: found.name };
};

const genre = (id: string, name: string) => ({ id, name });
const NON_FICTION = genre('g-non-fiction', 'Non-Fiction');
const SELF_HELP = genre('g-self-help', 'Self Help');

interface BookSeed {
  id: string;
  title: string;
  authorId: string;
  description: string;
  format: Format;
  genres: { id: string; name: string }[];
  priceRupees: number;
  category: string;
  language: string;
  publisher: string;
  sold: number;
  rating: number;
}

const seeds: BookSeed[] = [
  {
    id: 'art-of-focus',
    title: 'The Art of Focus',
    authorId: 'arjun-patel',
    description: 'Practical guide to mastering focus & boosting productivity every day.',
    format: 'PAPERBACK',
    genres: [NON_FICTION, SELF_HELP],
    priceRupees: 399,
    category: 'self-help',
    language: 'English',
    publisher: 'ABC Publishers',
    sold: 5200,
    rating: 4.4,
  },
  {
    id: 'art-of-learning',
    title: 'The Art of Learning',
    authorId: 'raj-patel',
    description: 'Master the mindset and methods for effective lifelong learning.',
    format: 'PAPERBACK',
    genres: [NON_FICTION, SELF_HELP],
    priceRupees: 259,
    category: 'self-help',
    language: 'English',
    publisher: 'ABC Publishers',
    sold: 3100,
    rating: 4.2,
  },
  {
    id: 'path-to-success',
    title: 'The Path to Success',
    authorId: 'james-wright',
    description: 'A practical guide to achieving goals with clarity and confidence.',
    format: 'PAPERBACK',
    genres: [NON_FICTION, SELF_HELP],
    priceRupees: 359,
    category: 'self-help',
    language: 'English',
    publisher: 'ABC Publishers',
    sold: 4300,
    rating: 4.5,
  },
  {
    id: 'midnight-hour',
    title: 'The Midnight Hour',
    authorId: 'james-adams',
    description: 'Haunting tale of a man’s journey & the shadows of a forgotten past.',
    format: 'PAPERBACK',
    genres: [
      genre('g-fiction', 'Fiction'),
      genre('g-thriller', 'Thriller'),
      genre('g-horror', 'Horror'),
    ],
    priceRupees: 299,
    category: 'mystery',
    language: 'English',
    publisher: 'Nightfall Books',
    sold: 8800,
    rating: 4.1,
  },
  {
    id: 'beneath-the-stars',
    title: 'Beneath the Stars',
    authorId: 'jessica-martin',
    description: 'A heartwarming tale, where two souls discover who you need.',
    format: 'HARDCOVER',
    genres: [genre('g-fiction', 'Fiction'), genre('g-love', 'Love'), genre('g-drama', 'Drama')],
    priceRupees: 499,
    category: 'romance',
    language: 'English',
    publisher: 'Starlight Press',
    sold: 7600,
    rating: 4.6,
  },
  {
    id: 'final-frontier',
    title: 'The Final Frontier',
    authorId: 'laura-mitchell',
    description: 'A mission to space tests the limits of humanity forever.',
    format: 'PAPERBACK',
    genres: [
      genre('g-fiction', 'Fiction'),
      genre('g-scifi', 'Sci-Fi'),
      genre('g-adventure', 'Adventure'),
    ],
    priceRupees: 359,
    category: 'science-fiction',
    language: 'English',
    publisher: 'Orbit Reads',
    sold: 6400,
    rating: 4.3,
  },
  {
    id: 'joy-of-minimalism',
    title: 'Joy of Minimalism',
    authorId: 'daniel-reed',
    description: 'Declutter your life to uncover peace, clarity, and joy.',
    format: 'PAPERBACK',
    genres: [NON_FICTION, SELF_HELP],
    priceRupees: 149,
    category: 'self-help',
    language: 'English',
    publisher: 'ABC Publishers',
    sold: 140,
    rating: 5,
  },
  {
    id: 'vanishing-house',
    title: 'The Vanishing House',
    authorId: 'clara-nelson',
    description: 'A chilling mystery unfolds into a house that disappears.',
    format: 'EBOOK',
    genres: [genre('g-fiction', 'Fiction'), genre('g-horror', 'Horror')],
    priceRupees: 99,
    category: 'mystery',
    language: 'English',
    publisher: 'Nightfall Books',
    sold: 90,
    rating: 4,
  },
  {
    id: 'lost-kitten',
    title: 'The Lost Kitten',
    authorId: 'emily-parker',
    description: 'A heartwarming tale of courage, friendship, and home.',
    format: 'HARDCOVER',
    genres: [genre('g-fiction', 'Fiction'), genre('g-children', 'Children')],
    priceRupees: 339,
    category: 'childrens',
    language: 'English',
    publisher: 'Little Paw Press',
    sold: 60,
    rating: 4.7,
  },
];

/** Fixed so mocks and tests are deterministic. Format: YYYY-MM-DD ("Mon, 21 Jul" in the slides). */
export const MOCK_DELIVERY_DATE = '2025-07-21';

const toSummary = (seed: BookSeed): BookSummary => ({
  id: seed.id,
  title: seed.title,
  coverUrl: bookCovers[seed.id] ?? '',
  authors: [author(seed.authorId)],
  shortDescription: seed.description,
  format: seed.format,
  genres: seed.genres,
  price: rupees(seed.priceRupees),
  estimatedDeliveryDate: MOCK_DELIVERY_DATE,
  rating: { average: seed.rating, count: Math.max(1, Math.round(seed.sold / 40)) },
});

const toDetail = (seed: BookSeed): BookDetail => {
  const category = mockCategories.find((c) => c.slug === seed.category) ?? mockCategories[0];
  return {
    ...toSummary(seed),
    ...(bookBackCovers[seed.id] ? { backCoverUrl: bookBackCovers[seed.id] } : {}),
    description:
      seed.id === 'joy-of-minimalism'
        ? 'Discover how less can truly be more. In The Joy of Minimalism, Daniel Reed guides you through practical strategies to declutter your home, your mind, and your schedule.'
        : `${seed.description} ${seed.title} is a standout read in its category.`,
    publisher: { id: seed.publisher.toLowerCase().replace(/\s+/g, '-'), name: seed.publisher },
    language: seed.language,
    soldCount: seed.sold,
    category: {
      id: category.id,
      slug: category.slug,
      name: category.name,
      ...(seed.category === 'self-help'
        ? { parent: { slug: 'non-fiction', name: 'Non-Fiction' } }
        : {}),
    },
  };
};

export const mockBookDetails: BookDetail[] = seeds.map(toDetail);

export const mockBooks: BookSummary[] = seeds.map(toSummary);

export const mockSections = {
  recommendedIds: ['art-of-focus', 'art-of-learning', 'path-to-success'],
  bestsellerIds: ['midnight-hour', 'beneath-the-stars', 'final-frontier'],
  newLaunchIds: ['joy-of-minimalism', 'vanishing-house', 'lost-kitten'],
};

export const mockReviews: Record<string, Review[]> = {
  'joy-of-minimalism': [
    {
      id: 'rev-1',
      userName: 'John Smith',
      rating: 5,
      text: 'The accordion component delivers large amounts of content in a small space through progressive disclosure.',
      createdAt: '2025-06-30T10:00:00.000Z',
    },
  ],
};

export const MOCK_LANGUAGES = ['English', 'Hindi'];
export const MOCK_FORMATS: Format[] = ['PAPERBACK', 'HARDCOVER', 'EBOOK'];
