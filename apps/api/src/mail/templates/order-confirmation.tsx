import { Column, Heading, Hr, Link, Row, Section, Text } from "@react-email/components";
import type { Order } from "@shelfwise/shared";

import { formatEuro } from "../format.js";
import {
  accent,
  AddressLines,
  amount,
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

export interface OrderConfirmationProps {
  order: Order;
  /** The order's page, for a signed-in customer's order; null for a guest order. */
  orderUrl: string | null;
  /** The invoice PDF through a signed link (works for guests too, CHECKLIST 25.8). */
  invoiceUrl?: string | null;
  shopUrl: string;
}

/**
 * ★ The order confirmation (CHECKLIST 15), sent once Stripe captured the payment (the
 * `order-confirmation` job queued by the `payment_intent.succeeded` webhook). Everything
 * comes from the order as stored: the frozen lines, the server's totals, and the VAT
 * *contained* in the total ("darin enthalten 7% MwSt."), never added on top.
 */
export function OrderConfirmationEmail({
  order,
  orderUrl,
  invoiceUrl = null,
  shopUrl,
}: OrderConfirmationProps) {
  const { totals, shippingAddress: address, billingAddress: billing } = order;
  // The buyer: with a separate billing address (a gift sent elsewhere), that's who paid.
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

      <Section>
        {order.items.map((item) => (
          <Row key={item.id} style={{ marginBottom: "12px" }}>
            <Column>
              <Text style={{ ...body, margin: 0 }}>
                {item.quantity} × {item.title}
              </Text>
              <Text style={small}>
                {item.authorNames} · {FORMAT_LABEL[item.format]}
              </Text>
              {item.gift && (
                <Text style={small}>
                  Gift-wrapped
                  {item.gift.message ? <>, with a card: “{item.gift.message}”</> : ""}
                </Text>
              )}
            </Column>
            <Column style={{ verticalAlign: "top", width: "110px" }}>
              <Text style={amount}>{formatEuro(item.lineTotalCents)}</Text>
            </Column>
          </Row>
        ))}
      </Section>

      <Hr style={{ borderColor: line, margin: "16px 0" }} />
      <Section>
        <Row>
          <Column>
            <Text style={{ ...small, color: ink }}>Shipping</Text>
          </Column>
          <Column style={{ width: "110px" }}>
            <Text style={{ ...amount, fontSize: "13px" }}>
              {totals.shippingCents === 0 ? "Free" : formatEuro(totals.shippingCents)}
            </Text>
          </Column>
        </Row>
        {totals.shippingDiscountCents > 0 && (
          <Row>
            <Column>
              <Text style={{ ...small, color: ink }}>
                Shipping discount{order.promoCode ? ` (${order.promoCode})` : ""}
              </Text>
            </Column>
            <Column style={{ width: "110px" }}>
              <Text style={{ ...amount, fontSize: "13px" }}>
                −{formatEuro(totals.shippingDiscountCents)}
              </Text>
            </Column>
          </Row>
        )}
        <Row style={{ marginTop: "8px" }}>
          <Column>
            <Text style={{ ...body, fontWeight: "bold", margin: 0 }}>Total</Text>
          </Column>
          <Column style={{ width: "110px" }}>
            <Text style={{ ...amount, fontSize: "20px", fontWeight: "bold" }}>
              {formatEuro(totals.totalCents)}
            </Text>
          </Column>
        </Row>
        <Row>
          <Column>
            <Text style={small} lang="de">
              darin enthalten 7% MwSt.
            </Text>
          </Column>
          <Column style={{ width: "110px" }}>
            <Text style={{ ...small, textAlign: "right" }}>{formatEuro(totals.vatCents)}</Text>
          </Column>
        </Row>
        {totals.giftCardCents > 0 && (
          <Row style={{ marginTop: "8px" }}>
            <Column>
              <Text style={{ ...small, color: ink }}>Paid with gift cards</Text>
            </Column>
            <Column style={{ width: "110px" }}>
              <Text style={{ ...amount, fontSize: "13px" }}>
                −{formatEuro(totals.giftCardCents)}
              </Text>
            </Column>
          </Row>
        )}
        {order.payment && totals.totalCents > totals.giftCardCents && (
          <Row>
            <Column>
              <Text style={{ ...small, color: ink }}>Paid with {order.payment.label}</Text>
            </Column>
            <Column style={{ width: "110px" }}>
              <Text style={{ ...amount, fontSize: "13px" }}>
                {formatEuro(totals.totalCents - totals.giftCardCents)}
              </Text>
            </Column>
          </Row>
        )}
      </Section>

      <Hr style={{ borderColor: line, margin: "16px 0" }} />
      <Text style={{ ...small, color: ink, fontWeight: "bold" }}>Shipping to</Text>
      <Text style={{ ...small, marginBottom: "24px" }}>
        <AddressLines address={address} />
      </Text>
      {order.deliveryNote ? (
        <>
          <Text style={{ ...small, color: ink, fontWeight: "bold" }}>Note for the driver</Text>
          <Text style={{ ...small, marginBottom: "24px" }}>{order.deliveryNote}</Text>
        </>
      ) : null}
      {billing ? (
        <>
          <Text style={{ ...small, color: ink, fontWeight: "bold" }}>Billing address</Text>
          <Text style={{ ...small, marginBottom: "24px" }}>
            <AddressLines address={billing} />
          </Text>
        </>
      ) : null}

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
