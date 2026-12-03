import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('renders the shell with the brand name', async () => {
    render(<App />);
    expect(await screen.findByRole('link', { name: 'Book Worm' })).toBeInTheDocument();
  });
});
