import { Column, Row, Section, Text } from "@react-email/components";
import type { Order } from "@shelfwise/shared";

import { formatEuro } from "../format.js";
import { amount, body, ink, small } from "./parts.js";

export function OrderEmailTotals({ order }: { order: Order }) {
  const { totals } = order;
  return (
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
            <Text style={{ ...amount, fontSize: "13px" }}>−{formatEuro(totals.giftCardCents)}</Text>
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
  );
}
