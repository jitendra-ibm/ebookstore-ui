import { z } from 'zod';
import type { Address } from '@/api/types';

/** Id of the address <form>; the Pay Now button in the summary card submits it with the `form` attribute. */
export const ADDRESS_FORM_ID = 'checkout-address-form';

// Slide 06 shows a single country (India) and a +91 code; a few extra dial codes are offered.
export const COUNTRIES = ['India'] as const;
export const PHONE_CODES = ['+91', '+1', '+44'] as const;

export const addressSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name.').max(60, 'First name is too long.'),
  lastName: z.string().trim().min(1, 'Enter your last name.').max(60, 'Last name is too long.'),
  line1: z.string().trim().min(1, 'Enter your address.').max(120, 'Address is too long.'),
  line2: z.string().trim().max(120, 'Address is too long.'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter your e-mail address.')
    .max(254, 'E-mail is too long.')
    .pipe(z.email('Enter a valid e-mail address.')),
  city: z.string().trim().min(1, 'Enter your city.').max(60, 'City is too long.'),
  pin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a 6-digit PIN code.'),
  state: z.string().trim().min(1, 'Enter your state.').max(60, 'State is too long.'),
  country: z.enum(COUNTRIES, 'Choose a country.'),
  phoneCountryCode: z.enum(PHONE_CODES, 'Choose a country code.'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{7,14}$/, 'Enter digits only (7 to 14).'),
});

export type AddressFormValues = z.infer<typeof addressSchema>;

export const EMPTY_ADDRESS: AddressFormValues = {
  firstName: '',
  lastName: '',
  line1: '',
  line2: '',
  email: '',
  city: '',
  pin: '',
  state: '',
  country: 'India',
  phoneCountryCode: '+91',
  phone: '',
};

export const ADDRESS_FIELDS = Object.keys(EMPTY_ADDRESS) as (keyof AddressFormValues)[];

export function isAddressField(name: string): name is keyof AddressFormValues {
  return (ADDRESS_FIELDS as string[]).includes(name);
}

/** Saved address -> form values (optional line 2 becomes an empty string). */
export function toFormValues(address: Address): AddressFormValues {
  return {
    firstName: address.firstName,
    lastName: address.lastName,
    line1: address.line1,
    line2: address.line2 ?? '',
    email: address.email,
    city: address.city,
    pin: address.pin,
    state: address.state,
    country: address.country as AddressFormValues['country'],
    phoneCountryCode: address.phoneCountryCode as AddressFormValues['phoneCountryCode'],
    phone: address.phone,
  };
}

/** Validated form values -> API address (an empty line 2 is omitted). */
export function toAddress(values: AddressFormValues): Address {
  const { line2, ...rest } = values;
  return line2 ? { ...rest, line2 } : rest;
}
