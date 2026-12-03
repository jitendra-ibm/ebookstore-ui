import { z } from 'zod';

const stripSeparators = (value: string) => value.replace(/[\s-]/g, '');

/** Luhn checksum: catches typing mistakes before anything is sent to the gateway. */
export function passesLuhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

function isValidCardNumber(value: string): boolean {
  const digits = stripSeparators(value);
  return /^\d{13,19}$/.test(digits) && passesLuhn(digits);
}

/** "MM/YYYY" that is not before the current month. A card is valid through the end of its expiry month. */
function isNotExpired(value: string, now = new Date()): boolean {
  const match = /^(\d{2})\s*\/\s*(\d{4})$/.exec(value.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = Number(match[2]);
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

export const cardSchema = z.object({
  number: z.string().refine(isValidCardNumber, 'Enter a valid card number.'),
  name: z.string().trim().min(1, 'Enter the name on the card.').max(60, 'Name is too long.'),
  cvv: z
    .string()
    .trim()
    .regex(/^\d{3,4}$/, 'Enter the 3 or 4 digit CVV.'),
  expiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\s*\/\s*\d{4}$/, 'Use the format MM/YYYY.')
    .refine((value) => isNotExpired(value), 'This card has expired.'),
});

export const upiSchema = z.object({
  vpa: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/, 'Enter a valid UPI ID, for example name@bank.'),
});

/** Wallet providers are inferred: slide 07 shows the Wallet tab but not its content. */
export const WALLET_PROVIDERS = ['Paytm', 'PhonePe', 'Amazon Pay'] as const;

export const walletSchema = z.object({
  provider: z.enum(WALLET_PROVIDERS, 'Choose a wallet.'),
});

export type FieldErrors = Record<string, string>;

/** First message per field. */
export function collectErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !(field in errors)) errors[field] = issue.message;
  }
  return errors;
}
