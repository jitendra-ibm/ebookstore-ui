import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppBreadcrumbs } from '@/components/common/AppBreadcrumbs';
import { BookCover } from '@/components/common/BookCover';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DeliveryDate } from '@/components/common/DeliveryDate';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PriceTag } from '@/components/common/PriceTag';
import { QuantityStepper } from '@/components/common/QuantityStepper';
import { RatingStars } from '@/components/common/RatingStars';

function renderInRouter(element: React.ReactElement) {
  const router = createMemoryRouter([{ path: '*', element }]);
  return render(<RouterProvider router={router} />);
}

describe('PriceTag', () => {
  it('renders paise as rupees', () => {
    render(<PriceTag price={{ amount: 29900, currency: 'INR' }} />);
    expect(screen.getByText('₹299')).toBeInTheDocument();
  });
});

describe('DeliveryDate', () => {
  it('renders a machine-readable date and the short label', () => {
    render(<DeliveryDate date="2025-07-21" />);
    const time = screen.getByText('Mon, 21 Jul').closest('time');
    expect(time).toHaveAttribute('datetime', '2025-07-21');
    expect(screen.getByText(/Delivery by/)).toBeInTheDocument();
  });

  it('renders nothing for a malformed date', () => {
    const { container } = render(<DeliveryDate date="soon" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('BookCover', () => {
  it('shows the image with a descriptive alt text', () => {
    render(<BookCover src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" title="The Art of Focus" />);
    expect(screen.getByRole('img', { name: 'Cover of The Art of Focus' })).toBeInTheDocument();
  });

  it('is hidden from assistive tech when decorative', () => {
    render(<BookCover src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" title="The Art of Focus" decorative />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('falls back to the title when the image fails to load', () => {
    render(<BookCover src="data:image/gif;base64,broken" title="The Art of Focus" />);
    fireEvent.error(screen.getByRole('img', { name: 'Cover of The Art of Focus' }));
    expect(screen.getByRole('img', { name: 'Cover of The Art of Focus' }).tagName).not.toBe('IMG');
    expect(screen.getByText('The Art of Focus')).toBeInTheDocument();
  });

  it('uses the fallback when there is no source', () => {
    render(<BookCover src="" title="No Image Book" />);
    expect(screen.getByText('No Image Book')).toBeInTheDocument();
  });
});

describe('RatingStars', () => {
  it('exposes one label with the exact value and count', () => {
    render(<RatingStars value={4.4} count={130} />);
    expect(screen.getByRole('img', { name: 'Rated 4.4 out of 5 from 130 ratings' })).toBeInTheDocument();
  });

  it('uses the singular for one rating and clamps out-of-range values', () => {
    render(<RatingStars value={9} count={1} />);
    expect(screen.getByRole('img', { name: 'Rated 5.0 out of 5 from 1 rating' })).toBeInTheDocument();
  });

  it('treats NaN as zero', () => {
    render(<RatingStars value={Number.NaN} />);
    expect(screen.getByRole('img', { name: 'Rated 0.0 out of 5' })).toBeInTheDocument();
  });
});

describe('QuantityStepper', () => {
  function Harness({ initial = 2, max }: { initial?: number; max?: number }) {
    const [value, setValue] = useState(initial);
    return <QuantityStepper value={value} onChange={setValue} max={max} itemLabel="The Art of Focus" />;
  }

  it('increases and decreases the value', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Increase quantity of The Art of Focus' }));
    expect(screen.getByRole('status')).toHaveTextContent('3');
    await user.click(screen.getByRole('button', { name: 'Decrease quantity of The Art of Focus' }));
    await user.click(screen.getByRole('button', { name: 'Decrease quantity of The Art of Focus' }));
    expect(screen.getByRole('status')).toHaveTextContent('1');
  });

  it('disables decrease at the minimum and increase at the maximum', () => {
    const { rerender } = render(<QuantityStepper value={1} onChange={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();

    rerender(<QuantityStepper value={10} onChange={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  });

  it('disables both buttons while busy', () => {
    render(<QuantityStepper value={3} onChange={() => undefined} disabled />);
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  });
});

describe('AppBreadcrumbs', () => {
  it('links the parents and marks the last item as the current page', () => {
    renderInRouter(
      <AppBreadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Self-help', to: '/category/self-help' }, { label: 'The Art of Focus' }]}
      />,
    );
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Self-help' })).toHaveAttribute('href', '/category/self-help');
    expect(screen.getByText('The Art of Focus')).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('link', { name: 'The Art of Focus' })).not.toBeInTheDocument();
  });
});

describe('EmptyState and ErrorState', () => {
  it('renders the empty state with an action', () => {
    render(<EmptyState title="No books found" description="Try another search." action={<button>Clear filters</button>} />);
    expect(screen.getByRole('heading', { name: 'No books found' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  });

  it('renders the error state as an alert and retries on request', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Something went wrong. Please try again." onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong. Please try again.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('has a safe default message and no retry button without a handler', () => {
    render(<ErrorState />);
    expect(screen.getByRole('alert')).toHaveTextContent('We could not load this. Please try again.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('ConfirmDialog', () => {
  const baseProps = { title: 'Cancel order?', message: 'This cannot be undone.' };

  it('confirms and cancels through its buttons', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(<ConfirmDialog open {...baseProps} confirmLabel="Cancel order" onConfirm={onConfirm} onCancel={onCancel} />);

    expect(screen.getByRole('dialog', { name: 'Cancel order?' })).toHaveAccessibleDescription('This cannot be undone.');
    await user.click(screen.getByRole('button', { name: 'Cancel order' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('cannot be dismissed or double-submitted while busy', async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(<ConfirmDialog open {...baseProps} busy onConfirm={() => undefined} onCancel={onCancel} />);

    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('renders nothing when closed', () => {
    render(<ConfirmDialog open={false} {...baseProps} onConfirm={() => undefined} onCancel={() => undefined} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
