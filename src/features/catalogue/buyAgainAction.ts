import { createElement, type ReactNode } from 'react';
import type { BookSummary } from '@/api/types';
import { BuyAgainButton } from '@/features/catalogue/BuyAgainButton';

/** `renderActions` for BookGrid: a "Buy In Again" button only on previously purchased books. */
export function buyAgainAction(book: BookSummary): ReactNode {
  return book.previouslyPurchased ? createElement(BuyAgainButton, { book }) : null;
}
