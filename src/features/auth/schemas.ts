import { z } from 'zod';

const email = z.string().trim().min(1, 'Enter your e-mail address.').max(254, 'E-mail is too long.').pipe(z.email('Enter a valid e-mail address.'));

export const loginSchema = z.object({
  email,
  // No length rule on login: do not reveal the password policy to someone guessing.
  password: z.string().min(1, 'Enter your password.').max(128, 'Password is too long.'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name.').max(80, 'Name is too long.'),
    email,
    password: z.string().min(8, 'Use at least 8 characters.').max(128, 'Password is too long.'),
    confirmPassword: z.string().min(1, 'Re-enter your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
