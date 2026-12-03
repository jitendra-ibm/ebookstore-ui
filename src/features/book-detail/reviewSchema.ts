import { z } from 'zod';

export const REVIEW_MAX_LENGTH = 320;

export const reviewSchema = z.object({
  // 0 means "not chosen yet" (the star input starts empty).
  rating: z
    .number()
    .int()
    .min(1, 'Choose a rating from 1 to 5.')
    .max(5, 'Choose a rating from 1 to 5.'),
  text: z
    .string()
    .trim()
    .min(1, 'Write your review.')
    .max(REVIEW_MAX_LENGTH, `Use at most ${REVIEW_MAX_LENGTH} characters.`),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;
