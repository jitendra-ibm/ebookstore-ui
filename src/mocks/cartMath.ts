import type { Address, Cart, CartLine } from '@/api/types';
import { findBook, store } from '@/mocks/store';

const inr = (paise: number) => ({ amount: Math.max(0, Math.round(paise)), currency: 'INR' as const });

/** Mock tax rate. ₹508 gives ₹62 tax, matching the checkout slide. */
const TAX_RATE = 0.12;
const FREE_DELIVERY_THRESHOLD_PAISE = 30_000;
const DELIVERY_CHARGE_PAISE = 4_000;

export const MOCK_COUPONS: Record<string, number> = {
  // code -> flat discount in paise
  SAVE100: 10_000,
};

export function buildCart(): Cart {
  const items: CartLine[] = [];
  let subtotal = 0;

  for (const [bookId, quantity] of store.cart) {
    const book = findBook(bookId);
    if (!book) continue;
    const lineTotal = book.price.amount * quantity;
    subtotal += lineTotal;
    items.push({ book, quantity, lineTotal: inr(lineTotal) });
  }

  const itemCount = items.reduce((sum, line) => sum + line.quantity, 0);
  const tax = Math.round(subtotal * TAX_RATE);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD_PAISE ? 0 : DELIVERY_CHARGE_PAISE;
  const couponDiscount = store.couponCode ? (MOCK_COUPONS[store.couponCode] ?? 0) : 0;
  const giftPoints = store.giftPointsRedeemed * 100; // 1 point = ₹1

  const gross = subtotal + tax + delivery;
  const appliedCoupon = Math.min(couponDiscount, gross);
  const appliedGift = Math.min(giftPoints, gross - appliedCoupon);

  return {
    items,
    itemCount,
    subtotal: inr(subtotal),
    tax: inr(tax),
    deliveryCharges: inr(delivery),
    ...(store.couponCode && appliedCoupon > 0
      ? { coupon: { code: store.couponCode, discount: inr(appliedCoupon) } }
      : {}),
    ...(appliedGift > 0 ? { giftPointsDiscount: inr(appliedGift) } : {}),
    total: inr(gross - appliedCoupon - appliedGift),
  };
}

const REQUIRED_ADDRESS_FIELDS: (keyof Address)[] = [
  'firstName',
  'lastName',
  'line1',
  'email',
  'city',
  'pin',
  'state',
  'country',
  'phoneCountryCode',
  'phone',
];

export function validateAddress(address: Partial<Address>): { field: string; message: string }[] {
  const errors = REQUIRED_ADDRESS_FIELDS.filter((field) => !String(address[field] ?? '').trim()).map(
    (field) => ({ field, message: 'This field is required.' }),
  );
  if (address.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) {
    errors.push({ field: 'email', message: 'Enter a valid e-mail address.' });
  }
  return errors;
}
