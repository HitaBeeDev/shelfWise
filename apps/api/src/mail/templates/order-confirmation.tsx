import { Heading, Hr, Link, Text } from "@react-email/components";
import type { Order } from "@shelfwise/shared";

import { formatEuro } from "../format.js";
import { OrderEmailAddresses } from "./order-email-addresses.js";
import { OrderEmailItems } from "./order-email-items.js";
import { OrderEmailTotals } from "./order-email-totals.js";
import {
  accent,
  body,
  EmailShell,
  heading,
  ink,
  line,
  muted,
  type RenderedEmail,
  renderEmail,
  small,
} from "./parts.js";

export interface OrderConfirmationProps {
  order: Order;
  /** Null for guest orders. */
  orderUrl: string | null;
  /** Signed, so it works for guests too. */
  invoiceUrl?: string | null;
  shopUrl: string;
}

export function OrderConfirmationEmail({
  order,
  orderUrl,
  invoiceUrl = null,
  shopUrl,
}: OrderConfirmationProps) {
  const { totals, shippingAddress: address, billingAddress: billing } = order;
  // With a separate billing address (a gift sent elsewhere), that's who paid.
  const buyer = (billing ?? address).fullName;
  return (
    <EmailShell preview={`Order ${order.number} confirmed: ${formatEuro(totals.totalCents)}`}>
      <Heading as="h1" style={heading}>
        Thank you for your order
      </Heading>
      <Text style={body}>
        Hello {buyer}, we&apos;ve received your payment and are getting your books ready. We&apos;ll
        email you again when they&apos;re on their way.
      </Text>
      <Text style={{ ...small, marginBottom: "24px" }}>
        Order <strong style={{ color: ink }}>{order.number}</strong>
      </Text>

      <OrderEmailItems items={order.items} />

      <Hr style={{ borderColor: line, margin: "16px 0" }} />
      <OrderEmailTotals order={order} />

      <Hr style={{ borderColor: line, margin: "16px 0" }} />
      <OrderEmailAddresses order={order} />

      {orderUrl || invoiceUrl ? (
        <Text style={body}>
          {orderUrl ? (
            <Link href={orderUrl} style={{ color: accent }}>
              See your order
            </Link>
          ) : null}
          {orderUrl && invoiceUrl ? " · " : null}
          {invoiceUrl ? (
            <Link href={invoiceUrl} style={{ color: accent }}>
              Download your invoice (PDF)
            </Link>
          ) : null}
        </Text>
      ) : null}
      <Text style={small}>
        You can withdraw from this purchase within 14 days of receiving the books:{" "}
        <Link href={`${shopUrl}/widerruf`} style={{ color: muted }}>
          right of withdrawal and model form
        </Link>
        .
      </Text>
      <Text style={small}>
        Questions? Just reply to this email. ·{" "}
        <Link href={shopUrl} style={{ color: muted }}>
          Shelfwise
        </Link>
      </Text>
    </EmailShell>
  );
}

export function renderOrderConfirmation(props: OrderConfirmationProps): Promise<RenderedEmail> {
  return renderEmail(
    `Your Shelfwise order ${props.order.number} is confirmed`,
    <OrderConfirmationEmail {...props} />,
  );
}
