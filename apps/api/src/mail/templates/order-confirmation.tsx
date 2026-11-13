import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import { render } from "@react-email/render";
import type { Order } from "@shelfwise/shared";

import { formatEuro } from "../format.js";

const FORMAT_LABEL = { PAPERBACK: "Paperback", HARDCOVER: "Hardcover" } as const;

export interface OrderConfirmationProps {
  order: Order;
  /** The order's page, for a signed-in customer's order; null for a guest order. */
  orderUrl: string | null;
  shopUrl: string;
}

/* Inline styles: email clients ignore stylesheets. Colours from the web app's palette. */
const ink = "#1f1d1a";
const muted = "#6b665e";
const line = "#e4e0d8";
const page = { backgroundColor: "#f7f5f0", fontFamily: "Georgia, 'Times New Roman', serif" };
const card = {
  backgroundColor: "#ffffff",
  border: `1px solid ${line}`,
  borderRadius: "8px",
  margin: "24px auto",
  maxWidth: "560px",
  padding: "32px",
};
const small = { color: muted, fontSize: "13px", lineHeight: "20px", margin: 0 };
const body = { color: ink, fontSize: "15px", lineHeight: "24px", margin: "0 0 16px" };
const amount = { color: ink, fontSize: "15px", margin: 0, textAlign: "right" as const };

/**
 * ★ The order confirmation (CHECKLIST 15), sent once Stripe captured the payment (the
 * `order-confirmation` job queued by the `payment_intent.succeeded` webhook). Everything
 * comes from the order as stored: the frozen lines, the server's totals, and the VAT
 * *contained* in the total ("darin enthalten 7% MwSt."), never added on top.
 */
export function OrderConfirmationEmail({ order, orderUrl, shopUrl }: OrderConfirmationProps) {
  const { totals, shippingAddress: address } = order;
  return (
    <Html lang="en">
      <Head />
      <Preview>{`Order ${order.number} confirmed: ${formatEuro(totals.totalCents)}`}</Preview>
      <Body style={page}>
        <Container style={card}>
          <Text style={{ ...small, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Shelfwise
          </Text>
          <Heading as="h1" style={{ color: ink, fontSize: "26px", margin: "8px 0 16px" }}>
            Thank you for your order
          </Heading>
          <Text style={body}>
            Hello {address.fullName}, we&apos;ve received your payment and are getting your books
            ready. We&apos;ll email you again when they&apos;re on their way.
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
          </Section>

          <Hr style={{ borderColor: line, margin: "16px 0" }} />
          <Text style={{ ...small, color: ink, fontWeight: "bold" }}>Shipping to</Text>
          <Text style={{ ...small, marginBottom: "24px" }}>
            {address.fullName}
            <br />
            {address.line1}
            {address.line2 ? (
              <>
                <br />
                {address.line2}
              </>
            ) : null}
            <br />
            {address.postalCode} {address.city}
            <br />
            {address.country}
          </Text>

          {orderUrl ? (
            <Text style={body}>
              <Link href={orderUrl} style={{ color: "#8a3b12" }}>
                See your order
              </Link>
            </Text>
          ) : null}
          <Text style={small}>
            Questions? Just reply to this email. ·{" "}
            <Link href={shopUrl} style={{ color: muted }}>
              Shelfwise
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/** Subject, HTML and the plain-text part, from the same component. */
export async function renderOrderConfirmation(
  props: OrderConfirmationProps,
): Promise<RenderedEmail> {
  const element = <OrderConfirmationEmail {...props} />;
  return {
    subject: `Your Shelfwise order ${props.order.number} is confirmed`,
    html: await render(element),
    text: await render(element, { plainText: true }),
  };
}
