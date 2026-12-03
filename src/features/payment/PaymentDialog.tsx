import { useId, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { isApiError } from '@/api/ApiError';
import type { CheckoutSession } from '@/api/types';
import { usePay } from '@/features/orders/hooks';
import { tokenize, type PaymentInput } from '@/features/payment/gateway';
import { CardForm, UpiForm, WalletForm } from '@/features/payment/PaymentForms';
import { formatMoney } from '@/utils/format';

const TABS = [
  { id: 'credit', label: 'Credit Card' },
  { id: 'debit', label: 'Debit card' },
  { id: 'upi', label: 'UPI' },
  { id: 'wallet', label: 'Wallet' },
] as const;

type TabId = (typeof TABS)[number]['id'];

interface PaymentDialogProps {
  session: CheckoutSession;
  /** Called with the new order id after the server accepted the payment. */
  onPaid: (orderId: string) => void;
  /** Called when the customer closes the dialog without paying. */
  onClose: () => void;
}

/** User-safe text for a failed payment. Raw server text is never shown. */
function failureMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 402)
      return 'Your payment was declined. Please try another payment method.';
    if (error.status === 409)
      return 'This checkout session is no longer valid. Go back to checkout and try again.';
    return error.message;
  }
  return 'We could not complete the payment. Please try again.';
}

/** "Complete Payment" dialog (slide 07): method tabs on the left, the method's form on the right. */
export function PaymentDialog({ session, onPaid, onClose }: PaymentDialogProps) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const pay = usePay();
  const [tab, setTab] = useState<TabId>('credit');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A ref, not state: it must block a second submit that happens before React re-renders.
  const inFlight = useRef(false);

  const submit = async (input: PaymentInput) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      // The raw input goes to the gateway only; our API receives the token.
      const { method, paymentToken } = await tokenize(input);
      const result = await pay.mutateAsync({ sessionId: session.sessionId, method, paymentToken });
      onPaid(result.orderId);
    } catch (failure) {
      setError(failureMessage(failure));
      inFlight.current = false;
      setBusy(false);
    }
  };

  const panelId = (id: TabId) => `${baseId}-panel-${id}`;
  const tabId = (id: TabId) => `${baseId}-tab-${id}`;
  const current = TABS.find((candidate) => candidate.id === tab) ?? TABS[0];

  return (
    <Dialog
      open
      // A clear backdrop lets the page's bookstore image show around the dialog (slide 07).
      slotProps={{ backdrop: { sx: { bgcolor: 'transparent' } } }}
      // No onClose while paying: Escape and a backdrop click then do nothing.
      onClose={busy ? undefined : onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle
        id={titleId}
        component="div"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <Typography component="h1" variant="h6">
          Complete Payment
        </Typography>
        <Typography component="p" variant="subtitle1" sx={{ fontWeight: 700 }}>
          Payable Amount: {formatMoney(session.payable)}
        </Typography>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 0 }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, minHeight: 280 }}>
          <Tabs
            orientation="vertical"
            value={tab}
            onChange={(_event, value: TabId) => {
              if (!busy) {
                setTab(value);
                setError(null);
              }
            }}
            aria-label="Payment method"
            sx={{
              borderRight: { sm: 1 },
              borderBottom: { xs: 1, sm: 0 },
              borderColor: 'divider',
              minWidth: 160,
            }}
          >
            {TABS.map(({ id, label }) => (
              <Tab
                key={id}
                value={id}
                label={label}
                id={tabId(id)}
                aria-controls={panelId(id)}
                disabled={busy}
                sx={{ alignItems: 'flex-start', textTransform: 'none' }}
              />
            ))}
          </Tabs>

          <Box
            role="tabpanel"
            id={panelId(tab)}
            aria-labelledby={tabId(tab)}
            sx={{
              flexGrow: 1,
              p: { xs: 2, sm: 3 },
              display: 'grid',
              gap: 2,
              alignContent: 'start',
            }}
          >
            {error && (
              <Alert severity="error" role="alert">
                {error}
              </Alert>
            )}
            {/* `key` remounts the form on a tab change, which clears anything typed into it. */}
            {(tab === 'credit' || tab === 'debit') && (
              <CardForm
                key={tab}
                label={`${current.label} payment`}
                busy={busy}
                onSubmit={(input) => void submit(input)}
              />
            )}
            {tab === 'upi' && (
              <UpiForm label="UPI payment" busy={busy} onSubmit={(input) => void submit(input)} />
            )}
            {tab === 'wallet' && (
              <WalletForm
                label="Wallet payment"
                busy={busy}
                onSubmit={(input) => void submit(input)}
              />
            )}
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
