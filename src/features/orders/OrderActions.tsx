import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { isApiError } from '@/api/ApiError';
import type { Order } from '@/api/types';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useNotify } from '@/components/feedback/useNotify';
import { useCancelOrder, useReturnOrder } from '@/features/orders/hooks';
import { canCancel, canReturn, hoursLeftToCancel } from '@/features/orders/orderRules';

/** Message for a failed cancel/return. A 409 means the window or status changed since the page loaded. */
function actionError(error: unknown, conflict: string): string {
  if (isApiError(error)) return error.status === 409 ? conflict : error.message;
  return 'Something went wrong. Please try again.';
}

/** "Cancel Order Within 48 hrs" (slide 01 step 12): shown only while the order is PLACED and the window is open. */
export function CancelOrderButton({ order, now }: { order: Order; now: number }) {
  const notify = useNotify();
  const cancel = useCancelOrder();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancellable = canCancel(order, now);
  if (!cancellable && !open && !error) return null;

  const hours = hoursLeftToCancel(order.cancellableUntil, now);

  return (
    <>
      {cancellable && (
        <Button variant="outlined" color="error" onClick={() => setOpen(true)}>
          Cancel order
        </Button>
      )}
      {error && !open && (
        <Alert severity="error" role="alert" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
      <ConfirmDialog
        open={open}
        destructive
        busy={cancel.isPending}
        title="Cancel this order?"
        message={`Order ${order.id} will be cancelled. You can cancel for about ${hours} more ${hours === 1 ? 'hour' : 'hours'}.`}
        confirmLabel="Yes, cancel order"
        cancelLabel="Keep order"
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setError(null);
          cancel.mutate(order.id, {
            onSuccess: () => {
              setOpen(false);
              notify(`Order ${order.id} was cancelled.`, 'success');
            },
            onError: (failure) => {
              setOpen(false);
              setError(actionError(failure, 'This order can no longer be cancelled.'));
            },
          });
        }}
      />
    </>
  );
}

const MAX_REASON_LENGTH = 200;

/** Return a delivered order. A reason is required (the API rejects an empty one). */
export function ReturnOrderButton({ order }: { order: Order }) {
  const notify = useNotify();
  const returnOrder = useReturnOrder();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!canReturn(order)) return null;

  const close = () => {
    setOpen(false);
    setReason('');
    setError(null);
  };

  const submit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('Tell us why you are returning this order.');
      return;
    }
    setError(null);
    returnOrder.mutate(
      { id: order.id, reason: trimmed },
      {
        onSuccess: () => {
          close();
          notify(`Return requested for order ${order.id}.`, 'success');
        },
        onError: (failure) =>
          setError(actionError(failure, 'This order can no longer be returned.')),
      },
    );
  };

  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>
        Return order
      </Button>
      <Dialog
        open={open}
        onClose={returnOrder.isPending ? undefined : close}
        aria-labelledby="return-title"
        maxWidth="xs"
        fullWidth
      >
        <form onSubmit={submit} noValidate>
          <DialogTitle id="return-title">Return this order</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              multiline
              minRows={3}
              fullWidth
              margin="dense"
              label="Reason for return"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError(null);
              }}
              error={Boolean(error)}
              helperText={error ?? `${reason.length}/${MAX_REASON_LENGTH}`}
              slotProps={{ htmlInput: { maxLength: MAX_REASON_LENGTH } }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={close} disabled={returnOrder.isPending}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={returnOrder.isPending}>
              {returnOrder.isPending ? 'Submitting…' : 'Request return'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}

export function OrderActions({ order, now }: { order: Order; now: number }) {
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <CancelOrderButton order={order} now={now} />
      <ReturnOrderButton order={order} />
      {canCancel(order, now) && (
        <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
          Orders can be cancelled within 48 hours of purchase.
        </Typography>
      )}
    </Box>
  );
}
