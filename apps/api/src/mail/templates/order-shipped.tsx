import { Heading, Hr, Link, Section, Text } from "@react-email/components";
import type { Order } from "@shelfwise/shared";

import {
  accent,
  AddressLines,
  body,
  EmailShell,
  FORMAT_LABEL,
  heading,
  ink,
  line,
  muted,
  type RenderedEmail,
  renderEmail,
  small,
} from "./parts.js";

export interface OrderShippedProps {
  /** Shipped: `trackingNumber` is set (the admin's ship action requires it). */
  order: Order & { trackingNumber: string };
  /** The order's page, for a signed-in customer's order; null for a guest order. */
  orderUrl: string | null;
  shopUrl: string;
}

/**
 * ★ The shipping update (CHECKLIST 15), sent when the admin ships the order (the
 * `order-shipped` job queued by `PATCH /admin/orders/:id/status`). The tracking number as
 * the admin typed it; no carrier is stored, so no tracking link is guessed.
 */
export function OrderShippedEmail({ order, orderUrl, shopUrl }: OrderShippedProps) {
  const address = order.shippingAddress;
  return (
    <EmailShell preview={`Order ${order.number} is on its way: tracking ${order.trackingNumber}`}>
      <Heading as="h1" style={heading}>
        Your books are on their way
      </Heading>
      <Text style={body}>
        Hello {address.fullName}, your order {order.number} has left our shop.
      </Text>

      <Section style={{ border: `1px solid ${line}`, borderRadius: "6px", margin: "0 0 24px" }}>
        <Text style={{ ...small, padding: "12px 16px 0" }}>Tracking number</Text>
        <Text
          style={{
            color: ink,
            fontFamily: "'Courier New', monospace",
            fontSize: "18px",
            letterSpacing: "0.04em",
            margin: 0,
            padding: "4px 16px 12px",
          }}
        >
          {order.trackingNumber}
        </Text>
      </Section>

      <Text style={{ ...small, color: ink, fontWeight: "bold" }}>In this parcel</Text>
      {order.items.map((item) => (
        <Text key={item.id} style={small}>
          {item.quantity} × {item.title} ({FORMAT_LABEL[item.format]})
        </Text>
      ))}

      <Hr style={{ borderColor: line, margin: "16px 0" }} />
      <Text style={{ ...small, color: ink, fontWeight: "bold" }}>Shipping to</Text>
      <Text style={{ ...small, marginBottom: "24px" }}>
        <AddressLines address={address} />
      </Text>

      {orderUrl ? (
        <Text style={body}>
          <Link href={orderUrl} style={{ color: accent }}>
            See your order
          </Link>
        </Text>
      ) : null}
      <Text style={small}>
        Changed your mind? You have 14 days from delivery to withdraw:{" "}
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

export function renderOrderShipped(props: OrderShippedProps): Promise<RenderedEmail> {
  return renderEmail(
    `Your Shelfwise order ${props.order.number} is on its way`,
    <OrderShippedEmail {...props} />,
  );
}
