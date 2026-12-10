import { Column, Row, Section, Text } from "@react-email/components";
import type { Order } from "@shelfwise/shared";

import { formatEuro } from "../format.js";
import { amount, body, FORMAT_LABEL, small } from "./parts.js";

export function OrderEmailItems({ items }: Pick<Order, "items">) {
  return (
    <Section>
      {items.map((item) => (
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
  );
}
