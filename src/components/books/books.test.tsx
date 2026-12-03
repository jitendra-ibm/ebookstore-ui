import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import type { BookSummary } from '@/api/types';
import { BookCard } from '@/components/books/BookCard';
import { BookCardCompact } from '@/components/books/BookCardCompact';
import { BookGrid } from '@/components/books/BookGrid';
import { mockBooks } from '@/mocks/data';

const focus = mockBooks.find((book) => book.id === 'art-of-focus') as BookSummary;
const midnight = mockBooks.find((book) => book.id === 'midnight-hour') as BookSummary;

function renderInRouter(element: React.ReactElement) {
  const router = createMemoryRouter([{ path: '*', element }]);
  return render(<RouterProvider router={router} />);
}

describe('BookCard', () => {
  it('shows the details from the catalogue slides', () => {
    renderInRouter(<BookCard book={focus} />);
    const card = screen.getByRole('article', { name: 'The Art of Focus' });

    expect(within(card).getByRole('link', { name: 'The Art of Focus' })).toHaveAttribute('href', '/books/art-of-focus');
    expect(within(card).getByRole('link', { name: 'Arjun Patel' })).toHaveAttribute('href', '/authors/arjun-patel');
    expect(within(card).getByText('Paperback')).toBeInTheDocument();
    expect(within(card).getByText('Non-Fiction, Self Help')).toBeInTheDocument();
    expect(within(card).getByText('₹399')).toBeInTheDocument();
    expect(within(card).getByText('Mon, 21 Jul')).toBeInTheDocument();
  });

  it('exposes one link to the book to assistive tech (the cover link is decorative)', () => {
    renderInRouter(<BookCard book={focus} />);
    expect(screen.getAllByRole('link', { name: 'The Art of Focus' })).toHaveLength(1);
  });

  it('shows the format label for hard covers', () => {
    const hardCover: BookSummary = { ...midnight, format: 'HARDCOVER' };
    renderInRouter(<BookCard book={hardCover} />);
    expect(screen.getByText('Hard Cover')).toBeInTheDocument();
  });

  it('renders caller-provided actions', () => {
    renderInRouter(<BookCard book={focus} actions={<button>Buy In Again</button>} />);
    expect(screen.getByRole('button', { name: 'Buy In Again' })).toBeInTheDocument();
  });

  it('encodes the book id in the link, so an odd id cannot break out of the path', () => {
    renderInRouter(<BookCard book={{ ...focus, id: 'a/b?x=1' }} />);
    expect(screen.getByRole('link', { name: 'The Art of Focus' })).toHaveAttribute('href', '/books/a%2Fb%3Fx%3D1');
  });

  it('renders book text as plain text, never as markup', () => {
    renderInRouter(<BookCard book={{ ...focus, title: '<img src=x onerror=alert(1)>' }} />);
    expect(screen.getByRole('link', { name: '<img src=x onerror=alert(1)>' })).toBeInTheDocument();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });
});

describe('BookCardCompact', () => {
  it('shows title, first author and price', () => {
    renderInRouter(<BookCardCompact book={midnight} />);
    const card = screen.getByRole('article', { name: 'The Midnight Hour' });
    expect(within(card).getByRole('link', { name: 'The Midnight Hour' })).toHaveAttribute('href', '/books/midnight-hour');
    expect(within(card).getByText('by James Adams')).toBeInTheDocument();
    expect(within(card).getByText('₹299')).toBeInTheDocument();
  });
});

describe('BookGrid', () => {
  it('renders one list item per book, with an accessible name', () => {
    renderInRouter(<BookGrid books={[focus, midnight]} label="Bestsellers this Month" />);
    const list = screen.getByRole('list', { name: 'Bestsellers this Month' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows skeletons and marks the list busy while loading', () => {
    renderInRouter(<BookGrid books={[]} loading skeletonCount={4} label="Loading books" />);
    const list = screen.getByRole('list', { name: 'Loading books' });
    expect(list).toHaveAttribute('aria-busy', 'true');
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('passes per-book actions to each card', () => {
    renderInRouter(<BookGrid books={[focus, midnight]} renderActions={(book) => <button>Add {book.title}</button>} />);
    expect(screen.getByRole('button', { name: 'Add The Art of Focus' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add The Midnight Hour' })).toBeInTheDocument();
  });
});
