import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormHelperText from '@mui/material/FormHelperText';
import Rating from '@mui/material/Rating';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link as RouterLink, useLocation } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { useNotify } from '@/components/feedback/useNotify';
import { useAuth } from '@/features/auth/useAuth';
import { useAddReview } from '@/features/book-detail/hooks';
import {
  REVIEW_MAX_LENGTH,
  reviewSchema,
  type ReviewFormValues,
} from '@/features/book-detail/reviewSchema';

/** "Leave Your Review" (slide 05): star rating, text with a live counter, Submit. Guests are asked to log in. */
export function ReviewForm({ bookId }: { bookId: string }) {
  const { status } = useAuth();
  const location = useLocation();
  const notify = useNotify();
  const addReview = useAddReview(bookId);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, text: '' },
  });
  const length = useWatch({ control, name: 'text' }).length;

  if (status !== 'authenticated') {
    return (
      <Typography color="text.secondary">
        <RouterLink to="/login" state={{ from: location }}>
          Log in
        </RouterLink>{' '}
        to leave a review.
      </Typography>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await addReview.mutateAsync(values);
      reset();
      notify('Thanks, your review was posted.', 'success');
    } catch (error) {
      if (!isApiError(error)) {
        setFormError('Something went wrong. Please try again.');
        return;
      }
      let mapped = false;
      for (const { field, message } of error.fieldErrors) {
        if (field === 'rating' || field === 'text') {
          setError(field, { type: 'server', message });
          mapped = true;
        }
      }
      if (!mapped) setFormError(error.message);
    }
  });

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      noValidate
      aria-label="Leave your review"
      sx={{ display: 'grid', gap: 1.5 }}
    >
      {formError && (
        <Alert severity="error" role="alert">
          {formError}
        </Alert>
      )}

      <Controller
        control={control}
        name="text"
        render={({ field }) => (
          <TextField
            {...field}
            label="Leave Your Review"
            placeholder="Placeholder text"
            multiline
            minRows={4}
            fullWidth
            error={Boolean(errors.text)}
            helperText={errors.text?.message}
            slotProps={{
              htmlInput: { maxLength: REVIEW_MAX_LENGTH, 'aria-describedby': 'review-counter' },
            }}
          />
        )}
      />
      <Typography
        id="review-counter"
        variant="caption"
        color="text.secondary"
        aria-live="polite"
        sx={{ justifySelf: 'end', mt: -1 }}
      >
        {length}/{REVIEW_MAX_LENGTH}
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Controller
            control={control}
            name="rating"
            render={({ field }) => (
              <Rating
                name="rating"
                value={field.value || null}
                onChange={(_event, value) => field.onChange(value ?? 0)}
                aria-label="Your rating"
              />
            )}
          />
          {errors.rating && <FormHelperText error>{errors.rating.message}</FormHelperText>}
        </Box>
        <Button type="submit" variant="contained" disabled={addReview.isPending}>
          {addReview.isPending ? 'Submitting…' : 'Submit'}
        </Button>
      </Box>
    </Box>
  );
}
