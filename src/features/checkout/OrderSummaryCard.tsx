import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { Cart, Money } from '@/api/types';
import { banners } from '@/images';
import { ADDRESS_FORM_ID } from '@/features/checkout/addressSchema';
import { CouponInput } from '@/features/checkout/CouponInput';
import { GiftPointsRedeem } from '@/features/checkout/GiftPointsRedeem';
import { formatMoney } from '@/utils/format';

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 2,
        fontWeight: strong ? 700 : undefined,
      }}
    >
      <Typography
        component="dt"
        variant={strong ? 'subtitle1' : 'body2'}
        sx={{ fontWeight: 'inherit' }}
      >
        {label}
      </Typography>
      <Typography
        component="dd"
        variant={strong ? 'subtitle1' : 'body2'}
        sx={{ m: 0, fontWeight: 'inherit' }}
      >
        {value}
      </Typography>
    </Box>
  );
}

const isFree = (money: Money) => money.amount === 0;

/**
 * "Grand Total" panel (slide 06). Every amount comes from the server cart; nothing is calculated here.
 * Pay Now submits the address form (linked by id) and is disabled while a checkout session is being created.
 */
export function OrderSummaryCard({ cart, paying }: { cart: Cart; paying: boolean }) {
  const itemLabel = cart.itemCount === 1 ? '1 item' : `${cart.itemCount} items`;

  return (
    <Paper
      component="section"
      aria-labelledby="summary-heading"
      sx={{
        p: { xs: 2, md: 3 },
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', sm: '120px minmax(0, 1fr)' },
        alignItems: 'start',
      }}
    >
      {/* Decorative side image (slide 06); hidden on phones where the width is better used by the figures. */}
      <Box
        aria-hidden
        sx={{
          display: { xs: 'none', sm: 'block' },
          alignSelf: 'stretch',
          minHeight: 200,
          borderRadius: 1,
          bgcolor: 'primary.dark',
          backgroundImage: `url(${banners.portrait})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
        <Typography id="summary-heading" component="h2" variant="h6">
          Grand Total
        </Typography>
        <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1 }}>
          <Row label={`Price (${itemLabel})`} value={formatMoney(cart.subtotal)} />
          <Row label="Tax" value={formatMoney(cart.tax)} />
          <Row
            label="Delivery Charges"
            value={isFree(cart.deliveryCharges) ? 'Free' : formatMoney(cart.deliveryCharges)}
          />
        </Box>

        <CouponInput coupon={cart.coupon} />
        <GiftPointsRedeem applied={cart.giftPointsDiscount} />

        {(cart.coupon || cart.giftPointsDiscount) && (
          <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1 }}>
            {cart.coupon && <Row label="Discount" value={formatMoney(cart.coupon.discount)} />}
            {cart.giftPointsDiscount && (
              <Row label="Gift points discount" value={formatMoney(cart.giftPointsDiscount)} />
            )}
          </Box>
        )}

        <Divider />
        <Box component="dl" sx={{ m: 0 }}>
          <Row label="Total Amount" value={formatMoney(cart.total)} strong />
        </Box>

        <Button
          type="submit"
          form={ADDRESS_FORM_ID}
          variant="contained"
          size="large"
          disabled={paying}
        >
          {paying ? 'Please wait…' : 'Pay Now'}
        </Button>
      </Box>
    </Paper>
  );
}
